// @vitest-environment happy-dom
import { emptyRead, toggleKept } from '@stackassay/lab-kit'
import { describe, expect, it } from 'vitest'
import { keptInfo, keptMarkdown, storyDetails, storyUnits } from './kept'
import { STORIES } from './stories'

describe('a story’s units a reader can keep (ADR 0043)', () => {
  it('finds every key finding, figure and table of every story, each with words and a reference the file accepts', () => {
    expect(STORIES.stories.length).toBeGreaterThanOrEqual(3)
    for (const story of STORIES.stories) {
      const root = document.createElement('div')
      root.innerHTML = story.body
      const units = storyUnits(root, story.slug)
      expect(units.filter((u) => u.what === 'finding').length, story.slug).toBeGreaterThan(2)
      expect(units.length, story.slug).toBe(root.querySelectorAll('.key-findings li, figure.story-figure[id], figure.story-table[id]').length)
      expect(new Set(units.map((u) => u.ref)).size, story.slug).toBe(units.length)
      const details = storyDetails(root, story.slug)
      for (const u of units) {
        const d = details[u.ref]
        // Every kept figure has its picture and every kept table its head and first rows, as the page draws them.
        if (u.what === 'figure') expect(d.img?.src, u.ref).toMatch(/^\/.+\.(png|svg|webp|jpg)$/)
        if (u.what === 'table') {
          expect(d.table!.rows.length, u.ref).toBeGreaterThan(0)
          expect(d.table!.rows[0].length, u.ref).toBe(d.table!.head.length)
          expect(d.table!.rows.length, u.ref).toBe(u.el.querySelectorAll('tbody tr').length)
        }
        expect(keptInfo(u.ref), u.ref).not.toBeNull()
        expect(toggleKept(emptyRead(), u.ref, u.words).kept?.[u.ref]?.words?.length, u.ref).toBeGreaterThan(10)
      }
    }
  })

  it('writes a kept figure into the Markdown file as its picture on the site, and a kept table whole', () => {
    const story = STORIES.stories[0]
    const root = document.createElement('div')
    root.innerHTML = story.body
    const details = storyDetails(root, story.slug)
    const fig = `figure:${story.slug}/figure-1`
    const tab = `table:${story.slug}/table-1`
    const md = keptMarkdown({ kept: [{ ref: fig, at: 1, words: details[fig].words }, { ref: tab, at: 2, words: details[tab].words }], calls: [], at: new Date(3), link: (p) => `https://stackassay.com/${p}`, details, asset: (s) => `https://stackassay.com${s}` })
    expect(md).toContain(`](https://stackassay.com${details[fig].img!.src})`)
    expect(md).toContain(`| ${details[tab].table!.head.join(' | ')} |`)
    expect(md.split('\n').filter((l) => l.startsWith('| ')).length).toBe(details[tab].table!.rows.length + 2)
    expect(md).toContain(`(https://stackassay.com/stories/${story.slug}/#table-1)`)
  })
})

describe('a kept passage, the story map and the selection’s helpers (train B2)', () => {
  it('names a passage by the anchor above it and its words, and finds its page', async () => {
    const { passageRef, wordsTag } = await import('./kept')
    const { isRef } = await import('@stackassay/lab-kit')
    const { SIGNALS } = await import('@stackassay/tracks')
    const story = STORIES.stories[0]
    const ref = passageRef(story.slug, 'part-1-the-trend', '  Some   words a reader selected. ')
    expect(ref).toBe(`passage:${story.slug}/part-1-the-trend-${wordsTag('Some words a reader selected.')}`)
    expect(isRef(ref)).toBe(true)
    expect(keptInfo(ref)).toMatchObject({ kind: 'passage', where: 'Lab story', path: `stories/${story.slug}/#part-1-the-trend` })
    const read = SIGNALS[0]
    expect(keptInfo(passageRef(read.id, `claim-${read.claims[0].id}`, 'Words from a claim on a read.'))?.path).toBe(`signal/${read.id}/#claim-${read.claims[0].id}`)
    expect(keptInfo('passage:no-such-page/part-1-abc123')).toBeNull()
    expect(keptInfo(`passage:${story.slug}/nohash`)).toBeNull()
    expect(wordsTag('a')).toMatch(/^[a-z0-9]{6}$/)
    expect(wordsTag('one thing')).not.toBe(wordsTag('another thing'))
  })

  it('maps what each part of every story holds, and where kept things sit', async () => {
    const { storyMap, storyPartNote } = await import('./kept')
    const { storyOutline } = await import('./Story')
    for (const story of STORIES.stories) {
      const root = document.createElement('div')
      root.innerHTML = story.body
      const ids = storyOutline(story.body).nav.map((n) => n.id)
      const units = storyUnits(root, story.slug)
      const map = storyMap(root, story.slug, ids, [units[0].ref, units.find((u) => u.what === 'figure')!.ref, passageRef0(story.slug, ids.at(-1)!)])
      const sum = (k: 'figures' | 'tables' | 'boxes' | 'experiments' | 'kept') => Object.values(map).reduce((n, p) => n + p[k], 0)
      // Every figure, table, box and experiment of the page is in one part, and only one.
      expect(sum('figures'), story.slug).toBe(root.querySelectorAll('figure.story-figure').length)
      expect(sum('tables'), story.slug).toBe(root.querySelectorAll('figure.story-table').length)
      expect(sum('boxes'), story.slug).toBe(root.querySelectorAll('figure.story-box').length)
      expect(sum('experiments'), story.slug).toBe(root.querySelectorAll('aside.story-experiment').length)
      expect(sum('kept'), story.slug).toBe(3)
      // A key finding sits before the first heading, so it belongs to the first part; a passage to its anchor's part.
      expect(map[ids[0]].kept, story.slug).toBeGreaterThanOrEqual(1)
      expect(map[ids.at(-1)!].kept, story.slug).toBeGreaterThanOrEqual(1)
    }
    expect(storyPartNote({ figures: 3, tables: 1, boxes: 0, experiments: 2, kept: 2 })).toBe('3 figures, 1 table, 2 experiments. 2 kept')
    expect(storyPartNote({ figures: 0, tables: 0, boxes: 0, experiments: 0, kept: 0 })).toBe('')
    expect(storyPartNote(undefined)).toBe('')
  })

  it('reads a selection: too few words keep nothing, the nearest anchor is the last one at or above', async () => {
    const { copyWithSource, nearestAnchor, selectedWords } = await import('./SelectionBar')
    const { sourceWords } = await import('./StoryNumbers')
    expect(selectedWords('  too short ')).toBe('')
    expect(selectedWords('long   enough\nto keep')).toBe('long enough to keep')
    expect(selectedWords('x'.repeat(900)).length).toBe(600)
    const root = document.createElement('div')
    root.innerHTML = '<h2 id="part-1">One</h2><p id="p1">First words.</p><figure id="figure-1"><figcaption>Cap</figcaption></figure><p class="after">Later words.</p><h2 id="part-2">Two</h2>'
    expect(nearestAnchor(root, root.querySelector('#p1')!.firstChild!)).toBe('p1')
    expect(nearestAnchor(root, root.querySelector('.after')!.firstChild!)).toBe('figure-1')
    expect(nearestAnchor(root, root.querySelector('figcaption')!)).toBe('figure-1')
    expect(copyWithSource('Words.', 'A story', 'https://stackassay.com/x')).toBe('“Words.”\n\nA story, Stack Assay\nhttps://stackassay.com/x')
    expect(sourceWords('Harness lab, Experiment 1 (labs/harness-lab/src/traces/runs.json)')).toBe('Harness lab, Experiment 1')
    expect(sourceWords('Kim, A study (2026-09-25), https://arxiv.org/abs/1')).toBe('Kim, A study (2026-09-25)')
  })
})

const passageRef0 = (slug: string, anchor: string) => `passage:${slug}/${anchor}-abc123`
