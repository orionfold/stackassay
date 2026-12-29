/**
 * Record Experiment 4 (Token pipeline). Deterministic: no model calls.
 *
 *   pnpm --filter design-systems-lab record:tokens   →  src/traces/tokens.json
 *
 * 1. Conformance: a fixture with one token per DTCG 2025.10 feature (src/tokens/dtcg-2025-10.json) goes through
 *    Terrazzo's parser and Style Dictionary 5's default CSS transforms. Records what each returns, and how far each
 *    color moved (ΔE2000 against the source value).
 * 2. Real files: Primer Primitives' own token sources (light theme: base, functional and component JSON5, DTCG format
 *    with Primer extensions) go through both tools with no Primer-specific plugins. Each resolved value is compared with
 *    the CSS GitHub ships in the same package, the ground truth for what the tokens should become.
 * 3. Contrast: the color pairings Primer's own AI guide prescribes, checked against WCAG 2 contrast with the shipped
 *    light-theme values.
 */
import { defineConfig, Logger, parse, type LogEntry } from '@terrazzo/parser'
import { converter, differenceCiede2000, formatHex, parse as parseColor, wcagContrast, type Color } from 'culori'
import JSON5 from 'json5'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import StyleDictionary from 'style-dictionary'
import manifestJson from '../src/primer/manifest.json'
import type { Manifest } from '../src/lib/score'
import type { TokenReport } from '../src/traces/types'

const m = manifestJson as Manifest
const lab = new URL('../', import.meta.url)
const de = differenceCiede2000()
const toRgb = converter('rgb')

class Capture extends Logger {
  messages: { level: 'error' | 'warn'; group: string; message: string }[] = []
  constructor() {
    super({ level: 'warn' })
  }
  override warn(...entries: LogEntry[]) {
    for (const e of entries) this.messages.push({ level: 'warn', group: e.group, message: e.message.split('\n')[0].slice(0, 200) })
  }
  override error(...entries: LogEntry[]) {
    for (const e of entries) this.messages.push({ level: 'error', group: e.group, message: e.message.split('\n')[0].slice(0, 200) })
  }
}

/** A Terrazzo normalized color, as a culori color. */
function tzColor(v: unknown): Color | undefined {
  const c = v as { colorSpace?: string; components?: (number | 'none')[]; alpha?: number }
  if (!c?.colorSpace || !c.components) return undefined
  const [a, b, d] = c.components.map((x) => (x === 'none' ? 0 : x))
  const mode = ({ srgb: 'rgb', 'display-p3': 'p3', oklch: 'oklch', oklab: 'oklab', hsl: 'hsl', lab: 'lab', lch: 'lch', 'srgb-linear': 'lrgb', 'a98-rgb': 'a98', 'prophoto-rgb': 'prophoto', rec2020: 'rec2020', xyz: 'xyz65', 'xyz-d65': 'xyz65', 'xyz-d50': 'xyz50' } as Record<string, string>)[c.colorSpace]
  if (!mode) return undefined
  const keys = ({ rgb: ['r', 'g', 'b'], p3: ['r', 'g', 'b'], lrgb: ['r', 'g', 'b'], a98: ['r', 'g', 'b'], prophoto: ['r', 'g', 'b'], rec2020: ['r', 'g', 'b'], oklch: ['l', 'c', 'h'], lch: ['l', 'c', 'h'], oklab: ['l', 'a', 'b'], lab: ['l', 'a', 'b'], hsl: ['h', 's', 'l'], xyz65: ['x', 'y', 'z'], xyz50: ['x', 'y', 'z'] } as Record<string, string[]>)[mode]
  const col = { mode, [keys[0]]: a, [keys[1]]: b, [keys[2]]: d, alpha: c.alpha ?? 1 } as unknown as Color
  if (mode === 'hsl') Object.assign(col, { s: b / 100, l: d / 100 })
  return col
}

/** A CSS-ish dimension string → px (rem/em at 16px). */
function px(v: string): number | null {
  const mm = String(v).trim().match(/^(-?[\d.]+)(px|rem|em)?$/)
  if (!mm) return null
  return Number(mm[1]) * (mm[2] === 'rem' || mm[2] === 'em' ? 16 : 1)
}

/** A duration string → ms. */
function msOf(v: string): number | null {
  const mm = String(v).trim().match(/^(-?[\d.]+)(ms|s)$/)
  return mm ? Number(mm[1]) * (mm[2] === 's' ? 1000 : 1) : null
}

/** Does a tool's value match Primer's shipped CSS value? Colors by ΔE2000 < 1, sizes in px, otherwise text. */
function agrees(tool: Color | string | number | undefined, css: string): boolean {
  if (tool === undefined) return false
  const cssColor = parseColor(css)
  if (cssColor) {
    const t = typeof tool === 'object' ? tool : parseColor(String(tool))
    return !!t && de(t, cssColor) < 1 && Math.abs((t.alpha ?? 1) - (cssColor.alpha ?? 1)) < 0.02
  }
  const da = msOf(String(tool))
  const db = msOf(css)
  if (da !== null && db !== null) return Math.abs(da - db) < 0.01
  const a = px(String(tool))
  const b = px(css)
  if (a !== null && b !== null) return Math.abs(a - b) < 0.01
  const norm = (s: string) => s.replace(/\s+/g, ' ').replace(/"/g, "'").trim().toLowerCase()
  return norm(String(tool)) === norm(css)
}

/* ---------------- 1. Conformance fixture ---------------- */

const fixturePath = fileURLToPath(new URL('src/tokens/dtcg-2025-10.json', lab))
const fixtureSrc = readFileSync(fixturePath, 'utf8')
const fixture = JSON.parse(fixtureSrc)

function leaves(obj: Record<string, unknown>, path: string[] = []): { path: string[]; token: Record<string, unknown> }[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    if (k.startsWith('$') || !v || typeof v !== 'object') return []
    const t = v as Record<string, unknown>
    return '$value' in t ? [{ path: [...path, k], token: t }] : leaves(t, [...path, k])
  })
}

async function terrazzo(inputs: { src: string; file: string }[]) {
  const logger = new Capture()
  const config = defineConfig({ lint: { rules: {} } } as never, { cwd: lab, logger })
  try {
    const r = await parse(inputs.map((i) => ({ src: i.src, filename: new URL(i.file, lab) })), { config, logger, continueOnError: true } as never)
    return { tokens: r.tokens as Record<string, { $type: string; $value: unknown }>, messages: logger.messages, crashed: null as string | null }
  } catch (e) {
    return { tokens: {} as Record<string, { $type: string; $value: unknown }>, messages: logger.messages, crashed: (e as Error).message.split('\n')[0].slice(0, 300) }
  }
}

async function styleDictionary(tokens: unknown) {
  const messages: string[] = []
  const sd = new StyleDictionary({ tokens: tokens as never, platforms: { css: { transformGroup: 'css' } }, log: { verbosity: 'silent', warnings: 'disabled', errors: { brokenReferences: 'console' } } } as never)
  const origWarn = console.warn
  const origLog = console.log
  const origErr = console.error
  console.warn = console.log = console.error = (...a: unknown[]) => void messages.push(a.map(String).join(' ').split('\n')[0].slice(0, 200))
  try {
    const d = await sd.getPlatformTokens('css')
    return { tokens: d.allTokens.map((t) => ({ path: t.path, type: (t.$type ?? t.type) as string, value: t.$value ?? t.value })), messages, crashed: null as string | null }
  } catch (e) {
    return { tokens: [] as { path: string[]; type: string; value: unknown }[], messages, crashed: (e as Error).message.split('\n')[0].slice(0, 300) }
  } finally {
    console.warn = origWarn
    console.log = origLog
    console.error = origErr
  }
}

const fxTz = await terrazzo([{ src: fixtureSrc, file: 'src/tokens/dtcg-2025-10.json' }])
const fxSd = await styleDictionary(fixture)
const conformance: TokenReport['conformance'] = leaves(fixture).map(({ path, token }) => {
  const id = path.join('.')
  const type = String(token.$type ?? fixture[path[0]]?.$type ?? '')
  const tz = fxTz.tokens[id]
  const sd = fxSd.tokens.find((t) => t.path.join('.') === id)
  let source: Color | undefined
  if (type === 'color') {
    const v = token.$value
    source = typeof v === 'string' && !v.startsWith('{') ? parseColor(v) : tzColor(typeof v === 'object' ? v : fxTz.tokens[id]?.$value)
  }
  const tzC = type === 'color' && tz ? tzColor(tz.$value) : undefined
  const sdC = type === 'color' && sd ? parseColor(String(sd.value)) : undefined
  return {
    id,
    type,
    source: JSON.stringify(token.$value),
    terrazzo: tz ? JSON.stringify(tz.$value) : null,
    styleDictionary: sd ? JSON.stringify(sd.value) : null,
    terrazzoDeltaE: source && tzC ? Math.round(de(source, tzC) * 100) / 100 : null,
    styleDictionaryDeltaE: source && sdC ? Math.round(de(source, sdC) * 100) / 100 : null,
  }
})

/* ---------------- 2. Primer's real token files ---------------- */

const primRoot = fileURLToPath(new URL('node_modules/@primer/primitives/src/tokens/', lab))
const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : f.endsWith('.json5') ? [join(dir, f)] : []))
const files = [
  ...walk(join(primRoot, 'base')).filter((f) => !f.includes('/color/') || /\/color\/light\/(light|display-light)\.json5$/.test(f)),
  // size-coarse / size-fine hold pointer-dependent values the shipped CSS applies by media query: not comparable 1:1.
  ...walk(join(primRoot, 'functional')).filter((f) => !/size-(coarse|fine)\.json5$/.test(f)),
  ...walk(join(primRoot, 'component')),
]
const docs = files.map((f) => ({ file: relative(primRoot, f), data: JSON5.parse(readFileSync(f, 'utf8')) as Record<string, unknown> }))
const allLeaves = docs.flatMap((d) => leaves(d.data))
const ext = (t: Record<string, unknown>) => (t.$extensions ?? {}) as Record<string, unknown>

const deepMerge = (a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' ? deepMerge(out[k] as Record<string, unknown>, v as Record<string, unknown>) : v
  return out
}
const merged = docs.reduce<Record<string, unknown>>((acc, d) => deepMerge(acc, d.data), {})

const t0 = performance.now()
const prTz = await terrazzo(docs.map((d) => ({ src: JSON.stringify(d.data), file: `primer/${d.file.replace(/\.json5$/, '.json')}` })))
const tzMs = Math.round(performance.now() - t0)
const t1 = performance.now()
const prSd = await styleDictionary(merged)
const sdMs = Math.round(performance.now() - t1)

const cssName = (path: string[]) => `--${path.filter((p) => p !== '@').join('-')}`
function compare(tool: 'terrazzo' | 'styleDictionary') {
  const values = new Map<string, Color | string | number | undefined>()
  if (tool === 'terrazzo') {
    for (const [id, t] of Object.entries(prTz.tokens)) {
      const v = t.$type === 'cubicBezier' && Array.isArray(t.$value) ? `cubic-bezier(${(t.$value as number[]).join(', ')})` : t.$type === 'color' ? tzColor(t.$value) : t.$type === 'dimension' || t.$type === 'duration' ? `${(t.$value as { value: number; unit: string }).value}${(t.$value as { unit: string }).unit}` : typeof t.$value === 'object' ? undefined : (t.$value as string | number)
      values.set(cssName(id.split('.')), v)
    }
  } else {
    for (const t of prSd.tokens) values.set(cssName(t.path), typeof t.value === 'object' ? undefined : (t.value as string | number))
  }
  const comparable = [...values.keys()].filter((k) => m.tokens[k] !== undefined && !m.tokens[k].includes('var('))
  const disagree = comparable.filter((k) => !agrees(values.get(k), m.tokens[k]))
  /** Why a value differs: alpha lost (Primer applies alpha in its org.primer.overrides extension), a composite the tool
   * keeps as an object (shadow, typography, border), or a different value. */
  const why = (k: string) => {
    const v = values.get(k)
    if (v === undefined) return 'composite'
    const a = typeof v === 'object' ? v : parseColor(String(v))
    const b = parseColor(m.tokens[k])
    if (a && b && de({ ...a, alpha: 1 }, { ...b, alpha: 1 }) < 1) return 'alpha'
    return 'value'
  }
  const reasons = { alpha: 0, composite: 0, value: 0 }
  for (const k of disagree) reasons[why(k)]++
  return {
    parsed: values.size,
    comparable: comparable.length,
    agree: comparable.length - disagree.length,
    reasons,
    samples: [...disagree.filter((k) => why(k) === 'value'), ...disagree.filter((k) => why(k) !== 'value')].slice(0, 12).map((k) => {
      const v = values.get(k)
      return { name: k, shipped: m.tokens[k], tool: v === undefined ? '(composite or missing)' : typeof v === 'object' ? (formatHex(toRgb(v)) ?? '?') + ((v.alpha ?? 1) < 1 ? ` α${v.alpha}` : '') : String(v) }
    }),
  }
}

const groupCount = (msgs: { message: string }[]) => {
  const g = new Map<string, number>()
  for (const x of msgs) {
    const key = x.message.replace(/^[\w.@-]+: /, '').replace(/"[^"]*"|\{[^}]*\}|[\w-]+\.[\w.@-]+/g, '…').slice(0, 120)
    g.set(key, (g.get(key) ?? 0) + 1)
  }
  return [...g.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([message, count]) => ({ message, count }))
}

/* ---------------- 3. Contrast of Primer's prescribed pairings ---------------- */

const SEMANTICS = ['accent', 'success', 'attention', 'severe', 'danger', 'open', 'closed', 'done', 'sponsors', 'neutral', 'upsell']
const pairs: { bg: string; fg: string; rule: string }[] = [
  { bg: '--bgColor-default', fg: '--fgColor-default', rule: 'default on default' },
  { bg: '--bgColor-default', fg: '--fgColor-muted', rule: 'muted text on default' },
  { bg: '--bgColor-muted', fg: '--fgColor-default', rule: 'default on muted' },
  ...SEMANTICS.flatMap((s) => [
    { bg: `--bgColor-${s}-emphasis`, fg: s === 'attention' ? '--fgColor-default' : '--fgColor-onEmphasis', rule: s === 'attention' ? 'attention emphasis → fg.default (the guide’s exception)' : 'emphasis bg → onEmphasis fg' },
    { bg: `--bgColor-${s}-muted`, fg: `--fgColor-${s}`, rule: 'muted bg → semantic fg' },
    { bg: '--bgColor-default', fg: `--fgColor-${s}`, rule: 'semantic fg on default' },
  ]),
].filter((p) => m.tokens[p.bg] && m.tokens[p.fg])
const resolveCss = (name: string, depth = 0): string => {
  const v = m.tokens[name]
  const ref = v?.match(/^var\((--[\w-]+)\)$/)
  return ref && depth < 5 ? resolveCss(ref[1], depth + 1) : v
}
/** Composite a translucent color over the page background, as it renders. */
const page = parseColor(resolveCss('--bgColor-default'))!
const over = (c: Color | undefined, base: Color = page): Color | undefined => {
  if (!c) return c
  const a = c.alpha ?? 1
  if (a >= 1) return c
  const x = toRgb(c)
  const b = toRgb(base)
  return { mode: 'rgb', r: x.r * a + b.r * (1 - a), g: x.g * a + b.g * (1 - a), b: x.b * a + b.b * (1 - a) }
}
const contrast = pairs.flatMap((p) => (p.bg.endsWith('attention-emphasis') ? [p, { ...p, fg: '--fgColor-onEmphasis', rule: 'emphasis bg → onEmphasis fg (the general rule)' }] : [p])).map((p) => {
  const bg = over(parseColor(resolveCss(p.bg)))
  const fg = over(parseColor(resolveCss(p.fg)), bg)
  const ratio = bg && fg ? Math.round(wcagContrast(fg, bg) * 100) / 100 : null
  return { ...p, bgValue: resolveCss(p.bg), fgValue: resolveCss(p.fg), ratio }
})

const report: TokenReport = {
  recordedAt: new Date().toISOString().slice(0, 10),
  tools: { terrazzo: '@terrazzo/parser ' + (JSON.parse(readFileSync(new URL('node_modules/@terrazzo/parser/package.json', lab), 'utf8')) as { version: string }).version, styleDictionary: 'style-dictionary ' + (JSON.parse(readFileSync(new URL('node_modules/style-dictionary/package.json', lab), 'utf8')) as { version: string }).version },
  conformance,
  fixtureMessages: { terrazzo: fxTz.messages.map((x) => `${x.level}: ${x.message}`), styleDictionary: fxSd.messages },
  primer: {
    version: m.source['@primer/primitives'],
    files: docs.length,
    tokens: allLeaves.length,
    withLlmGuidance: allLeaves.filter((l) => 'org.primer.llm' in ext(l.token)).length,
    withModeOverrides: allLeaves.filter((l) => 'org.primer.overrides' in ext(l.token)).length,
    stringColors: allLeaves.filter((l) => (l.token.$type === 'color' || !l.token.$type) && typeof l.token.$value === 'string' && /^#|^rgb/.test(l.token.$value as string)).length,
    llmExample: (() => {
      const l = allLeaves.find((x) => 'org.primer.llm' in ext(x.token))
      return l ? { token: l.path.join('.'), guidance: ext(l.token)['org.primer.llm'] } : null
    })(),
    terrazzo: { ...compare('terrazzo'), ms: tzMs, crashed: prTz.crashed, errors: prTz.messages.filter((x) => x.level === 'error').length, warnings: prTz.messages.filter((x) => x.level === 'warn').length, topMessages: groupCount(prTz.messages) },
    styleDictionary: { ...compare('styleDictionary'), ms: sdMs, crashed: prSd.crashed, errors: 0, warnings: prSd.messages.length, topMessages: groupCount(prSd.messages.map((message) => ({ message }))) },
  },
  contrast,
}
writeFileSync(new URL('src/traces/tokens.json', lab), JSON.stringify(report, null, 1) + '\n')
console.log(JSON.stringify({ fixture: conformance.map((c) => [c.id, c.terrazzo ? 'tz' : '-', c.styleDictionary ? 'sd' : '-', c.terrazzoDeltaE, c.styleDictionaryDeltaE]), primer: { ...report.primer, terrazzo: { ...report.primer.terrazzo, samples: report.primer.terrazzo.samples.slice(0, 4) }, styleDictionary: { ...report.primer.styleDictionary, samples: report.primer.styleDictionary.samples.slice(0, 4) } }, lowContrast: contrast.filter((c) => (c.ratio ?? 0) < 4.5) }, null, 1))
