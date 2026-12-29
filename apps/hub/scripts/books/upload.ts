/**
 * Upload the built books (.books/<slug>.epub|pdf) to the R2 bucket the newsletter and fulfilment Workers read, as
 * books/<slug>.<format>. Needs wrangler logged in to the Stack Assay account. Changes an account: run it only with the
 * founder's yes (the /publish-story skill asks).
 *
 *   pnpm --filter @stackassay/hub upload:books -- --env sandbox|live [slug…]
 */
import { BOOKS, BOOK_FORMATS, bookFile } from '@stackassay/pages/books'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { REPO } from '../stories/refs'

export const BUCKETS = { sandbox: 'stackassay-books-sandbox', live: 'stackassay-books' } as const
const TYPES = { epub: 'application/epub+zip', pdf: 'application/pdf' }

const args = process.argv.slice(2).filter((a) => a !== '--')
const i = args.indexOf('--env')
const env = args[i + 1] as keyof typeof BUCKETS
if (i < 0 || !BUCKETS[env]) throw new Error('pass --env sandbox or --env live')
const only = args.filter((a, j) => !a.startsWith('--') && j !== i + 1)
for (const b of BOOKS.filter((x) => !only.length || only.includes(x.slug))) {
  for (const f of BOOK_FORMATS) {
    const file = join(REPO, '.books', bookFile(b.slug, f))
    if (!existsSync(file)) throw new Error(`${file} is missing: run build:books first`)
    execFileSync('pnpm', ['exec', 'wrangler', 'r2', 'object', 'put', `${BUCKETS[env]}/books/${bookFile(b.slug, f)}`, '--file', file, '--content-type', TYPES[f], '--remote'], { stdio: 'inherit', cwd: join(REPO, '../stackassay-fulfilment') })
  }
}
