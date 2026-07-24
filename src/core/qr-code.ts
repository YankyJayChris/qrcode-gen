import type { QRCodeOptions, ExtensionOptions, OutputType } from '../types';
import { generateQRMatrix } from '../utils/qr-matrix';
import { SVGRenderer } from '../renderers/svg-renderer';
import { CanvasRenderer } from '../renderers/canvas-renderer';

const isBrowser = typeof document !== 'undefined' && typeof document.createElement !== 'undefined';

export class QRCode {
  private options: QRCodeOptions;
  private extensionOptions?: ExtensionOptions;
  private matrixPromise: Promise<boolean[][]> | null = null;

  constructor(options: QRCodeOptions, extensionOptions?: ExtensionOptions) {
    this.options = { ...options };
    this.extensionOptions = extensionOptions ? { ...extensionOptions } : undefined;
  }

  private getMatrix(): Promise<boolean[][]> {
    if (!this.matrixPromise) {
      const ecLevel = this.options.qrOptions?.errorCorrectionLevel || 'M';
      this.matrixPromise = generateQRMatrix(this.options.data, ecLevel);
    }
    return this.matrixPromise;
  }

  async getRawData(type?: OutputType): Promise<string | HTMLCanvasElement | Blob | Buffer> {
    const outputType = type || this.options.type || 'svg';
    const matrix = await this.getMatrix();

    if (outputType === 'svg' || outputType === 'string') {
      const renderer = new SVGRenderer();
      return renderer.render(matrix, this.options, this.extensionOptions);
    }

    if (outputType === 'canvas') {
      const renderer = new CanvasRenderer();
      return renderer.render(matrix, this.options, this.extensionOptions);
    }

    if (outputType === 'png' || outputType === 'jpeg' || outputType === 'webp' || outputType === 'blob') {
      const canvasRenderer = new CanvasRenderer();
      const canvas = await canvasRenderer.render(matrix, this.options, this.extensionOptions);

      if (isBrowser) {
        return new Promise((resolve, reject) => {
          canvas.toBlob(
            (blob: Blob | null) => {
              if (blob) resolve(blob);
              else reject(new Error('Failed to create blob'));
            },
            `image/${outputType === 'blob' ? 'png' : outputType}`,
            1.0
          );
        });
      }

      const mime = outputType === 'blob' ? 'png' : outputType;
      return canvas.toBuffer(`image/${mime}`) as Buffer;
    }

    throw new Error(`Unsupported output type: ${outputType}`);
  }

  async getSVG(): Promise<string> {
    return this.getRawData('svg') as Promise<string>;
  }

  async getCanvas(): Promise<HTMLCanvasElement | any> {
    return this.getRawData('canvas');
  }

  async getBlob(): Promise<Blob | Buffer> {
    return this.getRawData('blob') as Promise<Blob | Buffer>;
  }

  async download(fileName?: string): Promise<void> {
    if (!isBrowser) throw new Error('Download requires a browser environment');
    const type = this.options.type || 'png';
    const canvas = await this.getCanvas();
    const link = document.createElement('a');
    link.download = fileName || `qr-code.${type === 'svg' ? 'svg' : type}`;
    link.href = canvas.toDataURL(`image/${type === 'svg' ? 'png' : type}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async append(container: HTMLElement): Promise<void> {
    if (!isBrowser) throw new Error('append requires a browser environment');
    const type = this.options.type || 'svg';
    if (type === 'svg') {
      container.innerHTML = await this.getSVG();
    } else {
      container.appendChild(await this.getCanvas());
    }
  }

  update(options: Partial<QRCodeOptions>): void {
    this.options = { ...this.options, ...options };
    this.matrixPromise = null;
  }

  updateExtension(options: Partial<ExtensionOptions>): void {
    this.extensionOptions = { ...this.extensionOptions, ...options };
    this.matrixPromise = null;
  }
}
