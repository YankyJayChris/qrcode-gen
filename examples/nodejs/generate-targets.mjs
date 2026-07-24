import { QRCode } from 'qrcode-gen';
import fs from 'fs';

async function main() {
  // ── QR 1: Gold/black style ──
  const qr1 = new QRCode(
    {
      shape: 'circle',
      type: 'svg',
      width: 500,
      height: 500,
      margin: 70,
      data: 'test',
      image: 'https://qr-code-styling.com/b9eac011a0558695563d6081a8395ccb.png',
      dotsOptions: {
        type: 'dots',
        color: '#000000',
      },
      backgroundOptions: {
        round: 1,
        color: '#D5B882',
      },
      cornersSquareOptions: {
        type: 'rounded',
      },
      cornersDotOptions: {
        type: 'rounded',
      },
      imageOptions: {
        crossOrigin: 'anonymous',
        margin: 20,
      },
    },
    {
      round: 1,
      thickness: 60,
      color: '#000000',
      decorations: {
        top: {
          type: 'text',
          value: "SEE WHY IT'S SUPER",
          style: 'font: 30px sans-serif; fill: #D5B882;',
        },
        bottom: {
          type: 'text',
          value: 'SCAN ME',
          style: 'font: 30px sans-serif; fill: #D5B882;',
        },
      },
      borderInner: {
        color: '#000000',
        thickness: 10,
      },
      borderOuter: {
        color: '#000000',
        thickness: 10,
      },
    }
  );

  const svg1 = await qr1.getSVG();
  fs.writeFileSync('genrated/qr-border-plugin-1.svg', svg1);
  console.log('Created qr-border-plugin-1.svg  (' + svg1.length + ' bytes)');

  // ── QR 2: Dark blue / gradient style ──
  const qr2 = new QRCode(
    {
      shape: 'circle',
      type: 'svg',
      width: 500,
      height: 500,
      margin: 70,
      data: 'test',
      image: 'https://qr-code-styling.com/b9eac011a0558695563d6081a8395ccb.png',
      dotsOptions: {
        type: 'dots',
        gradient: {
          type: 'linear',
          rotation: 0,
          colorStops: [
            { offset: 0, color: '#89bcef' },
            { offset: 100, color: '#4870f9' },
          ],
        },
      },
      backgroundOptions: {
        round: 1,
        color: '#151736',
      },
      cornersSquareOptions: {
        type: 'rounded',
      },
      cornersDotOptions: {
        type: 'rounded',
      },
      imageOptions: {
        crossOrigin: 'anonymous',
        margin: 20,
      },
    },
    {
      round: 1,
      thickness: 60,
      // no color → thick border is invisible (acts as spacing)
      decorations: {
        top: {
          type: 'text',
          value: 'TURN YOUR CODE',
          style: 'font: 28px sans-serif; fill: #6895f4;',
        },
        bottom: {
          type: 'text',
          value: 'INTO REVENUE',
          style: 'font: 28px sans-serif; fill: #6895f4;',
        },
      },
      borderInner: {
        color: '#6895f4',
        thickness: 6,
      },
    }
  );

  const svg2 = await qr2.getSVG();
  fs.writeFileSync('genrated/qr-border-plugin-2.svg', svg2);
  console.log('Created qr-border-plugin-2.svg  (' + svg2.length + ' bytes)');
}

main().catch(console.error);
