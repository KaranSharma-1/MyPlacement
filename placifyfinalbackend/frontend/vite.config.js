import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Settings for `npm test` (Vitest): run the tests in a fake browser (jsdom).
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
  },
})
