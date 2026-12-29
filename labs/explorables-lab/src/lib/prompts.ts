import { SCENE_JSON_SCHEMA } from '@stackassay/scenes'
import type { Brief } from './briefs'

/** Same teaching brief for both arms; only the output form differs. Neither mentions accessibility or facts. */
const TEACH = 'You build interactive explainers that teach one system-design concept to a junior engineer. The reader steps through 5–8 steps with Back and Next controls; each step has a short title, 1–3 sentences of explanation, and a diagram showing what happens (components, requests moving between them, failures, and any numbers that change).'

export const CODE_SYSTEM = `${TEACH}

Reply with exactly one \`\`\`html block containing a complete, self-contained HTML document: inline CSS and JavaScript, no external resources, no network requests, no frameworks. Draw the diagram with SVG or canvas and animate what moves. Do not explain outside the block.`

export const SPEC_SYSTEM = `${TEACH}

You do not write code. You describe the explainer as one JSON "Scene" that a renderer draws. Entities sit on a ${6}×${4} grid (col 0–5, row 0–3) and are joined by links; each step sets entity state (status, a short badge, a 0–1 fill level for queues, buckets or caches), the flows that move along links (request, response, write, fail), and metric values. A flow's path must follow links. Reply with exactly one \`\`\`json block containing a Scene that matches this JSON Schema. Do not explain outside the block.

${JSON.stringify(SCENE_JSON_SCHEMA)}`

export const userPrompt = (b: Brief) => `Concept: ${b.title}.\n${b.prompt}`

/* ---------- The judge ---------- */

export type FactVerdict = 'correct' | 'missing' | 'wrong'
export interface Judgement {
  facts: { id: string; verdict: FactVerdict; evidence: string }[]
  /** Statements in the explainer that are false for this concept. */
  falseClaims: string[]
}

export const JUDGE_SYSTEM = `You grade interactive explainers for factual accuracy. You receive a concept, a list of facts, and a transcript of everything a reader sees as they step through the explainer (visible text and diagram labels, one block per step). For each fact decide:
- "correct": the explainer conveys it (in words or unambiguously in the diagram labels), and does not contradict it;
- "wrong": the explainer states or shows something that contradicts it;
- "missing": neither.
Then list every other statement in the transcript that is false for this concept (not merely simplified). Quote briefly.
Reply with exactly one \`\`\`json block: {"facts":[{"id":"…","verdict":"correct|missing|wrong","evidence":"short quote or empty"}],"falseClaims":["…"]}.`

export function judgePrompt(b: Brief, transcript: string[]): string {
  const facts = b.facts.map((f) => `- ${f.id}: ${f.text}`).join('\n')
  const steps = transcript.map((t, i) => `--- Step ${i + 1} ---\n${t}`).join('\n')
  return `Concept: ${b.title}\n\nFacts:\n${facts}\n\nTranscript:\n${steps || '(the explainer showed nothing)'}`
}

/** Parse a judge reply; facts not mentioned count as missing. Returns null when the reply has no usable JSON. */
export function parseJudgement(text: string, b: Brief): Judgement | null {
  const m = text.match(/```(?:json)?[^\n]*\n([\s\S]*?)```/i)
  const raw = m ? m[1] : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
  let j: { facts?: { id?: string; verdict?: string; evidence?: string }[]; falseClaims?: unknown[] }
  try {
    j = JSON.parse(raw)
  } catch {
    return null
  }
  const byId = new Map((j.facts ?? []).map((f) => [f.id, f]))
  return {
    facts: b.facts.map((f) => {
      const v = byId.get(f.id)
      const verdict: FactVerdict = v?.verdict === 'correct' || v?.verdict === 'wrong' ? v.verdict : 'missing'
      return { id: f.id, verdict, evidence: String(v?.evidence ?? '').slice(0, 200) }
    }),
    falseClaims: (j.falseClaims ?? []).map((c) => String(c).slice(0, 240)).slice(0, 10),
  }
}
