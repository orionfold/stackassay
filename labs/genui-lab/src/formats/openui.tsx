/**
 * OpenUI Lang (Thesys, MIT) — line-oriented DSL, positional args, forward references.
 * Uses the stock component library from @openuidev/react-ui.
 */
import { Renderer, type ActionEvent } from '@openuidev/react-lang'
import { openuiLibrary, openuiPromptOptions } from '@openuidev/react-ui/genui-lib'
import { memo } from 'react'

export const OPENUI_SAMPLE = `root = Stack([header, kpis, regions, actions])
header = CardHeader("Q3 Performance — Northwind Coffee", "Jul–Sep 2026, 212 stores")
kpis = Stack([k1, k2, k3], "row", "m", "stretch", "start", true)
k1 = Card([TextContent("Revenue", "small"), TextContent("$4.82M", "large-heavy"), TextContent("▲ 12.4% QoQ", "small-heavy")])
k2 = Card([TextContent("Orders", "small"), TextContent("612k", "large-heavy"), TextContent("▲ 6.1% QoQ", "small-heavy")])
k3 = Card([TextContent("Avg ticket", "small"), TextContent("$7.88", "large-heavy"), TextContent("▲ 5.9% QoQ", "small-heavy")])
regions = Card([CardHeader("Revenue by region"), table])
table = Table([Col("Region", ["Pacific NW", "California", "Mountain", "Texas"]), Col("Revenue", ["$1.64M", "$1.31M", "$0.98M", "$0.89M"]), Col("QoQ", ["+18%", "+9%", "+11%", "+7%"])])
actions = Buttons([Button("Drill into Pacific NW", @ToAssistant("Drill into the Pacific NW region"), "primary"), Button("Export CSV", @ToAssistant("Export the region table as CSV"), "secondary")])
`

let cachedPrompt: string | null = null
export function openuiSystemPrompt(): string {
  cachedPrompt ??= openuiLibrary.prompt({
    ...openuiPromptOptions,
    preamble:
      'You are a generative UI engine. Respond ONLY with OpenUI Lang — no prose, no code fences. ' +
      'Put root first, then components, then data.',
  })
  return cachedPrompt
}

export const OpenUIView = memo(function OpenUIView({
  text,
  streaming,
  onAction,
}: {
  text: string
  streaming: boolean
  onAction: (e: ActionEvent) => void
}) {
  return <Renderer response={text || null} library={openuiLibrary} isStreaming={streaming} onAction={onAction} />
})
