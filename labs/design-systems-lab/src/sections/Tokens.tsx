import { Cite, ExperimentSection, Panel } from '@stackassay/lab-kit'
import { designSystems } from '@stackassay/tracks'
import { parse as parseColor, formatHex } from 'culori'
import { pct } from '../lib/format'
import { TOKENS } from '../traces'
import type { ToolOnPrimer } from '../traces/types'

const exp = designSystems.experiments.find((e) => e.id === 'token-pipeline')!

function Swatch({ value }: { value: string | null }) {
  if (!value) return null
  let css: string | undefined
  try {
    const v = JSON.parse(value)
    if (typeof v === 'string') css = v
    else if (v?.colorSpace) css = v.hex ?? (v.colorSpace === 'oklch' ? `oklch(${v.components[0]} ${v.components[1]} ${v.components[2]})` : v.colorSpace === 'display-p3' ? `color(display-p3 ${v.components.join(' ')})` : `rgb(${v.components.map((c: number) => c * 255).join(' ')} / ${v.alpha ?? 1})`)
  } catch {
    css = undefined
  }
  const ok = css && parseColor(css)
  return ok ? <span className="mr-1 inline-block size-3 rounded-sm border border-line align-middle" style={{ background: css }} title={formatHex(ok) ?? css} /> : null
}

function ToolCard({ name, t }: { name: string; t: ToolOnPrimer }) {
  return (
    <div>
      <div className="font-semibold text-ink">{name}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{pct(t.agree / Math.max(1, t.comparable), 1)}</div>
      <div className="text-xs text-ink-3">
        of {t.comparable} comparable values match GitHub’s shipped CSS, {t.parsed} tokens read, {t.ms} ms, {t.crashed ? `crashed: ${t.crashed}` : `${t.errors} errors, ${t.warnings} warnings`}
      </div>
      <div className="mt-2 text-xs text-ink-2">
        Misses: {t.reasons.alpha} alpha dropped, {t.reasons.composite} composite kept as an object, {t.reasons.value} different value
      </div>
      <ul className="mt-2 space-y-0.5 font-mono text-[13px] text-ink-2">
        {t.samples.slice(0, 6).map((s) => (
          <li key={s.name}>
            {s.name}: shipped <b className="text-ink">{s.shipped}</b>, tool <b className="text-warn">{s.tool}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Tokens() {
  const r = TOKENS
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          <Cite href="https://www.designtokens.org/tr/2025.10/">DTCG 2025.10</Cite> is the first stable design-token format. Two independent tools read it: <Cite href="https://terrazzo.app/">Terrazzo</Cite> and <Cite href="https://styledictionary.com/">Style Dictionary</Cite> 5 with its default CSS transforms, no plugins. First a fixture with one token per 2025.10 feature, then Primer Primitives’ real source files (DTCG with GitHub’s own extensions), with every resolved value compared against the CSS GitHub ships in the same package. Deterministic: no model involved; rerun with <code>pnpm --filter design-systems-lab record:tokens</code>.
        </>
      }
    >
      {!r ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter design-systems-lab record:tokens</code>.</Panel>
      ) : (
        <>
          <Panel className="overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">1, The 2025.10 fixture</h3>
            <p className="mt-1 text-xs text-ink-3">{r.tools.terrazzo}, {r.tools.styleDictionary}. ΔE2000 is how far a color moved from its source value (under 1 is invisible; over 2 is noticeable).</p>
            <table className="mt-2 w-full min-w-[52rem] text-xs">
              <thead>
                <tr className="text-left text-ink-3">
                  <th className="py-1 font-medium">Token</th>
                  <th className="py-1 font-medium">Type</th>
                  <th className="py-1 font-medium">Source</th>
                  <th className="py-1 font-medium">Terrazzo</th>
                  <th className="py-1 text-right font-medium">ΔE</th>
                  <th className="py-1 pl-3 font-medium">Style Dictionary (CSS)</th>
                  <th className="py-1 text-right font-medium">ΔE</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[13px] text-ink-2">
                {r.conformance.map((c) => (
                  <tr key={c.id} className="border-t border-line align-top">
                    <td className="py-1 text-ink">{c.id}</td>
                    <td className="py-1 font-sans">{c.type}</td>
                    <td className="max-w-[16rem] truncate py-1" title={c.source}><Swatch value={c.type === 'color' && !c.source.includes('{') ? c.source : null} />{c.source}</td>
                    <td className="max-w-[16rem] truncate py-1" title={c.terrazzo ?? ''}>{c.terrazzo ?? <span className="text-warn">not read</span>}</td>
                    <td className="py-1 text-right">{c.terrazzoDeltaE ?? ''}</td>
                    <td className="max-w-[14rem] truncate py-1 pl-3" title={c.styleDictionary ?? ''}><Swatch value={c.type === 'color' ? c.styleDictionary : null} />{c.styleDictionary ?? <span className="text-warn">not read</span>}</td>
                    <td className={`py-1 text-right ${(c.styleDictionaryDeltaE ?? 0) >= 1 ? 'text-warn' : ''}`}>{c.styleDictionaryDeltaE ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {r.fixtureMessages.terrazzo.length > 0 && <p className="mt-2 text-xs text-ink-3">Terrazzo said: {r.fixtureMessages.terrazzo.join(', ')}</p>}
          </Panel>

          <Panel className="mt-4 p-4">
            <h3 className="font-semibold text-ink">2, Primer’s real token files, read by generic tools</h3>
            <p className="mt-1 text-xs text-ink-3">
              @primer/primitives {r.primer.version}: {r.primer.files} source files, {r.primer.tokens.toLocaleString()} tokens, {r.primer.stringColors} colors still in the old string form. {r.primer.withModeOverrides} tokens carry theme values in GitHub’s own <code>org.primer.overrides</code> extension rather than the 2025.10 resolver module, and {r.primer.withLlmGuidance} carry usage rules for models in an <code>org.primer.llm</code> extension.
            </p>
            <div className="mt-3 grid gap-6 md:grid-cols-2">
              <ToolCard name="Terrazzo" t={r.primer.terrazzo} />
              <ToolCard name="Style Dictionary 5" t={r.primer.styleDictionary} />
            </div>
            {r.primer.llmExample && (
              <div className="mt-4 rounded bg-surface-2 p-3 text-xs">
                <div className="font-medium text-ink-2">Guidance for models, inside a token ({r.primer.llmExample.token}):</div>
                <pre className="mt-1 whitespace-pre-wrap font-mono text-[13px] text-ink-2">{JSON.stringify(r.primer.llmExample.guidance, null, 2)}</pre>
              </div>
            )}
          </Panel>

          <Panel className="mt-4 overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">3, Contrast of the pairings Primer’s AI guide prescribes</h3>
            <p className="mt-1 text-xs text-ink-3">WCAG 2 contrast on the light theme as shipped; translucent colors composited over the page background first. 4.5:1 for normal text, 3:1 for large text and UI.</p>
            <table className="mt-2 w-full min-w-[40rem] text-xs">
              <thead>
                <tr className="text-left text-ink-3">
                  <th className="py-1 font-medium">Background</th>
                  <th className="py-1 font-medium">Text</th>
                  <th className="py-1 font-medium">Rule</th>
                  <th className="py-1 text-right font-medium">Ratio</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[13px] text-ink-2">
                {[...r.contrast].sort((a, b) => (a.ratio ?? 0) - (b.ratio ?? 0)).map((c) => (
                  <tr key={c.bg + c.fg} className="border-t border-line">
                    <td className="py-1"><Swatch value={JSON.stringify(c.bgValue)} />{c.bg}</td>
                    <td className="py-1"><Swatch value={JSON.stringify(c.fgValue)} />{c.fg}</td>
                    <td className="py-1 font-sans">{c.rule}</td>
                    <td className={`py-1 text-right ${(c.ratio ?? 0) < 4.5 ? 'font-semibold text-warn' : ''}`}>{c.ratio?.toFixed(2)}:1</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}
