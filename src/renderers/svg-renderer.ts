import type { QRCodeOptions, ExtensionOptions, IRenderer } from '../types';
import { generateQRMatrix } from '../utils/qr-matrix';
import { getDotSVG, getCornerSquareSVG, getCornerDotSVG } from '../shapes';

export class SVGRenderer implements IRenderer {
  async render(matrix: boolean[][], options: QRCodeOptions, extensionOptions?: ExtensionOptions): Promise<string> {
    const {
      width = 300,
      height = 300,
      margin = 0,
      shape = 'square',
      dotsOptions = {},
      backgroundOptions = {},
      cornersSquareOptions = {},
      cornersDotOptions = {},
      image,
      imageOptions = {},
    } = options;

    const ext = extensionOptions;
    const extThickness = ext?.thickness || 0;
    const extMargin = extThickness > 0 ? extThickness + (ext?.borderOuter?.thickness || 0) + (ext?.borderInner?.thickness || 0) : 0;

    const totalMargin = margin + extMargin;
    const qrSize = Math.min(width, height) - totalMargin * 2;
    const moduleCount = matrix.length;
    const moduleSize = qrSize / moduleCount;

    const centerX = width / 2;
    const centerY = height / 2;
    const qrX = centerX - qrSize / 2;
    const qrY = centerY - qrSize / 2;

    let svg = `<?xml version="1.0" encoding="UTF-8"?>`;
    svg += `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

    // Background
    const bgColor = backgroundOptions.color || '#ffffff';
    const bgRound = backgroundOptions.round || 0;

    if (shape === 'circle') {
      const radius = Math.min(width, height) / 2;
      svg += `<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${bgColor}"/>`;
    } else if (shape === 'rounded' && bgRound > 0) {
      const r = Math.min(width, height) * bgRound / 2;
      svg += `<rect x="0" y="0" width="${width}" height="${height}" rx="${r}" fill="${bgColor}"/>`;
    } else {
      svg += `<rect x="0" y="0" width="${width}" height="${height}" fill="${bgColor}"/>`;
    }

    // Extension background (border area)
    if (ext && extThickness > 0) {
      const extColor = ext.color || '#000000';
      const extRound = ext.round || 0;
      const innerThickness = ext.borderInner?.thickness || 0;
      const outerThickness = ext.borderOuter?.thickness || 0;
      const innerColor = ext.borderInner?.color || extColor;
      const outerColor = ext.borderOuter?.color || extColor;

      const qrAreaSize = qrSize + extThickness * 2;
      const extX = centerX - qrAreaSize / 2;
      const extY = centerY - qrAreaSize / 2;

      if (shape === 'circle') {
        const extRadius = qrAreaSize / 2 + outerThickness;
        svg += `<circle cx="${centerX}" cy="${centerY}" r="${extRadius}" fill="${outerColor}"/>`;
        svg += `<circle cx="${centerX}" cy="${centerY}" r="${extRadius - outerThickness}" fill="${extColor}"/>`;
        svg += `<circle cx="${centerX}" cy="${centerY}" r="${qrAreaSize / 2}" fill="${innerColor}"/>`;
        svg += `<circle cx="${centerX}" cy="${centerY}" r="${qrAreaSize / 2 - innerThickness}" fill="${bgColor}"/>`;
      } else {
        const r = shape === 'rounded' ? (qrAreaSize * extRound / 2) : 0;
        if (outerThickness > 0) {
          svg += `<rect x="${extX - outerThickness}" y="${extY - outerThickness}" width="${qrAreaSize + outerThickness * 2}" height="${qrAreaSize + outerThickness * 2}" rx="${r + outerThickness}" fill="${outerColor}"/>`;
        }
        svg += `<rect x="${extX}" y="${extY}" width="${qrAreaSize}" height="${qrAreaSize}" rx="${r}" fill="${extColor}"/>`;
        if (innerThickness > 0) {
          svg += `<rect x="${extX + extThickness - innerThickness}" y="${extY + extThickness - innerThickness}" width="${qrSize + innerThickness * 2}" height="${qrSize + innerThickness * 2}" rx="${Math.max(0, r - (extThickness - innerThickness))}" fill="${innerColor}"/>`;
        }
        svg += `<rect x="${extX + extThickness}" y="${extY + extThickness}" width="${qrSize}" height="${qrSize}" rx="${Math.max(0, r - extThickness)}" fill="${bgColor}"/>`;
      }
    }

    // Clip path for circle shape
    if (shape === 'circle') {
      svg += `<defs><clipPath id="qr-clip"><circle cx="${centerX}" cy="${centerY}" r="${qrSize / 2}"/></clipPath></defs>`;
      svg += `<g clip-path="url(#qr-clip)">`;
    }

    // Draw QR modules
    const dotType = dotsOptions.type || 'square';
    const dotColor = dotsOptions.color || '#000000';
    const cornerSquareType = cornersSquareOptions.type || 'square';
    const cornerSquareColor = cornersSquareOptions.color || dotColor;
    const cornerDotType = cornersDotOptions.type || 'square';
    const cornerDotColor = cornersDotOptions.color || dotColor;

    // Finder pattern positions
    const finderPositions = [
      { x: 0, y: 0 },
      { x: moduleCount - 7, y: 0 },
      { x: 0, y: moduleCount - 7 },
    ];

    let qrContent = '';

    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (!matrix[row][col]) continue;

        const x = qrX + col * moduleSize;
        const y = qrY + row * moduleSize;

        // Check if this is part of a finder pattern
        let isFinder = false;
        let isCornerSquare = false;
        let isCornerDot = false;

        for (const fp of finderPositions) {
          const fx = fp.x;
          const fy = fp.y;

          // Outer square (7x7)
          if (col >= fx && col < fx + 7 && row >= fy && row < fy + 7) {
            isFinder = true;
            // Corner square (outer border)
            if (col === fx || col === fx + 6 || row === fy || row === fy + 6) {
              isCornerSquare = true;
            }
            // Corner dot (inner 3x3)
            if (col >= fx + 2 && col < fx + 5 && row >= fy + 2 && row < fy + 5) {
              isCornerDot = true;
              isCornerSquare = false;
            }
            // Separator (white ring) - skip
            if ((col === fx + 1 || col === fx + 5 || row === fy + 1 || row === fy + 5) &&
                !(col >= fx + 2 && col < fx + 5 && row >= fy + 2 && row < fy + 5)) {
              isFinder = false;
              isCornerSquare = false;
            }
          }
        }

        if (isCornerSquare) {
          // Draw as part of corner square (handled separately)
        } else if (isCornerDot) {
          // Draw as part of corner dot (handled separately)
        } else if (isFinder) {
          // Skip, handled by corner square/dot
        } else {
          qrContent += getDotSVG(x, y, moduleSize, dotType, dotColor);
        }
      }
    }

    // Draw finder patterns
    for (const fp of finderPositions) {
      const x = qrX + fp.x * moduleSize;
      const y = qrY + fp.y * moduleSize;
      const finderSize = moduleSize * 7;

      // Outer square
      qrContent += getCornerSquareSVG(x, y, finderSize, cornerSquareType, cornerSquareColor);

      // Inner dot (3x3)
      const innerSize = moduleSize * 3;
      const innerX = x + moduleSize * 2;
      const innerY = y + moduleSize * 2;
      qrContent += getCornerDotSVG(innerX, innerY, innerSize, cornerDotType, cornerDotColor);
    }

    svg += qrContent;

    if (shape === 'circle') {
      svg += `</g>`;
    }

    // Image overlay
    if (image) {
      const imgSize = (imageOptions.imageSize || 0.4) * qrSize;
      const imgX = centerX - imgSize / 2;
      const imgY = centerY - imgSize / 2;
      const imgMargin = imageOptions.margin || 0;

      // White background behind image
      svg += `<rect x="${imgX - imgMargin}" y="${imgY - imgMargin}" width="${imgSize + imgMargin * 2}" height="${imgSize + imgMargin * 2}" fill="${bgColor}" rx="${imgMargin}"/>`;
      svg += `<image href="${image}" x="${imgX}" y="${imgY}" width="${imgSize}" height="${imgSize}" crossorigin="${imageOptions.crossOrigin || 'anonymous'}"/>`;
    }

    // Decorations
    if (ext?.decorations) {
      const { top, bottom, left, right } = ext.decorations;
      const qrAreaSize = qrSize + extThickness * 2;
      const extX = centerX - qrAreaSize / 2;
      const extY = centerY - qrAreaSize / 2;

      if (top) {
        if (top.type === 'text') {
          svg += `<text x="${centerX}" y="${extY + extThickness / 2}" text-anchor="middle" dominant-baseline="middle" ${top.style ? `style="${top.style}"` : ''}>${top.value}</text>`;
        }
      }
      if (bottom) {
        if (bottom.type === 'text') {
          svg += `<text x="${centerX}" y="${extY + qrAreaSize - extThickness / 2}" text-anchor="middle" dominant-baseline="middle" ${bottom.style ? `style="${bottom.style}"` : ''}>${bottom.value}</text>`;
        }
      }
      if (left) {
        if (left.type === 'text') {
          svg += `<text x="${extX + extThickness / 2}" y="${centerY}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90, ${extX + extThickness / 2}, ${centerY})" ${left.style ? `style="${left.style}"` : ''}>${left.value}</text>`;
        }
      }
      if (right) {
        if (right.type === 'text') {
          svg += `<text x="${extX + qrAreaSize - extThickness / 2}" y="${centerY}" text-anchor="middle" dominant-baseline="middle" transform="rotate(90, ${extX + qrAreaSize - extThickness / 2}, ${centerY})" ${right.style ? `style="${right.style}"` : ''}>${right.value}</text>`;
        }
      }
    }

    svg += `</svg>`;
    return svg;
  }
}
