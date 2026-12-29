import { Cite, ExperimentSection, Panel, Segmented } from '@stackassay/lab-kit'
import { TELLS } from '@stackassay/lab-kit/tells'
import { designSystems } from '@stackassay/tracks'
import { useState } from 'react'
import { mean } from '../lib/format'
import { TELLS_AFTER, TELLS_BEFORE, TELLS_GENERATED, TELLS_JUDGE } from '../traces'
import type { SlopArm } from '../traces/types'
import { SLOP_ARM } from './Slop'

const exp = designSystems.experiments.find((e) => e.id === 'tell-audit')!
const ARMS: SlopArm[] = ['plain', 'guide', 'brand', 'banned']
const TIER = { low: 'text-ai', medium: 'text-ink-2', high: 'text-warn' } as const

/**
 * Experiment 6: the catalogued AI design tells, read from computed styles (@stackassay/lab-kit/tells). Two parts: every
 * Experiment 5 page plus a banned-tells arm, and this site before and after its restyle.
 */
export function TellAudit() {
  const runs = TELLS_GENERATED.runs
  const [part, setPart] = useState<'generated' | 'site' | 'judge'>('generated')
  const ids = TELLS.map((t) => t.id)
  const rows = ARMS.map((arm) => {
    const xs = runs.filter((r) => r.arm === arm)
    return { arm, n: xs.length, mean: mean(xs.map((r) => r.distinct)), high: xs.filter((r) => r.tier === 'high').length, per: Object.fromEntries(ids.map((id) => [id, xs.filter((r) => r.tells.some((t) => t.id === id)).length])) }
  }).filter((r) => r.n)
  const before = new Map(TELLS_BEFORE.pages.map((p) => [p.path, p]))
  const after = TELLS_AFTER.pages

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Thirteen rules read each rendered page’s computed styles, no model: the patterns{' '}
          <Cite href="https://adriankrebs.ch/blog/design-slop/">Krebs</Cite> scored on 1,590 Show HN sites, <Cite href="https://impeccable.style/slop">Impeccable</Cite> lints and{' '}
          <Cite href="https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md">Anthropic’s frontend-design skill</Cite> now names. A brand’s own prescribed
          fonts and cream surface do not count against the arms that see the brand. Rules: <code className="font-mono text-sm">packages/lab-kit/tells</code>.
        </>
      }
    >
      <div className="mb-4">
        <Segmented
          label="Part"
          value={part}
          onChange={setPart}
          options={[
            { value: 'generated', label: `Generated pages (${runs.length})` },
            { value: 'site', label: `This site (${after.length || before.size} pages)` },
            { value: 'judge', label: 'Rules vs a screenshot judge' },
          ]}
        />
      </div>

      {part === 'generated' ? (
        <Panel className="overflow-x-auto p-4">
          <table className="w-full min-w-[860px] text-sm">
            <caption className="mb-3 text-left text-[15px] text-ink-2">
              Pages showing each tell, by arm (4 briefs, Haiku 5.5 and Sonnet 5.5, 2 runs). Tier follows Krebs: 4 or more distinct tells is high.
            </caption>
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-3">
                <th className="p-2 font-medium">Arm</th>
                <th className="p-2 text-right font-medium">Mean tells</th>
                <th className="p-2 text-right font-medium">High tier</th>
                {ids.map((id) => (
                  <th key={id} className="p-2 text-right font-mono font-medium" title={TELLS.find((t) => t.id === id)!.name}>
                    {id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-xs">
              {rows.map((r) => (
                <tr key={r.arm} className="border-b border-line/70 last:border-0">
                  <td className="p-2 font-sans text-sm text-ink">{SLOP_ARM[r.arm].label}</td>
                  <td className="p-2 text-right text-ink">{r.mean.toFixed(2)}</td>
                  <td className="p-2 text-right text-ink">
                    {r.high} of {r.n}
                  </td>
                  {ids.map((id) => (
                    <td key={id} className={`p-2 text-right ${r.per[id] ? 'text-ink' : 'text-ink-3'}`} style={{ background: r.per[id] ? `rgba(163, 55, 10, ${(0.04 + (0.32 * r.per[id]) / r.n).toFixed(2)})` : undefined }}>
                      {r.per[id]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-2">
            Taste advice did not remove tells; it traded them: every guide page put an italic accent word in the headline and a row of big numbers under the hero. The banned list
            kept the brand (fonts on every page) and left mostly stat rows, which two briefs ask for outright (“impact numbers”, “three steps”).
          </p>
        </Panel>
      ) : part === 'judge' ? (
        <JudgeAgreement />
      ) : (
        <Panel className="overflow-x-auto p-4">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="mb-3 text-left text-[15px] text-ink-2">
              Distinct tells per page on this site, before the restyle ({TELLS_BEFORE.auditedAt.slice(0, 10)}) and after{TELLS_AFTER.auditedAt ? ` (${TELLS_AFTER.auditedAt.slice(0, 10)})` : ''}. The hub became several pages, so “before” covers the old single hub page.
            </caption>
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-3">
                <th className="p-2 font-medium">Page</th>
                <th className="p-2 text-right font-medium">Before</th>
                <th className="p-2 text-right font-medium">After</th>
                <th className="p-2 font-medium">Left after the restyle</th>
              </tr>
            </thead>
            <tbody>
              {(after.length ? after : [...before.values()]).map((p) => {
                const b = before.get(p.path)
                return (
                  <tr key={p.path} className="border-b border-line/70 last:border-0">
                    <td className="p-2 font-mono text-xs text-ink">{p.path}</td>
                    <td className={`p-2 text-right font-mono text-xs ${b ? TIER[b.tier] : 'text-ink-3'}`}>{b ? `${b.distinct} (${b.tier})` : 'new page'}</td>
                    <td className={`p-2 text-right font-mono text-xs ${after.length ? TIER[p.tier] : 'text-ink-3'}`}>{after.length ? `${p.distinct} (${p.tier})` : 'not yet'}</td>
                    <td className="p-2 text-xs text-ink-2">{after.length ? p.tells.map((t) => t.id).join(', ') || 'none' : ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Panel>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-ink-2 hover:text-ink">The catalogue ({TELLS.length} rules)</summary>
        <ul className="mt-3 max-w-6xl divide-y divide-line border-y border-line">
          {TELLS.map((t) => (
            <li key={t.id} className="grid gap-x-4 py-2 sm:grid-cols-[3rem_minmax(0,1fr)_6rem]">
              <span className="font-mono text-xs text-ink-3">{t.id}</span>
              <span>
                <span className="font-medium text-ink">{t.name}</span>
                <span className="text-ink-2">. {t.why}.</span>
              </span>
              <span className={`text-xs ${t.blocking ? 'text-warn' : 'text-ink-3'}`}>{t.blocking ? 'Blocks a build' : 'Reported'}</span>
            </li>
          ))}
        </ul>
      </details>
    </ExperimentSection>
  )
}

/** Experiment 6b: where the computed-style rules and a vision model agree, per tell. */
function JudgeAgreement() {
  const vs = TELLS_JUDGE.verdicts.filter((v) => v.judge)
  if (!vs.length) return <p className="text-sm text-ink-3">No judge verdicts recorded yet (`pnpm --filter design-systems-lab record:judge`).</p>
  const rows = TELLS_JUDGE.tells
    .map((t) => ({
      ...t,
      both: vs.filter((v) => v.dom.includes(t.id) && v.judge!.includes(t.id)).length,
      rules: vs.filter((v) => v.dom.includes(t.id) && !v.judge!.includes(t.id)).length,
      judge: vs.filter((v) => !v.dom.includes(t.id) && v.judge!.includes(t.id)).length,
    }))
    .filter((r) => r.both + r.rules + r.judge)
  const mm = (pred: (v: (typeof vs)[number]) => boolean) => {
    const xs = vs.filter(pred)
    return xs.length ? mean(xs.map((v) => v.machineMade ?? 0)).toFixed(2) : 'none'
  }
  return (
    <Panel className="overflow-x-auto p-4">
      <p className="mb-3 max-w-3xl text-[15px] leading-relaxed text-ink-2">
        {TELLS_JUDGE.model.replace('claude-', '').replace(/-/g, ' ')} looked at a screenshot of {vs.length} pages (run 1 of every generated page, and every page of this site) and named the
        tells it could see. Mean “looks machine-made” score, 0 to 3: brief only {mm((v) => v.arm === 'plain')}, taste advice {mm((v) => v.arm === 'guide')}, brand file{' '}
        {mm((v) => v.arm === 'brand')}, banned list {mm((v) => v.arm === 'banned')}, this site {mm((v) => v.source === 'site')}.
      </p>
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-ink-3">
            <th className="p-2 font-medium">Tell</th>
            <th className="p-2 text-right font-medium">Both saw it</th>
            <th className="p-2 text-right font-medium">Rules only</th>
            <th className="p-2 text-right font-medium">Judge only</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-line/70 last:border-0">
              <td className="p-2 text-ink">
                <span className="mr-2 font-mono text-xs text-ink-3">{r.id}</span>
                {r.name}
              </td>
              <td className="p-2 text-right font-mono text-xs">{r.both}</td>
              <td className="p-2 text-right font-mono text-xs">{r.rules}</td>
              <td className="p-2 text-right font-mono text-xs">{r.judge}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-2">
        They agree on what is plain to see (accent words, eyebrows, cream with a serif). The rules alone catch fonts and nesting, which a screenshot cannot name; the judge mistook this
        site’s cool grey paper for cream and Source Serif for a default face, so it advises and the rules gate. Neither saw a template feature-card row (T8) in these pages.
      </p>
    </Panel>
  )
}
