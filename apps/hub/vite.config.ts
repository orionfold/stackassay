/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { defineConfig, loadEnv, type HtmlTagDescriptor, type Plugin } from 'vite'

/**
 * Every HTML entry is a page (static multi-page build, ADR 0021). `pnpm gen:pages` writes them from src/entries.ts.
 * Assay Platform is not built here: it lives in the private Stacks monorepo and ships through the Stack registry.
 * Founder-only pages are not in this repo: they are the private business OS app (ADR 0024).
 */
const root = new URL('.', import.meta.url).pathname
const html = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? (['node_modules', 'dist', 'src', 'scripts', 'public'].includes(d.name) ? [] : html(join(dir, d.name))) : d.name === 'index.html' || (dir === '.' && d.name === '404.html') ? [join(root, dir, d.name)] : [],
  )

const pages = html('.')

/**
 * The dev server posts the newsletter and request forms to the sandbox Worker (ADR 0033), which accepts the local hub
 * origins; the live Worker accepts only the live site. A VITE_NEWSLETTER_URL in the shell or an .env file wins.
 */
const SANDBOX_NEWSLETTER = 'https://newsletter-sandbox.stackassay.com'

/**
 * No flash on a page's first paint (founder, 2026-11-29: following a menu link to a story flashed unstyled text).
 *
 * Two causes. The fonts were asked for only after the stylesheet was parsed, so every page painted once in the
 * fallback face and then swapped: the two faces every page opens with (Source Sans 3 and Source Serif 4, Latin) are
 * now preloaded from the head. And in dev the stylesheet arrived from JavaScript, after a story's long static HTML had
 * already painted bare: in dev the head now links it, so it blocks the first paint as it does in the build.
 */
const PRELOAD_FONTS = ['@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2', '@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-normal.woff2']
/**
 * A story's entry HTML holds its article without the page around it. The build writes the page around it
 * (scripts/prerender.tsx); dev has no such step, so the bare article stays unpainted until the page renders over it.
 */
const BARE_STORY = '#root > article.story, #root > .story-index { visibility: hidden }'
const fontTag = (href: string): HtmlTagDescriptor => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: '' }, injectTo: 'head-prepend' })

function firstPaint(): Plugin[] {
  // The fonts are lab-kit's dependencies (its theme.css imports them).
  const fromLabKit = createRequire(join(root, '../../packages/lab-kit/package.json'))
  return [
    {
      name: 'stackassay:first-paint-dev',
      apply: 'serve',
      transformIndexHtml: () => [...PRELOAD_FONTS.map((f) => fontTag(`/@fs${fromLabKit.resolve(f)}`)), { tag: 'link', attrs: { rel: 'stylesheet', href: '/src/index.css' }, injectTo: 'head' }, { tag: 'style', children: BARE_STORY, injectTo: 'head' }],
    },
    {
      name: 'stackassay:first-paint-build',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(_html, ctx) {
          const names = PRELOAD_FONTS.map((f) => f.split('/').pop()!.replace(/\.woff2$/, ''))
          const files = Object.keys(ctx.bundle ?? {}).filter((file) => file.endsWith('.woff2') && names.some((n) => file.split('/').pop()!.startsWith(`${n}-`)))
          return files.sort().map((file) => fontTag(`/${file}`))
        },
      },
    },
  ]
}

export default defineConfig(({ command, mode, isSsrBuild }) => {
  if (command === 'serve' && !process.env.VITE_NEWSLETTER_URL && !loadEnv(mode, root, 'VITE_').VITE_NEWSLETTER_URL) process.env.VITE_NEWSLETTER_URL = SANDBOX_NEWSLETTER
  return {
    plugins: [react(), tailwindcss(), ...firstPaint()],
    resolve: {
      dedupe: ['react', 'react-dom', '@stackassay/lab-kit', '@stackassay/inform', '@stackassay/tracks', '@stackassay/pages'],
    },
    // `--ssr scripts/prerender.tsx` builds the post-build prerender step (package.json build), not the pages.
    build: isSsrBuild ? { outDir: 'dist-ssr', emptyOutDir: true } : { rollupOptions: { input: pages } },
    ssr: { noExternal: [/^@stackassay\//] },
    server: { port: 5170, strictPort: true, proxy: { '/api': 'http://localhost:8787' }, fs: { allow: [resolve(root, '../..')] } },
    test: { include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'] },
  }
})
