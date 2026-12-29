import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Built under /labs/migration/ on the public site (lab-kit SITE_PATHS); served at / in dev. */
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/labs/migration/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5183,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
}))
