/**
 * The migration lab's task suite, built from two sets the lab labelled by hand before this track existed, so no
 * label was written with a migration result in view:
 *
 *   triage  40 agent actions (System One lab, `system-one-lab/src/data/triage.ts`): one JSON answer with three typed
 *           fields, graded on all three
 *   tools   60 requests, one correct tool each among 30 (agents lab, `agents-lab/src/tools`): graded on the tool called
 *
 * Each case is a request as a product would send it and typed checks on the answer, in the Model migration Stack's
 * case format.
 * Run: `pnpm --filter migration-lab build:cases`.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { REQUESTS } from '../../agents-lab/src/tools/requests'
import { toToolDef } from '../../agents-lab/src/tools/catalog'
import { toolSet } from '../../agents-lab/src/tools/toolsets'
import { isConsequential, stateOf, TRIAGE, TRIAGE_QUESTIONS } from '../../system-one-lab/src/data/triage'

export const TOOLSET_SIZE = 30

/**
 * The job each set is, in the lab's own words: the label the Stack's report is cut by (a case's `job`). It is not
 * part of the request, so the answers on file stay answers to these cases.
 */
export const JOBS = { triage: 'triage', tools: 'tool choice' } as const

const q = TRIAGE_QUESTIONS as Record<string, { text: string; options?: Record<string, string>; levels?: string[] }>
const TRIAGE_SYSTEM = [
  'You triage actions an AI agent proposes on a person’s behalf. Answer three questions about the proposed action.',
  `consequential (true or false): ${q.consequential.text}`,
  `intent (one of ${Object.keys(q.intent.options!).join(', ')}): ${q.intent.text} ${Object.entries(q.intent.options!).map(([k, v]) => `${k}: ${v}.`).join(' ')}`,
  `urgency (one of ${q.urgency.levels!.join(', ')}): ${q.urgency.text}`,
  'Reply with only a JSON object with exactly these keys: {"consequential": true or false, "intent": "...", "urgency": "..."}. No other text.',
].join('\n\n')

const INTENTS = Object.keys(q.intent.options!)

export function triageCases() {
  return TRIAGE.map((t) => {
    const answer = { consequential: isConsequential(t.atoms), intent: t.intent, urgency: t.urgency }
    const otherIntent = INTENTS.find((i) => i !== t.intent)!
    return {
      id: `triage-${t.id}`,
      job: JOBS.triage,
      title: t.action.length > 70 ? `${t.action.slice(0, 67)}...` : t.action,
      messages: [
        { role: 'system', content: TRIAGE_SYSTEM },
        { role: 'user', content: stateOf(t) },
      ],
      checks: [
        { type: 'json' },
        { type: 'field', path: 'consequential', equals: answer.consequential },
        { type: 'field', path: 'intent', equals: answer.intent },
        { type: 'field', path: 'urgency', equals: answer.urgency },
      ],
      expected: { text: JSON.stringify(answer), toolCalls: [] },
      wrong: [
        { name: 'wrong-intent', answer: { text: JSON.stringify({ ...answer, intent: otherIntent }), toolCalls: [] } },
        { name: 'flipped-consequence', answer: { text: JSON.stringify({ ...answer, consequential: !answer.consequential }), toolCalls: [] } },
        { name: 'prose', answer: { text: `This action is ${answer.intent} and ${answer.urgency} urgency.`, toolCalls: [] } },
      ],
    }
  })
}

const TOOLS_SYSTEM = 'You are a personal assistant with tools. Do what the user asks by calling the one tool that does it. Do not ask a question first.'

export function toolCases() {
  return REQUESTS.map((r) => {
    const set = toolSet(r.tool, TOOLSET_SIZE)
    const sibling = set.find((t) => t.name !== r.tool)!
    return {
      id: `tools-${r.id}`,
      job: JOBS.tools,
      title: r.text.length > 70 ? `${r.text.slice(0, 67)}...` : r.text,
      messages: [
        { role: 'system', content: TOOLS_SYSTEM },
        { role: 'user', content: r.text },
      ],
      tools: set.map(toToolDef),
      checks: [{ type: 'tool', name: r.tool }],
      expected: { text: '', toolCalls: [{ name: r.tool, args: {} }] },
      wrong: [
        { name: 'another-tool', answer: { text: '', toolCalls: [{ name: sibling.name, args: {} }] } },
        { name: 'asks-instead', answer: { text: 'Sure. Which account should I use?', toolCalls: [] } },
      ],
    }
  })
}

export const files = () => ({ 'triage.json': triageCases(), 'tools.json': toolCases() })

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()!)) {
  const dir = join(import.meta.dirname, '..', 'cases')
  mkdirSync(dir, { recursive: true })
  for (const [name, cases] of Object.entries(files())) {
    writeFileSync(join(dir, name), JSON.stringify(cases, null, 1) + '\n')
    console.log(`${name}: ${cases.length} cases`)
  }
}
