import { QRCode } from 'qrcode-gen';
import fs from 'fs';

async function main() {
  // SVG works everywhere — no extra deps needed
  console.log('--- SVG output (works everywhere) ---');
  const qrSvg = new QRCode({
    data: 'Node.js SVG demo',
    width: 300,
    height: 300,
    margin: 10,
    dotsOptions: { type: 'rounded', color: '#c0392b' },
    backgroundOptions: { color: '#f5f5f5' },
  });
  fs.writeFileSync('genrated/canvas-demo.svg', await qrSvg.getSVG());
  console.log('Created canvas-demo.svg');

  // Canvas/PNG output in Node.js — requires 'canvas' package
  // Install it with: npm install canvas
  console.log('\n--- Canvas/PNG output (requires "canvas" package) ---');
  try {
    const qrPng = new QRCode({
      data: 'Node.js PNG demo',
      width: 400,
      height: 400,
      margin: 20,
      type: 'png',
      dotsOptions: { type: 'dots', color: '#2980b9' },
      backgroundOptions: { color: '#ecf0f1' },
      cornersSquareOptions: { type: 'rounded', color: '#2c3e50' },
    });

    // PNG via getRawData
    const pngBuffer = await qrPng.getRawData('png');
    fs.writeFileSync('genrated/canvas-demo.png', pngBuffer);
    console.log('Created canvas-demo.png');

    // Blob via getBlob
    const blob = await qrPng.getBlob();
    fs.writeFileSync('genrated/canvas-demo-blob.png', Buffer.from(blob));
    console.log('Created canvas-demo-blob.png');

    // Canvas element (node-canvas Canvas)
    const canvas = await qrPng.getCanvas();
    console.log(`Canvas size: ${canvas.width}x${canvas.height}`);
    console.log('Canvas rendering works in Node.js via the "canvas" package');

    // JPEG output
    const jpegBuffer = await qrPng.getRawData('jpeg');
    fs.writeFileSync('genrated/canvas-demo.jpeg', jpegBuffer);
    console.log('Created canvas-demo.jpeg');

  } catch (err) {
    console.log('Canvas rendering requires the "canvas" package.');
    console.log('Install it: npm install canvas');
    console.log('Error:', err.message);
  }
}

main();
