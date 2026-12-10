import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Unit tests for pure logic in src/lib (*.test.ts, Node) and component
// tests (*.test.tsx). Component tests opt into a browser-like DOM with a
// `// @vitest-environment jsdom` line at the top, following Next's
// testing/vitest guide (node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md).
// The `@` alias is set here, so vite-tsconfig-paths isn't needed.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    setupFiles: ['./vitest.setup.ts'],
  },
});
