import { resolve } from 'node:path'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        quickExport: resolve(import.meta.dirname, 'tools/quick-export/index.html'),
      },
    },
  },
})
