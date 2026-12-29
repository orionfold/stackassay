import type { Target } from '../executor/toolset'
import type { StepRecord } from '../executor/executor'
import type { AgentStep } from './run'
import type { Mark } from './site-view'

/** The exact raw blocks for a set of steps (images elided). */
export function rawOf(steps: AgentStep[]): string {
  const elide = (v: unknown): unknown =>
    JSON.parse(JSON.stringify(v), (k, val) => (k === 'data' && typeof val === 'string' && val.length > 80 ? `<${val.length} chars base64 PNG>` : val))
  return steps
    .map((s) => {
      const head = `// turn ${s.turn}${s.say ? `, “${s.say}”` : ''}`
      const blocks = s.records.flatMap((r) => [elide(r.use), elide(r.result)])
      const final = s.final ? [{ type: 'text', text: s.final }] : []
      return `${head}\n${JSON.stringify([...blocks, ...final], null, 2)}`
    })
    .join('\n\n')
}

export function shortInput(r: StepRecord) {
  const i = r.use.input as Record<string, unknown>
  const t = i.target as Target | undefined
  const bits: string[] = []
  if (t?.type === 'ref') bits.push(t.ref)
  if (t?.type === 'coordinate') bits.push(`(${t.x}, ${t.y})`)
  for (const k of ['url', 'query', 'text', 'value', 'filter']) if (i[k] !== undefined) bits.push(`${k}=${JSON.stringify(i[k])}`)
  if (!t && !bits.length && Object.keys(i).length) bits.push(JSON.stringify(i))
  return bits.join(' ')
}

/** Overlay marks for a step: where each action landed (coordinate) or which element it targeted (ref). */
export function marksFor(step: AgentStep | undefined): Mark[] {
  if (!step) return []
  // Only mark actions whose page is still showing (a click that navigated targeted the previous page).
  return step.records.filter((r) => r.from === r.url).flatMap((r): Mark[] => {
    const t = (r.use.input as { target?: Target }).target
    const tone = r.result.is_error ? 'warn' : 'ai'
    if (t?.type === 'coordinate') return [{ x: t.x, y: t.y, label: `${r.use.name} (${t.x}, ${t.y})`, tone }]
    if (r.rect && r.rect.w) return [{ ...r.rect, label: `${r.use.name} ${t?.type === 'ref' ? t.ref : ''}`, tone }]
    return []
  })
}



export const fmtMs = (ms: number) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`)
export const fmtTok = (t: number) => `≈${t.toLocaleString()}`

/** The page URL after the latest action in a run. */
export const lastUrl = (steps: AgentStep[], fallback: string) =>
  [...steps].reverse().find((s) => s.records.length)?.records.at(-1)?.url ?? fallback

/** The latest step that acted (for overlay marks). */
export const lastActing = (steps: AgentStep[]) => [...steps].reverse().find((s) => s.records.length)
