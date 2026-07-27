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
export type OutputType = 'svg' | 'png' | 'jpeg' | 'webp' | 'blob' | 'string';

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
  /** 0.1–1.0 — drawn size relative to module cell. Default 0.85 */
  scale?: number;
  /**
   * Whether to round dot sizes to integer pixels.
   * When false, `shape-rendering="crispEdges"` is applied to the SVG. Default true.
   */
  roundSize?: boolean;
}

/**
 * Gradient configuration.
 * colorStops offset is 0–1 (matching qr-code-styling convention).
 */
export interface GradientOptions {
  type?: 'linear' | 'radial';
  /** Rotation in degrees */
  rotation?: number;
  colorStops: Array<{ offset: number; color: string }>;
}

/**
 * Background options for the QR code
 */
export interface BackgroundOptions {
  color?: string;
  gradient?: GradientOptions;
  /** 0–1 corner rounding ratio */
  round?: number;
}

/**
 * Corner square (finder pattern outer ring) options
 */
export interface CornersSquareOptions {
  type?: CornerSquareType;
  color?: string;
  gradient?: GradientOptions;
}

/**
 * Corner dot (finder pattern inner dot) options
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
  /** Set "anonymous" to allow cross-origin image download */
  crossOrigin?: string;
  /** Margin around the centre image in px */
  margin?: number;
  /** 0–1 fraction of QR area. Default 0.4 */
  imageSize?: number;
  /** Hide QR dots behind the centre image. Default true */
  hideBackgroundDots?: boolean;
  /**
   * Save the embedded image as a base64 data-URI inside the SVG.
   * Increases file size but ensures the image renders everywhere.
   * Default false.
   */
  saveAsBlob?: boolean;
}

/**
 * Border configuration (used by ExtensionOptions)
 */
export interface BorderOptions {
  color?: string;
  thickness?: number;
  round?: number;
  gradient?: GradientOptions;
  dasharray?: string;
}

/**
 * Decoration element (text or image along the border arc)
 */
export interface DecorationElement {
  type: DecorationType;
  value: string;
  /** SVG/CSS style string for text */
  style?: string;
}

/**
 * Extension options — borders, decorations, and curved text.
 * These are passed separately so the core options stay clean.
 */
export interface ExtensionOptions {
  /** 0–1 corner rounding for the main border */
  round?: number;
  /** Main border stroke width in px */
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
 * Main QR Code options — mirrors qr-code-styling's options object
 */
export interface QRCodeOptions {
  /** Overall shape of the QR code. Default 'square' */
  shape?: QRShape;
  /** Default output type when calling getRawData with no argument. Default 'svg' */
  type?: OutputType;
  width?: number;
  height?: number;
  /** Margin around the QR code in px */
  margin?: number;
  /** The data string to encode */
  data: string;
  /** URL or data-URI of an image to embed in the centre */
  image?: string;
  dotsOptions?: DotsOptions;
  backgroundOptions?: BackgroundOptions;
  cornersSquareOptions?: CornersSquareOptions;
  cornersDotOptions?: CornersDotOptions;
  imageOptions?: ImageOptions;
  /** Extension options — pass here or as second constructor argument */
  extensionOptions?: ExtensionOptions;
  qrOptions?: {
    typeNumber?: number;
    mode?: 'Numeric' | 'Alphanumeric' | 'Byte' | 'Kanji';
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  };
}

/**
 * Options for the download() method
 */
export interface DownloadOptions {
  /** File name without extension. Default 'qr' */
  name?: string;
  /** File format. Default 'svg' */
  extension?: 'svg' | 'png' | 'jpeg' | 'webp';
}

/**
 * Render context exposed to applyExtension callbacks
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

/** @internal */
export interface QRMatrixCell {
  x: number;
  y: number;
  isDark: boolean;
}

/** @internal */
export interface FinderPatternPosition {
  x: number;
  y: number;
}

/** @internal */
export interface IRenderer {
  render(
    matrix: boolean[][],
    options: QRCodeOptions,
    extensionOptions?: ExtensionOptions,
  ): Promise<string>;
}
