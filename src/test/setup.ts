import '@testing-library/jest-dom';
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Add TextEncoder and TextDecoder polyfills
if (typeof global.TextEncoder === 'undefined') {
  const { TextEncoder, TextDecoder } = require('util');
  global.TextEncoder = TextEncoder;
  global.TextDecoder = TextDecoder;
}

// Extend expect with jest-dom matchers
expect.extend({
  // Add any custom matchers here if needed
});

// Clean up after each test
afterEach(() => {
  cleanup();
}); 