/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const backend = process.env.VITE_BACKEND_URL ?? 'http://127.0.0.1:8000'

// The SPA and the API share one origin in development through this proxy,
// so the Sanctum session cookie and the CSRF cookie "just work".
const proxy = {
  '/api': { target: backend, changeOrigin: false },
  '/sanctum': { target: backend, changeOrigin: false },
  '/storage': { target: backend, changeOrigin: false },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    proxy,
  },
  // `npm run preview` serves the production build with the same proxy (used for the fast, realistic E2E run)
  preview: { host: 'localhost', port: 4173, strictPort: true, proxy },
  build: {
    sourcemap: false,
    // Third-party code is split into long-lived vendor chunks so that the browser caches them separately
    // from the application code (which changes more often).
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'router-vendor', test: /node_modules[\\/](react-router|@remix-run)[\\/]/ },
            {
              name: 'http-vendor',
              test: /node_modules[\\/](axios|follow-redirects|form-data)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
