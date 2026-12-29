/**
 * Experiment 3 simulator: one spoken task, run in real time against a real model.
 *
 * The thinker is an agent loop (one JSON action per model call: a tool call or something to say). Tools are mocks
 * with fixed latencies. The user's change of mind arrives a fixed time after the first tool starts. Four setups:
 *   queue           one model; the change waits until the agent finishes its current turn (turn-based behaviour)
 *   cancel          one model; the change cancels the running model call or tool and the loop continues with it
 *   template-talker cancel + an instant canned acknowledgement for every user utterance (an "on-hold line")
 *   model-talker    cancel + a second, short model call that acknowledges the user's words in context
 * The model call is injected, so the same code runs in Node (scripts/) and in the browser (Live mode).
 */
import type { Scenario } from './scenarios'

export type Arch = 'queue' | 'cancel' | 'template-talker' | 'model-talker'
export const ARCHS: Arch[] = ['queue', 'cancel', 'template-talker', 'model-talker']

export interface ModelReply {
  text: string
  costUsd: number | null
}
export type CallModel = (req: { system: string; prompt: string }, signal: AbortSignal) => Promise<ModelReply>

export type DuplexEvent =
  | { t: number; kind: 'user'; text: string }
  | { t: number; kind: 'say'; who: 'thinker' | 'talker'; text: string }
  | { t: number; kind: 'tool'; tool: string; args: Record<string, unknown>; status: 'started' | 'done' | 'cancelled'; commits: boolean }
  | { t: number; kind: 'model'; who: 'thinker' | 'talker'; ms: number; status: 'ok' | 'cancelled' | 'error' }

export interface DuplexRun {
  scenario: string
  arch: Arch
  run: number
  events: DuplexEvent[]
  /** First thing the user hears after their request / after their change, ms. */
  firstResponseMs: number | null
  changeResponseMs: number | null
  changeAt: number | null
  /** The last committing call matches the latest request (always true for read-only scenarios). */
  correct: boolean
  /** Committing calls that executed with stale details (e.g. booked for four, then for six). */
  orphans: number
  /** Share of required facts in the agent's final spoken confirmation. */
  mentioned: number
  finalSay: string
  totalMs: number
  thinkerCalls: number
  costUsd: number
  error: string | null
}

export const CHANGE_AFTER_TOOL_START_MS = 600
const MAX_STEPS = 10
const TEMPLATE_ACK = { first: 'Sure, one moment while I look into that.', change: 'Got it, I’ll change that.' }

export function thinkerSystem(scn: Scenario): string {
  return [
    'You are a voice assistant that completes tasks with tools. Everything you say is spoken aloud.',
    'Reply with exactly one JSON object and nothing else:',
    '  {"tool": "<name>", "args": {...}} to call a tool, or',
    '  {"say": "<one or two short spoken sentences>"} to speak and end your turn.',
    'Finish the task, then confirm the concrete details (names, numbers, times) in your final "say".',
    'The user may change their request at any time. Their latest words override earlier ones; if a change makes an action you already took wrong, fix it.',
    'Tools:',
    ...scn.tools.map((t) => `  ${t.description}`),
  ].join('\n')
}

export const TALKER_SYSTEM =
  'You are the voice of an assistant while another process does the work. In one short spoken sentence (at most 12 words), acknowledge what the user just said, repeating any concrete detail they gave or changed. Never say the task is done. Reply with the sentence only.'

/** One JSON action from the thinker's reply (tolerates fences and prose around it). */
export function parseAction(text: string): { tool: string; args: Record<string, unknown> } | { say: string } | null {
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) return null
  try {
    const o = JSON.parse(m[0]) as { tool?: unknown; args?: unknown; say?: unknown }
    if (typeof o.say === 'string') return { say: o.say }
    if (typeof o.tool === 'string') return { tool: o.tool, args: (o.args && typeof o.args === 'object' ? o.args : {}) as Record<string, unknown> }
  } catch {
    /* fall through */
  }
  return null
}

export function mentionShare(text: string, groups: string[][]): number {
  if (!groups.length) return 1
  const t = text.toLowerCase()
  return groups.filter((alts) => alts.some((a) => t.includes(a.toLowerCase()))).length / groups.length
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((res, rej) => {
    if (signal.aborted) return rej(new Error('aborted'))
    const id = setTimeout(res, ms)
    signal.addEventListener('abort', () => (clearTimeout(id), rej(new Error('aborted'))), { once: true })
  })

/** timeScale shrinks tool latencies and the change delay (tests use 0.01; recordings use 1). */
export async function runScenario(scn: Scenario, arch: Arch, callModel: CallModel, run = 1, timeScale = 1): Promise<DuplexRun> {
  const start = performance.now()
  const now = () => Math.round(performance.now() - start)
  const events: DuplexEvent[] = [{ t: 0, kind: 'user', text: scn.request }]
  const history: string[] = [`User: ${scn.request}`]
  let cost = 0
  let thinkerCalls = 0
  let changeAt: number | null = null
  let pendingChange = false // queue mode: a change heard but not yet given to the thinker
  let current = new AbortController()
  let error: string | null = null
  const talkers: Promise<void>[] = []

  const talk = (latest: string, first: boolean) => {
    if (arch === 'template-talker') events.push({ t: now(), kind: 'say', who: 'talker', text: first ? TEMPLATE_ACK.first : TEMPLATE_ACK.change })
    if (arch === 'model-talker') {
      const t0 = now()
      talkers.push(
        callModel({ system: TALKER_SYSTEM, prompt: `Conversation so far:\n${history.join('\n')}\n\nThe user just said: "${latest}"` }, new AbortController().signal)
          .then((r) => {
            cost += r.costUsd ?? 0
            events.push({ t: now(), kind: 'model', who: 'talker', ms: now() - t0, status: 'ok' })
            events.push({ t: now(), kind: 'say', who: 'talker', text: r.text.trim() })
          })
          .catch(() => void events.push({ t: now(), kind: 'model', who: 'talker', ms: now() - t0, status: 'error' })),
      )
    }
  }
  talk(scn.request, true)

  const deliverChange = () => {
    if (!scn.change) return
    history.push(`User (interrupting): ${scn.change}`)
  }

  let changeTimer: ReturnType<typeof setTimeout> | null = null
  const scheduleChange = () => {
    if (!scn.change || changeTimer) return
    changeTimer = setTimeout(() => {
      changeAt = now()
      events.push({ t: changeAt, kind: 'user', text: scn.change! })
      talk(scn.change!, false)
      if (arch === 'queue') pendingChange = true
      else {
        deliverChange()
        current.abort()
      }
    }, CHANGE_AFTER_TOOL_START_MS * timeScale)
  }

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const ctrl = (current = new AbortController())
      const t0 = now()
      let reply: ModelReply
      try {
        thinkerCalls++
        reply = await callModel({ system: thinkerSystem(scn), prompt: `${history.join('\n')}\n\nYour next action (one JSON object):` }, ctrl.signal)
        cost += reply.costUsd ?? 0
        events.push({ t: now(), kind: 'model', who: 'thinker', ms: now() - t0, status: 'ok' })
      } catch (e) {
        if (ctrl.signal.aborted) {
          events.push({ t: now(), kind: 'model', who: 'thinker', ms: now() - t0, status: 'cancelled' })
          continue // the change is already in the history
        }
        events.push({ t: now(), kind: 'model', who: 'thinker', ms: now() - t0, status: 'error' })
        throw e
      }
      const action = parseAction(reply.text)
      if (!action) {
        history.push(`Agent (invalid reply, ignored): ${reply.text.slice(0, 200)}`)
        continue
      }
      if ('say' in action) {
        events.push({ t: now(), kind: 'say', who: 'thinker', text: action.say })
        history.push(`Agent said: ${action.say}`)
        if (arch === 'queue' && (pendingChange || (scn.change && changeAt === null && changeTimer))) {
          // The user spoke (or is about to) while the agent was busy; now it gets the floor.
          while (changeAt === null) await new Promise((r) => setTimeout(r, 20))
          pendingChange = false
          deliverChange()
          continue
        }
        break
      }
      const spec = scn.tools.find((t) => t.name === action.tool)
      if (!spec) {
        history.push(`Tool ${action.tool}: error, no such tool`)
        continue
      }
      events.push({ t: now(), kind: 'tool', tool: spec.name, args: action.args, status: 'started', commits: spec.commits })
      scheduleChange()
      try {
        await sleep(spec.delayMs * timeScale, ctrl.signal)
      } catch {
        events.push({ t: now(), kind: 'tool', tool: spec.name, args: action.args, status: 'cancelled', commits: spec.commits })
        history.push(`Tool ${spec.name}(${JSON.stringify(action.args)}): cancelled because the user interrupted`)
        continue
      }
      const result = spec.run(action.args)
      events.push({ t: now(), kind: 'tool', tool: spec.name, args: action.args, status: 'done', commits: spec.commits })
      history.push(`Tool ${spec.name}(${JSON.stringify(action.args)}) returned: ${JSON.stringify(result)}`)
    }
  } catch (e) {
    error = (e as Error).message
  } finally {
    if (changeTimer) clearTimeout(changeTimer)
  }
  await Promise.all(talkers)
  events.sort((a, b) => a.t - b.t)
  return score(scn, arch, run, events, changeAt, now(), thinkerCalls, cost, error)
}

export function score(scn: Scenario, arch: Arch, run: number, events: DuplexEvent[], changeAt: number | null, totalMs: number, thinkerCalls: number, costUsd: number, error: string | null): DuplexRun {
  const says = events.filter((e): e is Extract<DuplexEvent, { kind: 'say' }> => e.kind === 'say')
  const commits = events.filter((e): e is Extract<DuplexEvent, { kind: 'tool' }> => e.kind === 'tool' && e.status === 'done' && e.commits)
  const hasCommitTool = scn.tools.some((t) => t.commits)
  const last = commits.at(-1)
  const allOk = !!scn.expectAll && commits.length > 0 && scn.expectAll(commits.map((c) => ({ tool: c.tool, args: c.args })))
  const correct = hasCommitTool ? allOk || (!!last && scn.expect({ tool: last.tool, args: last.args })) : true
  const orphans = allOk ? 0 : commits.filter((c) => !scn.expect({ tool: c.tool, args: c.args })).length
  const finalSay = says.filter((e) => e.who === 'thinker').at(-1)?.text ?? ''
  return {
    scenario: scn.id,
    arch,
    run,
    events,
    firstResponseMs: says[0]?.t ?? null,
    changeResponseMs: changeAt === null ? null : ((t) => (t === undefined ? null : t - changeAt))(says.find((e) => e.t >= changeAt)?.t),
    changeAt,
    correct,
    orphans,
    mentioned: mentionShare(finalSay, scn.mustMention),
    finalSay,
    totalMs,
    thinkerCalls,
    costUsd,
    error,
  }
}
