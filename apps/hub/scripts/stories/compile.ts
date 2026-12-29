/**
 * Lab stories (ADR 0034): Markdown with typed directives in `content/stories/*.md`, compiled into
 *   - the article HTML that the story's hub page carries pre-rendered (crawlers and readers without JS see it all),
 *   - a clean Markdown copy for answer engines and agents (`/stories/<slug>.md`),
 *   - head tags: canonical, Open Graph, TechArticle JSON-LD and Highwire `citation_*` (Google Scholar).
 *
 * Directives:
 *   {{num key}}                                   a number from refs.ts (unknown keys throw)
 *   :::figure scene=<track> view=<iso|flat|sequence|chart|3d> step=<n>   an explainer frame, captured by stories:figures
 *   caption, in Markdown
 *   :::
 *   :::table <key>                                a table from tables.ts
 *   caption
 *   :::
 *   {{cite id}}                                   a linked citation to an outside source in citations.json, listed
 *                                                 under References (figures from it: {{num cite.<id>.<key>}})
 *   :::quote <id>                                 the source's one short quotable line, attributed
 *   :::
 *   :::stack <id> <part>                          the Stack itself, from packages/tracks/src/stacks.ts: explainer,
 *   caption                                       flow, defaults, measured, needs, start, releases, promises,
 *   :::                                           independence (tables or boxes; they follow the Stacks page)
 *   :::experiment <track> <id>                    a lab experiment: its question, linked to its lab section
 *   :::
 *   :::screen <id>                                a screenshot of Assay Platform from its tour (src/platform-data.ts)
 *   caption
 *   :::
 *   :::platform <part>                            Assay Platform itself: explainer, includes, compare, sends, start
 *   caption                                       (tables or boxes; the same facts as /platform/)
 *   :::
 *   :::station <id>                               a product shot of a Stack's station (src/station-shots.ts)
 *   caption
 *   :::
 * Long stories are split into parts with `## Part <n>. <title>` headings and `###` sections; a contents list is built
 * from them. A frame (scene, view, step) appears once: never the hero again, never twice.
 * Front matter `hero: <scene> <view> <step>` names the featured image: an explainer frame shown on /stories/, under
 * the story's header and on its share card; `hero: screen <id>` names a Platform screenshot instead.
 */
import { SITE_PATHS } from '@stackassay/lab-kit'
import { EXPLAINERS, OPEN_SOURCE, STACK_INDEPENDENCE, STACK_PROMISES, STACK_RELEASES, STACKS, TRACKS } from '@stackassay/tracks'
import MarkdownIt from 'markdown-it'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { openInChatGpt, openInClaude } from '../../src/agent-links'
import { storyActions, storyBook, storyOffer } from './pills'
import { BOOKS, bookPath } from '@stackassay/pages/books'
import { CARD_VERSION, shortHash } from '../../src/seo'
import { citations, refs, REPO, type Citation, type Ref } from './refs'
import { tables, type StoryTable } from './tables'
import { PLATFORM_COMPARISON, PLATFORM_EXPLAINER, PLATFORM_HERO, PLATFORM_INCLUDES, PLATFORM_INSTALL, PLATFORM_SENDS, PLATFORM_TOUR } from '../../src/platform-data'
import { STATION_SHOT_SOURCE, STATION_SHOTS, stationShotPath } from '../../src/station-shots'

export const SITE_ORIGIN = 'https://stackassay.com'
export const CONTENT = join(REPO, 'apps/hub/content/stories')
export const LICENCE = { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' }
export const AUTHOR = 'Stack Assay'

export interface StoryMeta {
  slug: string
  title: string
  subtitle: string
  date: string
  updated: string
  version: number
  kind: string
  tracks: string[]
  stacks: string[]
  /** The order on /stories/ and in feeds: highest first. */
  number: number
  /** The page's description for a search result (160 characters at most); else the abstract's first sentence. */
  description?: string
  /** The featured image: an explainer frame, or with scene `screen`, the Platform screenshot named in view (step 0). */
  hero: { scene: string; view: string; step: number }
}

export interface Hero { file: string; alt: string }

export interface Figure { n: number; file: string; scene: string; view: string; step: number; alt: string; caption: string }

/** A part of a long story (`## Part …`), with its prose word count and whether it presents a Stack. */
export interface Part { title: string; words: number; stack: boolean }

/** Explainer views a figure can show: the four drawn views and the 3D model (captured from the hub's Scene3D). */
export const VIEWS_ALLOWED = ['iso', 'flat', 'sequence', 'chart', '3d'] as const
/** Views that draw all of a scene's steps in one picture. */
const WHOLE_VIEWS: string[] = ['chart', 'sequence']

export const PLATFORM_PARTS = ['explainer', 'includes', 'compare', 'sends', 'start'] as const
/** The scene name a hero uses for a Platform screenshot. */
export const SCREEN = 'screen'
const SCREENS = [PLATFORM_HERO, ...PLATFORM_TOUR]
export const screenPath = (id: string) => `/platform/screens/${id}.webp`
export const STACK_PARTS = ['explainer', 'flow', 'defaults', 'measured', 'needs', 'start', 'releases', 'promises', 'independence'] as const

export interface Compiled {
  meta: StoryMeta
  abstract: string
  keyFindings: string[]
  description: string
  readingMinutes: number
  html: string
  markdown: string
  head: string
  /** Prose only (no tables, code or references), for the overlap check. */
  text: string
  refsUsed: string[]
  figures: Figure[]
  hero: Hero
  /** Outside sources cited, in order of first use. */
  cited: Citation[]
  /** Prose words (abstract, findings, body, captions; no tables or boxes). */
  words: number
  /** Parts in order; a story without `## Part` headings has one untitled part. */
  parts: Part[]
  /** The Stack blocks placed, as `<id> <part>` (Platform's as `platform <part>`). */
  stackBlocks: string[]
  /** Platform screenshots placed as figures, by id (the hero not included). */
  screens: string[]
  /** Station product shots placed as figures, by id. */
  stationShots: string[]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const slugify = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const storyUrl = (slug: string) => `${SITE_ORIGIN}/stories/${slug}/`
export const figurePath = (scene: string, view: string, step: number) => `/stories/figures/${scene}-${view}-${step}.png`

export function parseFrontMatter(src: string): { meta: Record<string, string>; body: string } {
  const m = src.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) throw new Error('a story starts with front matter between --- lines')
  const meta: Record<string, string> = {}
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z]+):\s*(.*)$/)
    if (kv) meta[kv[1]] = kv[2].trim()
  }
  return { meta, body: src.slice(m[0].length) }
}

function toMeta(raw: Record<string, string>): StoryMeta {
  for (const k of ['slug', 'title', 'subtitle', 'date', 'version', 'kind', 'number', 'hero']) if (!raw[k]) throw new Error(`front matter needs ${k}`)
  const [scene, view, step] = raw.hero.split(/\s+/)
  const list = (s?: string) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : [])
  const meta: StoryMeta = {
    slug: raw.slug, title: raw.title, subtitle: raw.subtitle, ...(raw.description ? { description: raw.description } : {}), date: raw.date, updated: raw.updated || raw.date, version: Number(raw.version),
    kind: raw.kind, tracks: list(raw.tracks), stacks: list(raw.stacks), number: Number(raw.number),
    hero: { scene, view, step: Number(step) },
  }
  if (scene === SCREEN) {
    if (!SCREENS.some((x) => x.id === view)) throw new Error(`${raw.slug}: bad hero ${raw.hero}`)
    meta.hero.step = 0
  } else if (!EXPLAINERS[scene] || !(VIEWS_ALLOWED as readonly string[]).includes(view) || !(Number(step) >= 1)) throw new Error(`${raw.slug}: bad hero ${raw.hero}`)
  for (const t of meta.tracks) if (!TRACKS.some((x) => x.id === t)) throw new Error(`${meta.slug}: unknown track ${t}`)
  for (const s of meta.stacks) if (!STACKS.some((x) => x.id === s)) throw new Error(`${meta.slug}: unknown Stack ${s}`)
  return meta
}

/** Split out the Abstract and Key findings sections the format requires. */
function frontSections(body: string): { abstract: string; keyFindings: string[]; rest: string } {
  const abs = body.match(/^## Abstract\n\n([\s\S]*?)\n(?=## )/m)
  const kf = body.match(/^## Key findings\n\n([\s\S]*?)\n(?=## )/m)
  if (!abs || !kf) throw new Error('a story has ## Abstract and ## Key findings sections, in that order, before the body')
  const keyFindings = kf[1].split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim())
  return { abstract: abs[1].trim(), keyFindings, rest: body.replace(abs[0], '').replace(kf[0], '') }
}

const NUM = /\{\{num ([a-z0-9.-]+)\}\}/g

/**
 * A number in the prose is marked as it is filled in, so the page can say where it came from (a number opens to its
 * record). The marks are three private-use characters around the number, one of them naming it by its place in
 * `marked`; they carry no letters or digits, so headings' ids, word counts and escaping read as if they were not
 * there. The page's HTML turns each into a span (`numSpans`); every other output has them taken out (`unmark`).
 */
const M_OPEN = '\uE000'
const M_MID = '\uE001'
const M_CLOSE = '\uE002'
const M_BASE = 0xe100
const MARKED = new RegExp(`${M_OPEN}([\\uE100-\\uF8FF])${M_MID}([^${M_CLOSE}]*)${M_CLOSE}`, 'g')
export const unmark = (s: string): string => s.replace(MARKED, '$2')

function resolveNums(s: string, all: Record<string, Ref>, used: Set<string>, slug: string, marked: string[]): string {
  return s.replace(NUM, (_, key: string) => {
    const r = all[key]
    if (!r) throw new Error(`${slug}: unknown reference {{num ${key}}}`)
    used.add(key)
    let i = marked.indexOf(key)
    if (i < 0) i = marked.push(key) - 1
    if (M_BASE + i > 0xf8ff) throw new Error(`${slug}: more numbers than the marks can name`)
    return `${M_OPEN}${String.fromCharCode(M_BASE + i)}${M_MID}${r.text}${M_CLOSE}`
  })
}

/** The labs a number's source names, by the track each belongs to. */
const LAB_TRACKS: Record<string, string> = { 'Harness lab': 'agent-harnesses', 'Factory lab': 'software-factories', 'Agent simulation lab': 'agent-simulation', 'Model migration lab': 'model-migration' }

/** Where a number's record can be opened: an outside source's own page, or the lab's experiment the source names. Undefined when neither is known. */
export function refHref(r: Ref): string | undefined {
  if (r.href) return r.href
  const m = /^([A-Z][A-Za-z ]+ lab), (Experiment \d+)\b/.exec(r.source)
  const t = m && TRACKS.find((x) => x.id === LAB_TRACKS[m[1]])
  const e = t?.experiments.find((x) => x.kicker === m![2] || x.kicker.startsWith(`${m![2]},`))
  return t && e ? `${labPath(t.id)}#${e.id}` : undefined
}

/** The page's HTML with every number's span taken out again: for an output with no script to open it (a book). */
export const plainNums = (html: string): string => html.replace(/<span class="story-num"[^>]*>([^<]*)<\/span>/g, '$1')

/** Tags a marked number is left plain inside: a link, a heading, code, and anything that is itself a control. */
const NO_SPAN = new Set(['a', 'h1', 'h2', 'h3', 'h4', 'code', 'pre', 'button'])

/**
 * The page's HTML with each marked number as a span that carries its source in words and, where there is one, the
 * address its record opens at. Inside a tag's own attributes, a link, a heading or code the number stays plain.
 */
export function numSpans(html: string, marked: string[], all: Record<string, Ref>): string {
  let skip = 0
  return html
    .split(/(<[^>]*>)/)
    .map((piece) => {
      if (piece.startsWith('<')) {
        const tag = /^<\/?([a-z0-9]+)/i.exec(piece)?.[1].toLowerCase()
        if (tag && NO_SPAN.has(tag)) skip += piece.startsWith('</') ? -1 : 1
        return unmark(piece)
      }
      if (skip > 0) return unmark(piece)
      return piece.replace(MARKED, (_, at: string, text: string) => {
        const r = all[marked[at.charCodeAt(0) - M_BASE]]
        const href = r && refHref(r)
        return r ? `<span class="story-num" data-src="${esc(r.source)}"${href ? ` data-href="${esc(href)}"` : ''}>${text}</span>` : text
      })
    })
    .join('')
}

const CITE = /\{\{cite ([a-z0-9-]+)\}\}/g
const yearOf = (d: string) => d.slice(0, 4)

/** `{{cite id}}` → a Markdown link "Who, year" (the story supplies the brackets) to the source; records the order of first use. */
function resolveCites(s: string, cited: Citation[], slug: string): string {
  const all = citations()
  return s.replace(CITE, (_, id: string) => {
    const c = all.find((x) => x.id === id)
    if (!c) throw new Error(`${slug}: unknown citation {{cite ${id}}}`)
    if (!cited.includes(c)) cited.push(c)
    return `[${c.who}, ${yearOf(c.date)}](${c.url})`
  })
}

const absolute = (md: string) => md.replace(/\]\((\/[^)]*)\)/g, (_, p: string) => `](${SITE_ORIGIN}${p})`)

function tableHtml(t: StoryTable, n: number, caption: string, md: MarkdownIt): string {
  const head = t.head.map((h, i) => `<th scope="col"${t.numeric?.[i] ? ' class="num"' : ''}>${esc(h)}</th>`).join('')
  // Cells are plain text, except `code`, which data such as a Stack's copy uses for commands and file names.
  const cell = (c: string) => esc(c).replace(/`([^`]+)`/g, '<code>$1</code>')
  const rows = t.rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${cell(c)}</th>` : `<td${t.numeric?.[i] ? ' class="num"' : ''}>${cell(c)}</td>`)).join('')}</tr>`).join('')
  return `<figure class="story-table" id="table-${n}"><figcaption><span class="label">Table ${n}.</span> ${md.renderInline(caption)}</figcaption><div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div><p class="source">Source: ${esc(t.source)}</p></figure>`
}

function tableMd(t: StoryTable, n: number, caption: string): string {
  const row = (r: string[]) => `| ${r.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`
  return `**Table ${n}.** ${caption}\n\n${row(t.head)}\n| ${t.head.map((_, i) => (t.numeric?.[i] ? '---:' : '---')).join(' | ')} |\n${t.rows.map(row).join('\n')}\n\nSource: ${t.source}`
}

function figureAlt(scene: string, step: number): string {
  const e = EXPLAINERS[scene]
  const st = e?.scene.steps[step - 1]
  if (!e || !st) throw new Error(`no explainer step ${scene} ${step}`)
  return `${e.scene.title}, step ${step}: ${st.title}. ${st.body}`
}

const PART = /^Part \d+\.\s/

function md(): MarkdownIt {
  const m = new MarkdownIt({ html: true, linkify: false, typographer: false })
  // Ids on headings, so every section has a URL.
  m.core.ruler.push('heading_ids', (state) => {
    const tokens = state.tokens
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]
      if (t.type === 'heading_open' && (t.tag === 'h2' || t.tag === 'h3')) {
        t.attrSet('id', slugify(tokens[i + 1].content))
        if (t.tag === 'h2' && PART.test(tokens[i + 1].content)) t.attrSet('class', 'part')
      }
    }
  })
  return m
}


/** The lab page for a track (its app's public path), e.g. /labs/harnesses/. */
export function labPath(trackId: string): string {
  const t = TRACKS.find((x) => x.id === trackId)
  const port = t ? Number(new URL(t.appUrl).port) : NaN
  const p = SITE_PATHS[port]
  if (!p) throw new Error(`no lab path for track ${trackId}`)
  return p
}

interface Box { title: string; html: string; md: string }

/** A Stack block: a table (explainer, defaults, measured) or a box (flow, needs, start, releases, promises, independence). */
function stackBlock(id: string, part: string, m: MarkdownIt): StoryTable | Box {
  const s = STACKS.find((x) => x.id === id)
  if (!s) throw new Error(`unknown Stack ${id}`)
  const t = TRACKS.find((x) => x.id === s.track)!
  const exp = (e: string) => t.experiments.find((x) => x.id === e)?.kicker ?? e
  const src = `The ${s.name} Stack, as of ${s.asOf} (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/`
  const list = (items: string[], tag = 'ul') => ({ html: `<${tag}>${items.map((x) => `<li>${m.renderInline(x)}</li>`).join('')}</${tag}>`, md: items.map((x, i) => `${tag === 'ol' ? `${i + 1}.` : '-'} ${x}`).join('\n') })
  switch (part) {
    case 'explainer':
      return { head: ['', 'The category', 'This Stack'], rows: s.explainer.map((r) => [r.label, r.category, r.stack]), source: src, refs: [] }
    case 'defaults':
      return { head: ['Default', 'The evidence', 'From'], rows: s.defaults.map((d) => [d.pick, d.why, exp(d.experiment)]), source: src, refs: [] }
    case 'measured':
      return { head: ['Measured as an arm in its own lab', 'Result', 'From'], rows: s.measured.map((x) => [x.label, x.value, exp(x.experiment)]), numeric: [false, true, false], source: `${src}; ${s.armNote}`, refs: [] }
    case 'flow':
      return { title: s.flowTitle, ...list(s.flow, 'ol') }
    case 'needs':
      return { title: 'What it needs from your team', ...list(s.needs) }
    case 'promises':
      return { title: 'What comes with every Stack', ...list(STACK_PROMISES.map((p) => `**${p.title}.** ${p.detail}`)) }
    case 'independence':
      return { title: 'How selling a Stack is kept from bending the measurements', ...list(STACK_INDEPENDENCE) }
    case 'start': {
      const pkg = STACK_RELEASES.find((r) => r.id === id)?.package
      if (!pkg || !s.start) throw new Error(`Stack ${id} has no install commands`)
      const code = [`npm i -D ${pkg}`, ...s.start].join('\n')
      return { title: 'Install and first run', html: `<pre><code>${esc(code)}</code></pre>`, md: '```sh\n' + code + '\n```' }
    }
    case 'releases': {
      const rel = STACK_RELEASES.find((r) => r.id === id)
      if (!rel?.releases.length) throw new Error(`Stack ${id} has no releases`)
      return {
        title: 'Release history',
        // The newest release shows; the rest fold under Earlier releases, as on the Stack's page (the founder,
        // 2026-12-08). A book prints them all (books/assemble.ts unfolds them).
        html: (() => {
          const one = (r: (typeof rel.releases)[number]) => `<h4>${esc(r.version)} <span class="when">${esc(r.date)}</span></h4><ul>${r.notes.map((n) => `<li>${m.renderInline(n)}</li>`).join('')}</ul>`
          const [latest, ...earlier] = rel.releases
          return one(latest) + (earlier.length ? `<details class="earlier"><summary>Earlier releases (${earlier.length})</summary>${earlier.map(one).join('')}</details>` : '')
        })(),
        md: rel.releases.map((r) => `**${r.version}** (${r.date})\n\n${r.notes.map((n) => `- ${n}`).join('\n')}`).join('\n\n'),
      }
    }
    default:
      throw new Error(`unknown Stack part ${part} (one of ${STACK_PARTS.join(', ')})`)
  }
}

/** An Assay Platform block: a table (explainer, compare) or a box (includes, sends, start), from the page's own data. */
function platformBlock(part: string, m: MarkdownIt): StoryTable | Box {
  const src = 'Assay Platform, the same data as stackassay.com/platform/ (apps/hub/src/platform-data.ts)'
  const list = (items: string[]) => ({ html: `<ul>${items.map((x) => `<li>${m.renderInline(x)}</li>`).join('')}</ul>`, md: items.map((x) => `- ${x}`).join('\n') })
  switch (part) {
    case 'explainer':
      return { head: ['', 'Measuring your AI stack yourself', 'Assay Platform'], rows: PLATFORM_EXPLAINER.map((r) => [r.label, r.category, r.platform]), source: src, refs: [] }
    case 'compare':
      return { head: ['', 'A Stack', 'Assay Platform'], rows: PLATFORM_COMPARISON.map(([f, a, b]) => [f, ...[a, b].map((v) => (v === true ? 'Yes' : v === false ? 'No' : v))]), source: src, refs: [] }
    case 'includes':
      return { title: 'What an install holds', ...list(PLATFORM_INCLUDES) }
    case 'sends':
      return { title: 'What Platform sends us', ...list([...PLATFORM_SENDS, 'Nothing reports usage, runs or errors to us. The full list is on [Privacy](/privacy/#software).']) }
    case 'start': {
      const code = PLATFORM_INSTALL.join('\n')
      return { title: 'Install and first start', html: `<pre><code>${esc(code)}</code></pre>`, md: '```sh\n' + code + '\n```' }
    }
    default:
      throw new Error(`unknown Platform part ${part} (one of ${PLATFORM_PARTS.join(', ')})`)
  }
}

const DEMO_NOTE = 'From a demo instance of Assay Platform. Tallowbrook is a made-up business and its runs are sample data; everything else on the screen is Platform as it ships.'

const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length

export function compileStory(src: string): Compiled {
  const { meta: raw, body } = parseFrontMatter(src)
  const meta = toMeta(raw)
  const all = refs()
  const used = new Set<string>()
  const cited: Citation[] = []
  const marked: string[] = []
  const { abstract: absSrc, keyFindings: kfSrc, rest } = frontSections(body)
  const resolve = (x: string) => resolveCites(resolveNums(x, all, used, meta.slug, marked), cited, meta.slug)
  // The marked copies go into the page's HTML; everything else reads the plain ones.
  const abstractM = resolve(absSrc)
  const keyFindingsM = kfSrc.map(resolve)
  const abstract = unmark(abstractM)
  const keyFindings = keyFindingsM.map(unmark)
  const m = md()

  // Directives → two targets: HTML blocks for the page, plain Markdown for the download.
  const figures: Figure[] = []
  const screens: string[] = []
  const stationShots: string[] = []
  let figN = 0
  let tableN = 0
  let boxN = 0
  const stackBlocks: string[] = []
  const parts: Part[] = [{ title: '', words: 0, stack: false }]
  const part = () => parts[parts.length - 1]
  const frames = new Set([`${meta.hero.scene} ${meta.hero.view} ${meta.hero.step}`])
  /** Count prose into the part it sits in, opening a new part at each `## Part` heading. */
  const countProse = (b: string) => {
    for (const piece of b.split(/^(?=## Part \d+\.\s)/m)) {
      const h = piece.match(/^## (Part \d+\.\s.*)$/m)
      if (h && piece.startsWith('## Part')) parts.push({ title: h[1].trim(), words: 0, stack: false })
      part().words += wordCount(piece.replace(/```[\s\S]*?```/g, ' ').replace(/^\|.*$/gm, ' ').replace(/^#+ .*$/gm, ' '))
    }
  }
  const htmlParts: string[] = []
  const mdParts: string[] = []
  const textParts: string[] = []
  const blocks = resolve(rest).split(/^(:::[a-z]+[^\n]*\n(?:[\s\S]*?\n)??:::)$/m)
  for (const b of blocks) {
    const d = b.match(/^:::([a-z]+)[ \t]*([^\n]*)\n(?:([\s\S]*?)\n)??:::$/)
    if (!d) {
      htmlParts.push(m.render(b))
      mdParts.push(absolute(b.trim()))
      textParts.push(b.replace(/```[\s\S]*?```/g, ' ').replace(/^\|.*$/gm, ' ').replace(/^## References[\s\S]*$/m, ' '))
      countProse(b)
      continue
    }
    const [, kind, args, caption = ''] = d
    part().words += wordCount(caption)
    if (kind === 'figure') {
      const a = Object.fromEntries(args.split(/\s+/).filter(Boolean).map((kv) => kv.split('=')))
      const step = Number(a.step)
      if (!EXPLAINERS[a.scene] || !(VIEWS_ALLOWED as readonly string[]).includes(a.view) || !(step >= 1)) throw new Error(`${meta.slug}: bad figure ${args}`)
      const frame = `${a.scene} ${a.view} ${step}`
      if (frames.has(frame)) throw new Error(`${meta.slug}: figure ${frame} repeats ${frame === [...frames][0] ? 'the hero' : 'an earlier figure'}; show another step or view`)
      frames.add(frame)
      // The chart and sequence views draw every step in one picture (only the highlight moves), so a second one repeats it.
      if (WHOLE_VIEWS.includes(a.view) && [...frames].filter((x) => x.startsWith(`${a.scene} ${a.view} `)).length > 1)
        throw new Error(`${meta.slug}: the ${a.view} view of ${a.scene} shows every step at once; use it once and pick iso, flat or 3d for other steps`)
      const f: Figure = { n: ++figN, file: figurePath(a.scene, a.view, step), scene: a.scene, view: a.view, step, alt: figureAlt(a.scene, step), caption: caption.trim() }
      figures.push(f)
      const sceneTitle = EXPLAINERS[a.scene].scene.title
      htmlParts.push(
        `<figure class="story-figure" id="figure-${f.n}"><img src="${f.file}" alt="${esc(f.alt)}" width="1200" loading="lazy" decoding="async"><figcaption><span class="label">Figure ${f.n}.</span> ${m.renderInline(f.caption)}</figcaption>` +
          `<p class="source">From the explainer “${esc(sceneTitle)}”, step ${step}, on <a href="/tracks/${a.scene}/#explainers">the track page</a>; its numbers are cited in the scene’s sources.</p></figure>`,
      )
      mdParts.push(`![${f.alt.replace(/[[\]]/g, '')}](${SITE_ORIGIN}${f.file})\n\n**Figure ${f.n}.** ${absolute(f.caption)}`)
      textParts.push(f.caption)
    } else if (kind === 'screen') {
      const id = args.trim()
      const t = PLATFORM_TOUR.find((x) => x.id === id)
      if (!t) throw new Error(`${meta.slug}: unknown screen ${id}`)
      if (id === meta.hero.view && meta.hero.scene === SCREEN) throw new Error(`${meta.slug}: screen ${id} repeats the hero`)
      if (screens.includes(id)) throw new Error(`${meta.slug}: screen ${id} repeats an earlier figure`)
      screens.push(id)
      const n = ++figN
      const cap = caption.trim()
      htmlParts.push(
        `<figure class="story-figure${t.narrow ? ' narrow' : ''}" id="figure-${n}"><img src="${screenPath(id)}" alt="${esc(t.alt)}" width="${t.w / 2}" height="${t.h / 2}" loading="lazy" decoding="async"><figcaption><span class="label">Figure ${n}.</span> ${m.renderInline(cap)}</figcaption>` +
          `<p class="source">${esc(DEMO_NOTE)} The same screen is on <a href="/platform/#tour">the Platform page</a>.</p></figure>`,
      )
      mdParts.push(`![${t.alt.replace(/[[\]]/g, '')}](${SITE_ORIGIN}${screenPath(id)})\n\n**Figure ${n}.** ${absolute(cap)}`)
      textParts.push(cap)
    } else if (kind === 'station') {
      const id = args.trim()
      const t = STATION_SHOTS.find((x) => x.id === id)
      if (!t) throw new Error(`${meta.slug}: unknown station shot ${id}`)
      if (stationShots.includes(id)) throw new Error(`${meta.slug}: station shot ${id} repeats an earlier figure`)
      stationShots.push(id)
      // Where the shot was taken and the link to the Stack's station are the Stack's own words (src/station-shots.ts).
      const source = STATION_SHOT_SOURCE[t.stack]
      if (!source) throw new Error(`${meta.slug}: station shot ${id} is of ${t.stack}, which has no entry in STATION_SHOT_SOURCE`)
      const n = ++figN
      const cap = caption.trim()
      const file = stationShotPath(id)
      htmlParts.push(
        `<figure class="story-figure${t.narrow ? ' narrow' : ''}" id="figure-${n}"><img src="${file}" alt="${esc(t.alt)}" width="${t.w / 2}" height="${t.h / 2}" loading="lazy" decoding="async"><figcaption><span class="label">Figure ${n}.</span> ${m.renderInline(cap)}</figcaption>` +
          `<p class="source">${esc(source.note)} <a href="/stacks/${t.stack}/station/">${esc(source.link)}</a>.</p></figure>`,
      )
      mdParts.push(`![${t.alt.replace(/[[\]]/g, '')}](${SITE_ORIGIN}${file})\n\n**Figure ${n}.** ${absolute(cap)}`)
      textParts.push(cap)
    } else if (kind === 'platform') {
      const which = args.trim()
      const block = platformBlock(which, m)
      stackBlocks.push(`platform ${which}`)
      part().stack = true
      if ('head' in block) {
        tableN++
        htmlParts.push(tableHtml(block, tableN, caption.trim(), m))
        mdParts.push(tableMd(block, tableN, absolute(caption.trim())))
      } else {
        boxN++
        const cap = caption.trim()
        htmlParts.push(`<figure class="story-box" id="box-${boxN}"><figcaption><span class="label">Box ${boxN}.</span> ${esc(block.title)}${cap ? `. ${m.renderInline(cap)}` : ''}</figcaption><div class="box-body">${block.html}</div></figure>`)
        mdParts.push(`**Box ${boxN}. ${block.title}.**${cap ? ` ${absolute(cap)}` : ''}\n\n${block.md}`)
      }
      textParts.push(caption)
    } else if (kind === 'table') {
      const t = tables()[args.trim()]
      if (!t) throw new Error(`${meta.slug}: unknown table ${args.trim()}`)
      tableN++
      for (const k of t.refs) used.add(k)
      htmlParts.push(tableHtml(t, tableN, caption.trim(), m))
      mdParts.push(tableMd(t, tableN, absolute(caption.trim())))
      textParts.push(caption)
    } else if (kind === 'quote') {
      const c = citations().find((x) => x.id === args.trim())
      if (!c?.quote) throw new Error(`${meta.slug}: no quote for ${args.trim()}`)
      if (!cited.includes(c)) cited.push(c)
      const by = `${c.who}, “${c.title}” (${yearOf(c.date)})`
      htmlParts.push(`<blockquote class="story-quote"><p>“${esc(c.quote)}”</p><footer><a href="${c.url}">${esc(by)}</a></footer></blockquote>`)
      mdParts.push(`> “${c.quote}”\n>\n> ${by}, ${c.url}`)
    } else if (kind === 'stack') {
      const [id, which] = args.trim().split(/\s+/)
      const block = stackBlock(id, which, m)
      stackBlocks.push(`${id} ${which}`)
      part().stack = true
      if ('head' in block) {
        tableN++
        htmlParts.push(tableHtml(block, tableN, caption.trim(), m))
        mdParts.push(tableMd(block, tableN, absolute(caption.trim())))
      } else {
        boxN++
        const cap = caption.trim()
        htmlParts.push(`<figure class="story-box" id="box-${boxN}"><figcaption><span class="label">Box ${boxN}.</span> ${esc(block.title)}${cap ? `. ${m.renderInline(cap)}` : ''}</figcaption><div class="box-body">${block.html}</div></figure>`)
        mdParts.push(`**Box ${boxN}. ${block.title}.**${cap ? ` ${absolute(cap)}` : ''}\n\n${block.md}`)
      }
      textParts.push(caption)
    } else if (kind === 'experiment') {
      const [trackId, id] = args.trim().split(/\s+/)
      const t = TRACKS.find((x) => x.id === trackId)
      const e = t?.experiments.find((x) => x.id === id)
      if (!t || !e) throw new Error(`${meta.slug}: unknown experiment ${args.trim()}`)
      const href = `${labPath(trackId)}#${e.id}`
      const note = caption.trim()
      htmlParts.push(`<aside class="story-experiment" aria-label="${esc(e.kicker)}"><p class="title"><a href="${href}">${esc(e.kicker)}: ${esc(e.title)}</a></p><p>${esc(e.question)}</p>${note ? `<p class="note">${m.renderInline(note)}</p>` : ''}</aside>`)
      mdParts.push(`> **${e.kicker}: [${e.title}](${SITE_ORIGIN}${href}).** ${e.question}${note ? ` ${absolute(note)}` : ''}`)
      textParts.push(note)
    } else throw new Error(`${meta.slug}: unknown directive :::${kind}`)
  }

  // Contents, from the part (##) and section (###) headings, for stories long enough to need one.
  const heads = [...rest.replace(/```[\s\S]*?```/g, '').matchAll(/^(##|###) (.+)$/gm)].map((h) => ({ level: h[1].length, text: h[2].trim() }))
  const hasParts = parts.length > 1
  let toc = ''
  let tocMd = ''
  if (hasParts) {
    const items: string[] = []
    const mdItems: string[] = []
    let open = false
    for (const h of heads) {
      if (h.level === 2) {
        if (open) items.push('</ol></li>')
        items.push(`<li><a href="#${slugify(h.text)}">${esc(h.text)}</a><ol>`)
        open = true
        mdItems.push(`- [${h.text}](#${slugify(h.text)})`)
      } else {
        items.push(`<li><a href="#${slugify(h.text)}">${esc(h.text)}</a></li>`)
        mdItems.push(`  - [${h.text}](#${slugify(h.text)})`)
      }
    }
    if (open) items.push('</ol></li>')
    toc = `<nav class="story-toc" aria-labelledby="contents"><h2 id="contents">Contents</h2><ol>${items.join('').replace(/<ol><\/ol>/g, '')}</ol></nav>`
    tocMd = `## Contents\n\n${mdItems.join('\n')}\n\n`
  }

  const shot = meta.hero.scene === SCREEN ? SCREENS.find((x) => x.id === meta.hero.view)! : null
  const hero: Hero = shot ? { file: screenPath(shot.id), alt: shot.alt } : { file: figurePath(meta.hero.scene, meta.hero.view, meta.hero.step), alt: figureAlt(meta.hero.scene, meta.hero.step) }
  const refList = cited
    .map((c) => `<li>${esc(c.who)}. <a href="${c.url}">${esc(c.title)}</a>. ${esc(c.date)}.${c.kind === 'vendor' ? ' Vendor source.' : ''}</li>`)
    .join('')
  const refMd = cited.map((c) => `- ${c.who}. [${c.title}](${c.url}). ${c.date}.${c.kind === 'vendor' ? ' Vendor source.' : ''}`).join('\n')
  const words = [abstract, ...keyFindings, ...textParts].join(' ').split(/\s+/).filter(Boolean).length
  const readingMinutes = Math.max(1, Math.round(words / 230))
  const description = meta.description ?? abstract.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, '').split(/(?<=\.)\s/)[0].slice(0, 300)
  const url = storyUrl(meta.slug)
  const book = BOOKS.find((b) => b.story === meta.slug)
  const bookHref = book ? bookPath(book.slug) : undefined
  // The product the story ends in: Platform for the Lab to Platform story, the Stack for a story about one Stack.
  const oneStack = meta.stacks.length === 1 ? STACKS.find((x) => x.id === meta.stacks[0]) : undefined
  const product = meta.kind === 'Lab to Platform' ? { href: '/platform/', label: 'Assay Platform' } : oneStack ? { href: `/stacks/${oneStack.id}/`, label: `the ${oneStack.name.toLowerCase()} Stack` } : undefined
  // The same product under the title: what it does, a link to its page and that it is free and open source.
  const note = `${OPEN_SOURCE.short}.`
  const offer =
    meta.kind === 'Lab to Platform'
      ? { line: 'Assay Platform re-runs your own evals on your own machines on a schedule and names the task that got worse.', href: '/platform/', label: 'See Assay Platform', note }
      : oneStack && oneStack.status === 'available' && !oneStack.offSale
        ? { line: oneStack.pitch?.story ?? oneStack.pitch?.card ?? oneStack.summary, href: `/stacks/${oneStack.id}/`, label: `See the ${oneStack.name.toLowerCase()} Stack`, note }
        : undefined
  const mdUrl = `/stories/${meta.slug}.md`
  const usedRefs = [...used].sort()
  const sources = [...new Set(usedRefs.map((k) => all[k].source))].sort()
  const trackLinks = meta.tracks.map((t) => `<a href="/tracks/${t}/">${esc(TRACKS.find((x) => x.id === t)!.title)}</a>`)
  const year = meta.date.slice(0, 4)
  const bibtex = `@techreport{stackassay-${meta.slug},\n  title = {${meta.title}},\n  author = {{${AUTHOR}}},\n  institution = {${AUTHOR}},\n  year = {${year}},\n  month = {${Number(meta.date.slice(5, 7))}},\n  note = {Version ${meta.version}},\n  url = {${url}}\n}`
  const plainCite = `${AUTHOR} (${year}). ${meta.title}. Version ${meta.version}. ${url}`

  const htmlMarked =
    `<article class="story" lang="en">` +
    `<header class="story-head"><h1>${esc(meta.title)}</h1><p class="subtitle">${esc(meta.subtitle)}</p>` +
    (offer ? storyOffer(meta.slug, offer) : '') +
    `<dl class="story-meta"><div><dt>By</dt><dd>${AUTHOR}</dd></div><div><dt>Published</dt><dd><time datetime="${meta.date}">${meta.date}</time></dd></div>` +
    (meta.updated !== meta.date ? `<div><dt>Updated</dt><dd><time datetime="${meta.updated}">${meta.updated}</time></dd></div>` : '') +
    `<div><dt>Version</dt><dd>${meta.version}</dd></div><div><dt>Reading time</dt><dd>${readingMinutes} min</dd></div>` +
    (trackLinks.length ? `<div><dt>Track${trackLinks.length > 1 ? 's' : ''}</dt><dd>${trackLinks.join(', ')}</dd></div>` : '') +
    `<div><dt>Licence</dt><dd><a href="${LICENCE.url}" rel="license">${LICENCE.name}</a></dd></div></dl>` +
    `<p class="downloads">${storyActions(bookHref, mdUrl, openInClaude(mdUrl), openInChatGpt(mdUrl))}</p></header>` +
    (book ? storyBook(book.slug, book.title, product) : '') +
    `<figure class="story-hero"><img src="${hero.file}" alt="${esc(hero.alt)}" width="1200" decoding="async"></figure>` +
    `<section class="abstract" aria-labelledby="abstract"><h2 id="abstract">Abstract</h2>${m.render(abstractM)}</section>` +
    `<section class="key-findings" aria-labelledby="key-findings"><h2 id="key-findings">Key findings</h2><ul>${keyFindingsM.map((k) => `<li>${m.renderInline(k)}</li>`).join('')}</ul></section>` +
    toc +
    `<div class="story-body">${htmlParts.join('')}</div>` +
    (refList ? `<section aria-labelledby="references"><h2 id="references">References</h2><ol class="sources">${refList}</ol></section>` : '') +
    `<section aria-labelledby="where-the-numbers-come-from"><h2 id="where-the-numbers-come-from">Where the numbers come from</h2><p>Every number above is filled in when the page is built: lab numbers from the recorded data, outside figures from the references as their sources state them.</p><ul class="sources">${sources.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>` +
    `<section aria-labelledby="cite-this"><h2 id="cite-this">Cite this</h2><p>${esc(plainCite)}</p><pre><code>${esc(bibtex)}</code></pre><p>Text under <a href="${LICENCE.url}" rel="license">${LICENCE.name}</a>. Quote and reuse it with a link to this page.</p></section>` +
    `</article>`
  const html = numSpans(htmlMarked, marked, all)

  const markdownMarked =
    `# ${meta.title}\n\n${meta.subtitle}\n\n` +
    `By ${AUTHOR}. Published ${meta.date}${meta.updated !== meta.date ? `, updated ${meta.updated}` : ''}. Version ${meta.version}. Licence: ${LICENCE.name}. Web version: ${url}\n\n` +
    `![${hero.alt.replace(/[[\]]/g, '')}](${SITE_ORIGIN}${hero.file})\n\n` +
    `## Abstract\n\n${absolute(abstract)}\n\n## Key findings\n\n${keyFindings.map((k) => `- ${absolute(k)}`).join('\n')}\n\n` +
    tocMd +
    `${mdParts.filter(Boolean).join('\n\n')}\n\n` +
    (refMd ? `## References\n\n${refMd}\n\n` : '') +
    `## Where the numbers come from\n\n${sources.map((s) => `- ${s}`).join('\n')}\n\n` +
    `## Cite this\n\n${plainCite}\n\n\`\`\`bibtex\n${bibtex}\n\`\`\`\n`

  const markdown = unmark(markdownMarked)
  for (const f of figures) f.caption = unmark(f.caption)

  // The card's URL carries a hash of what it shows, so X and LinkedIn fetch a redrawn card again (seo.ts cardUrl)
  const og = `${SITE_ORIGIN}/stories/og/${meta.slug}.png?v=${shortHash(JSON.stringify([CARD_VERSION, meta.kind, meta.title, meta.hero]))}`
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: meta.title,
    alternativeHeadline: meta.subtitle,
    description,
    abstract: abstract.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'),
    author: { '@type': 'Organization', name: AUTHOR, url: SITE_ORIGIN + '/' },
    publisher: { '@type': 'Organization', name: AUTHOR, url: SITE_ORIGIN + '/' },
    datePublished: meta.date,
    dateModified: meta.updated,
    version: String(meta.version),
    inLanguage: 'en',
    license: LICENCE.url,
    isAccessibleForFree: true,
    url,
    mainEntityOfPage: url,
    image: og,
    wordCount: words,
    about: meta.tracks.map((t) => ({ '@type': 'Thing', name: TRACKS.find((x) => x.id === t)!.title, url: `${SITE_ORIGIN}/tracks/${t}/` })),
    encoding: [
      { '@type': 'MediaObject', encodingFormat: 'text/markdown', contentUrl: SITE_ORIGIN + mdUrl },
    ],
  }
  const d8 = (s: string) => s.replace(/-/g, '/')
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" type="text/markdown" href="${mdUrl}" title="Markdown" />`,
    `<link rel="alternate" type="application/atom+xml" href="/stories/feed.xml" title="Lab stories" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${og}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="article:published_time" content="${meta.date}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="citation_title" content="${esc(meta.title)}" />`,
    `<meta name="citation_author" content="${AUTHOR}" />`,
    `<meta name="citation_publication_date" content="${d8(meta.date)}" />`,
    `<meta name="citation_online_date" content="${d8(meta.updated)}" />`,
    `<meta name="citation_technical_report_institution" content="${AUTHOR}" />`,
    `<meta name="citation_language" content="en" />`,
    `<meta name="citation_abstract_html_url" content="${url}" />`,
    `<meta name="citation_fulltext_html_url" content="${url}" />`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')

  parts[0].words += wordCount([abstract, ...keyFindings].join(' '))
  const out: Compiled = { meta, abstract, keyFindings, description, readingMinutes, html, markdown, head, text: unmark([abstract, ...keyFindings, ...textParts].join('\n')), refsUsed: usedRefs, figures, hero, cited, words, parts: hasParts ? parts : [{ ...parts[0], words }], stackBlocks, screens, stationShots }
  // No mark may leave the compiler: a private-use character in any output is a bug here, not content.
  if (/[\uE000-\uF8FF]/.test(JSON.stringify(out))) throw new Error(`${meta.slug}: a number's mark was left in the output`)
  return out
}

/** Every story in content/stories, newest (highest number) first. */
export function compileAll(): Compiled[] {
  return readdirSync(CONTENT)
    .filter((f) => f.endsWith('.md'))
    .map((f) => compileStory(readFileSync(join(CONTENT, f), 'utf8')))
    .sort((a, b) => b.meta.number - a.meta.number)
}
