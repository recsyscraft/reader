import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest runs without injected globals, so Testing Library cannot auto-clean between tests.
afterEach(() => {
  cleanup();
});
