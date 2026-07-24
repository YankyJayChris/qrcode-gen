declare module 'canvas' {
  export function createCanvas(width: number, height: number, type?: 'pdf' | 'svg'): any;
  export class Image {
    src: string;
    onload: (() => void) | null;
    onerror: (() => void) | null;
    complete: boolean;
    width: number;
    height: number;
    crossOrigin?: string;
    naturalWidth: number;
    naturalHeight: number;
  }
  export class Canvas {
    width: number;
    height: number;
    getContext(contextId: '2d', contextAttributes?: any): CanvasRenderingContext2D;
    toBuffer(mimeType?: string): Buffer;
    toDataURL(mimeType?: string): string;
  }
}
