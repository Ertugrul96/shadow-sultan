import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Ad networks take one self-contained HTML file, so everything is inlined.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'es2020', assetsInlineLimit: 10_000_000, chunkSizeWarningLimit: 5000 },
  test: { include: ['tests/**/*.test.ts'] },
});
