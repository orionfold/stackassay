/**
 * The lab's contract mapped onto OpenRouter's Decisions API (POST /api/alpha/decisions), which Jev and OpenAI's
 * gpt-6-luna-decisions both serve. Questions keep exactly the wording Claude sees, so engines are compared on
 * the same questions:
 *
 *   predicate → noul   (probability of yes)              → value = noul ≥ 0.5, p = max(noul, 1 − noul)
 *   choice    → choice (criteria = the option texts)     → value = choice,     p = probabilities[choice]
 *   score     → score  (criteria = the levels, in order) → value = most likely level, p = its probability
 *
 * Here p comes from the model's own probabilities, not from a number written in a reply.
 */
import type { Answers, ParseResult, Questions } from './contract'

export type DecisionsQuestion =
  | { type: 'noul'; instructions: string }
  | { type: 'choice'; instructions: string; criteria: Record<string, string> }
  | { type: 'score'; instructions: string; criteria: string[] }

export function toDecisionsQuestions(questions: Questions): Record<string, DecisionsQuestion> {
  return Object.fromEntries(
    Object.entries(questions).map(([name, q]) => [
      name,
      q.type === 'predicate'
        ? { type: 'noul', instructions: q.text }
        : q.type === 'choice'
          ? { type: 'choice', instructions: q.text, criteria: q.options }
          : { type: 'score', instructions: q.text, criteria: q.levels },
    ]),
  )
}

interface RawAnswer {
  type?: string
  noul?: number
  choice?: string
  probabilities?: Record<string, number>
  score?: number
}

const prob = (x: unknown) => typeof x === 'number' && x >= 0 && x <= 1

/** Turn a Decisions response into the lab's { value, p } answers, checking every question was answered. */
export function fromDecisionsResponse(response: unknown, questions: Questions): ParseResult {
  const answers = (response as { answers?: Record<string, RawAnswer> } | null)?.answers
  if (!answers || typeof answers !== 'object') return { ok: false, error: 'no answers in response' }
  const out: Answers = {}
  for (const [name, q] of Object.entries(questions)) {
    const a = answers[name]
    if (!a) return { ok: false, error: `${name}: missing` }
    if (a.type === 'refusal') return { ok: false, error: `${name}: refused` }
    if (q.type === 'predicate') {
      if (a.type !== 'noul' || !prob(a.noul)) return { ok: false, error: `${name}: expected noul` }
      const yes = a.noul! >= 0.5
      out[name] = { value: yes, p: yes ? a.noul! : 1 - a.noul! }
    } else if (q.type === 'choice') {
      if (a.type !== 'choice' || !a.choice || !(a.choice in q.options)) return { ok: false, error: `${name}: expected one of the options` }
      const p = a.probabilities?.[a.choice]
      out[name] = { value: a.choice, p: prob(p) ? p! : 0 }
    } else {
      if (a.type !== 'score' || !a.probabilities) return { ok: false, error: `${name}: expected score probabilities` }
      let best = -1
      let bestP = -1
      q.levels.forEach((_, i) => {
        const p = a.probabilities![String(i)] ?? 0
        if (p > bestP) [best, bestP] = [i, p]
      })
      if (best < 0) return { ok: false, error: `${name}: no level probabilities` }
      out[name] = { value: q.levels[best], p: bestP }
    }
  }
  return { ok: true, answers: out }
}
