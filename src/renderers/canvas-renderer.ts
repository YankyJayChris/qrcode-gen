import type { QRCodeOptions, ExtensionOptions, IRenderer, CornerSquareType, CornerDotType } from '../types';
import { drawDot } from '../shapes';

const isBrowser = typeof document !== 'undefined' && typeof document.createElement !== 'undefined';

async function createCanvas(w: number, h: number): Promise<any> {
  if (isBrowser) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  const m = await import('canvas');
  return m.createCanvas(w, h);
}

async function loadImage(src: string): Promise<any> {
  if (isBrowser) {
    return new Promise(res => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => res(img);
      img.src = src;
    });
  }
  const m = await import('canvas');
  const img = new m.Image();
  return new Promise(res => {
    img.onload = () => res(img);
    img.onerror = () => res(img);
    img.src = src;
  });
}

function isInFinder(col: number, row: number, n: number): boolean {
  if (col <= 6 && row <= 6) return true;
  if (col >= n - 7 && row <= 6) return true;
  if (col <= 6 && row >= n - 7) return true;
  return false;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function parseStyle(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of s.split(';')) {
    const i = p.indexOf(':');
    if (i < 0) continue;
    out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  }
  return out;
}

function textOnArc(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const span = endAngle - startAngle;
  ctx.save();
  for (let i = 0; i < text.length; i++) {
    const a = startAngle + span * ((i + 0.5) / text.length);
    ctx.save();
    ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(text[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function makeGradient(ctx: CanvasRenderingContext2D, g: any, cx: number, cy: number, dim: number): CanvasGradient {
  let grad: CanvasGradient;
  if (g.type === 'radial') {
    grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, dim / 2);
  } else {
    const rot = ((g.rotation ?? 0) * Math.PI) / 180;
    const dx = Math.sin(rot), dy = Math.cos(rot);
    grad = ctx.createLinearGradient(cx - cx * dx, cy - cy * dy, cx + cx * dx, cy + cy * dy);
  }
  for (const s of g.colorStops) grad.addColorStop(s.offset / 100, s.color);
  return grad;
}

export class CanvasRenderer implements IRenderer {
  async render(matrix: boolean[][], options: QRCodeOptions, extensionOptions?: ExtensionOptions): Promise<any> {
    const {
      width = 500, height = 500, margin = 0, shape = 'square',
      dotsOptions = {}, backgroundOptions = {}, cornersSquareOptions = {},
      cornersDotOptions = {}, image, imageOptions = {},
    } = options;

    const ext            = extensionOptions;
    const extThickness   = ext?.thickness              ?? 0;
    const innerThickness = ext?.borderInner?.thickness ?? 0;
    const outerThickness = ext?.borderOuter?.thickness ?? 0;
    const extRound       = ext?.round ?? (shape === 'circle' ? 1 : 0);

    const n   = matrix.length;
    const cx  = width / 2, cy = height / 2;
    const dim = Math.min(width, height);

    const CIRCLE_GAP  = shape === 'circle' ? 10 : 0;
    const CIRCLE_RING = shape === 'circle' ? 5  : 0;

    const borderInset = extThickness;
    const qrSize      = dim - 2 * (borderInset + margin + CIRCLE_GAP + CIRCLE_RING);
    const moduleSize  = qrSize / n;
    const qrX         = (width - qrSize) / 2;
    const qrY         = (height - qrSize) / 2;

    const rawBg    = backgroundOptions.color;
    const skipBg   = rawBg === 'transparent';
    const bgColor  = (skipBg || !rawBg) ? '#ffffff' : rawBg;
    const dotColor = dotsOptions.color || '#000000';
    const csColor  = cornersSquareOptions.color || dotColor;
    const cdColor  = cornersDotOptions.color    || dotColor;

    const dotType: string           = dotsOptions.type          || 'dots';
    const csType:  CornerSquareType  = cornersSquareOptions.type || 'dot';
    const cdType:  CornerDotType     = cornersDotOptions.type    || 'dot';

    const bgRound = backgroundOptions.round ?? (shape === 'circle' ? 1 : shape === 'rounded' ? 0.1 : 0);
    const bgRx =
      shape === 'circle'  ? dim / 2 :
      shape === 'rounded' ? dim * bgRound / 2 :
      0;

    const canvas = await createCanvas(width, height);
    const ctx = canvas.getContext('2d')!;

    // ── background ───────────────────────────────────────────────────────────
    if (!skipBg) {
      ctx.fillStyle = backgroundOptions.gradient
        ? makeGradient(ctx, backgroundOptions.gradient, cx, cy, dim)
        : bgColor;
      if (bgRx > 0) {
        ctx.beginPath();
        if (shape === 'circle') ctx.arc(cx, cy, bgRx, 0, Math.PI * 2);
        else roundedRect(ctx, 0, 0, width, height, bgRx);
        ctx.fill();
      } else {
        ctx.fillRect(0, 0, width, height);
      }
    }

    // ── decorative dots in circle gap ────────────────────────────────────────
    if (shape === 'circle') {
      const ringMs   = moduleSize;
      const ringHalf = ringMs / 2;
      const cirR     = bgRx;
      const qrPad    = qrX - CIRCLE_RING;
      const qrPad2   = qrY - CIRCLE_RING;
      const qrEnd    = qrX + qrSize + CIRCLE_RING;
      const qrEnd2   = qrY + qrSize + CIRCLE_RING;
      const startX   = qrX % moduleSize;
      const startY   = qrY % moduleSize;

      const decorFill = backgroundOptions.gradient
        ? makeGradient(ctx, backgroundOptions.gradient, cx, cy, dim)
        : bgColor;

      for (let py = startY; py < height; py += moduleSize) {
        for (let px = startX; px < width; px += moduleSize) {
          const pcx2 = px + ringHalf, pcy2 = py + ringHalf;
          const ddx = pcx2 - cx, ddy = pcy2 - cy;
          if (ddx * ddx + ddy * ddy > (cirR - ringHalf) * (cirR - ringHalf)) continue;
          if (pcx2 >= qrPad && pcx2 <= qrEnd && pcy2 >= qrPad2 && pcy2 <= qrEnd2) continue;
          drawDot(ctx, px, py, ringMs, dotType as any, decorFill as any);
        }
      }
    }

    // ── data dots ────────────────────────────────────────────────────────────
    const dotFill = dotsOptions.gradient
      ? makeGradient(ctx, dotsOptions.gradient, cx, cy, dim)
      : dotColor;

    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        if (!matrix[row][col] || isInFinder(col, row, n)) continue;
        drawDot(ctx, qrX + col * moduleSize, qrY + row * moduleSize, moduleSize, dotType as any, dotFill as any);
      }
    }

    // ── finder patterns ──────────────────────────────────────────────────────
    const finderDefs = [
      { mx: 3.5,     my: 3.5     },
      { mx: n - 3.5, my: 3.5     },
      { mx: 3.5,     my: n - 3.5 },
    ];

    for (const fd of finderDefs) {
      const fcx = qrX + fd.mx * moduleSize;
      const fcy = qrY + fd.my * moduleSize;
      const oR = 3.5 * moduleSize;
      const iR = 2.5 * moduleSize;
      const dR = 1.5 * moduleSize;

      // outer donut — uses csColor
      ctx.fillStyle = cornersSquareOptions.gradient
        ? makeGradient(ctx, cornersSquareOptions.gradient, cx, cy, dim)
        : csColor;
      ctx.beginPath();
      if (csType === 'dot') {
        ctx.arc(fcx, fcy, oR, 0, Math.PI * 2);
        ctx.arc(fcx, fcy, iR, 0, Math.PI * 2, true);
      } else {
        const ox = fcx - oR, oy = fcy - oR, ow = oR * 2;
        const ix = fcx - iR, iy = fcy - iR, iw = iR * 2;
        if (csType === 'rounded' || csType === 'extra-rounded') {
          const ro = csType === 'extra-rounded' ? ow * 0.45 : ow * 0.25;
          const ri = csType === 'extra-rounded' ? iw * 0.40 : iw * 0.20;
          roundedRect(ctx, ox, oy, ow, ow, ro);
          roundedRect(ctx, ix, iy, iw, iw, ri);
        } else {
          ctx.rect(ox, oy, ow, ow);
          ctx.rect(ix, iy, iw, iw);
        }
      }
      ctx.fill('evenodd');

      // inner dot — uses cdColor
      ctx.fillStyle = cornersDotOptions.gradient
        ? makeGradient(ctx, cornersDotOptions.gradient, cx, cy, dim)
        : cdColor;
      ctx.beginPath();
      if (cdType === 'dot') {
        ctx.arc(fcx, fcy, dR, 0, Math.PI * 2);
      } else if (cdType === 'rounded') {
        roundedRect(ctx, fcx - dR, fcy - dR, dR * 2, dR * 2, dR * 0.4);
      } else {
        ctx.rect(fcx - dR, fcy - dR, dR * 2, dR * 2);
      }
      ctx.fill();
    }

    // ── image ────────────────────────────────────────────────────────────────
    if (image) {
      const frac = (imageOptions.imageSize ?? 0) <= 0 ? 0.3 : (imageOptions.imageSize as number);
      const sz   = frac <= 1 ? frac * qrSize : frac;
      const ix   = cx - sz / 2, iy = cy - sz / 2;
      const mg   = imageOptions.margin ?? 0;
      if (mg > 0) {
        ctx.fillStyle = skipBg ? '#ffffff' : bgColor;
        ctx.fillRect(ix - mg, iy - mg, sz + mg * 2, sz + mg * 2);
      }
      const img = await loadImage(image);
      ctx.drawImage(img, ix, iy, sz, sz);
    }

    // ── borders ──────────────────────────────────────────────────────────────
    const bRx = (size: number) =>
      shape === 'circle'  ? size / 2 :
      shape === 'rounded' ? size / 2 * extRound :
      0;

    const strokeBorder = (sw: number, x: number, size: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth   = sw;
      ctx.beginPath();
      if (shape === 'circle') ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
      else roundedRect(ctx, x, x, size, size, bRx(size));
      ctx.stroke();
    };

    if (extThickness > 0) {
      const col = ext?.color ?? '#000000';
      strokeBorder(extThickness, extThickness / 2, dim - extThickness, col);
    }
    if (innerThickness > 0) {
      const col = ext?.borderInner?.color ?? ext?.color ?? '#000000';
      const off = extThickness + innerThickness / 2;
      strokeBorder(innerThickness, off, dim - 2 * extThickness - innerThickness, col);
    }
    if (outerThickness > 0) {
      const col = ext?.borderOuter?.color ?? ext?.color ?? '#000000';
      strokeBorder(outerThickness, outerThickness / 2, dim - outerThickness, col);
    }

    // ── text ─────────────────────────────────────────────────────────────────
    if (ext?.decorations) {
      const textR = extThickness > 0
        ? cx - extThickness / 2
        : cx - margin / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const { top, bottom } = ext.decorations;
      if (top?.type === 'text') {
        const st = parseStyle(top.style || '');
        if (st.font) ctx.font = st.font;
        if (st.fill) ctx.fillStyle = st.fill;
        textOnArc(ctx, top.value, cx, cy, textR, -Math.PI, 0);
      }
      if (bottom?.type === 'text') {
        const st = parseStyle(bottom.style || '');
        if (st.font) ctx.font = st.font;
        if (st.fill) ctx.fillStyle = st.fill;
        textOnArc(ctx, bottom.value, cx, cy, textR, 0, Math.PI);
      }
    }

    return canvas;
  }
}
