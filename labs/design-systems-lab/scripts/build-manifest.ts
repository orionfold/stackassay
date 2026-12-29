/**
 * Build the Primer manifest every experiment scores against, from the installed packages (no hand-written data):
 *   - exports:    runtime names exported by @primer/react and @primer/react/experimental (from their index.d.ts)
 *   - components: Primer's own generated/components.json (name, status, import path, props, subcomponents)
 *   - tokens:     every CSS custom property Primer Primitives ships for the light theme, with its value
 *
 *   pnpm --filter design-systems-lab build:manifest   →  src/primer/manifest.json
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'


const reactDir = fileURLToPath(new URL('../node_modules/@primer/react', import.meta.url))
const primDir = fileURLToPath(new URL('../node_modules/@primer/primitives', import.meta.url))
const version = (dir: string) => (JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version: string }).version

/** Runtime (non-type) names in the last `export { … }` statement of a bundled index.d.ts. */
function exportsOf(file: string): string[] {
  const src = readFileSync(file, 'utf8')
  const m = [...src.matchAll(/export \{([^}]*)\}/g)].pop()
  if (!m) return []
  return m[1]
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('type '))
    .map((s) => (s.includes(' as ') ? s.split(' as ')[1].trim() : s))
}

interface RawProp { name: string; type?: string; required?: boolean; description?: string; defaultValue?: string }
interface RawComponent { name: string; status: string; importPath: string; props: RawProp[]; subcomponents?: { name: string; props: RawProp[] }[]; passthrough?: { element: string } }
const raw = JSON.parse(readFileSync(join(reactDir, 'generated/components.json'), 'utf8')) as { components: Record<string, RawComponent> }
const prop = (p: RawProp) => ({ name: p.name, type: (p.type ?? '').replace(/\s+/g, ' ').slice(0, 160), ...(p.required ? { required: true } : {}) })
const components = Object.values(raw.components).map((c) => ({
  name: c.name,
  status: c.status,
  importPath: c.importPath,
  passthrough: c.passthrough?.element ?? null,
  props: c.props.map(prop),
  subcomponents: (c.subcomponents ?? []).map((s) => ({ name: s.name, props: s.props.map(prop) })),
}))

function cssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return f === 'themes' ? [join(p, 'light.css')] : cssFiles(p)
    return f.endsWith('.css') ? [p] : []
  })
}
const tokens: Record<string, string> = {}
for (const file of [...cssFiles(join(primDir, 'dist/css/base')), ...cssFiles(join(primDir, 'dist/css/functional'))]) {
  for (const m of readFileSync(file, 'utf8').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens[m[1]] ??= m[2].trim()
}

const out = {
  source: { '@primer/react': version(reactDir), '@primer/primitives': version(primDir) },
  exports: { '@primer/react': exportsOf(join(reactDir, 'dist/index.d.ts')), '@primer/react/experimental': exportsOf(join(reactDir, 'dist/experimental/index.d.ts')) },
  components,
  tokens,
}
writeFileSync(new URL('../src/primer/manifest.json', import.meta.url), JSON.stringify(out) + '\n')
console.log(`components ${components.length}, exports ${out.exports['@primer/react'].length}+${out.exports['@primer/react/experimental'].length}, tokens ${Object.keys(tokens).length}`)
