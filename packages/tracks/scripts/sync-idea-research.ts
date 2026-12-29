/**
 * Writes src/idea-research.gen.json: how many pages each brief lists and when it last changed, counted from the
 * sources and changes files so the pages can show the figures without carrying either file. Run after the briefs
 * are published; a test fails when it is stale.
 *
 *   pnpm --filter @stackassay/tracks sync:idea-research
 */
import { writeFileSync } from 'node:fs'
import { IDEA_CHANGES } from '../src/idea-changes'
import { ideaResearch } from '../src/idea-research-build'
import { IDEA_SOURCES } from '../src/idea-sources'
import { IDEAS } from '../src/ideas'

const out = new URL('../src/idea-research.gen.json', import.meta.url).pathname
const data = ideaResearch(IDEAS.map((i) => i.slug), IDEA_SOURCES, IDEA_CHANGES)
writeFileSync(out, JSON.stringify(data, null, 1) + '\n')
console.log(out, data.pages, 'pages listed across', Object.keys(data.briefs).length, 'briefs;', data.changed.briefs, 'changed')
