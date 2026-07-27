import type {
  QRCodeOptions,
  ExtensionOptions,
  OutputType,
  DownloadOptions,
} from '../types';
import { generateQRMatrix } from '../utils/qr-matrix';
import { SVGRenderer } from '../renderers/svg-renderer';

const isBrowser =
  typeof document !== 'undefined' &&
  typeof document.createElement !== 'undefined';

/** Callback type for applyExtension — receives the live SVG element and options */
export type ExtensionFn = (svg: SVGSVGElement, options: QRCodeOptions) => void;

export class QRCode {
  private options: QRCodeOptions;
  private extensionOptions?: ExtensionOptions;
  private matrixPromise: Promise<boolean[][]> | null = null;
  private extensionFn?: ExtensionFn;

  constructor(options: QRCodeOptions, extensionOptions?: ExtensionOptions) {
    this.options = { ...options };
    // Allow passing extensionOptions inside options.extensionOptions OR as second arg
    this.extensionOptions =
      extensionOptions ??
      (options.extensionOptions ? { ...options.extensionOptions } : undefined);
  }

  // ── Matrix (lazy, cached) ────────────────────────────────────────────────

  private getMatrix(): Promise<boolean[][]> {
    if (!this.matrixPromise) {
      const ecLevel = this.options.qrOptions?.errorCorrectionLevel ?? 'M';
      this.matrixPromise = generateQRMatrix(this.options.data, ecLevel);
    }
    return this.matrixPromise;
  }

  // ── Core render → SVG string ─────────────────────────────────────────────

  async getSVG(): Promise<string> {
    const matrix = await this.getMatrix();
    const renderer = new SVGRenderer();
    let svgString = await renderer.render(matrix, this.options, this.extensionOptions);

    // Apply user extension if registered (browser only — needs DOM)
    if (this.extensionFn && isBrowser) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgString, 'image/svg+xml');
      const svgEl = doc.documentElement as unknown as SVGSVGElement;
      this.extensionFn(svgEl, this.options);
      svgString = new XMLSerializer().serializeToString(svgEl);
    }

    return svgString;
  }

  // ── getRawData — Blob (browser) | Buffer (Node) ──────────────────────────

  /**
   * Returns a Blob in the browser or a Buffer in Node.js.
   * Mirrors qr-code-styling's getRawData(extension) signature.
   */
  async getRawData(extension: DownloadOptions['extension'] = 'svg'): Promise<Blob | Buffer> {
    if (extension === 'svg') {
      const svgString = await this.getSVG();
      if (isBrowser) {
        return new Blob([svgString], { type: 'image/svg+xml' });
      }
      // Node.js — return Buffer
      return Buffer.from(svgString, 'utf-8') as Buffer;
    }

    // Raster formats — render SVG onto a canvas then export
    const svgString = await this.getSVG();
    const { width = 300, height = 300 } = this.options;

    if (isBrowser) {
      const canvas = await svgToCanvas(svgString, width, height);
      const mime = `image/${extension}` as const;
      return new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('toBlob failed'))),
          mime,
          1.0,
        );
      });
    }

    // Node.js — use node-canvas to rasterise
    try {
      const nodeCanvas = await import('canvas');
      const c = nodeCanvas.createCanvas(width, height);
      const ctx = c.getContext('2d');
      const img = new nodeCanvas.Image();
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = rej;
        img.src = `data:image/svg+xml;base64,${Buffer.from(svgString).toString('base64')}`;
      });
      ctx.drawImage(img, 0, 0, width, height);
      const mime = `image/${extension}` as const;
      return c.toBuffer(mime) as Buffer;
    } catch {
      throw new Error(
        `Node raster export requires the optional "canvas" package: npm install canvas`,
      );
    }
  }

  // ── append ───────────────────────────────────────────────────────────────

  /**
   * Renders the QR code and appends it to the given DOM container.
   * Inserts an <svg> element by default.
   */
  async append(container: HTMLElement): Promise<void> {
    if (!isBrowser) throw new Error('append() requires a browser environment');
    const svgString = await this.getSVG();
    container.innerHTML = svgString;
    const svgEl = container.querySelector('svg');
    if (svgEl) {
      svgEl.style.maxWidth = '100%';
      svgEl.style.height = 'auto';
    }
  }

  // ── download ─────────────────────────────────────────────────────────────

  /**
   * Downloads the QR code as a file.
   * Mirrors qr-code-styling's download({ name, extension }) signature.
   */
  async download(downloadOptions?: DownloadOptions): Promise<void> {
    if (!isBrowser) throw new Error('download() requires a browser environment');

    const ext = downloadOptions?.extension ?? 'svg';
    const name = downloadOptions?.name ?? 'qr';

    const blob = await this.getRawData(ext);
    const url = URL.createObjectURL(blob as Blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ── update ───────────────────────────────────────────────────────────────

  /**
   * Merges new options and invalidates the cached matrix.
   * Mirrors qr-code-styling's update(options) signature.
   */
  update(options: Partial<QRCodeOptions>): void {
    this.options = { ...this.options, ...options };
    this.matrixPromise = null;
  }

  /**
   * Merges new extension options (borders/decorations).
   */
  updateExtension(options: Partial<ExtensionOptions>): void {
    this.extensionOptions = { ...this.extensionOptions, ...options };
    this.matrixPromise = null;
  }

  // ── applyExtension / deleteExtension ─────────────────────────────────────

  /**
   * Register a function that receives the SVG DOM element after rendering,
   * allowing arbitrary SVG mutations (add elements, set attributes, etc.).
   * Mirrors qr-code-styling's applyExtension(fn) signature.
   *
   * @example
   * qr.applyExtension((svg, options) => {
   *   const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
   *   rect.setAttribute('fill', 'none');
   *   rect.setAttribute('stroke', 'red');
   *   rect.setAttribute('stroke-width', '4');
   *   rect.setAttribute('x', '2'); rect.setAttribute('y', '2');
   *   rect.setAttribute('width', String(options.width! - 4));
   *   rect.setAttribute('height', String(options.height! - 4));
   *   svg.appendChild(rect);
   * });
   */
  applyExtension(fn: ExtensionFn): void {
    this.extensionFn = fn;
  }

  /**
   * Removes any registered extension function.
   */
  deleteExtension(): void {
    this.extensionFn = undefined;
  }
}

// ── svgToCanvas helper ───────────────────────────────────────────────────────

/**
 * Renders an SVG string onto an HTMLCanvasElement.
 * Useful when you need a canvas from the generated SVG.
 *
 * @example
 * import { QRCode, svgToCanvas } from 'qrcode-gen';
 * const qr = new QRCode({ data: 'https://example.com' });
 * const svg = await qr.getSVG();
 * const canvas = await svgToCanvas(svg, 300, 300);
 * document.body.appendChild(canvas);
 */
export async function svgToCanvas(
  svgString: string,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load SVG image for canvas conversion'));
    };
    img.src = url;
  });
}
