import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  target: 'es2020',
  platform: 'browser',   // treat as browser target so qrcode's browser field is used
  external: ['canvas', 'https', 'http'],  // Node optional deps stay external
  noExternal: ['qrcode'], // bundle qrcode into the output
  esbuildOptions(options) {
    // qrcode uses process/Buffer — provide minimal shims
    options.define = {
      ...options.define,
      'process.env.NODE_ENV': '"production"',
    };
  },
});
