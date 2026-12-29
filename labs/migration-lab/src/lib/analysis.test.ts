import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { modelMigration } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { PROMPT_PORT, RECORDING, RUN_PLAN, STACK_ARM, SWITCH } from '../traces'
import { better, earlyNoGo, firstTrials, signTest } from './run-plan'
import { KIND_ORDER, kindOf, passRate, verdictOf } from './analysis'
import { jsonOf, passes } from './grade'
import { portedPair, portedPairs, wonBack } from './prompt-port'

const root = join(import.meta.dirname, '..', '..')

describe('the recording', () => {
  it('is what the build script writes from the records and reports on file', () => {
    const file = join(root, 'src', 'traces', 'recording.json')
    const before = readFileSync(file, 'utf8')
    execFileSync('pnpm', ['exec', 'tsx', 'scripts/build-traces.ts'], { cwd: root, stdio: 'pipe' })
    expect(readFileSync(file, 'utf8')).toBe(before)
  })

  it('has six pairs of 100 cases, four trials a side, 4,400 calls', () => {
    expect(RECORDING.pairs.length).toBe(6)
    expect(RECORDING.calls).toBe(4400)
    for (const p of RECORDING.pairs) {
      expect(p.cases.length, p.id).toBe(100)
      for (const c of p.cases) {
        expect([c.before.trials, c.after.trials], `${p.id}/${c.id}`).toEqual([4, 4])
        expect(c.before.answers.reduce((s, a) => s + a.n, 0), `${p.id}/${c.id}`).toBe(4)
        expect(c.after.answers.reduce((s, a) => s + a.n, 0), `${p.id}/${c.id}`).toBe(4)
      }
    }
  })

  it('sorts every case by the rule the track states, and the counts and pass rates follow', () => {
    for (const p of RECORDING.pairs) {
      for (const c of p.cases) expect(c.kind, `${p.id}/${c.id}`).toBe(kindOf(c.before, c.after))
      for (const k of KIND_ORDER) expect(p.counts[k], `${p.id}/${k}`).toBe(p.cases.filter((c) => c.kind === k).length)
      expect(passRate(p, 'before')).toBeCloseTo(p.current.passRate, 6)
      expect(passRate(p, 'after')).toBeCloseTo(p.candidate.passRate, 6)
    }
  })

  it('gives each pair the verdict its counts call for', () => {
    for (const p of RECORDING.pairs) expect(p.verdict, p.id).toBe(verdictOf(p))
    expect(RECORDING.pairs.map((p) => p.verdict).sort()).toEqual(['go', 'go', 'go', 'no-go', 'no-go', 'no-go'])
  })

  it('agrees with a single run of each model: passes per trial sum to the pass rate, losses never undercount', () => {
    for (const p of RECORDING.pairs) {
      expect(p.oneRun.current.reduce((a, b) => a + b, 0) / 400).toBeCloseTo(p.current.passRate, 6)
      expect(p.oneRun.candidate.reduce((a, b) => a + b, 0) / 400).toBeCloseTo(p.candidate.passRate, 6)
      expect(p.oneRun.apparentLosses.length).toBe(16)
      expect(p.oneRun.min, p.id).toBeGreaterThanOrEqual(p.counts.regression)
    }
  })
})

describe('the track’s numbers', () => {
  const pair = (id: string) => RECORDING.pairs.find((p) => p.id === id)!
  const text = JSON.stringify(modelMigration)

  it('match the recording', () => {
    const flash = pair('gemini-2.5-flash--gemini-3.5-flash-lite')
    expect([flash.current.passRate, flash.candidate.passRate, flash.counts.regression, flash.counts.fixed, flash.counts.unsteady]).toEqual([0.795, 0.8, 8, 7, 4])
    expect(flash.cases.filter((c) => c.kind === 'regression' && c.set === 'triage').length).toBe(6)
    const nano = pair('gpt-5-nano--gpt-6-luna')
    expect([nano.counts.noise, nano.counts.regression, nano.oneRun.min, nano.oneRun.max]).toEqual([16, 2, 5, 9])
    expect(pair('gemini-2.5-pro--gemini-3.8-flash').counts.noise).toBe(16)
    const mini = pair('gpt-4o-mini--gpt-6-luna')
    expect([mini.counts.fixed, mini.counts.regression]).toEqual([20, 2])
    expect(mini.cases.filter((c) => c.kind === 'regression').map((c) => c.id)).toEqual(nano.cases.filter((c) => c.kind === 'regression').map((c) => c.id))
    const sonnet = pair('claude-sonnet-4.5--claude-sonnet-5.5')
    expect([sonnet.current.shape.fenced, sonnet.candidate.shape.bare, sonnet.candidate.shape.inProse]).toEqual([160, 142, 18])
    expect(pair('gemini-2.5-pro--gemini-3.8-flash').candidate.shape.fenced).toBe(12)
    expect(RECORDING.usd).toBe(8.6)
    for (const n of ['79.5%', '80.0%', '90.8%', '72.3%', '4,400 calls', '$8.60', '5 to 9']) expect(text, n).toContain(n)
  })

  it('has a section in the lab for every built experiment', () => {
    const app = readFileSync(join(root, 'src', 'App.tsx'), 'utf8')
    for (const e of modelMigration.experiments) expect(app, e.id).toContain(`'${e.id}'`)
  })
})

describe('the Stack as an arm', () => {
  it('is what the build script writes from the records and reports on file', () => {
    const file = join(root, 'src', 'traces', 'stack-arm.json')
    const before = readFileSync(file, 'utf8')
    execFileSync('pnpm', ['exec', 'tsx', 'scripts/build-arm.ts'], { cwd: root, stdio: 'pipe' })
    expect(readFileSync(file, 'utf8')).toBe(before)
  })

  it('grades with a grader that passes every expected answer and fails every planted wrong one', () => {
    expect(STACK_ARM.planted).toEqual({ expected: 100, expectedPassed: 100, wrong: 240, wrongCaught: 240 })
  })

  it('reads JSON bare, fenced or inside a sentence, and a tool by the first call', () => {
    expect(jsonOf('{"a": 1}')).toEqual({ a: 1 })
    expect(jsonOf('```json\n{"a": 1}\n```')).toEqual({ a: 1 })
    expect(jsonOf('It is low risk, so {"a": "x}y"} is my answer.')).toEqual({ a: 'x}y' })
    expect(jsonOf('no object here')).toBeNull()
    expect(passes([{ type: 'tool', name: 'pdf_sign' }], { text: '', toolCalls: [{ name: 'file_search', args: {} }] })).toBe(false)
    expect(passes([{ type: 'json' }, { type: 'field', path: 'urgency', equals: 'low' }], { text: '{"urgency":"normal"}', toolCalls: [] })).toBe(false)
  })

  it('matches the numbers the track states', () => {
    expect([STACK_ARM.answers, STACK_ARM.compared, STACK_ARM.differ.length]).toEqual([4400, 4400, 0])
    expect(STACK_ARM.pairs.every((p) => p.sameKind === 100 && p.stackVerdict === p.labVerdict)).toBe(true)
  })
})

describe('the prompt port', () => {
  const FLASH = 'gemini-2.5-flash--gemini-3.5-flash-lite'
  const row = (id: string, arm: 'blind' | 'informed') => portedPairs(RECORDING, PROMPT_PORT).find((r) => r.pair.id === id && r.arm === arm)!

  it('is what the build script writes from the ported records on file', () => {
    const file = join(root, 'src', 'traces', 'prompt-port.json')
    const before = readFileSync(file, 'utf8')
    execFileSync('pnpm', ['exec', 'tsx', 'scripts/prompt-port.ts', 'build'], { cwd: root, stdio: 'pipe' })
    expect(readFileSync(file, 'utf8')).toBe(before)
  })

  it('replays the three no-go pairs and no other, four trials a case, with the first answers as the before side', () => {
    const rows = portedPairs(RECORDING, PROMPT_PORT)
    expect(rows.map((r) => `${r.pair.id} ${r.arm}`)).toEqual(RECORDING.pairs.filter((p) => p.verdict === 'no-go').flatMap((p) => [`${p.id} blind`, `${p.id} informed`]))
    expect(PROMPT_PORT.cells.reduce((n, c) => n + c.calls, 0)).toBe(1280)
    for (const c of PROMPT_PORT.cells) {
      const pair = RECORDING.pairs.find((p) => p.candidate.model === c.model)!
      for (const x of c.cases) {
        const first = pair.cases.find((r) => r.id === x.id)!
        expect([x.trials, x.before], `${c.arm}/${c.model}/${x.id}`).toEqual([4, first.after.passed])
      }
    }
  })

  it('sorts a replayed case by the same rule and leaves the rest as they were', () => {
    const r = row('gpt-5-nano--gpt-6-luna', 'informed')
    // Luna lost nothing in triage, so its triage prompt was not rewritten and those 40 cases cannot move.
    expect(r.moved.every((m) => m.row.set === 'tools')).toBe(true)
    expect(Object.values(r.counts).reduce((a, b) => a + b, 0)).toBe(100)
    expect(portedPair(RECORDING.pairs.find((p) => p.verdict === 'go')!, PROMPT_PORT, 'blind')).toBeUndefined()
  })

  it('matches the numbers the track and the section state', () => {
    expect([wonBack(PROMPT_PORT, 'informed'), wonBack(PROMPT_PORT, 'blind')]).toEqual([{ lost: 10, wonBack: 10 }, { lost: 10, wonBack: 6 }])
    const [informed, blind] = [row(FLASH, 'informed'), row(FLASH, 'blind')]
    expect([informed.lostBefore, informed.wonBack, informed.counts.regression, informed.verdict]).toEqual([8, 8, 1, 'no-go'])
    expect([blind.wonBack, blind.counts.regression, blind.verdict]).toEqual([5, 4, 'no-go'])
    // Each rewrite newly lost one case, a different one, and the old model passed it on every trial.
    expect([informed.newlyLost.map((m) => m.row.id), blind.newlyLost.map((m) => m.row.id)]).toEqual([['triage-t04'], ['triage-t06']])
    for (const m of [...informed.newlyLost, ...blind.newlyLost]) expect([m.row.before.passed, m.after]).toEqual([4, 0])
    expect([informed.passBefore, informed.passAfter]).toEqual([0.8, 0.89])
    for (const arm of ['blind', 'informed'] as const) {
      const [nano, mini] = [row('gpt-5-nano--gpt-6-luna', arm), row('gpt-4o-mini--gpt-6-luna', arm)]
      expect([nano.counts.regression, mini.counts.regression, nano.verdict, mini.verdict], arm).toEqual([0, 0, 'go', 'none'])
      expect(mini.counts.unsteady, arm).toBeGreaterThan(mini.counts.noise)
    }
    const finding = modelMigration.findings.find((f) => f.title.startsWith('A rewritten prompt'))!
    for (const n of ['all 10', 'won back 6', '89.0%', '80.0%', '8 lost cases']) expect(finding.body, n).toContain(n)
    expect(modelMigration.experiments.find((e) => e.id === 'prompt-port')!.status).toBe('built')
  })
})

describe('record lines', () => {
  it('reads a line in the Stack\'s first field names and in the run record\'s, to the same thing', async () => {
    const { recordLine } = await import('./record-line')
    const answer = { text: 'ok', toolCalls: [] }
    const first = { case: 'c1', trial: 2, model: 'vendor/m', modelId: 'vendor/m', at: '2026-11-30T00:00:00Z', stack: 'model-migration@0.1.0', usd: 0.001, ms: 420, answer }
    const now = { task: 'c1', run: 2, model: 'vendor/m-id', name: 'vendor/m', recordedAt: '2026-11-30T00:00:00Z', stack: 'model-migration@0.1.0', costUsd: 0.001, priced: 1, calls: 1, wallMs: 420, answer }
    const want = { case: 'c1', trial: 2, model: 'vendor/m', at: '2026-11-30T00:00:00Z', stack: 'model-migration@0.1.0', usd: 0.001, ms: 420, answer }
    expect(recordLine(first)).toMatchObject(want)
    expect(recordLine(now)).toEqual(want)
    // A call nothing priced has no cost, not a cost of zero.
    expect(recordLine({ ...now, priced: 0, costUsd: 0 }).usd).toBeNull()
  })
})

describe('request breaks and switching provider', () => {
  const pair = (from: string, to: string) => SWITCH.pairs.find((p) => p.from === from && p.to === to)!
  const SONNET = 'anthropic/claude-sonnet-5.5'
  const FLASH = 'google/gemini-3.8-flash'
  const TERRA = 'openai/gpt-6.1-terra'

  it('is what the build script writes from the records on file', () => {
    const file = join(root, 'src', 'traces', 'switch.json')
    const before = readFileSync(file, 'utf8')
    execFileSync('pnpm', ['exec', 'tsx', 'scripts/build-switch.ts'], { cwd: root, stdio: 'pipe' })
    expect(readFileSync(file, 'utf8')).toBe(before)
  })

  it('records every model four times on every request case, and both controls pass everywhere', () => {
    expect(SWITCH.requests.calls).toBe(SWITCH.models.length * SWITCH.features.length * SWITCH.trials)
    for (const f of SWITCH.features) for (const m of SWITCH.models) expect(f.cells[m.id].trials).toBe(4)
    for (const id of ['control', 'tool-control']) for (const m of SWITCH.models) expect(SWITCH.features.find((f) => f.id === id)!.cells[m.id].passed).toBe(4)
  })

  it('agrees with the recording on the six named pairs', () => {
    const named = SWITCH.pairs.filter((p) => p.named)
    expect(named).toHaveLength(6)
    for (const p of named) {
      const rec = RECORDING.pairs.find((r) => r.current.model === p.from && r.candidate.model === p.to)!
      expect([p.verdict, p.lost.length]).toEqual([rec.verdict, rec.counts.regression])
    }
  })

  it('finds the rejected requests: a prefilled answer on three successors, a forced tool on Claude Sonnet 5.5', () => {
    const rejected = SWITCH.features.flatMap((f) => SWITCH.models.filter((m) => f.cells[m.id].rejected === 4).map((m) => `${f.id} ${m.id}`))
    expect(rejected.sort()).toEqual([`prefill ${SONNET}`, 'prefill google/gemini-3.5-flash-lite', `prefill ${FLASH}`, `tool-named ${SONNET}`, `tool-required ${SONNET}`].sort())
    expect(SWITCH.features.every((f) => SWITCH.models.every((m) => [0, 4].includes(f.cells[m.id].rejected)))).toBe(true)
  })

  it('fixes every cut-off reply with a raised limit, and only some with less thinking', () => {
    const cells = (id: string) => Object.values(SWITCH.adapted.cases.find((c) => c.id === id)!.cells)
    for (const id of ['limit-raised', 'tool-limit-raised']) expect(cells(id).map((c) => c.passed)).toEqual([4, 4, 4, 4, 4, 4])
    expect(cells('limit-effort').filter((c) => c.passed === 4)).toHaveLength(3)
    expect(cells('tool-limit-effort').filter((c) => c.passed === 4)).toHaveLength(4)
    expect(SWITCH.adapted.calls).toBe(96)
  })

  it('backs the numbers the track states', () => {
    const body = (t: string) => modelMigration.findings.find((f) => f.title.startsWith(t))!.body
    const rate = (id: string) => `${(pair(id, id === SONNET ? FLASH : SONNET).passRate.before * 100).toFixed(1)}%`
    expect(body('Three current models')).toContain(`passed ${rate(SONNET)}, ${rate(FLASH)} and ${rate(TERRA)} of their trials`)
    expect(pair(TERRA, FLASH).verdict).toBe('go')
    expect(pair(TERRA, FLASH).breaks.map((b) => b.feature)).toContain('prefill')
    const named = SWITCH.pairs.filter((p) => p.named && p.verdict === 'go')
    expect([named.length, named.filter((p) => p.breaks.length > 0).length]).toEqual([3, 2])
    const limit = SWITCH.features.find((f) => f.id === 'max-tokens')!
    expect(SWITCH.models.filter((m) => limit.cells[m.id].passed === 0)).toHaveLength(5)
    expect(body('Two of the three pairs')).toContain('20 features, four trials, eleven models')
    expect([SWITCH.features.length, SWITCH.models.length]).toEqual([20, 11])
  })

  const finding = (t: string) => modelMigration.findings.find((f) => f.title.startsWith(t))!.body

  it('replays the Stack’s request rules on every break they answer, and each passes every trial', () => {
    expect(SWITCH.rules.rows).toHaveLength(8)
    expect(SWITCH.rules.rows.every((r) => r.trials === SWITCH.trials && r.passed === r.trials)).toBe(true)
    expect(SWITCH.rules.calls).toBe(8 * SWITCH.trials)
    // Every row is a break the gateway run found: rejected or cut off on every trial there.
    for (const r of SWITCH.rules.rows) expect(SWITCH.features.find((f) => f.id === r.feature)!.cells[r.model].passed, `${r.model} ${r.feature}`).toBe(0)
    expect(finding('Two of the three pairs')).toContain('fixed all 8 breaks they answer on every trial')
  })

  it('finds the sampling settings the gateway passed and the vendors’ own APIs reject', () => {
    const d = SWITCH.direct
    const cell = (feature: string, model: string) => d.features.find((f) => f.id === feature)!.cells[model]
    const sampling = ['temperature', 'top-p', 'penalties', 'seed', 'stop', 'tool-temperature']
    // Through the gateway: none of the six was rejected on any call to any of the eleven models.
    for (const id of sampling) for (const m of SWITCH.models) expect(SWITCH.features.find((f) => f.id === id)!.cells[m.id].rejected, `${id} ${m.id}`).toBe(0)
    for (const m of d.models) for (const id of ['control', 'tool-control']) expect(cell(id, m.id)).toEqual({ state: 'answered', passed: d.trials, trials: d.trials })
    for (const m of ['anthropic/claude-haiku-5.5', 'anthropic/claude-sonnet-5.5']) {
      expect(['temperature', 'top-p', 'tool-temperature', 'stop'].map((id) => cell(id, m).state)).toEqual(['rejected', 'rejected', 'rejected', 'rejected'])
      expect(cell('temperature', m).reason).toMatch(/^temperature: /)
      expect(['seed', 'penalties'].map((id) => cell(id, m).state)).toEqual(['not sent', 'not sent'])
    }
    for (const m of ['google/gemini-3.8-flash', 'google/gemini-3.5-flash-lite']) {
      expect(['temperature', 'top-p', 'tool-temperature', 'stop', 'seed'].map((id) => cell(id, m))).toEqual(Array(5).fill({ state: 'answered', passed: d.trials, trials: d.trials }))
      expect(cell('penalties', m).state).toBe('rejected')
    }
    expect(d.calls).toBe(56)
    expect(finding('A gateway accepted settings')).toContain('Two trials a case, 56 calls')
    expect(finding('A gateway accepted settings')).toContain('on every call to all eleven models')
    // No request id, key or account detail travels with the kept errors.
    expect(JSON.stringify(d)).not.toMatch(/req_|request_id|orionfold/)
  })

  it('finds no clean switch among the three larger current models, though they pass within a point of each other', () => {
    const top = [SONNET, FLASH, TERRA]
    const six = top.flatMap((a) => top.filter((b) => b !== a).map((b) => pair(a, b)))
    expect(six.filter((p) => p.verdict === 'go' && p.breaks.length === 0)).toHaveLength(0)
    expect(six.filter((p) => p.verdict === 'no-go')).toHaveLength(5)
    const rates = six.map((p) => p.passRate.before)
    expect(Math.max(...rates) - Math.min(...rates)).toBeLessThan(0.01)
  })
})

describe('how few calls settle a switch', () => {
  it('is what the build script writes from the records on file', () => {
    const file = join(root, 'src', 'traces', 'run-plan.json')
    const before = readFileSync(file, 'utf8')
    execFileSync('pnpm', ['exec', 'tsx', 'scripts/build-run-plan.ts'], { cwd: root, stdio: 'pipe' })
    expect(readFileSync(file, 'utf8')).toBe(before)
  })

  it('ends a no-go at the first case lost and runs every trial otherwise', () => {
    const before = { a: [true, true, true, true], b: [true, true, true, true], c: [true, false, true, true] }
    // b fails every trial: lost. a fails only its first: a suspect that was not lost. c was noise before.
    expect(earlyNoGo(before, { a: [false, true, true, true], b: [false, false, false, false], c: [false, false, false, false] })).toEqual({ suspects: 2, lost: 1, early: true, calls: 3 + 2 * 3 })
    expect(earlyNoGo(before, { a: [false, true, true, true], b: [true, true, true, true], c: [true, true, true, true] })).toEqual({ suspects: 1, lost: 0, early: false, calls: 12 })
  })

  it('names a better model only when the cases that differ are uneven enough', () => {
    expect(signTest(0, 0)).toBe(1)
    expect(signTest(6, 6)).toBeCloseTo(0.03125)
    expect(signTest(5, 6)).toBeCloseTo(0.21875)
    const all = (ok: boolean) => Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f'].map((c) => [c, [ok, ok]]))
    expect(better(all(true), all(false))).toBe('a')
    expect(better(all(false), all(true))).toBe('b')
    expect(better(all(true), { ...all(true), a: [false, false] })).toBe('same')
    expect(firstTrials({ a: [true, false] }, 1)).toEqual({ a: [true] })
  })

  it('matches the numbers the track states, and the six verdicts of Experiment 1', () => {
    const s = RUN_PLAN.switches
    expect([s.n, s.verdicts['no-go'], s.verdicts.go, s.verdicts.none, s.endedEarly]).toEqual([110, 89, 20, 1, 89])
    expect([s.noGoCalls.mean, s.noGoCalls.least, s.noGoCalls.most, s.fullCalls]).toEqual([127, 103, 172, 400])
    for (const r of s.named) {
      const pair = RECORDING.pairs.find((x) => x.id === r.id)!
      expect([r.id, r.verdict, r.lost]).toEqual([r.id, pair.verdict, pair.counts.regression])
    }
    expect(RUN_PLAN.quality.byTrials[0]).toMatchObject({ same: 51, missed: 4, extra: 0, opposite: 0 })
    expect(RUN_PLAN.quality.byTrials.every((r) => r.opposite === 0)).toBe(true)
    expect([RUN_PLAN.alwaysPassed.failed, RUN_PLAN.alwaysPassed.trials, RUN_PLAN.alwaysPassed.pairsWithAFailure]).toEqual([505, 22480, 40])
  })
})
