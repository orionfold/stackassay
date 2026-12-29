import { Cite, Code, ExperimentSection, Panel, Segmented } from '@stackassay/lab-kit'
import { designSystems } from '@stackassay/tracks'
import { useState } from 'react'
import { BRAND_BRIEFS } from '../lib/brands'
import { C, mean, pct } from '../lib/format'
import { wrap } from '../lib/rawframe'
import { SLOP } from '../traces'
import type { A11yModel, SlopArm } from '../traces/types'

const exp = designSystems.experiments.find((e) => e.id === 'slop-meter')!
const ARM: Record<SlopArm, { label: string; color: string; what: string }> = {
  plain: { label: 'Brief only', color: C.gray, what: 'Just the brief.' },
  guide: { label: '+ anti-generic guide', color: C.orange, what: 'Four lines of our own design guidance (no brand information).' },
  brand: { label: '+ brand DESIGN.md', color: C.blue, what: 'The brand’s DESIGN.md: palette and typefaces in YAML front matter, three prose rules.' },
  banned: { label: '+ banned tells', color: C.teal, what: 'The brand DESIGN.md plus a banned list of catalogued AI design tells (Experiment 6).' },
}
const MODEL = { haiku: 'Haiku 5.5', sonnet: 'Sonnet 5.5' } as const
const ARMS: SlopArm[] = ['plain', 'guide', 'brand']
export { ARM as SLOP_ARM, MODEL as SLOP_MODEL }

export function Slop() {
  const runs = SLOP.runs.filter((r) => !r.error && r.html)
  const models = [...new Set(runs.map((r) => r.model))] as A11yModel[]
  const [brief, setBrief] = useState(BRAND_BRIEFS[0].id)
  const [model, setModel] = useState<A11yModel>('sonnet')
  const [runNo, setRunNo] = useState(1)
  const [view, setView] = useState<'ui' | 'raw'>('ui')
  const b = BRAND_BRIEFS.find((x) => x.id === brief)!

  const rows = models.flatMap((mo) =>
    ARMS.map((arm) => {
      const rs = runs.filter((r) => r.model === mo && r.arm === arm)
      const onBrand = rs.map((r) => r.score.onBrandColors).filter((x): x is number => x !== null)
      const fonts = new Map<string, number>()
      for (const r of rs) if (r.score.displayFont) fonts.set(r.score.displayFont, (fonts.get(r.score.displayFont) ?? 0) + 1)
      return {
        model: mo,
        arm,
        n: rs.length,
        genericFont: rs.length ? rs.filter((r) => r.score.genericDisplay || r.score.genericBody).length / rs.length : 0,
        gradient: rs.length ? rs.filter((r) => r.score.gradients > 0).length / rs.length : 0,
        purple: rs.length ? rs.filter((r) => r.score.purple).length / rs.length : 0,
        onBrand: onBrand.length ? mean(onBrand) : null,
        brandFonts: rs.length ? rs.filter((r) => r.score.brandFonts).length / rs.length : 0,
        fonts: [...fonts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4),
      }
    }),
  )

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Landing pages for four invented brands (a coffee roaster, a developer tool, a finance app, a nonprofit). Anthropic’s{' '}
          <Cite href="https://claude.com/blog/improving-frontend-design-through-skills">frontend-design post</Cite> (vendor) names the default look models converge on: Inter-class fonts, purple gradients on white, interchangeable layouts. Each page is measured from its own CSS, with no judge model: generic fonts, gradients, any violet-band color, and how much of its palette and type matches the brand. Haiku 5.5 and Sonnet 5.5, 2 runs each. Pages render below in a sandboxed iframe; named fonts that are not installed fall back, so judge type by the declared names in the table.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter design-systems-lab record:slop</code>.</Panel>
      ) : (
        <>
          <Panel className="overflow-x-auto p-4">
            <table className="w-full min-w-[50rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Model</th>
                  <th className="py-1 font-medium">Prompt</th>
                  <th className="py-1 text-right font-medium">Pages</th>
                  <th className="py-1 text-right font-medium">Generic font</th>
                  <th className="py-1 text-right font-medium">Any gradient</th>
                  <th className="py-1 text-right font-medium">Violet color</th>
                  <th className="py-1 text-right font-medium">Colors on brand</th>
                  <th className="py-1 text-right font-medium">Brand fonts</th>
                  <th className="py-1 pl-4 font-medium">Display fonts chosen</th>
                </tr>
              </thead>
              <tbody className="text-ink-2">
                {rows.map((r) => (
                  <tr key={r.model + r.arm} className="border-t border-line">
                    <td className="py-1.5 text-ink">{MODEL[r.model]}</td>
                    <td className="py-1.5">
                      <span className="mr-1.5 inline-block size-2.5 rounded-sm align-middle" style={{ background: ARM[r.arm].color }} />
                      {ARM[r.arm].label}
                    </td>
                    <td className="py-1.5 text-right font-mono text-xs">{r.n}</td>
                    <td className="py-1.5 text-right font-mono text-xs">{pct(r.genericFont)}</td>
                    <td className="py-1.5 text-right font-mono text-xs">{pct(r.gradient)}</td>
                    <td className="py-1.5 text-right font-mono text-xs">{pct(r.purple)}</td>
                    <td className="py-1.5 text-right font-mono text-xs text-ink">{pct(r.onBrand)}</td>
                    <td className="py-1.5 text-right font-mono text-xs text-ink">{pct(r.brandFonts)}</td>
                    <td className="py-1.5 pl-4 text-xs">{r.fonts.map(([f, n]) => `${f}${n > 1 ? ` ×${n}` : ''}`).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="mt-3 space-y-0.5 text-xs text-ink-3">
              {ARMS.map((a) => <li key={a}><b className="font-medium text-ink-2">{ARM[a].label}:</b> {ARM[a].what}</li>)}
              <li>Generic font: Inter, Roboto, Arial, Helvetica, Open Sans, Poppins, Montserrat, Lato or a system stack as the display or body face. Violet: OKLCH hue 260–310 with chroma ≥ 0.08. On brand: chromatic colors within ΔE2000 10 of a brand color.</li>
            </ul>
          </Panel>

          <Panel className="mt-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Brand" value={brief} onChange={setBrief} options={BRAND_BRIEFS.map((x) => ({ value: x.id, label: x.name }))} />
              <Segmented label="Model" value={model} onChange={setModel} options={models.map((m) => ({ value: m, label: MODEL[m] }))} />
              <Segmented label="Run" value={String(runNo)} onChange={(v) => setRunNo(Number(v))} options={[{ value: '1', label: 'Run 1' }, { value: '2', label: 'Run 2' }]} />
              <Segmented label="View" value={view} onChange={setView} options={[{ value: 'ui', label: 'UI' }, { value: 'raw', label: 'Raw' }]} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-3">
              Brand: {b.colors.map((c) => <span key={c} className="inline-block size-3 rounded-sm border border-line" style={{ background: c }} title={c} />)} {b.display} / {b.body}
            </div>
            <div className="mt-3 grid gap-4 lg:grid-cols-3">
              {ARMS.map((arm) => {
                const r = runs.find((x) => x.brief === brief && x.model === model && x.run === runNo && x.arm === arm)
                return (
                  <div key={arm}>
                    <div className="mb-1 text-sm font-semibold text-ink">{ARM[arm].label}</div>
                    {!r ? (
                      <p className="text-xs text-ink-3">Not recorded.</p>
                    ) : (
                      <>
                        <div className="mb-1 text-[13px] text-ink-3">
                          {r.score.displayFont ?? '?'} / {r.score.bodyFont ?? '?'}, {r.score.gradients} gradient{r.score.gradients === 1 ? '' : 's'}{r.score.purple ? ', violet' : ''}, {pct(r.score.onBrandColors)} on brand
                        </div>
                        {view === 'ui' ? (
                          <iframe title={`${b.name}, ${ARM[arm].label}`} sandbox="" srcDoc={wrap(r.html, '', false)} className="h-[420px] w-full rounded border border-line bg-white" />
                        ) : (
                          <Code className="h-[420px]">{r.html}</Code>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}
