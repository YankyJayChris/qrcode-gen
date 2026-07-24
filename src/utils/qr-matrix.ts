/**
 * QR Code Matrix Generator
 * Uses the battle-tested `qrcode` library for reliable matrix generation,
 * then returns a plain boolean[][] that our renderers consume.
 */
import QRCodeLib from 'qrcode';

type ECLevel = 'L' | 'M' | 'Q' | 'H';

export async function generateQRMatrix(
  data: string,
  errorCorrectionLevel: string = 'M',
): Promise<boolean[][]> {
  const ecLevel = (errorCorrectionLevel.toUpperCase() as ECLevel) || 'M';

  // qrcode.create returns a QRCode object with a modules array
  const qr = QRCodeLib.create(data, {
    errorCorrectionLevel: ecLevel,
  });

  const size = qr.modules.size;
  const data_ = qr.modules.data; // Uint8ClampedArray, row-major, 0=light 1=dark

  const matrix: boolean[][] = [];
  for (let row = 0; row < size; row++) {
    const rowArr: boolean[] = [];
    for (let col = 0; col < size; col++) {
      rowArr.push(data_[row * size + col] === 1);
    }
    matrix.push(rowArr);
  }

  return matrix;
}
