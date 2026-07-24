import { QRCode } from 'qrcode-gen';
import fs from 'fs';

async function main() {
  const qr = new QRCode({
    data: 'Hello from qrcode-gen!',
    width: 400,
    height: 400,
    margin: 20,
  });

  const svg = await qr.getSVG();
  fs.writeFileSync('hello.svg', svg);
  console.log('Created hello.svg');
}

main();
