export { QRCode } from './core/qr-code';
export { SVGRenderer } from './renderers/svg-renderer';
export { CanvasRenderer } from './renderers/canvas-renderer';
export { generateQRMatrix } from './utils/qr-matrix';
export {
  drawDot,
  drawCornerSquare,
  drawCornerDot,
  getDotSVG,
  getCornerSquareSVG,
  getCornerDotSVG,
} from './shapes';

export type {
  QRCodeOptions,
  ExtensionOptions,
  DotsOptions,
  BackgroundOptions,
  CornersSquareOptions,
  CornersDotOptions,
  ImageOptions,
  BorderOptions,
  DecorationElement,
  GradientOptions,
  DotType,
  CornerSquareType,
  CornerDotType,
  OutputType,
  QRShape,
  DecorationType,
  QRMatrixCell,
  FinderPatternPosition,
  RenderContext,
  IRenderer,
} from './types';

/**
 * Convenience function to create a QR code
 */
export function createQRCode(options: import('./types').QRCodeOptions, extensionOptions?: import('./types').ExtensionOptions): import('./core/qr-code').QRCode {
  return new (require('./core/qr-code').QRCode)(options, extensionOptions);
}
