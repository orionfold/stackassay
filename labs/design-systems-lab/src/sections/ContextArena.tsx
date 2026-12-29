import { Cite, Code, ExperimentSection, Panel, Segmented } from '@stackassay/lab-kit'
import { designSystems } from '@stackassay/tracks'
import { useState } from 'react'
import { BRIEFS } from '../lib/briefs'
import { C, kTok, ms, pct, usd } from '../lib/format'
import { armSummary, ARMS, inventions, type ArmSummary } from '../lib/summary'
import { CONTEXT } from '../traces'
import type { ContextArm } from '../traces/types'

const exp = designSystems.experiments.find((e) => e.id === 'context-arena')!
export const ARM_META: Record<ContextArm, { label: string; color: string; what: string }> = {
  none: { label: 'Nothing', color: C.gray, what: 'Only the rule “use Primer components and Primer CSS variables”.' },
  guide: { label: 'Primer’s guide file', color: C.orange, what: 'DESIGN_TOKENS_GUIDE.md + DESIGN_TOKENS_SPEC.md, shipped by GitHub inside @primer/primitives for AI agents (48 KB).' },
  manifest: { label: 'Generated manifest', color: C.blue, what: 'Every stable component with its prop names (from Primer’s generated/components.json) and every token name.' },
  tools: { label: 'Lookup tools (MCP-style)', color: C.teal, what: 'list_components, get_component and find_tokens, answered from the same manifest; the model decides what to read.' },
}

function Bars({ title, rows, value, format, note }: { title: string; rows: ArmSummary[]; value: (s: ArmSummary) => number; format: (v: number) => string; note?: string }) {
  const max = Math.max(1e-9, ...rows.map(value))
  return (
    <div>
      <div className="text-xs font-medium text-ink-2">
        {title} {note && <span className="font-normal text-ink-3">({note})</span>}
      </div>
      <div className="mt-2 space-y-1.5">
        {rows.map((s) => (
          <div key={s.arm} className="flex items-center gap-2 text-xs">
            <span className="w-36 shrink-0 truncate text-ink-2">{ARM_META[s.arm].label}</span>
            <div className="h-3 flex-1 rounded-sm bg-surface-2">
              <div className="h-3 rounded-sm" style={{ width: `${(value(s) / max) * 100}%`, background: ARM_META[s.arm].color }} />
            </div>
            <span className="w-14 shrink-0 text-right font-mono tabular-nums text-ink">{format(value(s))}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ContextArena() {
  const runs = CONTEXT.runs
  const rows = ARMS.map((a) => armSummary(runs, a))
  const [arm, setArm] = useState<ContextArm>('none')
  const [brief, setBrief] = useState(BRIEFS[0].id)
  const [runNo, setRunNo] = useState(1)
  const [view, setView] = useState<'score' | 'raw'>('score')
  const inv = inventions(runs, arm)
  const pick = runs.find((r) => r.arm === arm && r.brief === brief && r.run === runNo)
  const nRuns = Math.max(1, ...runs.map((r) => r.run))

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Eight UI briefs for a GitHub-like product, answered with GitHub’s{' '}
          <Cite href="https://primer.style/">Primer</Cite> ({Object.entries(CONTEXT.primer).map(([k, v]) => `${k} ${v}`).join(', ') || '@primer/react 38'}). Every arm gets the same instruction: use Primer components, and only Primer CSS variables for colors, spacing, borders and type. What changes is the context. Each answer is scored against Primer’s own published contract, not a list we wrote: imports against the package’s real exports, props against its generated <code>components.json</code>, and every style value against the 1,192 tokens Primer Primitives ships. Parsing uses <Cite href="https://babeljs.io/docs/babel-parser">@babel/parser</Cite> and <Cite href="https://postcss.org/">PostCSS</Cite>. Model: {CONTEXT.model || 'Haiku 5.5'} through OpenRouter. Scripted only: replays the recorded answers; rerun with <code>pnpm --filter design-systems-lab record:context</code>.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter design-systems-lab record:context</code>.</Panel>
      ) : (
        <>
          <Panel className="p-4">
            <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
              <Bars title="Answers with nothing invented" note="no made-up component, prop or token" rows={rows} value={(s) => s.cleanRate} format={(v) => pct(v)} />
              <Bars title="Answers using a component Primer doesn’t have" rows={rows} value={(s) => s.inventedComponentRate} format={(v) => pct(v)} />
              <Bars title="Style values that are real Primer tokens" note="vs invented tokens and raw values" rows={rows} value={(s) => s.tokenShare ?? 0} format={(v) => pct(v)} />
              <Bars title="Input tokens per answer" rows={rows} value={(s) => s.meanInputTokens} format={kTok} />
            </div>
          </Panel>

          <Panel className="mt-4 overflow-x-auto p-4">
            <table className="w-full min-w-[52rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Context</th>
                  <th className="py-1 text-right font-medium">Runs</th>
                  <th className="py-1 text-right font-medium">Nothing invented</th>
                  <th className="py-1 text-right font-medium">Invented component</th>
                  <th className="py-1 text-right font-medium">Invented props / run</th>
                  <th className="py-1 text-right font-medium">Tokens, invented, raw</th>
                  <th className="py-1 text-right font-medium">Raw = a token’s value</th>
                  <th className="py-1 text-right font-medium">Input tokens</th>
                  <th className="py-1 text-right font-medium">Calls</th>
                  <th className="py-1 text-right font-medium">Time p50</th>
                  <th className="py-1 text-right font-medium">Spend</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {rows.map((s) => (
                  <tr key={s.arm} className="border-t border-line">
                    <td className="py-1.5 font-sans text-ink">
                      <span className="mr-1.5 inline-block size-2.5 rounded-sm align-middle" style={{ background: ARM_META[s.arm].color }} />
                      {ARM_META[s.arm].label}
                    </td>
                    <td className="text-right">{s.runs}{s.errors ? ` (${s.errors} err)` : ''}</td>
                    <td className="text-right text-ink">{pct(s.cleanRate)}</td>
                    <td className="text-right">{pct(s.inventedComponentRate)}</td>
                    <td className="text-right">{s.inventedPropsPerRun.toFixed(2)}</td>
                    <td className="text-right">{s.tokenValues}, {s.inventedTokens}, {s.rawValues}</td>
                    <td className="text-right">{s.nearMiss}</td>
                    <td className="text-right">{kTok(s.meanInputTokens)}</td>
                    <td className="text-right">{s.meanCalls.toFixed(1)}</td>
                    <td className="text-right">{ms(s.medianMs)}</td>
                    <td className="text-right">{usd(s.costUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="mt-3 space-y-0.5 text-xs text-ink-3">
              {ARMS.map((a) => (
                <li key={a}>
                  <b className="font-medium text-ink-2">{ARM_META[a].label}:</b> {ARM_META[a].what}
                </li>
              ))}
              <li>“Raw = a token’s value”: a hard-coded color within ΔE2000 3 of a real Primer token, so the model knew the palette but typed the value.</li>
            </ul>
          </Panel>

          <Panel className="mt-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Context" value={arm} onChange={setArm} options={ARMS.map((a) => ({ value: a, label: ARM_META[a].label }))} />
            </div>
            <div className="mt-3 grid gap-4 text-xs md:grid-cols-3">
              {([['Invented components', inv.components], ['Invented props', inv.props], ['Invented tokens', inv.tokens]] as const).map(([title, list]) => (
                <div key={title}>
                  <div className="font-medium text-ink-2">{title} ({list.reduce((n, [, c]) => n + c, 0)})</div>
                  <ul className="mt-1 max-h-40 space-y-0.5 overflow-auto font-mono text-ink-2">
                    {list.length ? list.map(([name, c]) => <li key={name}>{name}{c > 1 ? ` ×${c}` : ''}</li>) : <li className="font-sans text-ink-3">none</li>}
                  </ul>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="mt-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Brief" value={brief} onChange={setBrief} options={BRIEFS.map((b) => ({ value: b.id, label: b.title }))} />
              {nRuns > 1 && <Segmented label="Run" value={String(runNo)} onChange={(v) => setRunNo(Number(v))} options={Array.from({ length: nRuns }, (_, i) => ({ value: String(i + 1), label: `Run ${i + 1}` }))} />}
              <Segmented label="View" value={view} onChange={setView} options={[{ value: 'score', label: 'Score' }, { value: 'raw', label: 'Raw' }]} />
            </div>
            <p className="mt-2 text-xs text-ink-3">{BRIEFS.find((b) => b.id === brief)?.text}</p>
            {!pick ? (
              <p className="mt-3 text-sm text-ink-3">No run recorded for this combination.</p>
            ) : view === 'raw' ? (
              <Code className="mt-3 max-h-[28rem]">{pick.text || pick.error || ''}</Code>
            ) : (
              <div className="mt-3 grid gap-4 text-xs md:grid-cols-2">
                <div className="space-y-1 text-ink-2">
                  <div>Primer imports: <span className="font-mono">{pick.components.imports.join(', ') || 'none'}</span></div>
                  <div>Not exported by @primer/react: <span className="font-mono text-warn">{[...new Set([...pick.components.unknownImports, ...pick.components.unknownElements])].join(', ') || 'none'}</span></div>
                  <div>Props checked: {pick.components.propsChecked}; not in the manifest: <span className="font-mono text-warn">{pick.components.unknownProps.join(', ') || 'none'}</span></div>
                  {pick.toolCalls.length > 0 && <div>Lookups ({pick.toolCalls.length}): <span className="font-mono">{pick.toolCalls.join(', ')}</span></div>}
                  <div>{pick.inputTokens.toLocaleString()} input tokens, {pick.calls} call{pick.calls === 1 ? '' : 's'}, {ms(pick.ms)}</div>
                </div>
                <div>
                  <div className="text-ink-2">Style values: {pick.tokens.token} tokens, {pick.tokens.invented} invented, {pick.tokens.raw} raw</div>
                  <ul tabIndex={0} className="mt-1 max-h-56 space-y-0.5 overflow-auto font-mono text-[13px]">
                    {pick.tokens.values.map((v, i) => (
                      <li key={i} className={v.kind === 'token' ? 'text-ink-3' : 'text-warn'}>
                        {v.prop}: {v.value} <span className="font-sans">({v.kind}{v.nearToken ? `, ≈ ${v.nearToken}` : ''})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}
