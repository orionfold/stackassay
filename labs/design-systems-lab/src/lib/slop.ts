/**
 * Measure how "default AI" a generated page looks, and how close it is to a brand, from its own CSS.
 *
 * The signals are the ones Anthropic's frontend-design post names as distributional convergence (Inter-class fonts,
 * purple gradients on white), measured deterministically: no judge model.
 *   - display and body font: the first family in the font-family that applies to headings and body
 *   - generic font: one of the faces models reach for by default
 *   - gradients: linear/radial/conic gradient count
 *   - AI purple: any color in the violet band (OKLCH hue 260–310, chroma ≥ 0.08)
 *   - brand: the share of chromatic colors within ΔE2000 10 of a brand color, and whether the brand fonts are used
 */
import { converter, differenceCiede2000, parse as parseColor } from 'culori'
import postcss from 'postcss'
import valueParser from 'postcss-value-parser'

export const GENERIC_FONTS = ['inter', 'roboto', 'arial', 'helvetica', 'helvetica neue', 'system-ui', '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'open sans', 'poppins', 'sans-serif', 'ui-sans-serif', 'montserrat', 'lato']

export interface Brand { name: string; colors: string[]; display: string; body: string }

export interface SlopScore {
  displayFont: string | null
  bodyFont: string | null
  genericDisplay: boolean
  genericBody: boolean
  gradients: number
  purple: boolean
  /** Distinct chromatic colors (chroma ≥ 0.04) used anywhere. */
  palette: string[]
  /** Share of chromatic colors within ΔE 10 of a brand color (null with no chromatic colors). */
  onBrandColors: number | null
  brandFonts: boolean
  cssParseError: string | null
}

const toOklch = converter('oklch')
const de = differenceCiede2000()

/** The CSS of a generated page: every <style> block plus inline style attributes as declarations. */
export function cssOf(html: string): string {
  const blocks = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1])
  const inline = [...html.matchAll(/\sstyle="([^"]*)"/gi)].map((m, i) => `.__inline${i}{${m[1]}}`)
  return [...blocks, ...inline].join('\n')
}

const firstFamily = (v: string) => {
  const f = v.split(',')[0]?.trim().replace(/^['"]|['"]$/g, '')
  return f ? f.toLowerCase() : null
}

export function slopScore(html: string, brand: Brand): SlopScore {
  const css = cssOf(html)
  const out: SlopScore = { displayFont: null, bodyFont: null, genericDisplay: false, genericBody: false, gradients: 0, purple: false, palette: [], onBrandColors: null, brandFonts: false, cssParseError: null }
  const vars = new Map<string, string>()
  const fonts: { selector: string; family: string }[] = []
  const colors: string[] = []
  let root: postcss.Root
  try {
    root = postcss.parse(css)
  } catch (e) {
    return { ...out, cssParseError: (e as Error).message.slice(0, 200) }
  }
  root.walkDecls((d) => {
    if (d.prop.startsWith('--')) vars.set(d.prop, d.value)
  })
  const resolve = (v: string, depth = 0): string => (depth > 5 ? v : v.replace(/var\((--[\w-]+)(?:,\s*([^)]+))?\)/g, (_, n: string, fb?: string) => resolve(vars.get(n) ?? fb ?? '', depth + 1)))
  root.walkDecls((d) => {
    const value = resolve(d.value)
    out.gradients += (value.match(/(linear|radial|conic)-gradient\(/g) ?? []).length
    if (d.prop === 'font-family' || d.prop === 'font') {
      const sel = (d.parent as postcss.Rule | undefined)?.selector ?? ''
      const fam = d.prop === 'font' ? value.replace(/^.*?\d[\w%.]*(\/[\w.]+)?\s+/, '') : value
      fonts.push({ selector: sel, family: fam })
    }
    valueParser(value).walk((n) => {
      if (n.type === 'word' && /^#[0-9a-f]{3,8}$/i.test(n.value)) colors.push(n.value)
      if (n.type === 'function' && /^(rgba?|hsla?|oklch|oklab|hwb|lab|lch)$/.test(n.value)) {
        colors.push(valueParser.stringify(n))
        return false
      }
    })
  })
  const pick = (re: RegExp) => fonts.find((f) => f.selector.split(',').some((s) => re.test(s.trim())))?.family
  const body = pick(/^(body|html|:root|\*)$/) ?? fonts[0]?.family
  const display = pick(/^(h1|h2|\.hero\b|\.headline|\.display|\.title)/) ?? body
  out.bodyFont = body ? firstFamily(body) : null
  out.displayFont = display ? firstFamily(display) : null
  out.genericBody = !out.bodyFont || GENERIC_FONTS.includes(out.bodyFont)
  out.genericDisplay = !out.displayFont || GENERIC_FONTS.includes(out.displayFont)

  const chromatic = new Map<string, ReturnType<typeof parseColor>>()
  for (const c of colors) {
    const p = parseColor(c)
    if (!p) continue
    const o = toOklch(p)
    if ((o.c ?? 0) < 0.04 || (p.alpha ?? 1) < 0.15) continue
    chromatic.set(c.toLowerCase(), p)
    const h = o.h ?? 0
    if (h >= 260 && h <= 310 && (o.c ?? 0) >= 0.08) out.purple = true
  }
  out.palette = [...chromatic.keys()]
  const brandColors = brand.colors.map((c) => parseColor(c)!).filter(Boolean)
  if (chromatic.size) out.onBrandColors = [...chromatic.values()].filter((c) => brandColors.some((b) => de(c!, b) < 10)).length / chromatic.size
  const used = new Set(fonts.map((f) => firstFamily(f.family)))
  out.brandFonts = used.has(brand.display.toLowerCase()) && used.has(brand.body.toLowerCase())
  return out
}
