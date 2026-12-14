// Runs before every test file.
import '@testing-library/jest-dom/vitest';   // adds matchers like toBeInTheDocument()
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// After each test: remove the rendered page and clear localStorage,
// so one test can never affect the next one.
afterEach(() => {
  cleanup();
  localStorage.clear();
});
