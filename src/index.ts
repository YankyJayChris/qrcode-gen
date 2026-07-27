export { QRCode, svgToCanvas } from './core/qr-code';
export type { ExtensionFn } from './core/qr-code';

export { SVGRenderer } from './renderers/svg-renderer';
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
  DownloadOptions,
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
 * Convenience factory — same as `new QRCode(options, extensionOptions)`
 */
export { QRCode as createQRCode } from './core/qr-code';
