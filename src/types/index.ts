/**
 * Dot shape types for QR code modules
 */
export type DotType = 'square' | 'dots' | 'rounded' | 'classy' | 'classy-rounded' | 'extra-rounded';

/**
 * Corner square shape types
 */
export type CornerSquareType = 'square' | 'dot' | 'rounded' | 'extra-rounded';

/**
 * Corner dot shape types
 */
export type CornerDotType = 'square' | 'dot' | 'rounded';

/**
 * Output format types
 */
export type OutputType = 'svg' | 'canvas' | 'png' | 'jpeg' | 'webp' | 'blob' | 'string';

/**
 * Overall QR code shape
 */
export type QRShape = 'square' | 'circle' | 'rounded';

/**
 * Decoration element type
 */
export type DecorationType = 'text' | 'image';

/**
 * Options for individual dots in the QR code
 */
export interface DotsOptions {
  type?: DotType;
  color?: string;
  gradient?: GradientOptions;
  scale?: number; // 0.1–1.0, controls dot size relative to module cell (default 0.85)
}

/**
 * Gradient configuration
 */
export interface GradientOptions {
  type?: 'linear' | 'radial';
  rotation?: number;
  colorStops: Array<{ offset: number; color: string }>;
}

/**
 * Background options for the QR code
 */
export interface BackgroundOptions {
  color?: string;
  gradient?: GradientOptions;
  round?: number; // 0 to 1, corner rounding ratio
}

/**
 * Corner square (finder pattern outer) options
 */
export interface CornersSquareOptions {
  type?: CornerSquareType;
  color?: string;
  gradient?: GradientOptions;
}

/**
 * Corner dot (finder pattern inner) options
 */
export interface CornersDotOptions {
  type?: CornerDotType;
  color?: string;
  gradient?: GradientOptions;
}

/**
 * Image overlay options
 */
export interface ImageOptions {
  crossOrigin?: string;
  margin?: number;
  imageSize?: number; // 0 to 1, ratio of QR code size
  hideBackgroundDots?: boolean;
}

/**
 * Border configuration
 */
export interface BorderOptions {
  color?: string;
  thickness?: number;
  round?: number;
  gradient?: GradientOptions;
  dasharray?: string;
}

/**
 * Decoration element (text or image for top/bottom of QR)
 */
export interface DecorationElement {
  type: DecorationType;
  value: string;
  style?: string; // CSS/SVG style string for text
}

/**
 * Extension options for borders and decorations
 */
export interface ExtensionOptions {
  round?: number; // 0 to 1
  thickness?: number;
  color?: string;
  gradient?: GradientOptions;
  dasharray?: string;
  decorations?: {
    top?: DecorationElement;
    bottom?: DecorationElement;
    left?: DecorationElement;
    right?: DecorationElement;
  };
  borderInner?: BorderOptions;
  borderOuter?: BorderOptions;
}

/**
 * Main QR Code options
 */
export interface QRCodeOptions {
  shape?: QRShape;
  type?: OutputType;
  width?: number;
  height?: number;
  margin?: number;
  data: string;
  image?: string;
  dotsOptions?: DotsOptions;
  backgroundOptions?: BackgroundOptions;
  cornersSquareOptions?: CornersSquareOptions;
  cornersDotOptions?: CornersDotOptions;
  imageOptions?: ImageOptions;
  extensionOptions?: ExtensionOptions;
  qrOptions?: {
    typeNumber?: number;
    mode?: 'Numeric' | 'Alphanumeric' | 'Byte' | 'Kanji';
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  };
}

/**
 * Internal QR matrix cell
 */
export interface QRMatrixCell {
  x: number;
  y: number;
  isDark: boolean;
}

/**
 * Position of a finder pattern
 */
export interface FinderPatternPosition {
  x: number;
  y: number;
}

/**
 * Render context for drawing
 */
export interface RenderContext {
  width: number;
  height: number;
  margin: number;
  moduleSize: number;
  moduleCount: number;
  qrSize: number;
  centerX: number;
  centerY: number;
}

/**
 * Base renderer interface
 * Returns string for SVG, HTMLCanvasElement (browser) or Canvas (node-canvas) for canvas,
 * Blob (browser) or Buffer (Node.js) for image formats
 */
export interface IRenderer {
  render(matrix: boolean[][], options: QRCodeOptions, extensionOptions?: ExtensionOptions): Promise<string | HTMLCanvasElement | Blob | Buffer>;
}
