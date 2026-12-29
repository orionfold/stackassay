/**
 * The lab's own grader, written here from the suite's checks alone and sharing no code with the Model migration
 * Stack. Experiment 6 grades every stored answer with it and compares the result with the Stack's reports.
 */
export interface Check {
  type: 'json' | 'field' | 'tool' | 'matches'
  path?: string
  /** For `matches`: a pattern the answer's text must contain. */
  pattern?: string
  equals?: unknown
  name?: string
}

export interface StoredAnswer {
  text: string
  toolCalls: { name: string; args: unknown }[]
}

/** The first balanced `{…}` in a text, skipping braces inside strings. */
function firstObject(text: string): string | null {
  const start = text.indexOf('{')
  if (start < 0) return null
  let depth = 0
  let inString = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (ch === '\\') i++
      else if (ch === '"') inString = false
    } else if (ch === '"') inString = true
    else if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) return text.slice(start, i + 1)
  }
  return null
}

/** The JSON object an answer carries, whether it arrives bare, in a code fence or inside a sentence. */
export function jsonOf(text: string): Record<string, unknown> | null {
  const tries = [text.trim(), /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1]?.trim(), firstObject(text)]
  for (const t of tries) {
    if (!t) continue
    try {
      const v: unknown = JSON.parse(t)
      if (v && typeof v === 'object' && !Array.isArray(v)) return v as Record<string, unknown>
    } catch {
      // try the next reading
    }
  }
  return null
}

/** Whether one stored answer passes every check of its case. */
export function passes(checks: Check[], a: StoredAnswer): boolean {
  const obj = checks.some((c) => c.type === 'json' || c.type === 'field') ? jsonOf(a.text ?? '') : null
  return checks.every((c) => {
    if (c.type === 'tool') return a.toolCalls?.[0]?.name === c.name
    if (c.type === 'matches') return new RegExp(c.pattern!).test(a.text ?? '')
    if (c.type === 'json') return obj !== null
    return obj !== null && obj[c.path!] === c.equals
  })
}
