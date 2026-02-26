import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    deps: {
      optimizer: {
        web: {
          include: ['@sitecore-marketplace-sdk/client', '@sitecore-marketplace-sdk/xmc'],
        },
      },
    },
    include: [
      'src/__tests__/**/*.test.ts',
      'src/__tests__/**/*.test.tsx',
      'src/__tests__/**/*.spec.ts',
      'src/__tests__/**/*.spec.tsx',
    ],
  },
}); 