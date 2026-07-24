import type { QRCodeOptions, ExtensionOptions, OutputType } from '../types';
import { generateQRMatrix } from '../utils/qr-matrix';
import { SVGRenderer } from '../renderers/svg-renderer';
import { CanvasRenderer } from '../renderers/canvas-renderer';

export class QRCode {
  private options: QRCodeOptions;
  private extensionOptions?: ExtensionOptions;
  private matrix: boolean[][] | null = null;

  constructor(options: QRCodeOptions, extensionOptions?: ExtensionOptions) {
    this.options = { ...options };
    this.extensionOptions = extensionOptions ? { ...extensionOptions } : undefined;
  }

  private getMatrix(): boolean[][] {
    if (!this.matrix) {
      const ecLevel = this.options.qrOptions?.errorCorrectionLevel || 'M';
      this.matrix = generateQRMatrix(this.options.data, ecLevel);
    }
    return this.matrix;
  }

  /**
   * Generate QR code and return as specified type
   */
  async getRawData(type?: OutputType): Promise<string | HTMLCanvasElement | Blob> {
    const outputType = type || this.options.type || 'svg';
    const matrix = this.getMatrix();

    if (outputType === 'svg' || outputType === 'string') {
      const renderer = new SVGRenderer();
      return renderer.render(matrix, this.options, this.extensionOptions);
    }

    if (outputType === 'canvas') {
      if (typeof document === 'undefined') {
        throw new Error('Canvas rendering requires a browser environment');
      }
      const renderer = new CanvasRenderer();
      return renderer.render(matrix, this.options, this.extensionOptions);
    }

    if (outputType === 'png' || outputType === 'jpeg' || outputType === 'webp' || outputType === 'blob') {
      if (typeof document === 'undefined') {
        throw new Error('Image rendering requires a browser environment');
      }
      const canvasRenderer = new CanvasRenderer();
      const canvas = await canvasRenderer.render(matrix, this.options, this.extensionOptions);

      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Failed to create blob'));
          },
          `image/${outputType === 'blob' ? 'png' : outputType}`,
          1.0
        );
      });
    }

    throw new Error(`Unsupported output type: ${outputType}`);
  }

  /**
   * Get SVG string
   */
  async getSVG(): Promise<string> {
    const result = await this.getRawData('svg');
    return result as string;
  }

  /**
   * Get Canvas element (browser only)
   */
  async getCanvas(): Promise<HTMLCanvasElement> {
    const result = await this.getRawData('canvas');
    return result as HTMLCanvasElement;
  }

  /**
   * Get Blob (browser only)
   */
  async getBlob(): Promise<Blob> {
    const result = await this.getRawData('blob');
    return result as Blob;
  }

  /**
   * Download the QR code as an image (browser only)
   */
  async download(fileName?: string): Promise<void> {
    if (typeof document === 'undefined') {
      throw new Error('Download requires a browser environment');
    }

    const type = this.options.type || 'png';
    const canvas = await this.getCanvas();
    const link = document.createElement('a');
    link.download = fileName || `qr-code.${type === 'svg' ? 'svg' : type}`;
    link.href = canvas.toDataURL(`image/${type === 'svg' ? 'png' : type}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Append to a DOM element (browser only)
   */
  async append(container: HTMLElement): Promise<void> {
    if (typeof document === 'undefined') {
      throw new Error('append requires a browser environment');
    }

    const type = this.options.type || 'svg';

    if (type === 'svg') {
      const svgString = await this.getSVG();
      container.innerHTML = svgString;
    } else {
      const canvas = await this.getCanvas();
      container.appendChild(canvas);
    }
  }

  /**
   * Update options
   */
  update(options: Partial<QRCodeOptions>): void {
    this.options = { ...this.options, ...options };
    this.matrix = null; // Force regeneration
  }

  /**
   * Update extension options
   */
  updateExtension(options: Partial<ExtensionOptions>): void {
    this.extensionOptions = { ...this.extensionOptions, ...options };
    this.matrix = null;
  }
}
