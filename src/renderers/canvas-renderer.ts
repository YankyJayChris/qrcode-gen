import type { QRCodeOptions, ExtensionOptions, IRenderer } from '../types';
import { drawDot, drawCornerSquare, drawCornerDot } from '../shapes';

export class CanvasRenderer implements IRenderer {
  async render(matrix: boolean[][], options: QRCodeOptions, extensionOptions?: ExtensionOptions): Promise<HTMLCanvasElement> {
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

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    // Background
    const bgColor = backgroundOptions.color || '#ffffff';
    ctx.fillStyle = bgColor;

    if (shape === 'circle') {
      ctx.beginPath();
      ctx.arc(centerX, centerY, Math.min(width, height) / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'rounded' && (backgroundOptions.round || 0) > 0) {
      const r = Math.min(width, height) * (backgroundOptions.round || 0) / 2;
      roundRect(ctx, 0, 0, width, height, r);
      ctx.fill();
    } else {
      ctx.fillRect(0, 0, width, height);
    }

    // Extension background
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
        if (outerThickness > 0) {
          ctx.beginPath();
          ctx.arc(centerX, centerY, qrAreaSize / 2 + outerThickness, 0, Math.PI * 2);
          ctx.fillStyle = outerColor;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(centerX, centerY, qrAreaSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = extColor;
        ctx.fill();
        if (innerThickness > 0) {
          ctx.beginPath();
          ctx.arc(centerX, centerY, qrAreaSize / 2 - innerThickness, 0, Math.PI * 2);
          ctx.fillStyle = innerColor;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(centerX, centerY, qrSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = bgColor;
        ctx.fill();
      } else {
        const r = shape === 'rounded' ? (qrAreaSize * extRound / 2) : 0;
        if (outerThickness > 0) {
          roundRect(ctx, extX - outerThickness, extY - outerThickness, qrAreaSize + outerThickness * 2, qrAreaSize + outerThickness * 2, r + outerThickness);
          ctx.fillStyle = outerColor;
          ctx.fill();
        }
        roundRect(ctx, extX, extY, qrAreaSize, qrAreaSize, r);
        ctx.fillStyle = extColor;
        ctx.fill();
        if (innerThickness > 0) {
          roundRect(ctx, extX + extThickness - innerThickness, extY + extThickness - innerThickness, qrSize + innerThickness * 2, qrSize + innerThickness * 2, Math.max(0, r - (extThickness - innerThickness)));
          ctx.fillStyle = innerColor;
          ctx.fill();
        }
        roundRect(ctx, extX + extThickness, extY + extThickness, qrSize, qrSize, Math.max(0, r - extThickness));
        ctx.fillStyle = bgColor;
        ctx.fill();
      }
    }

    // Clip for circle shape
    ctx.save();
    if (shape === 'circle') {
      ctx.beginPath();
      ctx.arc(centerX, centerY, qrSize / 2, 0, Math.PI * 2);
      ctx.clip();
    }

    // Draw QR modules
    const dotType = dotsOptions.type || 'square';
    const dotColor = dotsOptions.color || '#000000';
    const cornerSquareType = cornersSquareOptions.type || 'square';
    const cornerSquareColor = cornersSquareOptions.color || dotColor;
    const cornerDotType = cornersDotOptions.type || 'square';
    const cornerDotColor = cornersDotOptions.color || dotColor;

    const finderPositions = [
      { x: 0, y: 0 },
      { x: moduleCount - 7, y: 0 },
      { x: 0, y: moduleCount - 7 },
    ];

    // Draw regular dots first
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (!matrix[row][col]) continue;

        const x = qrX + col * moduleSize;
        const y = qrY + row * moduleSize;

        let isFinder = false;

        for (const fp of finderPositions) {
          const fx = fp.x;
          const fy = fp.y;

          if (col >= fx && col < fx + 7 && row >= fy && row < fy + 7) {
            isFinder = true;
            // Skip separator ring
            if ((col === fx + 1 || col === fx + 5 || row === fy + 1 || row === fy + 5) &&
                !(col >= fx + 2 && col < fx + 5 && row >= fy + 2 && row < fy + 5)) {
              isFinder = false;
            }
          }
        }

        if (!isFinder) {
          drawDot(ctx, x, y, moduleSize, dotType, dotColor);
        }
      }
    }

    // Draw finder patterns
    for (const fp of finderPositions) {
      const x = qrX + fp.x * moduleSize;
      const y = qrY + fp.y * moduleSize;
      const finderSize = moduleSize * 7;

      drawCornerSquare(ctx, x, y, finderSize, cornerSquareType, cornerSquareColor);

      const innerSize = moduleSize * 3;
      const innerX = x + moduleSize * 2;
      const innerY = y + moduleSize * 2;
      drawCornerDot(ctx, innerX, innerY, innerSize, cornerDotType, cornerDotColor);
    }

    ctx.restore();

    // Image overlay
    if (image) {
      const imgSize = (imageOptions.imageSize || 0.4) * qrSize;
      const imgX = centerX - imgSize / 2;
      const imgY = centerY - imgSize / 2;
      const imgMargin = imageOptions.margin || 0;

      ctx.fillStyle = bgColor;
      ctx.fillRect(imgX - imgMargin, imgY - imgMargin, imgSize + imgMargin * 2, imgSize + imgMargin * 2);

      const img = new Image();
      img.crossOrigin = imageOptions.crossOrigin || 'anonymous';
      img.src = image;

      await new Promise<void>((resolve) => {
        if (img.complete) {
          resolve();
        } else {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }
      });

      ctx.drawImage(img, imgX, imgY, imgSize, imgSize);
    }

    // Decorations
    if (ext?.decorations) {
      const { top, bottom, left, right } = ext.decorations;
      const qrAreaSize = qrSize + extThickness * 2;
      const extX = centerX - qrAreaSize / 2;
      const extY = centerY - qrAreaSize / 2;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (top && top.type === 'text') {
        ctx.save();
        if (top.style) applyStyle(ctx, top.style);
        ctx.fillText(top.value, centerX, extY + extThickness / 2);
        ctx.restore();
      }
      if (bottom && bottom.type === 'text') {
        ctx.save();
        if (bottom.style) applyStyle(ctx, bottom.style);
        ctx.fillText(bottom.value, centerX, extY + qrAreaSize - extThickness / 2);
        ctx.restore();
      }
      if (left && left.type === 'text') {
        ctx.save();
        ctx.translate(extX + extThickness / 2, centerY);
        ctx.rotate(-Math.PI / 2);
        if (left.style) applyStyle(ctx, left.style);
        ctx.fillText(left.value, 0, 0);
        ctx.restore();
      }
      if (right && right.type === 'text') {
        ctx.save();
        ctx.translate(extX + qrAreaSize - extThickness / 2, centerY);
        ctx.rotate(Math.PI / 2);
        if (right.style) applyStyle(ctx, right.style);
        ctx.fillText(right.value, 0, 0);
        ctx.restore();
      }
    }

    return canvas;
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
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

function applyStyle(ctx: CanvasRenderingContext2D, style: string): void {
  const parts = style.split(';');
  for (const part of parts) {
    const [key, value] = part.split(':').map(s => s.trim());
    if (key === 'font') ctx.font = value;
    if (key === 'fill') ctx.fillStyle = value;
  }
}
