/** Write the hub's HTML entries from src/entries.ts (ADR 0021), the lab stories' pages and files (ADR 0034), the Stacks' release notes files, and the research as Markdown and JSON for agents. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { entries, entryHtml } from '../src/entries'
import { dataFiles } from './data/build'
import { releaseFiles } from './stacks/releases'
import { storyOutputs } from './stories/build'
import { publicPaths } from './stories/pages'

const root = new URL('..', import.meta.url).pathname
const { gen, files } = storyOutputs((g) => publicPaths(entries(g)))
for (const [file, text] of Object.entries({ ...files, ...releaseFiles(), ...dataFiles() })) {
  mkdirSync(dirname(root + file), { recursive: true })
  writeFileSync(root + file, text)
  console.log(file)
}
for (const e of entries(gen)) {
  mkdirSync(dirname(root + e.file), { recursive: true })
  writeFileSync(root + e.file, entryHtml(e))
  console.log(e.file)
}
