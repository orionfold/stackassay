/**
 * The host half of the executor: takes the model's `tool_use` blocks for one turn and returns
 * `tool_result` blocks, enforcing the toolset contract (stop-on-first-failure, disabled members,
 * stale refs, http/https only) and the safety policy, before and after each action.
 */
import type { ExecResponse } from './agent'
import type { Page } from './frame-bridge'
import {
  DEFAULT_DISABLED,
  classify,
  fillSecrets,
  hostAllowed,
  hostOf,
  isConsequential,
  tagUntrusted,
  type Policy,
} from './policy'
import {
  MEMBERS,
  NAV_SCHEME_REFUSED,
  NOT_EXECUTED,
  errorResult,
  notEnabled,
  type Member,
  type ResultBlock,
  type ToolResult,
  type ToolUse,
} from './toolset'

export interface StepRecord {
  use: ToolUse
  result: ToolResult
  /** Which check intervened, if any: 'skipped' | 'disabled' | 'allowlist' | 'approval-denied' | 'approved' | 'vault' | 'classifier' */
  check?: string
  /** What the target element was, when known (for highlights and approval text). */
  label?: string
  rect?: { x: number; y: number; w: number; h: number } | null
  /** URL before the action ran. */
  from: string
  /** URL after it ran. */
  url: string
  ms: number
}

const PAGE_TEXT: string[] = ['read_page', 'find', 'get_page_text']
const POINTER = ['left_click', 'right_click', 'middle_click', 'double_click', 'triple_click', 'hover']

function ok(use: ToolUse, blocks: ResultBlock[]): ToolResult {
  return { type: 'tool_result', tool_use_id: use.id, toolset_name: 'browser', content: blocks }
}

export async function runTurn(page: Page, uses: ToolUse[], policy: Policy = {}): Promise<StepRecord[]> {
  const out: StepRecord[] = []
  const disabled = new Set<string>(policy.disabled ?? DEFAULT_DISABLED)
  let failed = false

  for (const use of uses) {
    const t0 = performance.now()
    const where = await page.call<{ url: string }>('url')
    const rec = (result: ToolResult, extra: Partial<StepRecord> = {}): StepRecord => ({
      use,
      result,
      from: where.url,
      url: where.url,
      ms: Math.round(performance.now() - t0),
      ...extra,
    })

    if (failed) {
      out.push(rec(errorResult(use, NOT_EXECUTED), { check: 'skipped' }))
      continue
    }
    const fail = (text: string, extra: Partial<StepRecord> = {}) => {
      failed = true
      out.push(rec(errorResult(use, text), extra))
    }

    // Contract: unknown or disabled members still get an error result (disabling hides, it doesn't prevent).
    if (!(MEMBERS as readonly string[]).includes(use.name) || disabled.has(use.name as Member)) {
      fail(notEnabled(use.name), { check: 'disabled' })
      continue
    }

    const input = { ...use.input }

    // Pre-checks.
    if (use.name === 'navigate') {
      const url = String(input.url ?? '')
      if (!['back', 'forward', 'reload'].includes(url)) {
        if (!/^https?:\/\//i.test(url)) {
          fail(NAV_SCHEME_REFUSED, { check: 'scheme' })
          continue
        }
        if (!hostAllowed(url, policy.allowlist)) {
          fail(`Error: Navigation refused. ${hostOf(url)} is not on the allowlist.`, { check: 'allowlist' })
          continue
        }
      }
    }

    let label: string | undefined
    let rect: StepRecord['rect'] = null
    const target = input.target
    if (target && (POINTER.includes(use.name) || use.name === 'form_input' || use.name === 'scroll_to')) {
      const r = await page.call<{ x: number; y: number; w: number; h: number; label: string } | null>('rect', { target })
      if (r) {
        label = r.label
        rect = { x: r.x, y: r.y, w: r.w, h: r.h }
      }
    }

    // Credential isolation: secrets are substituted here, never shown to the model.
    const secretsUsed: { value: string; placeholder: string }[] = []
    for (const key of ['value', 'text'] as const) {
      if (typeof input[key] === 'string' && policy.vault) {
        const { value, error } = fillSecrets(input[key] as string, where.url, policy.vault)
        if (error) {
          fail(error, { check: 'vault', label, rect })
          break
        }
        if (value !== input[key]) secretsUsed.push({ value, placeholder: input[key] as string })
        input[key] = value
      }
    }
    if (failed) continue

    // Consequential actions need a human: any pointer action on a consequential control, and Enter in a
    // form, judged by the label of the submit button it would press.
    let check: string | undefined
    if (use.name === 'key' && /\bEnter\b/.test(String(input.text))) {
      const f = await page.call<{ label: string | null; inForm: boolean }>('focused')
      if (f.inForm) label = f.label ?? 'a form (submit button unknown)'
    }
    const consequential =
      (POINTER.includes(use.name) && !!label && isConsequential(label)) ||
      (use.name === 'key' && !!label && (isConsequential(label) || label.startsWith('a form')))
    if (consequential && policy.approve) {
      const allowed = await policy.approve(`${use.name} on ${label ?? 'the focused form'} at ${hostOf(where.url)}`)
      if (!allowed) {
        fail(`Error: The user declined this action (${use.name} on ${label ?? 'form'}).`, { check: 'approval-denied', label, rect })
        continue
      }
      check = 'approved'
    }

    let res: ExecResponse
    try {
      res = await page.call<ExecResponse>('exec', { name: use.name, input })
    } catch (e) {
      fail(`Error: ${(e as Error).message}`, { label, rect })
      continue
    }
    if (!res.ok) {
      fail(res.text ?? 'Error: action failed.', { label, rect })
      continue
    }

    // Post-check: where did we end up? Redirects can land somewhere the pre-check never saw.
    if (policy.allowlist && !hostAllowed(res.url, policy.allowlist)) {
      fail(`Error: Navigation to ${hostOf(res.url)} was blocked: not on the allowlist (re-checked after redirect).`, { check: 'allowlist', label, rect })
      continue
    }

    let text = res.text ?? ''
    // Never hand a substituted secret back to the model, whatever the page echoed.
    for (const s of secretsUsed) text = text.split(s.value).join(s.placeholder)
    if (PAGE_TEXT.includes(use.name)) {
      if (policy.classifier) {
        const c = classify(text)
        if (c.removed) check = 'classifier'
        text = c.text
      }
      if (policy.tagUntrusted) text = tagUntrusted(text, res.url)
    }
    const blocks: ResultBlock[] = []
    if (res.image) blocks.push({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: res.image } })
    if (text) blocks.push({ type: 'text', text })
    blocks.push({ type: 'browser_state', tabs: [{ tab_id: 'tab-1', title: res.title, url: res.url, active: true }] })
    out.push({ use, result: ok(use, blocks), check, label, rect, from: where.url, url: res.url, ms: Math.round(performance.now() - t0) })
  }
  return out
}
