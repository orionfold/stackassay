import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

/**
 * A Stack's station as the page its own command serves on the buyer's machine (`<bin> station`). The site shows the
 * same screens on a recording; this build is the page alone, with its fonts and styles, so it needs no network:
 *
 *   STATION_STACK=model-migration vite build -c vite.host.config.ts --outDir <the Stack's package>/station
 *
 * The Stack's own package runs it when it is packed (the Stacks repo, `build:station`).
 */
const root = new URL('.', import.meta.url).pathname
/** The Stacks with a page to build: each folder of host/ that holds an index.html. */
const stacks = readdirSync(resolve(root, 'host'), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(resolve(root, 'host', d.name, 'index.html')))
  .map((d) => d.name)
// A Stack names itself. With one station in the package that one is built when none is named; with more, it must be.
const stack = process.env.STATION_STACK ?? (stacks.length === 1 ? stacks[0] : '')
if (!stacks.includes(stack)) throw new Error(`${stack ? `no station page for ${stack} in host/` : 'name the Stack whose station page to build'}: STATION_STACK is one of ${stacks.join(', ')}`)

export default defineConfig({
  root: resolve(root, 'host', stack),
  plugins: [react(), tailwindcss()],
  resolve: { dedupe: ['react', 'react-dom'] },
  build: { emptyOutDir: true, sourcemap: false },
})
