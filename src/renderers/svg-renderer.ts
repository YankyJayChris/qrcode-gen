import type {
  QRCodeOptions,
  ExtensionOptions,
  IRenderer,
  CornerSquareType,
  CornerDotType,
  GradientOptions,
} from '../types';

// ─── helpers ──────────────────────────────────────────────────────────────────

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmt(n: number): number {
  return Math.round(n * 10) / 10;
}

// ─── isInFinder ───────────────────────────────────────────────────────────────
function isInFinder(col: number, row: number, n: number): boolean {
  if (col <= 6 && row <= 6) return true;
  if (col >= n - 7 && row <= 6) return true;
  if (col <= 6 && row >= n - 7) return true;
  return false;
}

// ─── gradient defs ────────────────────────────────────────────────────────────
function buildGradientDef(id: string, g: GradientOptions, w: number, h: number): string {
  const stops = g.colorStops
    .map(s => `<stop offset="${s.offset}%" stop-color="${s.color}"/>`)
    .join('');
  if (g.type === 'radial') {
    return `<radialGradient id="${id}" cx="50%" cy="50%" r="50%">${stops}</radialGradient>`;
  }
  const rot = ((g.rotation ?? 0) * Math.PI) / 180;
  const dx = Math.sin(rot), dy = Math.cos(rot);
  const hw = w / 2, hh = h / 2;
  return (
    `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ` +
    `x1="${fmt(hw - hw * dx)}" y1="${fmt(hh - hh * dy)}" ` +
    `x2="${fmt(hw + hw * dx)}" y2="${fmt(hh + hh * dy)}">${stops}</linearGradient>`
  );
}

// ─── finder ring path (dot type) ─────────────────────────────────────────────
function finderDotRingPath(fcx: number, fcy: number, ms: number): string {
  const oR = fmt(3.5 * ms);
  const iR = fmt(2.5 * ms);
  return (
    `M ${fcx} ${fmt(fcy - oR)}` +
    `a ${oR} ${oR} 0 1 0 0.1 0z` +
    `m 0 ${fmt(ms)}` +
    `a ${iR} ${iR} 0 1 1 -0.1 0Z`
  );
}

// ─── finder ring path (square/rounded type) ───────────────────────────────────
function finderSquarePath(fcx: number, fcy: number, ms: number, type: CornerSquareType): string {
  const oR = fmt(3.5 * ms);
  const iR = fmt(2.5 * ms);
  const ox = fmt(fcx - oR), oy = fmt(fcy - oR), ow = fmt(oR * 2);
  const ix = fmt(fcx - iR), iy = fmt(fcy - iR), iw = fmt(iR * 2);
  if (type === 'square') {
    return `M${ox} ${oy}h${ow}v${ow}h-${ow}z M${ix} ${iy}h${iw}v${iw}h-${iw}z`;
  }
  const ro = type === 'extra-rounded' ? fmt(ow * 0.45) : fmt(ow * 0.25);
  const ri = type === 'extra-rounded' ? fmt(iw * 0.40) : fmt(iw * 0.20);
  const rr = (x: number, y: number, w: number, r: number) =>
    `M${fmt(x + r)},${y}h${fmt(w - 2 * r)}q${r},0 ${r},${r}v${fmt(w - 2 * r)}` +
    `q0,${r} -${r},${r}h-${fmt(w - 2 * r)}q-${r},0 -${r},-${r}v-${fmt(w - 2 * r)}q0,-${r} ${r},-${r}z`;
  return rr(ox, oy, ow, ro) + ' ' + rr(ix, iy, iw, ri);
}

// ─── finder inner dot ─────────────────────────────────────────────────────────
function finderInnerDot(fcx: number, fcy: number, ms: number, type: CornerDotType, transform: string): string {
  const dR = fmt(1.5 * ms);
  const t = ` transform="${transform}"`;
  if (type === 'dot') return `<circle cx="${fcx}" cy="${fcy}" r="${dR}"${t}/>`;
  const h = fmt(dR * 2);
  const rx = type === 'rounded' ? ` rx="${fmt(h * 0.2)}"` : '';
  return `<rect x="${fmt(fcx - dR)}" y="${fmt(fcy - dR)}" width="${h}" height="${h}"${rx}${t}/>`;
}

// ─── fetch image → data-URI (saveAsBlob support) ─────────────────────────────
async function toDataURI(url: string, crossOrigin?: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  if (typeof fetch !== 'undefined') {
    const init: RequestInit = crossOrigin === 'anonymous' ? { mode: 'cors' } : {};
    const res  = await fetch(url, init);
    const blob = await res.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload  = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  // Node.js fallback
  const https = await import('https');
  const http  = await import('http');
  const lib   = url.startsWith('https') ? https.default : http.default;
  return new Promise<string>((resolve, reject) => {
    lib.get(url, (res: any) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => {
        const buf  = Buffer.concat(chunks);
        const mime = res.headers['content-type'] ?? 'image/png';
        resolve(`data:${mime};base64,${buf.toString('base64')}`);
      });
      res.on('error', reject);
    }).on('error', reject);
  });
}

// ─── single data dot SVG element ─────────────────────────────────────────────
function dotSVG(px: number, py: number, ms: number, type: string, scale = 1): string {
  const ds  = ms * scale;
  const off = (ms - ds) / 2;
  const dpx = px + off;
  const dpy = py + off;
  const pcx = fmt(dpx + ds / 2);
  const pcy = fmt(dpy + ds / 2);
  const r   = fmt(ds / 2);
  const t   = `rotate(0,${pcx},${pcy})`;
  switch (type) {
    case 'square':
      return `<rect x="${fmt(dpx)}" y="${fmt(dpy)}" width="${fmt(ds)}" height="${fmt(ds)}" transform="${t}"/>`;
    case 'rounded':
      return `<rect x="${fmt(dpx)}" y="${fmt(dpy)}" width="${fmt(ds)}" height="${fmt(ds)}" rx="${fmt(r * 0.4)}" transform="${t}"/>`;
    case 'extra-rounded':
      return `<circle cx="${pcx}" cy="${pcy}" r="${r}" transform="${t}"/>`;
    case 'classy': {
      const d = `M ${fmt(dpx)} ${pcy} A ${r} ${r} 0 0 1 ${fmt(dpx + ds)} ${pcy} L ${fmt(dpx + ds)} ${fmt(dpy + ds)} L ${fmt(dpx)} ${fmt(dpy + ds)} Z`;
      return `<path d="${d}" transform="${t}"/>`;
    }
    case 'classy-rounded': {
      const d = `M ${fmt(dpx)} ${pcy} A ${r} ${r} 0 0 1 ${fmt(dpx + ds)} ${pcy} Q ${fmt(dpx + ds)} ${fmt(dpy + ds)} ${pcx} ${fmt(dpy + ds)} Q ${fmt(dpx)} ${fmt(dpy + ds)} ${fmt(dpx)} ${pcy} Z`;
      return `<path d="${d}" transform="${t}"/>`;
    }
    default: // dots
      return `<circle cx="${pcx}" cy="${pcy}" r="${r}" transform="${t}"/>`;
  }
}

// ─── SVGRenderer ──────────────────────────────────────────────────────────────

export class SVGRenderer implements IRenderer {
  async render(
    matrix: boolean[][],
    options: QRCodeOptions,
    extensionOptions?: ExtensionOptions,
  ): Promise<string> {
    const {
      width  = 500,
      height = 500,
      margin = 0,
      shape  = 'square',
      dotsOptions          = {},
      backgroundOptions    = {},
      cornersSquareOptions = {},
      cornersDotOptions    = {},
      image,
      imageOptions = {},
    } = options;

    const ext            = extensionOptions ?? options.extensionOptions;
    const extThickness   = ext?.thickness              ?? 0;
    const innerThickness = ext?.borderInner?.thickness ?? 0;
    const outerThickness = ext?.borderOuter?.thickness ?? 0;
    const extRound       = ext?.round ?? (shape === 'circle' ? 1 : 0);

    const n   = matrix.length;
    const cx  = width  / 2;
    const cy  = height / 2;
    const dim = Math.min(width, height);

    // ── Layout ───────────────────────────────────────────────────────────────
    // Border grows OUTWARD — the QR sits fully inside the border's inner edge.
    // qrSize = available area minus (border inset) minus (margin quiet zone)
    // The decorative gap (circle shape only): 10px shrink + 5px bg-colour border
    // adds visual separation between QR edge and the rounded background circle.

    const CIRCLE_GAP   = shape === 'circle' ? 10 : 0; // extra inset for circle shape
    const CIRCLE_RING  = shape === 'circle' ? 5  : 0; // bg-coloured ring width

    const borderInset = extThickness;
    const qrSize      = dim - 2 * (borderInset + margin + CIRCLE_GAP + CIRCLE_RING);
    const moduleSize  = qrSize / n;
    const qrX         = (width  - qrSize) / 2;
    const qrY         = (height - qrSize) / 2;

    // ── Colours & types ──────────────────────────────────────────────────────
    const rawBg    = backgroundOptions.color;
    const skipBg   = rawBg === 'transparent';
    const bgColor  = (skipBg || !rawBg) ? '#ffffff' : rawBg;
    const dotColor = dotsOptions.color || '#000000';
    const csColor  = cornersSquareOptions.color || dotColor;
    const cdColor  = cornersDotOptions.color    || dotColor;

    const dotType: string          = dotsOptions.type          || 'dots';
    const csType:  CornerSquareType = cornersSquareOptions.type || 'dot';
    const cdType:  CornerDotType    = cornersDotOptions.type    || 'dot';

    const dotScale = dotsOptions.scale ?? 1;
    const dotGrad  = dotsOptions.gradient;
    const bgGrad   = backgroundOptions.gradient;
    const csGrad   = cornersSquareOptions.gradient;
    const cdGrad   = cornersDotOptions.gradient;

    // ── Background clip (circle / rounded) ───────────────────────────────────
    const bgRound = backgroundOptions.round ?? (shape === 'circle' ? 1 : shape === 'rounded' ? 0.1 : 0);
    const bgRx =
      shape === 'circle'  ? dim / 2 :
      shape === 'rounded' ? dim * bgRound / 2 :
      0;
    const needsBgClip = bgRx > 0;

    // ── SVG open ─────────────────────────────────────────────────────────────
    const crispAttr = dotsOptions.roundSize === false ? ' shape-rendering="crispEdges"' : '';
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"${crispAttr}>`;
    svg += '<defs>';

    // 1. Background clip-path (clips background colour/image to circle/rounded)
    if (needsBgClip) {
      svg +=
        `<clipPath id="clip-path-background-color">` +
        `<rect width="${width}" height="${height}" rx="${bgRx}"/>` +
        `</clipPath>`;
    }

    // 2. Dot clip-path — data modules only (finder handled separately below)
    const clipParts: string[] = [];

    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        if (!matrix[row][col]) continue;
        if (isInFinder(col, row, n)) continue;
        clipParts.push(dotSVG(fmt(qrX + col * moduleSize), fmt(qrY + row * moduleSize), moduleSize, dotType, dotScale));
      }
    }

    // Separate clip-paths for finder ring (cs) and inner dot (cd) — allows individual colors
    const csClipParts: string[] = [];
    const cdClipParts: string[] = [];

    const finderDefs = [
      { mx: 3.5,     my: 3.5,     rot: 0   },
      { mx: n - 3.5, my: 3.5,     rot: 90  },
      { mx: 3.5,     my: n - 3.5, rot: -90 },
    ];
    for (const fd of finderDefs) {
      const fcx = fmt(qrX + fd.mx * moduleSize);
      const fcy = fmt(qrY + fd.my * moduleSize);
      const rotStr = `rotate(${fd.rot},${fcx},${fcy})`;
      const ringPath = csType === 'dot'
        ? finderDotRingPath(fcx, fcy, moduleSize)
        : finderSquarePath(fcx, fcy, moduleSize, csType);
      csClipParts.push(`<path clip-rule="evenodd" d="${ringPath}" transform="${rotStr}"/>`);
      cdClipParts.push(finderInnerDot(fcx, fcy, moduleSize, cdType, rotStr));
    }

    svg += `<clipPath id="clip-path-dot-color">${clipParts.join('')}</clipPath>`;
    svg += `<clipPath id="clip-path-cs-color">${csClipParts.join('')}</clipPath>`;
    svg += `<clipPath id="clip-path-cd-color">${cdClipParts.join('')}</clipPath>`;

    // 2d. Circle-shape decorative dots clip-path (only for circle shape)
    // These are dots/squares of the background colour that fill the area
    // between the QR edge and the background circle — making the circle look
    // naturally "full" with dots, identical to the reference image.
    if (shape === 'circle') {
      const ringMs   = moduleSize; // same module size as QR dots
      const ringHalf = ringMs / 2;
      const cirR     = bgRx;       // background circle radius
      const decorParts: string[] = [];

      // Grid over the full canvas at same module pitch
      // Include only cells that are:
      //   - INSIDE the background circle
      //   - OUTSIDE the QR data area (including the CIRCLE_RING gap)
      const qrPad  = qrX - CIRCLE_RING; // padded QR exclusion zone
      const qrPad2 = qrY - CIRCLE_RING;
      const qrEnd  = qrX + qrSize + CIRCLE_RING;
      const qrEnd2 = qrY + qrSize + CIRCLE_RING;

      // Start grid from top-left, aligned to QR grid
      const startX = qrX % moduleSize;
      const startY = qrY % moduleSize;

      for (let py = startY; py < height; py += moduleSize) {
        for (let px = startX; px < width; px += moduleSize) {
          const pcx = px + ringHalf;
          const pcy = py + ringHalf;

          // Must be inside background circle
          const dx = pcx - cx, dy = pcy - cy;
          if (dx * dx + dy * dy > (cirR - ringHalf) * (cirR - ringHalf)) continue;

          // Must be outside QR+gap area
          if (pcx >= qrPad && pcx <= qrEnd && pcy >= qrPad2 && pcy <= qrEnd2) continue;

          decorParts.push(dotSVG(fmt(px), fmt(py), ringMs, dotType));
        }
      }

      if (decorParts.length > 0) {
        svg += `<clipPath id="clip-path-decor">${decorParts.join('')}</clipPath>`;
      }
    }

    // 3. Gradient defs
    if (dotGrad) svg += buildGradientDef('dot-color', dotGrad, width, height);
    if (bgGrad)  svg += buildGradientDef('bg-color',  bgGrad,  width, height);
    if (csGrad)  svg += buildGradientDef('cs-color',  csGrad,  width, height);
    if (cdGrad)  svg += buildGradientDef('cd-color',  cdGrad,  width, height);

    // 4. Text arc paths
    if (ext?.decorations?.top || ext?.decorations?.bottom) {
      const textR = extThickness > 0
        ? fmt(cx - extThickness / 2)
        : fmt(cx - (margin > 0 ? margin / 2 : dim * 0.08));
      const left = fmt(cx - textR);
      const arcD =
        `\n      M${left},${cy}` +
        `\n      a${textR},${textR} 0 0 1 ${textR},-${textR}` +
        `\n      h0` +
        `\n      a${textR},${textR} 0 0 1 ${textR},${textR}` +
        `\n    `;
      if (ext.decorations?.top) {
        svg += `<path id="top-text-path" transform="" d="${arcD}"/>`;
      }
      if (ext.decorations?.bottom) {
        svg += `<path id="bottom-text-path" transform="scale(1 -1) translate(0 -${height}) " d="${arcD}"/>`;
      }
    }

    svg += '</defs>';

    // ── Background fill ───────────────────────────────────────────────────────
    if (!skipBg) {
      const clip = needsBgClip ? ` clip-path="url('#clip-path-background-color')"` : '';
      const fill = bgGrad ? `url('#bg-color')` : bgColor;
      svg += `<rect x="0" y="0" width="${width}" height="${height}"${clip} fill="${fill}"/>`;
    }

    // ── Decorative dots in circle gap (background colour, circle shape only) ──
    if (shape === 'circle') {
      svg += `<rect x="0" y="0" width="${width}" height="${height}" clip-path="url('#clip-path-decor')" fill="${bgGrad ? `url('#bg-color')` : bgColor}"/>`;
    }

    // ── Dots fill (clipped to data modules only) ─────────────────────────────
    const dotFill = dotGrad ? `url('#dot-color')` : dotColor;
    svg += `<rect x="0" y="0" width="${width}" height="${height}" clip-path="url('#clip-path-dot-color')" fill="${dotFill}"/>`;

    // ── Finder ring fill (corner square color) ────────────────────────────────
    const csFill = csGrad ? `url('#cs-color')` : csColor;
    svg += `<rect x="0" y="0" width="${width}" height="${height}" clip-path="url('#clip-path-cs-color')" fill="${csFill}"/>`;

    // ── Finder inner dot fill (corner dot color) ──────────────────────────────
    const cdFill = cdGrad ? `url('#cd-color')` : cdColor;
    svg += `<rect x="0" y="0" width="${width}" height="${height}" clip-path="url('#clip-path-cd-color')" fill="${cdFill}"/>`;

    // ── Centre image ──────────────────────────────────────────────────────────
    if (image) {
      const imgFrac   = (imageOptions.imageSize ?? 0) <= 0 ? 0.3 : (imageOptions.imageSize as number);
      const imgSizePx = imgFrac <= 1 ? fmt(imgFrac * qrSize) : imgFrac;
      const imgX      = fmt(cx - imgSizePx / 2);
      const imgY      = fmt(cy - imgSizePx / 2);
      const imgMarg   = imageOptions.margin ?? 0;
      // Background rect behind the image area
      if (imgMarg > 0 || imageOptions.hideBackgroundDots === false) {
        const bgFill = skipBg ? '#ffffff' : bgColor;
        svg +=
          `<rect x="${fmt(imgX - imgMarg)}" y="${fmt(imgY - imgMarg)}" ` +
          `width="${fmt(imgSizePx + imgMarg * 2)}" height="${fmt(imgSizePx + imgMarg * 2)}" ` +
          `fill="${bgFill}"/>`;
      }
      // Resolve href — embed as data-URI if saveAsBlob requested
      let href = image;
      if (imageOptions.saveAsBlob) {
        try { href = await toDataURI(image, imageOptions.crossOrigin); } catch { /* keep original */ }
      }
      const crossAttr = imageOptions.crossOrigin ? ` crossorigin="${imageOptions.crossOrigin}"` : '';
      svg += `<image x="${imgX}" y="${imgY}" width="${imgSizePx}" height="${imgSizePx}"${crossAttr} href="${href}" preserveAspectRatio="xMidYMid meet"/>`;
    }

    // ── Borders ───────────────────────────────────────────────────────────────
    const bRx = (size: number) =>
      shape === 'circle'  ? size / 2 :
      shape === 'rounded' ? fmt(size / 2 * extRound) :
      0;

    if (extThickness > 0) {
      const col  = ext?.color ?? '#000000';
      const dash = ext?.dasharray != null ? ` stroke-dasharray="${ext.dasharray}"` : '';
      const sz   = fmt(dim - extThickness);
      const off  = fmt(extThickness / 2);
      svg += `<rect fill="none" x="${off}" y="${off}" width="${sz}" height="${sz}" stroke="${col}" stroke-width="${extThickness}"${dash} rx="${bRx(sz)}"/>`;
    }

    if (innerThickness > 0) {
      const col  = ext?.borderInner?.color ?? ext?.color ?? '#000000';
      const dash = ext?.borderInner?.dasharray != null ? ` stroke-dasharray="${ext.borderInner!.dasharray}"` : '';
      const off  = fmt(extThickness + innerThickness / 2);
      const sz   = fmt(dim - 2 * extThickness - innerThickness);
      svg += `<rect fill="none" x="${off}" y="${off}" width="${sz}" height="${sz}" stroke="${col}" stroke-width="${innerThickness}"${dash} rx="${bRx(sz)}"/>`;
    }

    if (outerThickness > 0) {
      const col  = ext?.borderOuter?.color ?? ext?.color ?? '#000000';
      const dash = ext?.borderOuter?.dasharray != null ? ` stroke-dasharray="${ext.borderOuter!.dasharray}"` : '';
      const sz   = fmt(dim - outerThickness);
      const off  = fmt(outerThickness / 2);
      svg += `<rect fill="none" x="${off}" y="${off}" width="${sz}" height="${sz}" stroke="${col}" stroke-width="${outerThickness}"${dash} rx="${bRx(sz)}"/>`;
    }

    // ── Curved text ───────────────────────────────────────────────────────────
    if (ext?.decorations) {
      const { top, bottom } = ext.decorations;
      if (top?.type === 'text') {
        svg +=
          `<text rotate="0" style="${top.style ?? ''}">` +
          `<textPath href="#top-text-path" text-anchor="middle" startOffset="50%" alignment-baseline="central">` +
          `${escapeXml(top.value)}</textPath></text>`;
      }
      if (bottom?.type === 'text') {
        svg +=
          `<text rotate="0" style="${bottom.style ?? ''}">` +
          `<textPath href="#bottom-text-path" text-anchor="middle" startOffset="50%" alignment-baseline="central">` +
          `${escapeXml(bottom.value)}</textPath></text>`;
      }
    }

    svg += '</svg>';
    return svg;
  }
}
