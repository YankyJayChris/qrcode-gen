# Custom QR Code Generator

A fully customizable QR Code generator written in pure TypeScript. Works in both Node.js and Browser environments. No external dependencies.

## Features

- **Pure TypeScript** - No external dependencies
- **Universal** - Works in Node.js and Browser
- **Fully Customizable** - Dots, corners, background, borders, decorations
- **Multiple Shapes** - Square, Circle, Rounded
- **SVG & Canvas** - Output as SVG string or Canvas element
- **Image Support** - Overlay logo/image in center
- **Extension System** - Borders, decorations (text), inner/outer borders
- **Expandable** - Easy to add new shapes and renderers

## Installation

```bash
npm install qrcode-gen
```

## Quick Start

### Browser (SVG)

```typescript
import { QRCode } from 'qrcode-gen';

const qr = new QRCode({
  data: 'https://example.com',
  width: 500,
  height: 500,
  margin: 70,
  type: 'svg',
  shape: 'circle',
  dotsOptions: {
    type: 'dots',
    color: '#000000',
  },
  backgroundOptions: {
    color: '#D5B882',
    round: 1,
  },
  cornersSquareOptions: {
    type: 'rounded',
  },
  cornersDotOptions: {
    type: 'rounded',
  },
  image: 'https://example.com/logo.png',
  imageOptions: {
    crossOrigin: 'anonymous',
    margin: 20,
    imageSize: 0.4,
  },
});

const svgString = await qr.getSVG();
document.getElementById('qr-container')!.innerHTML = svgString;
```

### With Extensions (Borders + Decorations)

```typescript
import { QRCode } from 'qrcode-gen';

const qr = new QRCode(
  {
    data: 'https://example.com',
    width: 500,
    height: 500,
    margin: 70,
    type: 'svg',
    shape: 'circle',
    dotsOptions: { type: 'dots', color: '#000000' },
    backgroundOptions: { color: '#D5B882', round: 1 },
    cornersSquareOptions: { type: 'rounded' },
    cornersDotOptions: { type: 'rounded' },
  },
  {
    round: 1,
    thickness: 60,
    color: '#000000',
    decorations: {
      top: {
        type: 'text',
        value: 'SEE WHY IT\'S SUPER',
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

const svgString = await qr.getSVG();
```

### Node.js (SVG String)

```typescript
import { QRCode } from 'qrcode-gen';
import fs from 'fs';

const qr = new QRCode({
  data: 'Hello World',
  width: 300,
  height: 300,
});

const svg = await qr.getSVG();
fs.writeFileSync('qr-code.svg', svg);
```

### Canvas (Browser Only)

```typescript
const qr = new QRCode({
  data: 'https://example.com',
  width: 500,
  height: 500,
  type: 'canvas',
});

const canvas = await qr.getCanvas();
document.body.appendChild(canvas);
```

## API Reference

### QRCodeOptions

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `data` | `string` | **required** | The data to encode |
| `shape` | `'square' \| 'circle' \| 'rounded'` | `'square'` | Overall QR shape |
| `type` | `'svg' \| 'canvas' \| 'png' \| 'jpeg' \| 'webp' \| 'blob' \| 'string'` | `'svg'` | Output type |
| `width` | `number` | `300` | Canvas/SVG width |
| `height` | `number` | `300` | Canvas/SVG height |
| `margin` | `number` | `0` | Margin around QR code |
| `image` | `string` | - | URL of overlay image |
| `dotsOptions` | `DotsOptions` | - | Dot styling |
| `backgroundOptions` | `BackgroundOptions` | - | Background styling |
| `cornersSquareOptions` | `CornersSquareOptions` | - | Corner square styling |
| `cornersDotOptions` | `CornersDotOptions` | - | Corner dot styling |
| `imageOptions` | `ImageOptions` | - | Image overlay options |
| `qrOptions` | `object` | - | QR encoding options |

### DotsOptions

| Property | Type | Description |
|----------|------|-------------|
| `type` | `'square' \| 'dots' \| 'rounded' \| 'classy' \| 'classy-rounded' \| 'extra-rounded'` | Dot shape |
| `color` | `string` | Dot color |

### ExtensionOptions

| Property | Type | Description |
|----------|------|-------------|
| `round` | `number` | Corner rounding (0-1) |
| `thickness` | `number` | Extension thickness |
| `color` | `string` | Extension color |
| `decorations` | `object` | Text decorations |
| `borderInner` | `BorderOptions` | Inner border |
| `borderOuter` | `BorderOptions` | Outer border |

## Extending

### Add a New Dot Shape

```typescript
// In your project
import { getDotSVG } from 'qrcode-gen';

// Override or extend the shape drawing
```

### Custom Renderer

Implement the `IRenderer` interface:

```typescript
import { IRenderer, QRCodeOptions, ExtensionOptions } from 'qrcode-gen';

class PDFRenderer implements IRenderer {
  async render(matrix: boolean[][], options: QRCodeOptions, extensionOptions?: ExtensionOptions): Promise<string> {
    // Your PDF generation logic
    return pdfContent;
  }
}
```

## License

MIT