/**
 * The lab's research as files for agents and answer engines (agent strategy, phase 1a): a Markdown twin of each track,
 * findings and Stacks page, and the same data as JSON under /data/. Built from @stackassay/tracks, the source the pages
 * render, so it cannot drift; `gen:pages` writes it and data.test.ts fails when a file is stale.
 *
 * Only what the public pages already show goes in. Dev-only fields (a lab's dev URL, its accent colour) are left out,
 * and localhost links are mapped to their public addresses.
 */
import { siteUrl, STACK_DIMENSIONS, type Claim, type Track } from '@stackassay/lab-kit'
import { OPEN_SOURCE, stackInstall, MATCH_RULE, fieldName, ideaResearchFor, readWord, IDEA_QUESTIONS, ideaParts, IDEAS, IDEAS_TARGET, leadPrice, claimLabel, gateLine, priceStands, type ClaimId, type Idea, READ_TIE_RULE, SIGNAL_ROUTES, SIGNALS, RECORD_WORDS, SOURCE_KIND_WORDS, recordReading, type Signal, caseStudiesFor, CLAIM_SOURCES, CLAIMS, experimentRun, EXPLAINERS, STACK_INDEPENDENCE, STACK_RELEASES, STACKS, TRACKS, TRENDS, upgradeCommand, type Stack } from '@stackassay/tracks'
import { IDEA_CHANGES, IDEA_CHANGES_PATH } from '@stackassay/tracks/idea-changes'
import { servedChange, type ServedChange } from '@stackassay/tracks'
import { ideaPages } from '@stackassay/tracks/idea-sources'
import { ideaOutcome, ideaOutcomeLine, ideaOutcomePath } from '@stackassay/tracks/idea-outcome'
import { BRIDGE_FULL, bridgeSource } from '@stackassay/tracks/bridge'
import { ASKS, ASKS_PATH } from '@stackassay/tracks/asks'
import { ASKS_MORE } from '@stackassay/tracks/asks-more'
import { BRIDGE, BRIDGE_ROWS, bridgeStandingWord, bridgeTwoPublishers, ideaWords } from '@stackassay/tracks'
import { ROLES, ROLE_CHANGE_WORD, roleIdeas, roleJobsBy, roleTally, type Role, type RoleSource } from '@stackassay/tracks'
import { ROLE_DOCS } from '@stackassay/tracks/roles-full'
import { createHash } from 'node:crypto'
import storiesData from '../../src/stories/stories.gen.json'
import type { StoriesGen } from '../../src/stories/types'
import { SITE_ORIGIN } from '../../src/seo'

export const DATA_LICENSE = 'https://creativecommons.org/licenses/by/4.0/'
const LICENSE_LINE = `Text and data under [CC BY 4.0](${DATA_LICENSE}): quote it with a link to the page.`

/** A dev URL (`http://localhost:5181/#x`) → its public URL; other URLs unchanged. */
export const publicUrl = (url: string) => {
  const mapped = siteUrl(url, false)
  return mapped.startsWith('/') ? SITE_ORIGIN + mapped : mapped
}

/** Map every localhost link inside a string. */
const publicText = (s: string) => s.replace(/http:\/\/localhost:\d{4}\/[^\s)"'\]]*/g, publicUrl)

/** Deep copy with every string's localhost links mapped. */
function publicData<T>(v: T): T {
  if (typeof v === 'string') return publicText(v) as T
  if (Array.isArray(v)) return v.map(publicData) as T
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, publicData(x)])) as T
  return v
}

export const trackUrl = (id: string) => `${SITE_ORIGIN}/tracks/${id}/`
export const trackMd = (id: string) => `${SITE_ORIGIN}/tracks/${id}.md`
/** The record of changes as served: each entry with its words. An entry with no words for it stops the build. */
function servedChanges(): ServedChange[] {
  return IDEA_CHANGES.map((c) => {
    const served = servedChange(c)
    if (!served) throw new Error(`idea-changes.gen.json holds an entry this build has no words for: ${JSON.stringify(c)}`)
    return served
  })
}

const labUrl = (t: Track) => publicUrl(t.appUrl)
const experimentUrl = (t: Track, id: string) => `${labUrl(t)}#${id}`
const stackUrl = (id: string) => `${SITE_ORIGIN}/stacks/${id}/`

/** Escape a table cell. */
const cell = (s: string) => publicText(s).replace(/\|/g, '\\|').replace(/\n+/g, ' ')
const table = (head: string[], rows: string[][]) =>
  [`| ${head.map(cell).join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n')

const VERDICT_WORD: Record<Claim['verdict'], string> = { supported: 'Supported', mixed: 'Mixed', contradicted: 'Contradicted', untested: 'Untested', 'not-testable': 'Not testable' }
const dimensionLabel = (k: string) => STACK_DIMENSIONS.find((d) => d.key === k)?.label ?? k

function frontMatter(title: string, url: string, updated: string): string {
  return `---\ntitle: ${JSON.stringify(title)}\nurl: ${url}\nupdated: ${updated}\npublisher: Stack Assay\nlicense: ${DATA_LICENSE}\n---\n`
}

/* ---------- Markdown twins ---------- */

export function trackMarkdown(t: Track): string {
  const stack = STACKS.find((s) => s.track === t.id)
  const claims = CLAIMS.filter((c) => c.tracks.includes(t.id))
  const parts: string[] = [
    frontMatter(`${t.title}: the assay`, trackUrl(t.id), t.asOf),
    `# ${t.title}\n\n${t.tagline}. Research as of ${t.asOf}. Lab with every recorded run: ${labUrl(t)}\n\n${LICENSE_LINE}`,
    `## Framing\n\n${publicText(t.framing)}`,
    `## Findings\n\n${t.findings.map((f) => `### ${f.title}\n\n${publicText(f.body)}`).join('\n\n')}`,
    `## Recommended stack\n\n${table(
      ['Dimension', 'Layer', 'Pick', 'Why', 'Confidence'],
      t.stack.map((p) => [dimensionLabel(p.dimension), p.layer, p.pick, p.why, p.confidence]),
    )}`,
  ]
  if (stack) parts.push(`Stack Assay sells a Stack built on this recommended stack: [${stack.name} Stack](${stackUrl(stack.id)}). It runs as an arm in this track's lab and its results are published whether it wins or loses.`)
  parts.push(`## Layers\n\n${table(['Layer', 'Example', 'Maturity', 'Experiment'], t.layers.map((l) => [l.name, l.eg, l.maturity, l.experiment ?? '']))}`)
  for (const c of t.choices) parts.push(`## Choice: ${c.title}\n\n${table(['Approach', 'What', 'Who', 'Strengths', 'Costs'], c.items.map((a) => [a.name, a.what, a.who, a.strengths, a.costs]))}`)
  if (t.comparison) {
    const cmp = t.comparison
    const dims = cmp.dimensions
    parts.push(
      `## Players: the top five (as of ${cmp.asOf})\n\n${publicText(cmp.basis)}${cmp.disclosure ? `\n\n${publicText(cmp.disclosure)}` : ''}\n\n` +
        table(['Player', ...dims.map((d) => d.name)], cmp.top.map((p) => [`[${p.name}](${p.url})`, ...dims.map((d) => { const c = p.cells[d.key]; return c ? `${c.level}: ${c.note}` : '' })])) +
        `\n\n### Dimensions\n\n${table(['Dimension', 'State of the art', 'Our coverage'], dims.map((d) => [d.name, d.sota, `${d.coverage.level}: ${d.coverage.note}`]))}` +
        `\n\n### Why these five\n\n${cmp.top.map((p) => `- **${p.name}** (${p.who}): ${publicText(p.why)}`).join('\n')}` +
        (cmp.others.length ? `\n\n### Others\n\n${cmp.others.map((o) => `- **${o.name}**: ${publicText(o.reason)}`).join('\n')}` : '') +
        (cmp.gaps.length ? `\n\n### What the track still misses\n\n${cmp.gaps.map((g) => `- ${publicText(g)}`).join('\n')}` : '') +
        (cmp.sources.length ? `\n\n### Sources for the ranking\n\n${cmp.sources.map((s) => `- [${s.title}](${s.url})`).join('\n')}` : ''),
    )
  }
  if (t.players.length) parts.push(`## All players\n\n${table(['Player', 'Who', 'Category', 'Note'], t.players.map((p) => [`[${p.name}](${p.url})`, p.who, p.category, p.note]))}`)
  for (const b of t.benchmarks) {
    parts.push(
      `## Benchmark: ${b.title}\n\nSource: [${b.source}](${publicUrl(b.sourceUrl)})${b.vendor ? ' (published by a party with a stake in the result)' : ''}.${b.note ? ` ${publicText(b.note)}` : ''}\n\n` +
        table(['', ...b.metrics.map((m) => `${m.label}${m.unit ? ` (${m.unit})` : ''}, ${m.better} is better`)], b.rows.map((r) => [r.label, ...b.metrics.map((m) => (r.values[m.key] ?? '').toString())])),
    )
  }
  parts.push(`## Experiments\n\n${t.experiments.map((e) => `- **${e.kicker}: ${e.title}** (${e.status}). ${publicText(e.question)} ${e.status === 'built' ? experimentUrl(t, e.id) : ''}`.trimEnd()).join('\n')}`)
  parts.push(`## Capabilities\n\n${table(['Capability', 'Maturity', 'Evidence'], t.capabilities.map((c) => [c.name, c.maturity, c.evidence]))}`)
  if (claims.length) parts.push(`## Claims we tested\n\n${claimsTable(claims)}\n\nThe full ledger: ${SITE_ORIGIN}/findings.md`)
  if (t.timeline.length) parts.push(`## Timeline\n\n${t.timeline.map((e) => `- ${e.date}: ${publicText(e.label)}`).join('\n')}`)
  if (t.risks.length) parts.push(`## Risks\n\n${t.risks.map((r) => `- ${publicText(r)}`).join('\n')}`)
  if (t.openQuestions.length) parts.push(`## Open questions\n\n${t.openQuestions.map((q) => `- ${publicText(q)}`).join('\n')}`)
  parts.push(`## Sources\n\n${t.sources.map((s) => `- [${s.title}](${publicUrl(s.url)}), ${s.who} (${s.kind}): ${publicText(s.takeaway)}`).join('\n')}`)
  return parts.join('\n\n') + '\n'
}

function claimsTable(claims: Claim[]): string {
  return table(
    ['Claim', 'Source', 'Verdict', 'Our evidence'],
    claims.map((c) => {
      const src = CLAIM_SOURCES.find((s) => s.id === c.source)
      return [c.text, src ? `[${src.title}](${src.url})` : c.source, VERDICT_WORD[c.verdict], c.ourEvidence ?? '']
    }),
  )
}

const latest = (dates: string[]) => dates.slice().sort().at(-1) ?? ''

export const signalUrl = (id: string) => `${SITE_ORIGIN}/signal/${id}/`
export const signalMd = (id: string) => `${SITE_ORIGIN}/signal/${id}.md`

/** One Signal read as Markdown: the lede, what happened, each call and its claims with verdict and evidence, the posts. */
export function signalMarkdown(s: Signal): string {
  const calls = SIGNAL_ROUTES.filter((r) => s.claims.some((c) => c.route === r.id)).map((r) => {
    const claims = s.claims.filter((c) => c.route === r.id)
    const body = claims
      .map((c) => {
        const by = c.saidBy.map((id) => s.posts.find((p) => p.id === id)!).map((p) => `[${p.author}](${p.url})`).join(', ')
        const next = c.next ? `\n\nNext: [${c.next.label}](${SITE_ORIGIN}/${c.next.path})` : ''
        const reading = recordReading(s, c)
        const side = (ids: string[]) => ids.map((id) => s.posts.find((p) => p.id === id)!).map((p) => `[${p.author}](${p.url}) (${SOURCE_KIND_WORDS[p.kind!]})`).join(', ')
        const record = c.record && reading ? `\n\nThe public record, ${RECORD_WORDS[reading].label.toLowerCase()}. ${c.record.says}${c.record.for.length ? ` For: ${side(c.record.for)}.` : ''}${c.record.against.length ? ` Against: ${side(c.record.against)}.` : ''}` : ''
        return `### ${c.text}\n\n${s.posts.every((p) => !p.where) ? 'Posted' : 'Stated'} by ${by}. Verdict: ${VERDICT_WORD[c.verdict]}.\n\n${c.ourEvidence}${c.experiment ? ` Recorded in ${c.experiment}.` : ''}${record}\n\n${c.why}${next}`
      })
      .join('\n\n')
    return `## ${r.label}\n\n${r.means}\n\n${body}`
  })
  return (
    frontMatter(s.headline, signalUrl(s.id), s.updated) +
    `\n# ${s.headline}\n\n${s.title}, read on ${s.updated}.\n\n${s.lede.join('\n\n')}\n\n` +
    `## What happened\n\n${s.happened}\n\n**Who gains if you believe it.** ${s.stake}\n\n` +
    `${calls.join('\n\n')}\n\n` +
    `## The ${s.posts.every((p) => !p.where) ? 'posts' : 'sources'} this read cites\n\n${s.posts.map((p) => `- [${p.author}${p.where ? `, ${p.where}` : ' on X'}](${p.url}), ${p.date}. ${p.says}`).join('\n')}\n\n` +
    `## Your own read\n\n${s.close.join(' ')}\n\n${LICENSE_LINE}\n`
  )
}

export const ideaUrl = (slug: string) => `${SITE_ORIGIN}/ideas/${slug}/`
export const ideaMd = (slug: string) => `${SITE_ORIGIN}/ideas/${slug}.md`
const IDEA_CAVEAT = 'A price is an estimate until published prices are read for it, and the three answers (strong, good, mixed or thin) are a first read by the lab’s model, a starting point to check with a fourteen-day test.'

const CLAIM_TITLE: Record<ClaimId, string> = { buyer: 'The buyer', bought: 'People already pay for this', price: 'What they pay', trigger: 'Why they buy now', pain: 'The pain, in buyers’ words', rivals: 'Who sells it today', floor: 'Today’s AI can do the work', depth: 'The licence or standing the work needs' }
/** Where each claim on a brief stands and the pages read for it, as a Markdown section; empty for a brief with no claims yet. */
function ideaSources(i: Idea): string {
  if (!i.claims) return ''
  const pages = ideaPages(i.slug)
  const rows = (Object.keys(CLAIM_TITLE) as ClaimId[]).map((id) => {
    const c = i.claims![id]
    const pg = pages[id]
    return `- **${CLAIM_TITLE[id]}.** ${claimLabel(c)}.${pg?.note ? ` ${pg.note}` : ''}${(pg?.sources ?? []).map((s) => `\n  - [${s.publisher}](${s.url}), ${s.title}`).join('')}`
  })
  return `## Where each claim stands\n\n${rows.join('\n')}\n\n`
}

/**
 * Who can stop it, as a Markdown section: what each counterparty's own published terms say about an outside service
 * doing the work, the day they were read and the pages. Empty for a brief with no gate read.
 */
function ideaGates(i: Idea): string {
  const gates = ideaPages(i.slug).gates ?? []
  if (!gates.length) return ''
  const day = gates.map((g) => g.read).sort().at(-1)!
  const rows = gates.map((g) => `- **${gateLine(g).replace(/^./, (c) => c.toUpperCase())}.** ${g.says}${g.sources.map((s) => `\n  - [${s.publisher}](${s.url}), ${s.title}`).join('')}`)
  return `## Who can stop it\n\nWhat each company’s own published terms say about an outside service doing this work. Terms change. We read these on ${day}.\n\n${rows.join('\n')}\n\n`
}

/** A brief's claims with the pages read for each, as the dataset carries them. */
const ideaClaimsFull = (i: Idea) => {
  if (!i.claims) return undefined
  const pages = ideaPages(i.slug)
  return Object.fromEntries((Object.keys(CLAIM_TITLE) as ClaimId[]).map((id) => [id, { status: i.claims![id].status, read: i.claims![id].read, ...(pages[id]?.note ? { note: pages[id]!.note } : {}), sources: pages[id]?.sources ?? [] }]))
}

/** What the sources on a brief's rows found, as the tile on its page says it; nothing for a brief with no lines. */
const IDEA_WORDS_NOTE = 'Each finding is about the source’s own task; no source here measures the task in this brief. An AI model wrote the lines from the sources behind each row. A program checked every number, name and quote in a line against the source it cites, and a second AI model read each line against it.'
const ideaWordsMarkdown = (i: Idea): string => {
  const lines = ideaWords(i.slug)
  if (!lines.length) return ''
  const row = (id: string) => `[${BRIDGE.rows.find((r) => r.id === id)?.name ?? id}](${SITE_ORIGIN}/what-ai-can-do/?brief=${i.slug}#row-${id})`
  return `## What the sources on its rows found\n\n${IDEA_WORDS_NOTE}\n\n${lines.map((l) => `- ${l.says}${l.rows.length ? ` Sources on ${l.rows.map(row).join(', ')}.` : ''}`).join('\n')}\n\n`
}

/** One idea brief as Markdown: who pays and why now, the parts it takes with where each stands, and the first test. */
export function ideaMarkdown(i: Idea): string {
  const parts = ideaParts(i).map((p) => `- **${p.name}.** ${p.what} ${p.word}${p.path ? `: [${p.from}](${SITE_ORIGIN}/${p.path})` : `. ${p.from}.`}`)
  return (
    frontMatter(i.name, ideaUrl(i.slug), i.published) +
    `\n# ${i.name}\n\n${i.outcome}\n\n` +
    `## Who pays, and why now\n\n- **The buyer.** ${i.buyer}\n- **Why they buy now.** ${i.trigger}\n- **What they pay.** ${i.price} (${priceStands(i)})${i.priceWas ? `. Our first estimate was ${i.priceWas}. ${i.priceGap} The answers to the three questions still rest on that first estimate.` : ''}${i.claims ? ((l) => `${i.priceWas ? '' : '.'} ${l.before}[${l.link}](${SITE_ORIGIN}/${ideaOutcomePath(i.slug)})${l.after}`)(ideaOutcomeLine(i)) : ''}\n- **For someone from.** ${i.fields.map(fieldName).join(', ')}\n- **What could go wrong.** ${i.risk}\n\n` +
    `## Three questions to ask first\n\n- ${IDEA_QUESTIONS.D} ${readWord(i.d)}\n- ${IDEA_QUESTIONS.V} ${readWord(i.v)}\n- ${IDEA_QUESTIONS.F} ${readWord(i.f)}\n\n${IDEA_CAVEAT}\n\n` +
    ideaSources(i) +
    ideaGates(i) +
    ideaWordsMarkdown(i) +
    `## The machine it takes\n\n${parts.join('\n')}\n\n` +
    `## Get started now\n\nYou do not need the whole machine to learn whether a stranger will pay. Run a fourteen-day test with the parts that are ready and do the rest by hand: write the hypothesis (${i.buyer} will pay for this outcome at about ${leadPrice(i)}), put up one page with a price, do the work for the first three buyers with the parts that are ready and the rest by hand, hold a spend cap and a fourteen-day stop date, then read the verdict. A stranger pays. Visits and kind words do not count.\n\n${LICENSE_LINE}\n`
  )
}

/** Every published brief as Markdown, by rank: what the briefs are, then one line each. */
export function ideasIndexMarkdown(): string {
  return (
    frontMatter('Idea briefs', `${SITE_ORIGIN}/ideas/`, latest(IDEAS.map((i) => i.published))) +
    `\n# Idea briefs\n\nBusinesses a person could start from what they already know, run on AI. Each brief names who pays, what they pay and why they buy now, then shows the machine it takes and which parts are ready today. ${IDEAS.length} of a planned ${IDEAS_TARGET.toLocaleString('en-US')} are published. ${IDEA_CAVEAT}\n\n` +
    `${IDEAS.map((i) => `- [${i.name}](${ideaMd(i.slug)}): ${i.buyer} would pay ${leadPrice(i)}. For someone from ${i.fields.map(fieldName).join(', ').toLowerCase()}.`).join('\n')}\n\n${LICENSE_LINE}\n`
  )
}

export const roleUrl = (slug: string) => `${SITE_ORIGIN}/roles/${slug}/`
export const roleMd = (slug: string) => `${SITE_ORIGIN}/roles/${slug}.md`
const ROLES_INTRO = 'Most of what is written about AI and jobs is a forecast. This is a record. Each role is a short list of jobs, traced from the oldest source we could find to this year’s job postings, in the words of the people who do the work and the companies hiring for it. Every line stands beside the page it was read on. Each role then lists the idea briefs its jobs already answer.'
const ROLE_QUOTES = 'Every quote here was found word for word in the page it cites.'
const jobCount = (n: number) => `${n} ${n === 1 ? 'job' : 'jobs'}`
const roleCite = (s: RoleSource | undefined) => (!s ? '' : `${/^https?:\/\//.test(s.url) ? `[${s.title}](${s.url})` : s.title}, ${[s.author, s.publisher].filter(Boolean).join(', ')}, ${s.date}`)

/** One role profile as Markdown: its jobs by what happened to each, every line with its quote and source, the eras, and the briefs its jobs answer. */
export function roleMarkdown(r: Role): string {
  const cite = new Map(r.sources.map((s) => [s.id, s]))
  // Newest era first, as on the page.
  const eras = [...r.eras].reverse()
  const quoted = (text: string, quote: string, source: string) => `- ${text}\n  > ${quote.replace(/\n+/g, ' ')}\n\n  ${roleCite(cite.get(source))}`
  const job = (j: Role['jobs'][number]) =>
    `#### ${j.name}\n\n${j.what}\n\n` +
    eras.filter((e) => j.eras[e.id]?.length).map((e) => `**${e.name}, ${e.from} to ${e.to}**\n\n${j.eras[e.id]!.map((l) => quoted(l.text, l.quote, l.source)).join('\n')}`).join('\n\n')
  const ideas = roleIdeas(r)
  const lines = r.jobs.reduce((a, j) => a + Object.values(j.eras).reduce((b, l) => b + l.length, 0), 0)
  return (
    frontMatter(r.title, roleUrl(r.role), r.reviewed) +
    `\n# ${r.title}\n\n${r.summary}\n\n` +
    `${jobCount(r.jobs.length)} in this role today: ${roleTally(r)}. ${lines} lines, each with its quote, from ${r.sources.length} sources. Reviewed ${r.reviewed}. ${ROLE_QUOTES}\n\n` +
    `## What the job is now\n\n${roleJobsBy(r).map(([c, list]) => `### ${ROLE_CHANGE_WORD[c]}: ${jobCount(list.length)}\n\n${list.map(job).join('\n\n')}`).join('\n\n')}\n\n` +
    (r.eras.length > 1 ? `## How it got here\n\n${r.eras.map((e) => `- **${e.name}, ${e.from} to ${e.to}.** ${e.why}`).join('\n')}\n\n` : '') +
    (r.splits.length ? `## One title, more than one job\n\n${r.splits.map((x) => quoted(`**${x.name}.** ${x.text}`, x.quote, x.source)).join('\n')}\n\n` : '') +
    (ideas.length ? `## Ideas this role can build\n\nBeside each idea is how many of the capabilities it takes this role’s jobs answer.\n\n${ideas.map(({ idea, met, of }) => `- [${idea.name}](${ideaMd(idea.slug)}): ${met} of ${of} capabilities`).join('\n')}\n\n` : '') +
    (r.notFound.length ? `## What we could not source\n\n${r.notFound.map((x) => `- ${x}`).join('\n')}\n\n` : '') +
    `## Sources\n\n${r.sources.length} sources, each read and kept on file.\n\n${r.sources.map((x) => `- ${roleCite(x)}, ${x.kind}${x.note ? `. ${x.note}` : ''}`).join('\n')}\n\n${LICENSE_LINE}\n`
  )
}

/** Every role profile as Markdown: what a role profile is, then one line each. */
export function rolesIndexMarkdown(): string {
  return (
    frontMatter('Role profiles', `${SITE_ORIGIN}/roles/`, latest(ROLES.map((r) => r.reviewed))) +
    `\n# Role profiles: how your job is changing with AI\n\n${ROLES_INTRO} ${ROLE_QUOTES}\n\n` +
    `${ROLES.map((r) => `- [${r.title}](${roleMd(r.role)}): ${jobCount(r.jobs.length)} (${roleTally(r)}), ${r.sources} sources, ${r.span}.`).join('\n')}\n\n${LICENSE_LINE}\n`
  )
}

/** The Signal desk as Markdown: what a read is, the four calls, and every read. */
export function signalIndexMarkdown(): string {
  const reads = [...SIGNALS].sort((a, b) => b.date.localeCompare(a.date))
  return (
    frontMatter('Signal', `${SITE_ORIGIN}/signal/`, latest(SIGNALS.map((s) => s.updated))) +
    `\n# Signal\n\nWhat the feed is arguing about, assayed. A read takes a trend, breaks it into claims a team can test, notes who gains if you believe them, and gives each claim a verdict from runs Stack Assay has recorded. Every read ends in four calls.\n\n` +
    `## The four calls\n\n${SIGNAL_ROUTES.map((r) => `- **${r.label}.** ${r.means}`).join('\n')}\n\n` +
    `## The reads\n\n${reads.map((s) => `- [${s.headline}](${signalMd(s.id)}). ${s.title}, ${s.date}. ${s.lede.at(-1)}`).join('\n')}\n\n${LICENSE_LINE}\n`
  )
}

const BRIDGE_URL = `${SITE_ORIGIN}/what-ai-can-do/`
const BRIDGE_DESCRIPTION = 'What a model does by itself, row by row: for each capability, whether real work needs it, how well models do it, where they stop, what is built around a model to answer that, and by how much the result changed, each with its sources and where it stands. Plus the parts built around a model and the idea briefs matched to rows by their own task.'

/** What AI can do, row by row, as Markdown: every row with its five claims, their standings and citations. */
export function bridgeMarkdown(): string {
  const two = bridgeTwoPublishers()
  const month = (asOf: string) => asOf
  const cite = (c: { source: string; says: string; asOf: string; label?: string; join?: string }) => {
    const src = bridgeSource(c.source)
    return `  - ${c.label ? `${c.label}. ` : ''}${c.says} (${src ? `[${src.publisher}](${src.url})` : c.source}, ${month(c.asOf)}${c.join === 'ours' ? '; the source describes it and we placed it on this row' : ''})`
  }
  const rows = BRIDGE_FULL.rows.map((r) =>
    `### ${r.name}\n\n${r.means}${r.physical ? ' Physical work, outside what software does; left out of the counts.' : ''}\n\n` +
    r.cells.map((c, k) => `- **${BRIDGE.claims[k].name}** (${BRIDGE.claims[k].says}) ${bridgeStandingWord(c.standing)}.${c.cites.length ? `\n${c.cites.map(cite).join('\n')}` : ''}`).join('\n'),
  )
  const rowName = (id: string) => BRIDGE.rows.find((x) => x.id === id)?.name ?? id
  const matched = IDEAS.filter((i) => BRIDGE.briefs[i.slug]?.byTask?.length)
  return (
    frontMatter('Can today’s AI do the work? Twelve capabilities, sourced row by row', BRIDGE_URL, BRIDGE.asOf) +
    `\n# Can today’s AI do the work? Twelve capabilities, sourced row by row\n\nEvery idea brief claims that today’s AI can do its core task. This page is where that can be checked. It lists ${BRIDGE_ROWS.length} things a model does by itself. Each row says how well models do it, where they stop, what gets built around a model to close the gap, and how much that changed the result where someone measured it. Every cell names its sources, and a cell with none stays empty. ${two.two} of ${two.of} cells have two or more publishers behind them so far.\n\n${LICENSE_LINE}\n\n` +
    `## How to read it\n\nA cell stands on two or more publishers, on one, on a tie we placed ourselves, or on nothing. We keep no figure that describes a date more than a year back, because the field moves too fast for it to say anything about today. Rows are ${BRIDGE.totals.completion} of 100 complete on average (the share of the five claims with anything cited) and ${BRIDGE.totals.quality} of 100 on quality (sources read in full, ties the source states itself, two publishers on a cell). A level is measured on the source’s own tasks; no source here measures the task in a particular brief, and nothing here promises the work can be done.\n\n` +
    `## Row by row\n\n${rows.join('\n\n')}\n\n` +
    `## What gets built around a model\n\n${table(['Part', 'Briefs that need it', 'Rows it is tied to', 'From the lab'], [...BRIDGE_FULL.techs].sort((a, b) => b.briefs - a.briefs).map((t) => [t.name, String(t.briefs), t.rows.map(rowName).join(', ') || 'No source ties it to a row yet', [...t.ship, ...t.publish].join(', ') || 'Not yet']))}\n\n` +
    `## Briefs matched by their own task\n\n${matched.length} of ${IDEAS.length} briefs. Two readers, both AI models, each read the brief’s published words against the rows; a row counts only where both picked it.\n\n${table(['Brief', 'Rows both readers picked'], matched.map((i) => [`[${i.name}](${ideaMd(i.slug)})`, BRIDGE.briefs[i.slug].byTask!.map((x) => rowName(x.row)).join(', ')]))}\n\n` +
    `## Sources\n\n${BRIDGE_FULL.sources.map((x) => `- [${x.title}](${x.url}), ${x.publisher}, published ${x.published}. Read ${x.depth === 'full' ? 'in full' : 'in part'} on ${x.read}.`).join('\n')}\n`
  )
}

export function findingsMarkdown(): string {
  const updated = latest(TRACKS.map((t) => t.asOf))
  const rows = STACK_DIMENSIONS.flatMap((d) => TRACKS.flatMap((t) => t.stack.filter((p) => p.dimension === d.key).map((p) => [d.label, `[${t.title}](${trackMd(t.id)})`, p.layer, p.pick, p.confidence])))
  return (
    frontMatter('Findings across tracks', `${SITE_ORIGIN}/findings/`, updated) +
    `\n# Findings across tracks\n\nWhat holds across every track Stack Assay has measured: each track's recommended stack side by side, and the claims ledger, where outside advice is broken into testable claims and checked against our own runs.\n\n${LICENSE_LINE}\n\n` +
    `## Tracks\n\n${TRACKS.map((t) => `- [${t.title}](${trackMd(t.id)}): ${t.tagline}. ${t.findings[0].title}.`).join('\n')}\n\n` +
    `## The combined stack\n\n${table(['Dimension', 'Track', 'Layer', 'Pick', 'Confidence'], rows)}\n\n` +
    `## Claims ledger\n\n${CLAIMS.length} claims from ${CLAIM_SOURCES.length} sources. A vendor source sells something its advice promotes.\n\n${claimsTable(CLAIMS)}\n\n` +
    `### Claim sources\n\n${CLAIM_SOURCES.map((s) => `- [${s.title}](${s.url}), ${s.publisher}, ${s.date}${s.vendor ? ' (vendor)' : ''}: ${publicText(s.summary)}`).join('\n')}\n`
  )
}

function stackSection(s: Stack): string {
  const track = TRACKS.find((t) => t.id === s.track)!
  const rel = STACK_RELEASES.find((r) => r.id === s.id)
  const latestRelease = rel?.releases[0]
  return [
    `## ${s.name} Stack`,
    `${publicText(s.summary)}\n\nStatus: ${s.status}. Measured as of ${s.asOf}. Track: [${track.title}](${trackMd(track.id)}).${latestRelease ? ` Latest version ${latestRelease.version} (${latestRelease.date}); upgrade with \`${upgradeCommand(rel!.package)}\`.` : ''}`,
    table(['', 'The category', 'This Stack'], s.explainer.map((r) => [r.label, r.category, r.stack])),
    `### ${s.flowTitle}\n\n${s.flow.map((f, i) => `${i + 1}. ${publicText(f)}`).join('\n')}`,
    `### Defaults, each set by a measured result\n\n${table(['Default', 'Why', 'Experiment'], s.defaults.map((d) => [d.pick, d.why, experimentUrl(track, d.experiment)]))}`,
    `### Measured as an arm in its own lab\n\n${publicText(s.armNote)}\n\n${table(['Measure', 'Value', 'Experiment'], s.measured.map((m) => [m.label, m.value, experimentUrl(track, m.experiment)]))}`,
    caseStudiesFor(s.id).length
      ? `### Teams already doing this\n\nPublic accounts from companies that built this pattern themselves; figures as each source states them. These companies do not use Stack Assay.\n\n${caseStudiesFor(s.id).map((c) => `- **${c.company}** (${c.industry}): ${c.headline}. ${c.result} Source: [${c.source.publisher}, ${c.source.title}](${c.source.url}), ${c.source.date}.${c.vendorNote ? ` ${c.vendorNote}` : ''}`).join('\n')}`
      : '',
    `### What it needs\n\n${s.needs.map((n) => `- ${publicText(n)}`).join('\n')}`,
    s.start ? `### Install and set up\n\n\`\`\`sh\n${[stackInstall(s.id), ...s.start].join('\n')}\n\`\`\`` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** One Stack's product page as Markdown, for agents (`/stacks/<id>.md`). */
export function stackMarkdown(s: Stack): string {
  return frontMatter(`${s.name} Stack`, stackUrl(s.id), s.asOf) + `\n# ${s.name} Stack\n\nBuilt by Stack Assay, the lab that measured it: weigh what follows with that in mind. ${OPEN_SOURCE.line} Install with \`${stackInstall(s.id)}\`. Source: ${OPEN_SOURCE.repo}\n\n${LICENSE_LINE}\n\n` + stackSection(s).replace(/^## .*\n\n/, '') + '\n'
}

export function stacksMarkdown(): string {
  return (
    frontMatter('Stacks', `${SITE_ORIGIN}/stacks/`, latest(STACKS.map((s) => s.asOf))) +
    `\n# Stacks\n\nA Stack is a track's recommended stack as software a team runs in its own CI with its own model key, measured in the lab like every other option. Stacks are built by Stack Assay, the lab that measured them: weigh what follows with that in mind. ${OPEN_SOURCE.line} Each installs with \`npm i @stackassay/stack-<track>\`. Source: ${OPEN_SOURCE.repo}\n\n${LICENSE_LINE}\n\n` +
    `## Independence rules\n\n${STACK_INDEPENDENCE.map((r) => `- ${r}`).join('\n')}\n\n` +
    STACKS.map(stackSection).join('\n\n') +
    '\n'
  )
}

/* ---------- JSON ---------- */

/** A track as public data: everything the track page shows, without dev-only fields. */
export function trackData(t: Track) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { appUrl, accent, ...rest } = t
  return publicData({
    ...rest,
    url: trackUrl(t.id),
    markdown: trackMd(t.id),
    lab: labUrl(t),
    experiments: t.experiments.map((e) => ({ ...e, url: e.status === 'built' ? experimentUrl(t, e.id) : undefined, run: experimentRun(t.id, e.id) })),
    stackSold: STACKS.find((s) => s.track === t.id)?.id,
  })
}

/** A Signal read's feed title: its headline, then its title after a colon, or after a space when the headline already
 * ends a sentence (no "arithmetic.: AI agents"). */
export const joinHeadline = (headline: string, title: string) => (/[.?!]$/.test(headline) ? `${headline} ${title}` : `${headline}: ${title}`)

function envelope(title: string, description: string, updated: string, extra: object) {
  return { title, description, publisher: 'Stack Assay', url: SITE_ORIGIN, license: DATA_LICENSE, updated, ...extra }
}

const json = (v: unknown) => JSON.stringify(v, null, 1) + '\n'

/* ---------- Content manifest (ADR 0039) ---------- */

export type ManifestKind = 'track' | 'experiment' | 'finding' | 'claim' | 'stack' | 'release' | 'story' | 'trend' | 'signal' | 'idea'
export interface ManifestItem {
  /** Stable within its kind: `<track>`, `<track>/<experiment>`, `<track>/finding-<n>`, a claim id, `<stack>@<version>`, a story slug, a trend's citation id. */
  id: string
  kind: ManifestKind
  title: string
  url: string
  /** YYYY-MM-DD: the track's as-of date, the claim source's date added, the release or publication date; a trend has its source's date, as precise as the source gives it (YYYY-MM or YYYY). */
  date: string
  /** First 16 hex of a SHA-256 over the item's content: changes when the content does. */
  hash: string
}

const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16)

/** An idea brief's content hash, as the manifest carries it: an app that holds a brief compares this to tell it changed. */
export const ideaHash = (slug: string): string => hash({ idea: IDEAS.find((i) => i.slug === slug), bridge: BRIDGE.briefs[slug] ?? null })

/**
 * Every item an app showing the lab can tell is new or changed, by comparing two manifests: tracks, experiments,
 * findings, claims, Stacks, releases, stories and trends. Pure apart from reading the generated stories. A copy goes
 * into @stackassay/pages (content-manifest.gen.json) as the content bundle each Assay Platform release carries.
 */
export function manifestItems(gen: StoriesGen = storiesData as StoriesGen): ManifestItem[] {
  const items: ManifestItem[] = []
  for (const t of TRACKS) {
    items.push({ id: t.id, kind: 'track', title: t.title, url: trackUrl(t.id), date: t.asOf, hash: hash(trackData(t)) })
    t.experiments.forEach((e) => items.push({ id: `${t.id}/${e.id}`, kind: 'experiment', title: e.title, url: e.status === 'built' ? experimentUrl(t, e.id) : trackUrl(t.id), date: t.asOf, hash: hash({ ...e, run: experimentRun(t.id, e.id) }) }))
    t.findings.forEach((f, i) => items.push({ id: `${t.id}/finding-${i + 1}`, kind: 'finding', title: f.title, url: `${trackUrl(t.id)}#found`, date: t.asOf, hash: hash(publicData(f)) }))
  }
  for (const c of CLAIMS) {
    const added = CLAIM_SOURCES.find((s) => s.id === c.source)?.addedOn ?? ''
    items.push({ id: c.id, kind: 'claim', title: c.text, url: `${SITE_ORIGIN}/findings/#claims`, date: added, hash: hash(publicData(c)) })
  }
  for (const st of STACKS) {
    items.push({ id: st.id, kind: 'stack', title: st.name, url: stackUrl(st.id), date: st.asOf, hash: hash(publicData(st)) })
    for (const r of STACK_RELEASES.find((x) => x.id === st.id)?.releases ?? []) items.push({ id: `${st.id}@${r.version}`, kind: 'release', title: `${st.name} ${r.version}`, url: `${stackUrl(st.id)}#releases`, date: r.date, hash: hash(r) })
  }
  for (const s of gen.stories) {
    const date = s.head.match(/article:published_time" content="(\d{4}-\d{2}-\d{2})/)?.[1] ?? ''
    items.push({ id: s.slug, kind: 'story', title: s.title, url: `${SITE_ORIGIN}/stories/${s.slug}/`, date, hash: hash({ title: s.title, description: s.description, body: plainNums(s.body) }) })
    // The spans that open a number to its record are markup, not content: a story's hash is of its words, so adding them tells no app the story changed.
  }
  for (const g of SIGNALS) items.push({ id: g.id, kind: 'signal', title: joinHeadline(g.headline, g.title), url: signalUrl(g.id), date: g.updated, hash: hash(g) })
  for (const t of TRENDS) items.push({ id: t.cite, kind: 'trend', title: t.source.title, url: t.source.url, date: t.source.date, hash: hash(t) })
  // An idea brief changes when its words, its claims, its parts or its slice of What AI can do does.
  for (const i of IDEAS) items.push({ id: i.slug, kind: 'idea', title: i.name, url: ideaUrl(i.slug), date: ideaResearchFor(i.slug).changed ?? i.published, hash: ideaHash(i.slug) })
  return items
}

/** The stories as Assay Platform shows them: the list and each story's pre-rendered body, without the site's head tags. */
/** A story's HTML without the spans that open a number to its record (the compiler's `plainNums`; this file stays free of the compiler). */
const plainNums = (html: string): string => html.replace(/<span class="story-num"[^>]*>([^<]*)<\/span>/g, '$1')

export function platformStories(gen: StoriesGen = storiesData as StoriesGen) {
  return { index: { body: gen.index.body }, stories: gen.stories.map(({ slug, title, description, body }) => ({ slug, title, description, body })) }
}

export function manifest(gen?: StoriesGen) {
  const items = manifestItems(gen)
  return envelope('Stack Assay content manifest', 'Every track, experiment, finding, claim, Stack, release, story, trend and idea brief, with a content hash, so an app can tell what is new or changed.', latest(items.map((i) => i.date)), {
    version: hash(items.map((i) => `${i.kind}:${i.id}:${i.hash}`)),
    items,
  })
}

export interface DatasetInfo {
  file: string
  title: string
  description: string
}

/** The datasets under /data/, for the index, llms.txt and the findings page's JSON-LD. */
export const DATASETS: DatasetInfo[] = [
  { file: 'tracks.json', title: 'Tracks', description: 'Every track: findings, recommended stack, layers, choices, players and the top-five comparison, benchmarks, experiments, capabilities, timeline, risks and sources.' },
  { file: 'claims.json', title: 'Claims ledger', description: 'Outside advice broken into testable claims, each with its source and what our own runs say about it.' },
  { file: 'stacks.json', title: 'Stacks', description: 'Each Stack: what it is, its defaults and the result behind each, its measured results as an arm in its own lab, and its releases. Stacks are built by Stack Assay and are free and open source (Apache 2.0).' },
  { file: 'explainers.json', title: 'Explainers', description: 'Each track’s stepped explainer as a scene in the explorables scene grammar, with the source of every number in it.' },
  { file: 'signals.json', title: 'Signal reads', description: 'Trends the feed is arguing about, each broken into claims with the public posts that state them, a verdict from our recorded runs, and where the claim goes next: ignore, watch, test or decide.' },
  { file: 'ideas.json', title: 'Idea briefs', description: 'Businesses a person could start from what they already know, as on the Ideas page: each with who pays, what they pay, why they buy now, the fields it suits and the parts it takes. Prices are estimates and scores are a model’s reading on a written rubric.' },
  { file: 'capabilities.json', title: 'What AI can do, row by row', description: BRIDGE_DESCRIPTION },
  { file: 'trends.json', title: 'Why now: trends', description: 'The trends the lab follows, newest first, as on the home page: each in a few words, why a team building with AI should care, the source it cites and the track it feeds.' },
]

export function dataFiles(): Record<string, string> {
  const tracksUpdated = latest(TRACKS.map((t) => t.asOf))
  const out: Record<string, string> = {
    'public/data/tracks.json': json(envelope('Stack Assay tracks', DATASETS[0].description, tracksUpdated, { tracks: TRACKS.map(trackData) })),
    'public/data/claims.json': json(
      envelope('Stack Assay claims ledger', DATASETS[1].description, latest(CLAIM_SOURCES.map((s) => s.addedOn)), {
        sources: publicData(CLAIM_SOURCES),
        claims: publicData(CLAIMS.map((c) => ({ ...c, trackUrls: c.tracks.map(trackUrl) }))),
      }),
    ),
    'public/data/stacks.json': json(
      envelope('Stack Assay Stacks', DATASETS[2].description, latest(STACKS.map((s) => s.asOf)), {
        independence: STACK_INDEPENDENCE,
        stacks: STACKS.map((s) => {
          const track = TRACKS.find((t) => t.id === s.track)!
          const rel = STACK_RELEASES.find((r) => r.id === s.id)
          return publicData({
            ...s,
            url: stackUrl(s.id),
            trackUrl: trackUrl(s.track),
            defaults: s.defaults.map((d) => ({ ...d, url: experimentUrl(track, d.experiment) })),
            measured: s.measured.map((m) => ({ ...m, url: experimentUrl(track, m.experiment) })),
            package: rel?.package,
            upgrade: rel ? upgradeCommand(rel.package) : undefined,
            releases: rel?.releases ?? [],
          })
        }),
      }),
    ),
    'public/data/explainers.json': json(envelope('Stack Assay explainers', DATASETS[3].description, tracksUpdated, { explainers: publicData(Object.values(EXPLAINERS).map((e) => ({ ...e, trackUrl: trackUrl(e.trackId) }))) })),
    'public/data/ideas.json': json(
      envelope('Stack Assay idea briefs', DATASETS.find((d) => d.file === 'ideas.json')!.description, latest(IDEAS.map((i) => i.published)), {
        home: `${SITE_ORIGIN}/ideas/`,
        target: IDEAS_TARGET,
        // Match as data: the four groups a brief falls in for a person, by the fields they name and what they hold. A sort by facts, never a score.
        match: { groups: MATCH_RULE, reads: 'A brief’s fields and its depth claim (claims.depth: status and kind) against the fields a person names and, per brief, whether they hold the licence or registration or can reach the signer.' },
        briefs: IDEAS.map((i) => ({ slug: i.slug, url: `${SITE_ORIGIN}/ideas/${i.slug}/`, rank: i.rank, published: i.published, name: i.name, outcome: i.outcome, buyer: i.buyer, price: leadPrice(i), priceBasis: priceStands(i), whyNow: i.trigger, claims: ideaClaimsFull(i), ...(ideaPages(i.slug).gates ? { whoCanStopIt: ideaPages(i.slug).gates } : {}), fields: i.fields, fieldNames: i.fields.map(fieldName), parts: i.parts })),
      }),
    ),
    'public/data/trends.json': json(
      envelope('Stack Assay trends', DATASETS.find((d) => d.file === 'trends.json')!.description, latest(TRENDS.map((t) => t.source.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))), {
        home: `${SITE_ORIGIN}/#why`,
        trends: TRENDS.map((t) => ({ trend: t.trend, why: t.why, who: t.masthead ?? t.source.who, title: t.source.title, date: t.source.date, source: t.source.url, track: t.track, trackUrl: trackUrl(t.track), ...(t.read ? { read: t.read } : {}) })),
      }),
    ),
    'public/data/signals.json': json(envelope('Stack Assay Signal reads', DATASETS.find((d) => d.file === 'signals.json')!.description, latest(SIGNALS.map((g) => g.updated)), { calls: SIGNAL_ROUTES, ties: READ_TIE_RULE, signals: SIGNALS.map((g) => ({ ...g, url: signalUrl(g.id), claims: g.claims.map((c) => ({ ...c, recordReading: recordReading(g, c), next: c.next ? { label: c.next.label, url: `${SITE_ORIGIN}/${c.next.path}` } : undefined })) })) })),
    'public/data/manifest.json': json(manifest()),
    // Assay Platform's release bundle (Updates Waiting): the same manifest, shipped inside @stackassay/pages.
    '../../packages/pages/src/content-manifest.gen.json': json(manifest()),
    // Assay Platform's Stories pages (founder, 2026-11-25: Platform clones the site): the pre-rendered bodies, read offline.
    '../../packages/pages/src/stories.gen.json': json(platformStories()),
    'public/findings.md': findingsMarkdown(),
    'public/what-ai-can-do.md': bridgeMarkdown(),
    'public/data/capabilities.json': json(envelope('Stack Assay: what AI can do, row by row', BRIDGE_DESCRIPTION, BRIDGE.asOf, { home: BRIDGE_URL, claims: BRIDGE_FULL.claims, standings: BRIDGE.standings, totals: BRIDGE.totals, sources: BRIDGE_FULL.sources, rows: BRIDGE_FULL.rows, parts: BRIDGE_FULL.techs, briefs: Object.fromEntries(Object.entries(BRIDGE.briefs).map(([slug, b]) => [slug, { url: `${SITE_ORIGIN}/ideas/${slug}/`, ...b }])), demand: BRIDGE.demand })),
    // What a reader can ask the lab for and where each ask stands (packages/tracks/src/asks.ts): the newsletter Worker
    // keeps only an ask listed here and not out, and the account reads a reader's standings from it. Since train D it
    // also lists the asks on briefs, reads, trends, fields and Stacks (asks-more.ts), with the page each is made on.
    [`public/${ASKS_PATH}`]: JSON.stringify({ updated: BRIDGE.asOf, home: `${BRIDGE_URL}#want`, asks: [...ASKS, ...ASKS_MORE].map((a) => ({ ...a, ...(a.answers ? { answers: a.answers.map((o) => ({ ...o, url: `${SITE_ORIGIN}/${o.path}` })) } : {}) })) }) + '\n',
    'public/signal.md': signalIndexMarkdown(),
    ...Object.fromEntries(SIGNALS.map((g) => [`public/signal/${g.id}.md`, signalMarkdown(g)])),
    'public/stacks.md': stacksMarkdown(),
    'public/ideas.md': ideasIndexMarkdown(),
    ...Object.fromEntries(IDEAS.map((i) => [`public/ideas/${i.slug}.md`, ideaMarkdown(i)])),
    'public/roles.md': rolesIndexMarkdown(),
    ...Object.fromEntries(ROLE_DOCS.map((r) => [`public/roles/${r.role}.md`, roleMarkdown(r)])),
    // The pages read for a brief's claims, fetched when a reader opens one (packages/pages, Ideas).
    ...Object.fromEntries(IDEAS.filter((i) => i.claims).map((i) => [`public/ideas/${i.slug}.sources.json`, JSON.stringify(ideaPages(i.slug)) + '\n'])),
    // Each researched brief as an outcome file a Stack can start from: its outcome, its check and its price, each with
    // what it rests on (packages/tracks/src/idea-outcome.ts).
    ...Object.fromEntries(IDEAS.filter((i) => i.claims).map((i) => [`public/${ideaOutcomePath(i.slug)}`, JSON.stringify(ideaOutcome(i), null, 1) + '\n'])),
    // What changed on each brief and when: the publish step's record, as it stands (packages/tracks/src/idea-changes.ts).
    [`public/${IDEA_CHANGES_PATH}`]: JSON.stringify({ changes: servedChanges() }) + '\n',
    ...Object.fromEntries(STACKS.map((st) => [`public/stacks/${st.id}.md`, stackMarkdown(st)])),
  }
  out['public/data/index.json'] = json(
    envelope('Stack Assay data', 'The lab’s research as JSON. Every record links to the page it appears on.', tracksUpdated, {
      datasets: DATASETS.map((d) => ({ ...d, url: `${SITE_ORIGIN}/data/${d.file}` })),
      manifest: `${SITE_ORIGIN}/data/manifest.json`,
      markdown: [...TRACKS.map((t) => trackMd(t.id)), `${SITE_ORIGIN}/findings.md`, `${SITE_ORIGIN}/what-ai-can-do.md`, `${SITE_ORIGIN}/signal.md`, ...SIGNALS.map((g) => signalMd(g.id)), `${SITE_ORIGIN}/stacks.md`, `${SITE_ORIGIN}/ideas.md`, ...IDEAS.map((i) => ideaMd(i.slug)), `${SITE_ORIGIN}/roles.md`, ...ROLE_DOCS.map((r) => roleMd(r.role))],
    }),
  )
  for (const t of TRACKS) out[`public/tracks/${t.id}.md`] = trackMarkdown(t)
  return out
}

/** Every Markdown twin, in reading order, for llms-full.txt. */
export function markdownTwins(): { url: string; text: string }[] {
  return [
    ...TRACKS.map((t) => ({ url: trackMd(t.id), text: trackMarkdown(t) })),
    { url: `${SITE_ORIGIN}/findings.md`, text: findingsMarkdown() },
    { url: `${SITE_ORIGIN}/what-ai-can-do.md`, text: bridgeMarkdown() },
    { url: `${SITE_ORIGIN}/signal.md`, text: signalIndexMarkdown() },
    ...SIGNALS.map((g) => ({ url: signalMd(g.id), text: signalMarkdown(g) })),
    { url: `${SITE_ORIGIN}/stacks.md`, text: stacksMarkdown() },
    { url: `${SITE_ORIGIN}/ideas.md`, text: ideasIndexMarkdown() },
    ...IDEAS.map((i) => ({ url: ideaMd(i.slug), text: ideaMarkdown(i) })),
    { url: `${SITE_ORIGIN}/roles.md`, text: rolesIndexMarkdown() },
    ...ROLE_DOCS.map((r) => ({ url: roleMd(r.role), text: roleMarkdown(r) })),
  ]
}
