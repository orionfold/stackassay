/**
 * Scan a repository and write its AS-IS profile.
 *   pnpm --filter @stackassay/inform scan                 → this repo, written to src/profiles/stackassay.json
 *   pnpm --filter @stackassay/inform scan -- <dir> <name> → another local checkout, written to src/profiles/<name>.json
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { scanRepo } from '../src/scan'

const args = process.argv.slice(2).filter((a) => a !== '--')
const root = args[0] ?? fileURLToPath(new URL('../../..', import.meta.url))
const name = args[1] ?? 'stackassay'
const scan = scanRepo(root, name)
const out = new URL(`../src/profiles/${name}.json`, import.meta.url)
writeFileSync(out, JSON.stringify(scan, null, 1) + '\n')
console.log(`${name}: ${scan.files} files · ${scan.packages.length} packages · ${scan.facts.tsLines.toLocaleString()} TS lines · ${scan.signals.length} signals`)
for (const s of scan.signals) console.log(`  ${s.area.padEnd(14)} ${s.label}  (${s.evidence.length} files)`)
