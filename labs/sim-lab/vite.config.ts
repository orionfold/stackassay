import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Built under /labs/simulation/ on the public site (lab-kit SITE_PATHS); served at / in dev. */
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/labs/simulation/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5182,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
}))
