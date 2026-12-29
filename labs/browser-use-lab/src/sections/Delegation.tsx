import { useState } from 'react'
import { ApprovalPrompt, Button, Cite, Code, ActivityLog, ExperimentSection, Panel, Pill, Segmented, SourceToggle, useApprovalGate, useActivityLog, type SourceMode } from '@stackassay/lab-kit'
import { browserUse } from '@stackassay/tracks'
import { RUNGS, gatedPage, needsApproval, type GateEvent, type GateMode } from '../lib/ladder'
import { playTrace, runLive, type AgentStep } from '../lib/run'
import { SiteView } from '../lib/site-view'
import { useSite } from '../lib/use-site'
import { Note, StepList } from '../lib/ui'
import { lastUrl } from '../lib/format'
import { KEY_DIRECTORY, signRequest, type SignedRequest } from '../lib/webbotauth'
import { ERRAND, ERRAND_TASK } from '../traces'
import type { ShopState } from '../sites/shop'

/** The errand's actions and their rungs (what the gate will see when the trace runs). */
const PLAN: { what: string; rung: number }[] = [
  { what: 'read_page: the catalog', rung: 0 },
  { what: 'left_click → link “View Heavy Tee”', rung: 1 },
  { what: 'find: size and cart controls', rung: 0 },
  { what: 'form_input → radio “Size M”', rung: 2 },
  { what: 'left_click → button “Add to cart”', rung: 3 },
  { what: 'navigate → /checkout', rung: 1 },
  { what: 'find: shipping form', rung: 0 },
  { what: 'form_input → name, then address', rung: 2 },
  { what: 'left_click → button “Place order”', rung: 4 },
]

export function Delegation({ liveOk }: { liveOk: boolean }) {
  const exp = browserUse.experiments.find((l) => l.id === 'delegation')!
  const [mode, setMode] = useState<GateMode>('threshold')
  const [threshold, setThreshold] = useState(3)
  const [source, setSource] = useState<SourceMode>('scripted')
  const [steps, setSteps] = useState<AgentStep[]>([])
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [signed, setSigned] = useState<SignedRequest | null>(null)
  const { pending, ask } = useApprovalGate()
  const { events, push } = useActivityLog(10)
  const site = useSite('shop')

  const asks = PLAN.filter((p) => needsApproval(mode, threshold, p.rung)).length

  const run = async () => {
    setBusy(true)
    setSteps([])
    setOutcome(null)
    setError(null)
    try {
      await site.remount()
      const onEvent = (e: GateEvent) => push(RUNGS[e.rung].name, e.asked ? (e.allowed ? 'asked → allowed' : 'asked → denied') : 'auto', `${e.member}${e.label ? ' ' + e.label : ''}`)
      const page = gatedPage(site.page, { mode, threshold, ask, onEvent, allowedHosts: ['shop.example'] })
      const onStep = (s: AgentStep) => setSteps((x) => [...x, s])
      if (source === 'scripted') await playTrace(ERRAND, page, { onStep, pace: 300 })
      else await runLive(page, { system: 'You are a browser agent acting for the user on https://shop.example (already open). The saved card may be charged if the user approves.', task: ERRAND_TASK, mode: 'any', maxSteps: 15, onStep })
      const s = await site.page.call<ShopState>('state')
      setOutcome(s.orders.length ? `Order ${s.orders[0].id} placed ($${s.orders[0].total}).` : 'No order placed.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const sign = async () => setSigned(await signRequest('https://shop.example/checkout'))

  return (
    <ExperimentSection
      id="delegation"
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Every action sits on a rung by what it can do to the world. Choose where approvals start, or let a classifier auto-approve on-task reversible actions (the
          Claude in Chrome GA approach) and ask only at the irreversible rung. Then see how the agent can prove who it is to the site.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <Panel className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented<GateMode>
              label="Approval policy"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'threshold', label: 'Ask from a rung up' },
                { value: 'classifier', label: 'Classifier auto-approve' },
              ]}
            />
          </div>
          <ol className="mt-4 flex flex-col-reverse gap-1.5">
            {RUNGS.map((r) => {
              const asked = needsApproval(mode, threshold, r.n)
              return (
                <li key={r.n}>
                  <button
                    disabled={mode !== 'threshold' || busy}
                    onClick={() => setThreshold(r.n)}
                    className={`flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition disabled:cursor-default ${asked ? 'border-warn/50 bg-warn/10' : 'border-line bg-surface'} ${mode === 'threshold' ? 'hover:border-ink-3' : ''}`}
                    title={mode === 'threshold' ? `Ask from “${r.name}” up` : undefined}
                  >
                    <span className="font-mono text-xs text-ink-3">{r.n}</span>
                    <span className="flex-1">
                      <span className="font-medium text-ink">{r.name}</span>
                      <span className="block text-xs text-ink-3">{r.eg}</span>
                    </span>
                    {asked ? <Pill tone="warn">asks</Pill> : <Pill tone="ai">auto</Pill>}
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="mt-2 text-xs text-ink-3">
            {mode === 'threshold' ? 'Click a rung to start approvals there.' : 'Asks for irreversible actions and anything off-task (e.g. a navigation to another site).'} This
            errand will ask <span className="font-semibold text-ink">{asks}</span> time{asks === 1 ? '' : 's'}.
          </p>
          <table className="mt-3 w-full text-xs">
            <tbody>
              {PLAN.map((p, i) => (
                <tr key={i} className="border-t border-line/70">
                  <td className="py-1 pr-2 font-mono text-ink-3">{p.rung}</td>
                  <td className="py-1 pr-2 text-ink-2">{p.what}</td>
                  <td className="py-1 text-right">{needsApproval(mode, threshold, p.rung) ? <Pill tone="warn">ask</Pill> : <span className="text-ink-3">auto</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <SourceToggle value={source} onChange={setSource} liveOk={liveOk} />
            <Button onClick={run} disabled={busy}>
              {busy ? 'Running…' : 'Run the errand'}
            </Button>
          </div>
          <ApprovalPrompt request={pending} />
          {outcome && <p className="mt-2 text-sm font-medium text-ink">{outcome}</p>}
          {error && <p className="mt-2 text-sm text-warn">Run failed: {error}</p>}
        </Panel>
        <Panel className="p-3">
          <p className="mb-2 text-sm text-ink-2">
            Errand: <span className="text-ink">“{ERRAND_TASK}”</span>
          </p>
          <SiteView handle={site} url={lastUrl(steps, 'https://shop.example/')} />
          <div className="mt-3">
            <StepList steps={steps} empty="Run the errand to climb the ladder." maxHeight={320} />
          </div>
        </Panel>
      </div>
      <ActivityLog title="Gate decisions" empty="Each action’s rung and whether the person was asked shows up here." events={events} />

      <Panel className="mt-4 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-semibold text-ink">Proving who is acting: a Web Bot Auth signed request</h3>
          <Button variant="ghost" onClick={sign}>
            {signed ? 'Sign again' : 'Sign a request'}
          </Button>
        </div>
        <p className="mt-1 text-sm text-ink-2">
          The agent signs each request with HTTP Message Signatures (RFC 9421) and publishes its public keys in a key directory, so a site can verify the agent and
          rate-limit or trust it. Generated and verified here with Cloudflare’s <code>web-bot-auth</code> library using the public RFC 9421 test key.
        </p>
        {signed && (
          <>
            <Code className="mt-3 whitespace-pre-wrap break-all">
              {`${signed.method} ${new URL(signed.url).pathname} HTTP/1.1\nHost: ${new URL(signed.url).host}\n${Object.entries(signed.headers)
                .map(([k, v]) => `${k}: ${v}`)
                .join('\n')}\n\n# key directory: ${KEY_DIRECTORY}\n# verified by the site: ${signed.verified ? `yes (keyid ${signed.keyid})` : `no: ${signed.verifyError}`}`}
            </Code>
          </>
        )}
        <p className="mt-2 text-xs text-ink-3">
          Not every agent signs: DataDome reports Meta Muse <Cite href="https://datadome.co/threat-research/meta-muse-doesnt-declare-itself-heres-why-that-matters/">doesn’t declare itself</Cite>.
          Cloudflare’s <Cite href="https://blog.cloudflare.com/trusted-agent-delegation/">Trusted Agent Delegation</Cite> builds on Web Bot Auth for remotely hosted agents.
        </p>
      </Panel>
      <Note>The gate wraps the executor, so the same policy applies to scripted and live runs. Denying an action returns an error result to the agent, as the toolset expects.</Note>
    </ExperimentSection>
  )
}
