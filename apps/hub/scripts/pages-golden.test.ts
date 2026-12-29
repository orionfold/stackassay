// @vitest-environment happy-dom
/**
 * Moving a page body into @stackassay/pages must not change the site (ADR 0039). Opt-in, skipped in normal runs:
 *   GOLDEN_DIR=<dir> GOLDEN_WRITE=1 npx vitest run scripts/pages-golden.test.ts   (before the move: write)
 *   GOLDEN_DIR=<dir> npx vitest run scripts/pages-golden.test.ts                  (after: compare)
 * Renders every hub entry to static markup. Keep <dir> outside the repo (a scratch folder).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { entries } from '../src/entries'
import { Page, type PageId } from '../src/pages'

const dir = process.env.GOLDEN_DIR
describe.skipIf(!dir)('every hub page renders as before', () => {
  for (const e of entries()) {
    it(e.file, () => {
      const html = renderToStaticMarkup(createElement(Page, { id: e.page as PageId, slug: e.slug, prerendered: e.body }))
      const file = `${dir}/${e.file.replace(/\//g, '__')}`
      if (process.env.GOLDEN_WRITE) {
        mkdirSync(dir!, { recursive: true })
        writeFileSync(file, html)
      } else {
        expect(existsSync(file), `${file}: write the golden first`).toBe(true)
        expect(html === readFileSync(file, 'utf8'), e.file).toBe(true)
      }
    })
  }
})
