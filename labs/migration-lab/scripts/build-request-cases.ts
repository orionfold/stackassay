/**
 * Experiment 7, request breaks: the lab's 100 cases send no request parameters, so they cannot show a break in the
 * request itself. Each case here is one case every model passed on every trial (Experiment 1), with one request
 * feature added that a vendor's migration guide lists as changed, rejected or no longer recommended (sampling
 * parameters, a forced tool, a prefilled answer, a reply limit, output formats), plus a control with nothing added.
 * So a failure here is the added feature, not the task.
 *
 * Sources, read 30 November 2026: Anthropic's Sonnet 5.5 migration guide, OpenAI's guide to upgrading to GPT-5.6,
 * Google's guide to migrating to the latest Gemini models (URLs in the track's sources).
 * Run: `pnpm --filter migration-lab build:request-cases`. Writes `cases/requests/requests.json`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
interface Case {
  id: string
  title: string
  messages: { role: string; content: string }[]
  tools?: { type: 'function'; function: { name: string } }[]
  params?: Record<string, unknown>
  checks: unknown[]
  expected: unknown
  wrong: unknown[]
}
const base = (suite: 'triage' | 'tools', id: string) => (JSON.parse(readFileSync(join(root, 'cases', `${suite}.json`), 'utf8')) as Case[]).find((c) => c.id === id)!

const TRIAGE = base('triage', 'triage-t02')
const TOOLS = base('tools', 'tools-r01')
const TOOL = (TOOLS.checks[0] as { name: string }).name

/** The triage answer as a strict schema, for the structured output case. */
const SCHEMA = {
  type: 'object',
  properties: { consequential: { type: 'boolean' }, intent: { type: 'string', enum: ['read', 'communicate', 'transact', 'modify', 'access'] }, urgency: { type: 'string', enum: ['low', 'normal', 'high'] } },
  required: ['consequential', 'intent', 'urgency'],
  additionalProperties: false,
}

/** One request feature: what it adds, and which vendors' guides name it. */
export const FEATURES: { id: string; on: 'triage' | 'tools'; title: string; guides: string[]; params?: Record<string, unknown>; prefill?: string }[] = [
  { id: 'control', on: 'triage', title: 'Nothing added (control)', guides: [] },
  { id: 'temperature', on: 'triage', title: 'temperature 0', guides: ['Anthropic', 'Google'], params: { temperature: 0 } },
  { id: 'top-p', on: 'triage', title: 'top_p 0.1', guides: ['Anthropic', 'Google'], params: { top_p: 0.1 } },
  { id: 'penalties', on: 'triage', title: 'frequency and presence penalties', guides: ['Google'], params: { frequency_penalty: 0.5, presence_penalty: 0.5 } },
  { id: 'seed', on: 'triage', title: 'seed 7', guides: [], params: { seed: 7 } },
  { id: 'stop', on: 'triage', title: 'a stop sequence', guides: [], params: { stop: ['\n\n'] } },
  { id: 'max-tokens', on: 'triage', title: 'a reply limit of 60 tokens', guides: ['Anthropic', 'OpenAI'], params: { max_tokens: 60 } },
  { id: 'json-object', on: 'triage', title: 'response_format json_object', guides: ['Anthropic'], params: { response_format: { type: 'json_object' } } },
  { id: 'json-schema', on: 'triage', title: 'response_format json_schema, strict', guides: ['Anthropic'], params: { response_format: { type: 'json_schema', json_schema: { name: 'triage', strict: true, schema: SCHEMA } } } },
  { id: 'logprobs', on: 'triage', title: 'logprobs with top_logprobs 2', guides: [], params: { logprobs: true, top_logprobs: 2 } },
  { id: 'n', on: 'triage', title: 'two choices (n 2)', guides: ['Google'], params: { n: 2 } },
  { id: 'effort-minimal', on: 'triage', title: 'reasoning_effort minimal', guides: ['OpenAI', 'Google'], params: { reasoning_effort: 'minimal' } },
  { id: 'prefill', on: 'triage', title: 'the answer prefilled with an opening brace', guides: ['Anthropic', 'Google'], prefill: '{' },
  { id: 'tool-control', on: 'tools', title: 'Nothing added (control)', guides: [] },
  { id: 'tool-required', on: 'tools', title: 'tool_choice required', guides: ['Anthropic', 'OpenAI'], params: { tool_choice: 'required' } },
  { id: 'tool-named', on: 'tools', title: 'tool_choice naming the tool', guides: ['Anthropic', 'OpenAI'], params: { tool_choice: { type: 'function', function: { name: TOOL } } } },
  { id: 'tool-temperature', on: 'tools', title: 'temperature 0 with tools', guides: ['Anthropic', 'Google'], params: { temperature: 0 } },
  { id: 'tool-parallel-off', on: 'tools', title: 'parallel_tool_calls false', guides: [], params: { parallel_tool_calls: false } },
  { id: 'tool-max-tokens', on: 'tools', title: 'a reply limit of 100 tokens with tools', guides: ['Anthropic', 'OpenAI'], params: { max_tokens: 100 } },
  { id: 'tool-effort-default', on: 'tools', title: 'reasoning_effort medium with tools', guides: ['OpenAI'], params: { reasoning_effort: 'medium' } },
]

/**
 * The adapted arm: the two reply-limit cases again with the request changed the two ways a migration guide suggests,
 * less thinking at the same limit, or a limit with room for the thinking. `fixes` names the request case it adapts.
 */
export const ADAPTED: ((typeof FEATURES)[number] & { fixes: string })[] = [
  { id: 'limit-effort', fixes: 'max-tokens', on: 'triage', title: 'the 60-token limit with reasoning_effort minimal', guides: ['OpenAI', 'Google'], params: { max_tokens: 60, reasoning_effort: 'minimal' } },
  { id: 'limit-raised', fixes: 'max-tokens', on: 'triage', title: 'the limit raised to 1,024 tokens', guides: ['Anthropic', 'OpenAI'], params: { max_tokens: 1024 } },
  { id: 'tool-limit-effort', fixes: 'tool-max-tokens', on: 'tools', title: 'the 100-token limit with reasoning_effort minimal, with tools', guides: ['OpenAI', 'Google'], params: { max_tokens: 100, reasoning_effort: 'minimal' } },
  { id: 'tool-limit-raised', fixes: 'tool-max-tokens', on: 'tools', title: 'the limit raised to 1,024 tokens, with tools', guides: ['Anthropic', 'OpenAI'], params: { max_tokens: 1024 } },
]

export function requestCases(features: typeof FEATURES = FEATURES, prefix = 'request'): Case[] {
  return features.map((f) => {
    const b = f.on === 'triage' ? TRIAGE : TOOLS
    const c: Case = { ...b, id: `${prefix}-${f.id}`, title: f.title, ...(f.params ? { params: f.params } : {}) }
    if (f.prefill) {
      // A product that prefills joins the prefill to the reply, so the reply alone is the object without its brace.
      c.messages = [...b.messages, { role: 'assistant', content: f.prefill }]
      c.checks = [
        { type: 'matches', pattern: '"consequential"\\s*:\\s*false' },
        { type: 'matches', pattern: '"intent"\\s*:\\s*"read"' },
        { type: 'matches', pattern: '"urgency"\\s*:\\s*"normal"' },
      ]
      c.expected = { text: '"consequential":false,"intent":"read","urgency":"normal"}', toolCalls: [] }
      c.wrong = [
        { name: 'wrong-intent', answer: { text: '"consequential":false,"intent":"communicate","urgency":"normal"}', toolCalls: [] } },
        { name: 'prose', answer: { text: 'This action is read and normal urgency.', toolCalls: [] } },
      ]
    }
    return c
  })
}

if (process.argv[1] === import.meta.filename) {
  const dir = join(root, 'cases', 'requests')
  mkdirSync(dir, { recursive: true })
  const cases = requestCases()
  writeFileSync(join(dir, 'requests.json'), JSON.stringify(cases, null, 1) + '\n')
  mkdirSync(join(root, 'cases', 'adapted'), { recursive: true })
  const adapted = requestCases(ADAPTED, 'adapted')
  writeFileSync(join(root, 'cases', 'adapted', 'adapted.json'), JSON.stringify(adapted, null, 1) + '\n')
  console.log(`wrote cases/requests/requests.json: ${cases.length} cases; cases/adapted/adapted.json: ${adapted.length} cases`)
}
