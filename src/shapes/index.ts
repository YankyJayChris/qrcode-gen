import type { DotType, CornerSquareType, CornerDotType } from '../types';

/**
 * Draw a single dot module with various styles
 */
export function drawDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  type: DotType,
  color: string | CanvasGradient
): void {
  ctx.fillStyle = color;

  switch (type) {
    case 'square':
      ctx.fillRect(x, y, size, size);
      break;

    case 'dots':
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'rounded':
      ctx.beginPath();
      roundRect(ctx, x, y, size, size, size * 0.2);
      ctx.fill();
      break;

    case 'extra-rounded':
      ctx.beginPath();
      roundRect(ctx, x, y, size, size, size * 0.5);
      ctx.fill();
      break;

    case 'classy':
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, Math.PI, 0);
      ctx.lineTo(x + size, y + size);
      ctx.lineTo(x, y + size);
      ctx.closePath();
      ctx.fill();
      break;

    case 'classy-rounded':
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, Math.PI, 0);
      ctx.quadraticCurveTo(x + size, y + size, x + size / 2, y + size);
      ctx.quadraticCurveTo(x, y + size, x, y + size / 2);
      ctx.closePath();
      ctx.fill();
      break;

    default:
      ctx.fillRect(x, y, size, size);
  }
}

/**
 * Draw a corner square (finder pattern outer)
 */
export function drawCornerSquare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  type: CornerSquareType,
  color: string
): void {
  ctx.fillStyle = color;

  switch (type) {
    case 'square':
      ctx.fillRect(x, y, size, size);
      break;

    case 'dot':
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'rounded':
      ctx.beginPath();
      roundRect(ctx, x, y, size, size, size * 0.2);
      ctx.fill();
      break;

    case 'extra-rounded':
      ctx.beginPath();
      roundRect(ctx, x, y, size, size, size * 0.5);
      ctx.fill();
      break;

    default:
      ctx.fillRect(x, y, size, size);
  }
}

/**
 * Draw a corner dot (finder pattern inner)
 */
export function drawCornerDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  type: CornerDotType,
  color: string
): void {
  ctx.fillStyle = color;

  switch (type) {
    case 'square':
      ctx.fillRect(x, y, size, size);
      break;

    case 'dot':
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'rounded':
      ctx.beginPath();
      roundRect(ctx, x, y, size, size, size * 0.2);
      ctx.fill();
      break;

    default:
      ctx.fillRect(x, y, size, size);
  }
}

/**
 * Helper to draw rounded rectangle
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  r = Math.min(r, w / 2, h / 2);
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

/**
 * SVG shape generators
 */
export function getDotSVG(x: number, y: number, size: number, type: DotType, color: string): string {
  switch (type) {
    case 'square':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}"/>`;
    case 'dots':
      return `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}" fill="${color}"/>`;
    case 'rounded':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.2}" fill="${color}"/>`;
    case 'extra-rounded':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.5}" fill="${color}"/>`;
    case 'classy':
      return `<path d="M ${x} ${y + size} L ${x} ${y + size / 2} A ${size / 2} ${size / 2} 0 0 1 ${x + size} ${y + size / 2} L ${x + size} ${y + size} Z" fill="${color}"/>`;
    case 'classy-rounded':
      return `<path d="M ${x} ${y + size} L ${x} ${y + size / 2} A ${size / 2} ${size / 2} 0 0 1 ${x + size} ${y + size / 2} L ${x + size} ${y + size} Q ${x + size / 2} ${y + size} ${x} ${y + size} Z" fill="${color}"/>`;
    default:
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}"/>`;
  }
}

export function getCornerSquareSVG(x: number, y: number, size: number, type: CornerSquareType, color: string): string {
  switch (type) {
    case 'square':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}"/>`;
    case 'dot':
      return `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}" fill="${color}"/>`;
    case 'rounded':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.2}" fill="${color}"/>`;
    case 'extra-rounded':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.5}" fill="${color}"/>`;
    default:
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}"/>`;
  }
}

export function getCornerDotSVG(x: number, y: number, size: number, type: CornerDotType, color: string): string {
  switch (type) {
    case 'square':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}"/>`;
    case 'dot':
      return `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}" fill="${color}"/>`;
    case 'rounded':
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * 0.2}" fill="${color}"/>`;
    default:
      return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}"/>`;
  }
}
