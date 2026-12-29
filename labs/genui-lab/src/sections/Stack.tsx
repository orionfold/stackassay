import { approxTokens, Panel, RecommendedStack } from '@stackassay/lab-kit'
import { generativeUi } from '@stackassay/tracks'
import { A2UI_SAMPLE } from '../formats/a2ui'
import { JSONRENDER_SAMPLE } from '../formats/jsonrender'
import { OPENUI_SAMPLE } from '../formats/openui'
import { FORMAT_COLORS } from '../data/research'

export function StackSection() {
  const measured = [
    { key: 'openui' as const, t: approxTokens(OPENUI_SAMPLE) },
    { key: 'jsonrender' as const, t: approxTokens(JSONRENDER_SAMPLE) },
    { key: 'a2ui' as const, t: approxTokens(A2UI_SAMPLE) },
  ]
  const base = measured[0].t
  return (
    <RecommendedStack track={generativeUi} adr="docs/decisions/0002">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">Measured here: same dashboard, three formats</h3>
        <p className="mt-1 text-sm text-ink-3">Arena traces, ≈ chars ÷ 4. One screen, so read it as a sanity check on the benchmark.</p>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {measured.map((m) => (
              <tr key={m.key} className="border-b border-line/60 last:border-0">
                <td className="py-1.5 text-ink">{FORMAT_COLORS[m.key].name}</td>
                <td className="py-1.5 text-right font-mono tabular-nums text-ink">{m.t.toLocaleString()}</td>
                <td className="py-1.5 pl-3 text-right font-mono text-xs text-ink-3">{(m.t / base).toFixed(2)}×</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </RecommendedStack>
  )
}
