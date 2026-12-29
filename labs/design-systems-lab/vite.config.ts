import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** The lab page plus one page per design system, so each system's global CSS and bundle stay separate. */
const SYSTEMS = ['primer', 'fluent', 'carbon', 'baseline']

/** Built under /labs/design-systems/ on the public site (lab-kit SITE_PATHS); served at / in dev. */
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/labs/design-systems/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5179,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8787' },
  },
  build: {
    manifest: true,
    rollupOptions: {
      input: { main: 'index.html', ...Object.fromEntries(SYSTEMS.map((s) => [s, `systems/${s}.html`])) },
    },
  },
}))
