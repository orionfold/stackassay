import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { entries } from '../../src/entries'
import { storyOutputs } from './build'
import { EXPLAINERS } from '@stackassay/tracks'
import { LAB_TO_PLATFORM, MAX_OVERLAP, overlap, shingles, strayNumbers, TRACK_TO_STACK } from './check'
import { PLATFORM_TOUR } from '../../src/platform-data'
import { STATIONS } from '@stackassay/station/copy'
import { STATION_SHOT_SOURCE, STATION_SHOTS, stationShotPath } from '../../src/station-shots'
import { compileAll, compileStory, CONTENT, plainNums, refHref, SCREEN } from './compile'
import { figureKey, FIGURES_MANIFEST } from './figures-lib'
import { publicPaths } from './pages'
import { citations, refs } from './refs'

const HUB = join(import.meta.dirname, '..', '..')
const sources = readdirSync(CONTENT).filter((f) => f.endsWith('.md'))
const all = compileAll()

const story = (body: string) => `---\nslug: t\nnumber: 9\ntitle: T\nsubtitle: S\ndate: 2026-11-20\nversion: 1\nkind: Test\ntracks: agent-harnesses\nhero: agent-harnesses iso 1\n---\n\n## Abstract\n\n${body}\n\n## Key findings\n\n- One.\n\n## Body\n\nText.\n`

describe('lab stories (ADR 0034)', () => {
  it('gives every story with a book a place for the book form, with a link that works without script', () => {
    const withBook = compileAll().filter((c) => c.html.includes('class="story-book"'))
    expect(withBook.length).toBeGreaterThan(0)
    for (const c of withBook) {
      expect(c.html).toMatch(/<div class="story-book-form" data-book="[a-z-]+" data-title="[^"]+"><\/div>/)
      expect(c.html).toMatch(/<a href="\/books\/[a-z-]+\/">See what is inside<\/a>/)
    }
  })

  it('compiles every story, newest first, with unique slugs', () => {
    expect(all.length).toBe(sources.length)
    expect(new Set(all.map((s) => s.meta.slug)).size).toBe(all.length)
    expect(all.map((s) => s.meta.number)).toEqual([...all.map((s) => s.meta.number)].sort((a, b) => b - a))
  })

  it('fails on an unknown citation, and keeps every quote under 15 words', () => {
    expect(() => compileStory(story('As {{cite nope}} says.'))).toThrow(/unknown citation/)
    const s = compileStory(story('As surveyed ({{cite so-2026}}).'))
    expect(s.abstract).toContain('([Stack Overflow, 2026](https://survey.stackoverflow.co/2026/ai))')
    expect(s.html).toContain('id="references"')
    for (const c of citations()) {
      expect(c.url, c.id).toMatch(/^https:\/\//)
      if (c.quote) expect(c.quote.split(/\s+/).length, c.id).toBeLessThan(15)
    }
  })

  it('keeps the text after a directive with no body (a quote) in the story', () => {
    const src = story('A.').replace('Text.', 'Before.\n\n:::quote harness-bench\n:::\n\nAfter the quote.\n\n:::table players.agent-harnesses\nCaption.\n:::\n\nAfter the table.')
    const s = compileStory(src)
    expect(s.html).toMatch(/<\/blockquote><p>After the quote\.<\/p>/)
    expect(s.html).toContain('<p>After the table.</p>')
  })

  it('fails on an unknown data reference', () => {
    expect(() => compileStory(story('It cost {{num harness.nope}}.'))).toThrow(/unknown reference/)
    expect(compileStory(story('It cost {{num harness.hard.claude-code.cents}}.')).abstract).toMatch(/^It cost \d+\.\d\d¢\.$/)
  })

  it('leaves every number’s source on it in the page, and no mark of it anywhere else', () => {
    const all = refs()
    for (const c of compileAll()) {
      const spans = [...c.html.matchAll(/<span class="story-num" data-src="([^"]*)"(?: data-href="([^"]*)")?>([^<]*)<\/span>/g)]
      expect(spans.length, c.meta.slug).toBeGreaterThan(20)
      // Each span's number and source are a reference the story used, word for word.
      const used = c.refsUsed.map((k) => all[k])
      for (const [, src, href, text] of spans) {
        const ref = used.find((r) => r.text === text.replace(/&amp;/g, '&') && r.source.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;') === src)
        expect(ref, `${c.meta.slug}: ${text}`).toBeDefined()
        if (href) expect(href, `${c.meta.slug}: ${text}`).toBe(refHref(ref!)!.replace(/&/g, '&amp;'))
      }
      // A link to a lab's experiment goes to a section that lab has.
      for (const [, , href] of spans) if (href?.startsWith('/labs/')) expect(href).toMatch(/^\/labs\/[a-z-]+\/#[a-z0-9-]+$/)
      // Never inside a link or a heading, where a span would nest a control or change an address.
      expect(c.html).not.toMatch(/<a\b[^>]*>[^<]*<span class="story-num"/)
      expect(c.html).not.toMatch(/<h[1-4]\b[^>]*>[^<]*<span class="story-num"/)
      // The Markdown copy, the text, the description and the head carry the numbers plain.
      for (const out of [c.markdown, c.text, c.description, c.head, c.abstract, ...c.keyFindings, ...c.figures.map((f) => f.caption)]) {
        expect(out).not.toContain('story-num')
        expect(out).not.toMatch(/[\uE000-\uF8FF]/)
      }
      expect(plainNums(c.html)).not.toContain('story-num')
    }
  })

  it('has no money, percentage, ratio or duration written by hand', () => {
    expect(strayNumbers(story('It cost 0.37¢ and took 19 s, 91% cached, $0.40, 3.2×.'))).toEqual(['0.37¢', '19 s', '91%', '$0.40', '3.2×'])
    for (const f of sources) expect(strayNumbers(readFileSync(join(CONTENT, f), 'utf8')), f).toEqual([])
  })

  it(`does not repeat its track or Stack copy (under ${MAX_OVERLAP * 100}% shared 8-word runs)`, () => {
    expect(shingles('one two three four five six seven eight nine').size).toBe(2)
    for (const s of all) expect(overlap(s), s.meta.slug).toBeLessThan(MAX_OVERLAP)
  })

  it('has the parts the format needs: abstract, 3 to 5 key findings, outside references, limitations', () => {
    for (const s of all) {
      expect(s.abstract.split(/\s+/).length, `${s.meta.slug} abstract ≤ 150 words`).toBeLessThanOrEqual(150)
      expect(s.keyFindings.length, s.meta.slug).toBeGreaterThanOrEqual(3)
      expect(s.keyFindings.length, s.meta.slug).toBeLessThanOrEqual(5)
      expect(s.html, s.meta.slug).toContain('id="limitations"')
      expect(s.cited.length, `${s.meta.slug} cites outside research`).toBeGreaterThanOrEqual(3)
      // Public stories never show our own spend or internal run-budget machinery (founder rule, 2026-11-20). Checked on
      // what the story writes (prose and captions); Stack blocks carry the product's public facts as /stacks/ shows them.
      expect(s.text, s.meta.slug).not.toMatch(/(?<!claims )ledger|run budget|guardrail|spend/i)
    }
  })

  it('shows each explainer frame once: never the hero again, never twice', () => {
    const body = (f: string) => story('A.').replace('Text.', f)
    expect(() => compileStory(body(':::figure scene=agent-harnesses view=iso step=1\nAgain.\n:::'))).toThrow(/repeats the hero/)
    expect(() => compileStory(body(':::figure scene=agent-harnesses view=flat step=2\nA.\n:::\n\n:::figure scene=agent-harnesses view=flat step=2\nB.\n:::'))).toThrow(/repeats an earlier figure/)
    expect(compileStory(body(':::figure scene=agent-harnesses view=flat step=1\nSame step, another view.\n:::')).figures).toHaveLength(1)
    expect(() => compileStory(body(':::figure scene=agent-harnesses view=chart step=2\nA.\n:::\n\n:::figure scene=agent-harnesses view=chart step=7\nB.\n:::'))).toThrow(/shows every step at once/)
  })

  it('places the Stack from its data, and lab experiments linked to their lab section', () => {
    const s = compileStory(
      story('A.').replace('Text.', '## Part 1. Trend\n\nWords here.\n\n## Part 2. The Stack\n\nMore words.\n\n:::stack agent-harnesses explainer\nSide by side.\n:::\n\n:::stack agent-harnesses flow\n:::\n\n:::stack agent-harnesses start\n:::\n\n:::experiment agent-harnesses cost\nWhy it matters.\n:::'),
    )
    expect(s.html).toContain('<span class="label">Table 1.</span> Side by side.')
    expect(s.html).toContain('<span class="label">Box 1.</span> One assay, start to finish')
    expect(s.html).toMatch(/<pre><code>npm i -D @stackassay\/stack-agent-harnesses\nnpx harness init/)
    expect(s.html).toContain('href="/labs/harnesses/#cost"')
    expect(s.html).toContain('id="contents"')
    expect(s.html).toContain('<h2 id="part-2-the-stack" class="part">')
    expect(s.parts.map((p) => [p.title, p.stack])).toEqual([['', false], ['Part 1. Trend', false], ['Part 2. The Stack', true]])
    expect(s.stackBlocks).toEqual(['agent-harnesses explainer', 'agent-harnesses flow', 'agent-harnesses start'])
    expect(() => compileStory(story('A.').replace('Text.', ':::stack agent-harnesses nope\n:::'))).toThrow(/unknown Stack part/)
  })

  it(`a ${TRACK_TO_STACK.kind} story is long-form: the whole explainer in ${TRACK_TO_STACK.minViews}+ views, and a real part about the Stack`, () => {
    for (const s of all.filter((x) => x.meta.kind === TRACK_TO_STACK.kind)) {
      expect(s.words, `${s.meta.slug} prose words`).toBeGreaterThanOrEqual(TRACK_TO_STACK.minWords)
      const frames = [s.meta.hero, ...s.figures]
      expect(new Set(frames.map((f) => f.view)).size, `${s.meta.slug} views`).toBeGreaterThanOrEqual(TRACK_TO_STACK.minViews)
      for (const t of s.meta.tracks) {
        const steps = EXPLAINERS[t].scene.steps.length
        const shown = new Set(frames.filter((f) => f.scene === t).map((f) => f.step))
        expect([...Array(steps)].map((_, i) => i + 1).filter((n) => !shown.has(n)), `${s.meta.slug}: explainer steps not shown`).toEqual([])
      }
      for (const st of s.meta.stacks) for (const p of TRACK_TO_STACK.stackParts) expect(s.stackBlocks, `${s.meta.slug} places ${st} ${p}`).toContain(`${st} ${p}`)
      const product = s.parts.filter((p) => p.stack).reduce((n, p) => n + p.words, 0)
      expect(product / s.words, `${s.meta.slug} share of prose about the Stack`).toBeGreaterThanOrEqual(TRACK_TO_STACK.minProductShare)
    }
  })

  it(`a ${LAB_TO_PLATFORM.kind} story is long-form: every Platform screen, lab frames from each track, and a real part about Platform`, () => {
    const body = (f: string) => story('A.').replace('hero: agent-harnesses iso 1', 'hero: screen home-hero').replace('Text.', f)
    expect(() => compileStory(body(':::screen home-worse\nA.\n:::\n\n:::screen home-worse\nB.\n:::'))).toThrow(/repeats an earlier figure/)
    expect(() => compileStory(body(':::screen nope\nA.\n:::'))).toThrow(/unknown screen/)
    const ok = compileStory(body(':::screen home-worse\nA.\n:::\n\n:::platform start\n:::'))
    expect(ok.hero.file).toBe('/platform/screens/home-hero.webp')
    expect(ok.html).toContain('npm i -g @stackassay/platform')
    expect(ok.screens).toEqual(['home-worse'])
    for (const s of all.filter((x) => x.meta.kind === LAB_TO_PLATFORM.kind)) {
      expect(s.words, `${s.meta.slug} prose words`).toBeGreaterThanOrEqual(LAB_TO_PLATFORM.minWords)
      expect(PLATFORM_TOUR.map((t) => t.id).filter((id) => !s.screens.includes(id)), `${s.meta.slug}: Platform screens not shown`).toEqual([])
      expect(new Set(s.figures.map((f) => f.view)).size, `${s.meta.slug} views`).toBeGreaterThanOrEqual(LAB_TO_PLATFORM.minViews)
      for (const t of s.meta.tracks) expect(s.figures.some((f) => f.scene === t), `${s.meta.slug}: a frame from ${t}`).toBe(true)
      for (const p of LAB_TO_PLATFORM.platformParts) expect(s.stackBlocks, `${s.meta.slug} places platform ${p}`).toContain(`platform ${p}`)
      const product = s.parts.filter((p) => p.stack).reduce((n, p) => n + p.words, 0)
      expect(product / s.words, `${s.meta.slug} share of prose about Platform`).toBeGreaterThanOrEqual(LAB_TO_PLATFORM.minProductShare)
    }
  })

  it('places station product shots as figures, once each, and has a file for every one placed', () => {
    const body = (f: string) => story('A.').replace('Text.', f)
    const id = STATION_SHOTS[0].id
    expect(() => compileStory(body(`:::station ${id}\nA.\n:::\n\n:::station ${id}\nB.\n:::`))).toThrow(/repeats an earlier figure/)
    expect(() => compileStory(body(':::station nope\nA.\n:::'))).toThrow(/unknown station shot/)
    const ok = compileStory(body(`:::figure scene=agent-harnesses view=flat step=1\nA frame.\n:::\n\n:::station ${id}\nThe first screen.\n:::`))
    expect(ok.stationShots).toEqual([id])
    expect(ok.html).toContain(`<figure class="story-figure" id="figure-2"><img src="${stationShotPath(id)}"`)
    expect(ok.html).toContain('<span class="label">Figure 2.</span> The first screen.')
    expect(ok.html).toContain(`<a href="/stacks/${STATION_SHOTS[0].stack}/station/">The station on a recorded switch</a>`)
    // The line under a shot is its own Stack's: where it was taken, and the link to that Stack's station. Every
    // Stack with shots has those words, and a station on the site for the link to open.
    expect(ok.html).toContain(`<p class="source">${STATION_SHOT_SOURCE[STATION_SHOTS[0].stack].note} <a href="/stacks/${STATION_SHOTS[0].stack}/station/">${STATION_SHOT_SOURCE[STATION_SHOTS[0].stack].link}</a>.</p>`)
    for (const stack of new Set(STATION_SHOTS.map((x) => x.stack))) {
      expect(STATION_SHOT_SOURCE[stack], `${stack}: the words under its shots`).toBeTruthy()
      expect(STATIONS.map((x) => x.stack), `${stack}: a station on the site`).toContain(stack)
    }
    expect(Object.keys(STATION_SHOT_SOURCE).sort()).toEqual([...new Set(STATION_SHOTS.map((x) => x.stack))].sort())
    expect(ok.markdown).toContain(`](https://stackassay.com${stationShotPath(id)})\n\n**Figure 2.** The first screen.`)
    expect(new Set(STATION_SHOTS.map((x) => x.id)).size).toBe(STATION_SHOTS.length)
    for (const s of all) for (const shot of s.stationShots) expect(existsSync(join(HUB, 'public', stationShotPath(shot))), `${s.meta.slug}: ${stationShotPath(shot)}`).toBe(true)
  })

  it('carries scholarly and article metadata', () => {
    for (const s of all) {
      for (const tag of ['citation_title', 'citation_author', 'citation_publication_date', 'og:image', 'application/ld+json', 'rel="canonical"']) expect(s.head, `${s.meta.slug} ${tag}`).toContain(tag)
      const ld = JSON.parse(s.head.match(/<script type="application\/ld\+json">(.*)<\/script>/)![1])
      expect(ld['@type']).toBe('TechArticle')
      expect(ld.license).toBe('https://creativecommons.org/licenses/by/4.0/')
      // Books (EPUB and PDF) are given behind the form: no public PDF link in the head, the page or the data
      expect(`${s.head}${s.html}`, `${s.meta.slug} links a public PDF`).not.toMatch(/\.pdf\b/)
    }
  })

  it('has a captured, current image for every figure and an OG card for every story (run stories:figures)', () => {
    const manifest = JSON.parse(readFileSync(FIGURES_MANIFEST, 'utf8')) as Record<string, string>
    for (const s of all) {
      for (const f of s.figures) {
        expect(existsSync(join(HUB, 'public', f.file)), f.file).toBe(true)
        expect(manifest[f.file], `${f.file} is stale`).toBe(figureKey(f.scene, f.view, f.step))
      }
      if (s.meta.hero.scene === SCREEN) expect(existsSync(join(HUB, 'public', s.hero.file)), s.hero.file).toBe(true)
      else expect(manifest[s.hero.file], `${s.hero.file} (hero) is stale`).toBe(figureKey(s.meta.hero.scene, s.meta.hero.view, s.meta.hero.step))
      expect(existsSync(join(HUB, `public/stories/og/${s.meta.slug}.png`)), `${s.meta.slug} OG card`).toBe(true)
    }
  })

  it('every generated file is current (run gen:pages)', () => {
    const { files } = storyOutputs((g) => publicPaths(entries(g)))
    for (const [file, text] of Object.entries(files)) expect(readFileSync(join(HUB, file), 'utf8'), file).toBe(text)
  })
})
