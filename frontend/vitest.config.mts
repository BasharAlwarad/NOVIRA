import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Unit tests for pure logic in src/lib (verdict, eligibility, prices).
// No browser environment or React plugin needed yet — add jsdom and
// @vitejs/plugin-react (see Next's own testing/vitest guide) once a
// component test exists.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
