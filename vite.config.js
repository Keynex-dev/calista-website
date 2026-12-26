import { defineConfig } from 'vite'

export default defineConfig({
  base: './', // relative paths, so the built folder works from any address or sub-folder
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  server: { port: 5199, strictPort: false },
  preview: { port: 5198 },
})
