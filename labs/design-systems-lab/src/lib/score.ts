/**
 * Score model-written UI code against a design system's published contract (here: Primer's manifest).
 *
 *   Components: every import from @primer/react* must be a real runtime export; every prop on a Primer element must
 *               be in Primer's own generated/components.json (or a generic React/HTML/ARIA attribute).
 *   Tokens:     every color, spacing, radius, border, shadow and type value in CSS or an inline style is one of
 *               - token:      var(--x) where --x is a real Primer token
 *               - invented:   var(--x) where --x does not exist (the model made the name up)
 *               - raw:        a literal (#hex, rgb(), 12px, 1rem, a named color…)
 *               A raw color within ΔE2000 < 3 of a Primer token counts as a near miss (it meant a token).
 *
 * Parsing uses the real tools: @babel/parser for TSX, postcss + postcss-value-parser for CSS.
 */
import { parse as parseTsx } from '@babel/parser'
import { differenceCiede2000, parse as parseColor } from 'culori'
import postcss from 'postcss'
import valueParser from 'postcss-value-parser'

export interface ManifestProp { name: string; type: string; required?: boolean }
export interface ManifestComponent {
  name: string
  status: string
  importPath: string
  passthrough: string | null
  props: ManifestProp[]
  subcomponents: { name: string; props: ManifestProp[] }[]
}
export interface Manifest {
  source: Record<string, string>
  exports: Record<string, string[]>
  components: ManifestComponent[]
  tokens: Record<string, string>
}

export interface Extracted { tsx: string; css: string }

/** Pull the TSX and CSS out of a model reply (fenced blocks; the first tsx/jsx block and every css block). */
export function extractCode(text: string): Extracted {
  const blocks = [...text.matchAll(/```(\w+)?[^\n]*\n([\s\S]*?)```/g)].map((m) => ({ lang: (m[1] ?? '').toLowerCase(), body: m[2] }))
  const tsx = blocks.find((b) => ['tsx', 'jsx', 'typescript', 'ts', 'javascript', 'js'].includes(b.lang))?.body ?? ''
  const css = blocks.filter((b) => ['css', 'scss'].includes(b.lang)).map((b) => b.body).join('\n')
  return { tsx, css }
}

/* ---------------- components ---------------- */

/** Attributes any React element accepts, so they are never counted as invented props. */
const GENERIC = new Set(['key', 'ref', 'children', 'className', 'style', 'id', 'role', 'title', 'tabIndex', 'hidden', 'lang', 'dir', 'as'])
/** styled-system shorthands used in the removed `sx` prop, mapped to CSS so their values can still be scored. */
const SX_ALIAS: Record<string, string> = { bg: 'background', p: 'padding', px: 'padding-inline', py: 'padding-block', pt: 'padding-top', pb: 'padding-bottom', pl: 'padding-left', pr: 'padding-right', m: 'margin', mx: 'margin-inline', my: 'margin-block', mt: 'margin-top', mb: 'margin-bottom', ml: 'margin-left', mr: 'margin-right' }
/**
 * Common HTML attributes. Allowed on every Primer component: components.json does not mark every component that passes
 * props through to its element (TextInput forwards value and placeholder to <input>), so being lenient here avoids false
 * positives at the cost of missing a misused HTML attribute.
 */
const HTML = new Set([
  'href', 'target', 'rel', 'type', 'name', 'value', 'defaultValue', 'placeholder', 'disabled', 'checked', 'defaultChecked',
  'readOnly', 'required', 'autoFocus', 'autoComplete', 'min', 'max', 'step', 'rows', 'cols', 'htmlFor', 'src', 'alt',
  'width', 'height', 'download', 'form', 'maxLength', 'minLength', 'pattern', 'multiple', 'accept', 'inputMode', 'size',
  'open', 'datetime', 'dateTime', 'loading', 'draggable', 'spellCheck', 'contentEditable', 'list', 'colSpan', 'rowSpan', 'scope',
])
const isGenericAttr = (n: string) => GENERIC.has(n) || n.startsWith('aria-') || n.startsWith('data-') || /^on[A-Z]/.test(n)

export interface ComponentScore {
  parsed: boolean
  parseError: string | null
  /** Distinct names imported from @primer/react*. */
  imports: string[]
  /** Imported names that @primer/react does not export. */
  unknownImports: string[]
  /** Primer elements rendered (including subcomponents like ActionList.Item). */
  elements: number
  /** Props checked against the manifest. */
  propsChecked: number
  /** Props that are neither in the manifest nor a generic attribute: `Component.prop`. */
  unknownProps: string[]
  /** Elements whose component or subcomponent is not in the manifest at all, e.g. Button.Icon. */
  unknownElements: string[]
}

type Node = { type: string; [k: string]: unknown }

function walk(node: unknown, visit: (n: Node) => void) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) return node.forEach((n) => walk(n, visit))
  const n = node as Node
  if (typeof n.type === 'string') visit(n)
  for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end' && k !== 'extra') walk(n[k], visit)
}

function jsxName(n: Node): string | null {
  if (n.type === 'JSXIdentifier') return n.name as string
  if (n.type === 'JSXMemberExpression') {
    const o = jsxName(n.object as Node)
    const p = jsxName(n.property as Node)
    return o && p ? `${o}.${p}` : null
  }
  return null
}

export function scoreComponents(tsx: string, m: Manifest): ComponentScore {
  const out: ComponentScore = { parsed: false, parseError: null, imports: [], unknownImports: [], elements: 0, propsChecked: 0, unknownProps: [], unknownElements: [] }
  if (!tsx.trim()) return { ...out, parseError: 'no TSX block' }
  let ast: unknown
  try {
    ast = parseTsx(tsx, { sourceType: 'module', plugins: ['jsx', 'typescript'], errorRecovery: true })
    out.parsed = true
  } catch (e) {
    return { ...out, parseError: (e as Error).message.slice(0, 200) }
  }
  const exported = new Set(Object.values(m.exports).flat())
  const byName = new Map<string, ManifestProp[] & { passthrough?: boolean }>()
  for (const c of m.components) {
    const list = c.props as ManifestProp[] & { passthrough?: boolean }
    list.passthrough = c.passthrough !== null || c.props.some((p) => p.name === 'as')
    if (!byName.has(c.name)) byName.set(c.name, list)
    else byName.get(c.name)!.push(...c.props) // e.g. Tooltip has a deprecated and a current entry
    for (const s of c.subcomponents) {
      const sl = s.props as ManifestProp[] & { passthrough?: boolean }
      sl.passthrough = true
      byName.set(s.name, sl)
    }
  }
  /** local name → Primer name, for `import { Button as B }`. */
  const local = new Map<string, string>()
  walk(ast, (n) => {
    if (n.type !== 'ImportDeclaration') return
    const src = (n.source as { value: string }).value
    if (!src.startsWith('@primer/react')) return
    for (const s of n.specifiers as Node[]) {
      if (s.type !== 'ImportSpecifier') continue
      const imported = (s.imported as { name?: string; value?: string }).name ?? (s.imported as { value: string }).value
      const loc = (s.local as { name: string }).name
      if ((s as { importKind?: string }).importKind === 'type' || (n as { importKind?: string }).importKind === 'type') continue
      local.set(loc, imported)
      if (!out.imports.includes(imported)) out.imports.push(imported)
      if (!exported.has(imported) && !out.unknownImports.includes(imported)) out.unknownImports.push(imported)
    }
  })
  walk(ast, (n) => {
    if (n.type !== 'JSXOpeningElement') return
    const raw = jsxName(n.name as Node)
    if (!raw) return
    const [head, ...rest] = raw.split('.')
    const primer = local.get(head)
    if (!primer) return
    const name = [primer, ...rest].join('.')
    out.elements++
    const props = byName.get(name)
    if (!props) {
      if (!out.unknownElements.includes(name)) out.unknownElements.push(name)
      return
    }
    const allowed = new Set(props.map((p) => p.name))
    for (const a of n.attributes as Node[]) {
      if (a.type !== 'JSXAttribute') continue
      const an = a.name as Node
      const attr = an.type === 'JSXNamespacedName' ? `${(an.namespace as { name: string }).name}:${(an.name as { name: string }).name}` : (an.name as string)
      out.propsChecked++
      if (allowed.has(attr) || isGenericAttr(attr) || HTML.has(attr)) continue
      out.unknownProps.push(`${name}.${attr}`)
    }
  })
  return out
}

/* ---------------- tokens ---------------- */

/** CSS properties whose values should come from tokens. Layout sizes (width, flex, grid templates) are not scored. */
const SCORED = /^(color|background(-color)?|border(-(top|right|bottom|left))?(-(color|width|radius))?|border-radius|outline(-color)?|box-shadow|fill|stroke|padding(-[\w-]+)?|margin(-[\w-]+)?|gap|row-gap|column-gap|font-size|font-weight|font-family|line-height|inset|top|right|bottom|left)$/
const KEYWORDS = new Set(['inherit', 'initial', 'unset', 'revert', 'currentcolor', 'transparent', 'none', 'auto', 'solid', 'dashed', 'dotted', 'normal', 'bold', 'inset', '0', '!important', 'important', 'sans-serif', 'monospace', 'serif', 'system-ui', 'center', 'left', 'right', 'top', 'bottom', '100%', '50%'])

export type ValueKind = 'token' | 'invented' | 'raw'
export interface ValueHit { prop: string; value: string; kind: ValueKind; nearToken?: string }
export interface TokenScore {
  values: ValueHit[]
  token: number
  invented: number
  raw: number
  /** Raw colors that sit within ΔE2000 < 3 of a real token: the model meant a token and typed its value. */
  nearMiss: number
  cssParseError: string | null
}

let paletteCache: { name: string; color: ReturnType<typeof parseColor> }[] | null = null
function palette(m: Manifest) {
  if (!paletteCache) {
    paletteCache = Object.entries(m.tokens)
      .filter(([, v]) => /^#|^rgb|^hsl/.test(v))
      .map(([name, v]) => ({ name, color: parseColor(v) }))
      .filter((p) => p.color)
  }
  return paletteCache
}
const de = differenceCiede2000()

function nearestToken(value: string, m: Manifest): string | undefined {
  const c = parseColor(value)
  if (!c) return undefined
  let best: { name: string; d: number } | null = null
  for (const p of palette(m)) {
    const d = de(c, p.color!)
    if (!best || d < best.d) best = { name: p.name, d }
  }
  return best && best.d < 3 ? best.name : undefined
}

function classifyValue(prop: string, value: string, m: Manifest, hits: ValueHit[]) {
  const parsed = valueParser(value)
  parsed.walk((node) => {
    if (node.type === 'function' && node.value === 'var') {
      const name = node.nodes.find((x) => x.type === 'word')?.value
      if (name?.startsWith('--')) hits.push({ prop, value: name, kind: m.tokens[name] !== undefined ? 'token' : 'invented' })
      return false // a var() fallback is not a separate value
    }
    if (node.type === 'function' && /^(rgba?|hsla?|oklch|oklab|lab|lch|color)$/.test(node.value)) {
      const v = valueParser.stringify(node)
      hits.push({ prop, value: v, kind: 'raw', nearToken: nearestToken(v, m) })
      return false
    }
    if (node.type === 'function' && node.value === 'calc') return // look inside calc
    if (node.type !== 'word') return
    const w = node.value.toLowerCase()
    if (KEYWORDS.has(w) || /^-?0(px|rem|em)?$/.test(w)) return
    if (/^#[0-9a-f]{3,8}$/.test(w)) return void hits.push({ prop, value: node.value, kind: 'raw', nearToken: nearestToken(w, m) })
    if (/^-?[\d.]+(px|rem|em)$/.test(w)) return void hits.push({ prop, value: node.value, kind: 'raw' })
    if (/^[1-9]00$/.test(w) && prop === 'font-weight') return void hits.push({ prop, value: node.value, kind: 'raw' })
    if (/^[a-z]+$/.test(w) && parseColor(w) && !prop.startsWith('font')) return void hits.push({ prop, value: node.value, kind: 'raw', nearToken: nearestToken(w, m) })
  })
}

/**
 * Inline `style={{ backgroundColor: '#fff', padding: 16 }}` objects in the TSX, as CSS declarations. Objects in the
 * `sx` prop (removed in Primer React v38, so flagged as an invented prop) are read too, with styled-system shorthands.
 */
function inlineStyles(tsx: string): { prop: string; value: string }[] {
  const out: { prop: string; value: string }[] = []
  let ast: unknown
  try {
    ast = parseTsx(tsx, { sourceType: 'module', plugins: ['jsx', 'typescript'], errorRecovery: true })
  } catch {
    return out
  }
  walk(ast, (n) => {
    if (n.type !== 'JSXAttribute') return
    const attr = (n.name as { name?: string }).name
    if (attr !== 'style' && attr !== 'sx') return
    const expr = (n.value as Node | null)?.expression as Node | undefined
    if (!expr || expr.type !== 'ObjectExpression') return
    for (const p of expr.properties as Node[]) {
      if (p.type !== 'ObjectProperty') continue
      const key = (p.key as { name?: string; value?: string }).name ?? (p.key as { value?: string }).value
      if (!key) continue
      const prop = (attr === 'sx' && SX_ALIAS[key]) || key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
      const v = p.value as Node
      if (v.type === 'StringLiteral') out.push({ prop, value: v.value as string })
      else if (v.type === 'NumericLiteral') out.push({ prop, value: (v.value as number) === 0 ? '0' : `${v.value as number}px` })
      else if (v.type === 'TemplateLiteral' && (v.expressions as unknown[]).length === 0) out.push({ prop, value: ((v.quasis as { value: { cooked: string } }[])[0]?.value.cooked) ?? '' })
    }
  })
  return out
}

export function scoreTokens(code: Extracted, m: Manifest): TokenScore {
  const hits: ValueHit[] = []
  let cssParseError: string | null = null
  if (code.css.trim()) {
    try {
      postcss.parse(code.css).walkDecls((d) => {
        if (SCORED.test(d.prop)) classifyValue(d.prop, d.value, m, hits)
      })
    } catch (e) {
      cssParseError = (e as Error).message.slice(0, 200)
    }
  }
  for (const d of inlineStyles(code.tsx)) if (SCORED.test(d.prop)) classifyValue(d.prop, d.value, m, hits)
  return {
    values: hits,
    token: hits.filter((h) => h.kind === 'token').length,
    invented: hits.filter((h) => h.kind === 'invented').length,
    raw: hits.filter((h) => h.kind === 'raw').length,
    nearMiss: hits.filter((h) => h.nearToken).length,
    cssParseError,
  }
}

/** Share of scored values that are real tokens (null when there were no scored values). */
export const tokenShare = (t: Pick<TokenScore, 'token' | 'invented' | 'raw'>) => {
  const n = t.token + t.invented + t.raw
  return n ? t.token / n : null
}
