import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// On GitHub Pages a project site is served from https://<user>.github.io/<repo>/,
// so assets must be requested with that sub-path prefix. The deploy workflow
// sets VITE_BASE to "/<repo>/"; local dev and user/org sites fall back to "/".
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          xlsx: ['xlsx'],
        },
      },
    },
  },
  server: { port: 5173 },
})
