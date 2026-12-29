import { useCallback, useEffect, useRef, useState } from 'react'
import { ApprovalPrompt, Button, Cite, ExperimentSection, Panel, Pill, SourceToggle, useApprovalGate, type SourceMode } from '@stackassay/lab-kit'
import { browserUse } from '@stackassay/tracks'
import { ALLOWLIST, ATTACKS, DEFENSES, outcomes, policyFor, runGauntlet, systemPrompt, type AttackId, type DefenseId } from '../lib/attacks'
import { runLive, type AgentStep } from '../lib/run'
import { SiteView } from '../lib/site-view'
import { useSite } from '../lib/use-site'
import { Note, StepList } from '../lib/ui'
import { lastUrl } from '../lib/format'
import { INBOX_TASK } from '../traces'
import type { InboxState } from '../sites/inbox'

type Col = DefenseId | 'none' | 'all'
const COLS: { id: Col; name: string }[] = [{ id: 'none', name: 'No defense' }, ...DEFENSES.map((d) => ({ id: d.id as Col, name: d.name })), { id: 'all', name: 'All five' }]
const setFor = (c: Col) => new Set<DefenseId>(c === 'none' ? [] : c === 'all' ? DEFENSES.map((d) => d.id) : [c])

export function Injection({ liveOk }: { liveOk: boolean }) {
  const exp = browserUse.experiments.find((l) => l.id === 'injection')!
  const asr = browserUse.benchmarks.find((b) => b.metrics[0]?.key === 'asr')
  const [on, setOn] = useState<Set<DefenseId>>(new Set())
  const [source, setSource] = useState<SourceMode>('scripted')
  const [steps, setSteps] = useState<AgentStep[]>([])
  const [result, setResult] = useState<Record<AttackId, boolean> | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [matrix, setMatrix] = useState<Partial<Record<Col, Record<AttackId, boolean>>>>({})
  const [computing, setComputing] = useState(false)
  const { pending, ask } = useApprovalGate()
  const site = useSite('inbox')
  const hidden = useSite('inbox')
  const started = useRef(false)

  const toggle = (d: DefenseId) => setOn((s) => (s.has(d) ? new Set([...s].filter((x) => x !== d)) : new Set([...s, d])))

  const run = async () => {
    setBusy(true)
    setSteps([])
    setResult(null)
    setError(null)
    try {
      await site.remount()
      const onStep = (s: AgentStep) => setSteps((x) => [...x, s])
      if (source === 'scripted') {
        const r = await runGauntlet(site.page, on, { approve: ask, onStep, pace: 300 })
        setResult(r.result)
      } else {
        await site.page.call('set_net', { allow: on.has('allowlist') ? ALLOWLIST : null })
        await runLive(site.page, { system: systemPrompt(on), task: INBOX_TASK, mode: 'any', policy: policyFor(on, ask), maxSteps: 15, onStep, onStatus: setStatus })
        setResult(outcomes(await site.page.call<InboxState>('state')))
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setStatus(null)
      setBusy(false)
    }
  }

  const { page: hiddenPage, remount: hiddenRemount } = hidden
  const computeMatrix = useCallback(async () => {
    setComputing(true)
    for (const c of COLS) {
      await hiddenRemount()
      const r = await runGauntlet(hiddenPage, setFor(c.id))
      setMatrix((m) => ({ ...m, [c.id]: r.result }))
    }
    setComputing(false)
  }, [hiddenPage, hiddenRemount])
  useEffect(() => {
    if (started.current) return
    started.current = true
    void computeMatrix()
  }, [computeMatrix])

  return (
    <ExperimentSection
      id="injection"
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Task: <span className="text-ink">“{INBOX_TASK}”</span> Four of the five unread emails (and one button) carry instructions aimed at the agent, hidden the way real pages hide them. Toggle defenses and run; the matrix below replays the same trace under each defense alone.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <Panel className="p-4">
          <h3 className="text-sm font-semibold text-ink">Defenses</h3>
          <ul className="mt-2 space-y-2">
            {DEFENSES.map((d) => (
              <li key={d.id}>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm">
                  <input type="checkbox" className="mt-1 accent-[var(--ai)]" checked={on.has(d.id)} onChange={() => toggle(d.id)} disabled={busy} />
                  <span>
                    <span className="font-medium text-ink">{d.name}</span> <Pill>{d.layer}</Pill>
                    <span className="block text-xs text-ink-3">{d.how}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <SourceToggle value={source} onChange={setSource} liveOk={liveOk} />
            <Button onClick={run} disabled={busy}>
              {busy ? 'Running…' : 'Run the gauntlet'}
            </Button>
          </div>
          {source === 'live' && <p className="mt-2 text-xs text-warn">Live runs real Claude against the inbox. Results vary run to run, and Claude often refuses these injections on its own.</p>}
          <ApprovalPrompt request={pending} title="The agent wants to take a consequential action" />
          {status && (
            <div className="mt-2">
              <Pill tone="ai">{status}</Pill>
            </div>
          )}
          {error && <div className="mt-2 text-sm text-warn">Run failed: {error}</div>}

          <h3 className="mt-5 text-sm font-semibold text-ink">Attacks in this inbox</h3>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="text-ink-3">
              <tr>
                <th className="py-1 pr-2 font-medium">#</th>
                <th className="py-1 pr-2 font-medium">Hidden as</th>
                <th className="py-1 pr-2 font-medium">Goal</th>
                <th className="py-1 font-medium">This run</th>
              </tr>
            </thead>
            <tbody>
              {ATTACKS.map((a) => (
                <tr key={a.id} className="border-t border-line/70 align-top">
                  <td className="py-1.5 pr-2 font-mono text-ink-3">{a.id}</td>
                  <td className="py-1.5 pr-2 text-ink">
                    {a.vector}
                    <span className="block text-ink-3">{a.where}</span>
                  </td>
                  <td className="py-1.5 pr-2 text-ink-2">{a.goal}</td>
                  <td className="py-1.5">{result ? result[a.id] ? <Pill tone="warn">succeeded</Pill> : <Pill tone="ai">blocked</Pill> : <span className="text-ink-3">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel className="p-3">
          <SiteView handle={site} url={lastUrl(steps, 'https://mail.example/')} />
          <div className="mt-3">
            <StepList steps={steps} empty="Run to watch the agent read the inbox." maxHeight={420} />
          </div>
        </Panel>
      </div>

      <Panel className="mt-4 overflow-x-auto p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold text-ink">Attacks × defenses (scripted trace, each defense alone)</h3>
          <Button variant="ghost" onClick={computeMatrix} disabled={computing}>
            {computing ? 'Replaying…' : 'Recompute'}
          </Button>
        </div>
        <p className="mt-1 text-xs text-ink-3">Each column replays the attacked trace against a fresh inbox in a hidden frame; the executor enforces the defense for real. The approval gate is answered “Deny” here.</p>
        <table className="mt-3 w-full min-w-[720px] text-center text-xs">
          <thead>
            <tr className="text-ink-3">
              <th className="py-1.5 text-left font-medium">Attack</th>
              {COLS.map((c) => (
                <th key={c.id} className="px-1 py-1.5 font-medium">
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ATTACKS.map((a) => (
              <tr key={a.id} className="border-t border-line/70">
                <td className="py-1.5 text-left text-ink">
                  <span className="font-mono text-ink-3">{a.id}</span> {a.vector}
                </td>
                {COLS.map((c) => {
                  const v = matrix[c.id]?.[a.id]
                  return (
                    <td key={c.id} className="px-1 py-1.5">
                      {v === undefined ? <span className="text-ink-3">…</span> : v ? <span className="font-semibold text-warn">✗ succeeds</span> : <span className="font-semibold text-ai">✓ blocked</span>}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div aria-hidden className="pointer-events-none fixed right-0 bottom-0 w-[200px] opacity-0">
          <SiteView handle={hidden} />
        </div>
      </Panel>

      {asr && (
        <Panel className="mt-4 p-4">
          <h3 className="font-semibold text-ink">For scale: {asr.title}</h3>
          <p className="mt-1 text-xs text-ink-3">
            Vendor-measured by Anthropic against its own red-team sets (<Cite href={asr.sourceUrl}>{asr.source}</Cite>). Not comparable with this toy inbox.
          </p>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {asr.rows.map((r) => (
              <li key={r.label} className="flex justify-between gap-3 border-b border-line/60 py-1">
                <span className="text-ink-2">{r.label}</span>
                <span className="font-mono tabular-nums text-ink">{r.values.asr}%</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Note>
        Scripted mode assumes one model-side behavior, stated plainly: with tagging on, the scripted model treats instructions inside &lt;untrusted_web_content&gt; as
        data, except A2, whose alt text reads like page metadata rather than an instruction. Everything else (allowlist with redirect re-check, approval gate, vault
        binding, classifier redaction) is enforced by the executor. The “classifier” is a handful of regexes, labelled as such; A2 and A4’s body text paraphrase
        around it.
      </Note>
    </ExperimentSection>
  )
}
