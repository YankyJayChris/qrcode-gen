# qrcode-gen Examples

## Prerequisites

Build the package first:

```bash
# From the package root (one level up from examples/)
npm install
npm run build
```

---

## Node.js Examples

```bash
cd examples/nodejs
npm install    # links the local qrcode-gen package
```

### Basic SVG generation (no extra deps needed)

```bash
node basic.mjs
# Creates hello.svg
```

### Advanced features (shapes, colors, extensions, decorations)

```bash
node advanced.mjs
# Creates advanced-colored.svg, advanced-extensions.svg,
# advanced-circle.svg, advanced-transparent.svg
```

### Canvas / PNG output in Node.js

Requires the [`canvas`](https://www.npmjs.com/package/canvas) package
(node-canvas — needs Cairo/native build tools):

```bash
npm install canvas
node canvas-demo.mjs
# Creates canvas-demo.svg, canvas-demo.png, canvas-demo-blob.png
```

> **Note**: SVG output works in all environments with zero extra dependencies.
> The `canvas` package is only needed for `getCanvas()`, `getBlob()`, or PNG/JPEG
> output in Node.js. In the browser, those work out of the box.

---

## Browser Example

```bash
# From the package root, first build:
npm run build

# Then serve the examples/browser/ directory with any static server:
npx serve examples/browser
# or: python3 -m http.server -d examples/browser
# or: npx http-server examples/browser
```

Open the URL shown by the server in your browser. The page provides an
interactive demo with controls for data, shape, colors, dot types, and
extensions — showing both SVG and Canvas output live.
