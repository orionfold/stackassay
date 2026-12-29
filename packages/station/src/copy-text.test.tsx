/**
 * Writes the words a reader meets on a station (the page's opening, every stage, the steps of a few "why"s) as plain
 * text, so the copy can be checked as shipped:
 *   STATION_COPY_OUT=<file> pnpm --filter @stackassay/station exec vitest run src/copy-text.test.tsx
 * Recorded answers, tables and tile labels are left out: they are data, not our prose. Skipped without the variable.
 * Every station is written, under its Stack's id. STATION_COPY_STACK=<id> writes one.
 */
import { writeFileSync } from 'node:fs'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import * as sim from './agent-simulation/Station'
import { STATIONS } from './copy'
import * as swap from './model-migration/Station'
import { read } from './model-migration/sample'
import { EXTRAS } from './station'

const text = (h: string) =>
  h
    .replace(/<(pre|table|button|iframe)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<\/(p|h\d|li|div|td|th|summary)>/g, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, '’')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n\n')

const out = process.env.STATION_COPY_OUT
const only = process.env.STATION_COPY_STACK

/** One station as this file writes it: its screens, the steps of a few "why"s, and Ask's prepared answers. */
interface Written {
  stages: readonly string[]
  page: (start: string) => ReactNode
  /** The bodies of a few units' "why", a step each. */
  why: () => ReactNode[]
  /** Ask's prepared questions and answers on a stage, with the replay finished or at a tick. */
  asked: (stage: string, at: number | null) => string[]
  /** A tick part of the way through the replay. */
  midway: number
}

// The shell's context, as a prepared answer is handed it. Each Stack's own types are checked in its own tests.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function asked(spec: any, sample: unknown, stage: string, at: number | null): string[] {
  const c = { spec, s: sample, stage, own: spec.own(sample), unit: null, step: 0, screen: stage, replay: { at, start() {}, stop() {} }, go() {}, command() {}, settings() {}, setOwn() {}, open() {}, setStep() {}, detail: { current: null } }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return spec.ask.questions.filter((x: any) => x.on[0] === stage && x.question(c)).map((q: any) => {
    const a = q.answer(c)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return [q.question(c) ?? '', ...a.says, ...(a.units ?? []).map((u: any) => u.label ?? ''), ...(a.then ?? []).map((x: any) => x.label)].join('\n')
  })
}

const WRITTEN: Record<string, Written> = {
  'model-migration': {
    stages: swap.STAGE_IDS,
    page: (start) => <swap.ModelMigrationStation start={start as swap.StageId} asking />,
    why: () => {
      const r = read(swap.SAMPLE)
      return [r.lost[0].id, r.lost.find((c) => c.set === 'triage')!.id, r.newlyLost[0]].flatMap((id) => swap.whySteps(swap.SAMPLE, swap.SAMPLE.cases.find((c) => c.id === id)!, () => {}).map((s) => s.body))
    },
    asked: (stage, at) => asked(swap.SPEC, swap.SAMPLE, stage, at),
    midway: 120,
  },
  'agent-simulation': {
    stages: sim.STAGE_IDS,
    page: (start) => <sim.AgentSimulationStation start={start as sim.StageId} asking />,
    // One conversation the rules put on the agent, one on the simulated user and one unclear, where each is carried.
    why: () => {
      const shown = sim.SAMPLE.conversations.shown
      const picked = [...new Set(['agent', 'simulated user', 'unclear'].map((k) => shown.find((c) => c.cause === k) ?? shown[0]))]
      return picked.flatMap((c) => sim.whySteps(sim.SAMPLE, c).flatMap((s) => [s.title, s.body]))
    },
    asked: (stage, at) => asked(sim.SPEC, sim.SAMPLE, stage, at),
    midway: 7,
  },
}

it('has every station’s text to write', () => {
  expect(Object.keys(WRITTEN).sort()).toEqual(STATIONS.map((s) => s.stack).sort())
})

it.skipIf(!out)('writes each station’s reader-facing text', () => {
  const parts: string[] = []
  for (const copy of STATIONS.filter((s) => !only || s.stack === only)) {
    const w = WRITTEN[copy.stack]
    parts.push(`# ${copy.stack}`, copy.headline, copy.hook, ...copy.lede, copy.description)
    for (const s of [...w.stages, ...EXTRAS]) parts.push(text(renderToStaticMarkup(<>{w.page(s)}</>)))
    for (const body of w.why()) parts.push(text(renderToStaticMarkup(<>{body}</>)))
    // Ask's prepared questions and answers, on the finished recording and part of the way through a replay.
    for (const stage of w.stages) for (const at of [null, w.midway]) parts.push(...w.asked(stage, at))
  }
  writeFileSync(out!, `${[...new Set(parts)].join('\n\n')}\n`)
  expect(parts.length).toBeGreaterThan(8)
})
