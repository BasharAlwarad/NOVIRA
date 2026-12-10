import { afterEach } from 'vitest';

// React Testing Library unmounts rendered components after each test only
// when the test runner exposes a global afterEach; Vitest globals are off,
// so do it here. Skipped in Node-only (lib) tests, which have no DOM.
afterEach(async () => {
  if (typeof document === 'undefined') return;
  const { cleanup } = await import('@testing-library/react');
  cleanup();
  window.localStorage.clear();
});
