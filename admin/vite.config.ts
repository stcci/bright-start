import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteLocalGalleryBridge } from '../scripts/viteLocalGalleryBridge.ts'

export default defineConfig({
  publicDir: '../public',
  plugins: [
    react(),
    tailwindcss(),
    viteLocalGalleryBridge(path.resolve(import.meta.dirname, '..')),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    dedupe: ['react', 'react-dom'],
  },
  server: {
    host: '0.0.0.0',
    port: 5175,
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:4000',
        changeOrigin: true,
        xfwd: true,
      },
    },
    fs: {
      allow: [path.resolve(import.meta.dirname, '..')],
    },
  },
})
