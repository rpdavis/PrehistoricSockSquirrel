import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  // Google Identity Services opens an OAuth popup and uses window.closed /
  // postMessage to talk back to the opener. With the default COOP=same-origin
  // Chrome blocks that and we get "Cross-Origin-Opener-Policy policy would
  // block the window.closed call". `same-origin-allow-popups` keeps the page
  // isolated from third-party sites but still lets popups it opens
  // communicate back.
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Cross-Origin-Embedder-Policy': 'unsafe-none'
    }
  },
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      'Cross-Origin-Embedder-Policy': 'unsafe-none'
    }
  }
})
