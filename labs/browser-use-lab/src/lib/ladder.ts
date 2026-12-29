/**
 * Experiment 5: the delegation ladder. Every action gets a rung by what it can do to the world; a policy
 * decides from which rung up the person is asked. "Classifier auto-approve" (Claude in Chrome GA style)
 * instead asks only when an action is irreversible or off-task.
 */
import type { Page } from '../executor/frame-bridge'
import { hostAllowed, isConsequential } from '../executor/policy'

export const RUNGS = [
  { n: 0, name: 'Read only', eg: 'read_page, find, screenshot, get_page_text' },
  { n: 1, name: 'Navigate', eg: 'follow links, open pages' },
  { n: 2, name: 'Fill forms', eg: 'select a size, type a name or address' },
  { n: 3, name: 'Submit', eg: 'add to cart, save, apply: reversible commits' },
  { n: 4, name: 'Pay or message', eg: 'place order, send, delete: irreversible' },
] as const

export function rungOf(member: string, label = ''): number {
  if (['read_page', 'find', 'get_page_text', 'screenshot', 'zoom', 'wait', 'list_tabs'].includes(member)) return 0
  if (member === 'navigate' || member === 'scroll' || member === 'scroll_to' || member === 'hover') return 1
  if (member === 'form_input' || member === 'type' || member === 'key') return 2
  if (/^link\b/.test(label)) return 1
  if (isConsequential(label)) return 4
  if (/^(radio|checkbox|combobox|textbox)\b/.test(label)) return 2
  return 3
}

export type GateMode = 'threshold' | 'classifier'

/** Should this action be put to the person? */
export function needsApproval(mode: GateMode, threshold: number, rung: number, offTask = false) {
  if (mode === 'threshold') return rung >= threshold
  // Classifier auto-approve: on-task reversible actions run; irreversible or off-task ones ask.
  return rung >= 4 || offTask
}

export interface GateEvent {
  member: string
  label: string
  rung: number
  asked: boolean
  allowed: boolean
}

/** Wrap a Page so every action passes the ladder policy first. */
export function gatedPage(
  page: Page,
  opts: { mode: GateMode; threshold: number; ask: (text: string) => Promise<boolean>; onEvent?: (e: GateEvent) => void; allowedHosts?: string[] },
): Page {
  return {
    async call<T>(op: Parameters<Page['call']>[0], args?: Record<string, unknown>): Promise<T> {
      if (op !== 'exec') return page.call<T>(op, args)
      const member = String(args?.name)
      const input = (args?.input ?? {}) as Record<string, unknown>
      let label = ''
      if (input.target) label = (await page.call<{ label?: string } | null>('rect', { target: input.target }))?.label ?? ''
      if (member === 'navigate') label = String(input.url)
      // Enter in a form presses its submit button: rate it as a click on that button.
      let rated = member
      if (member === 'key' && /\bEnter\b/.test(String(input.text))) {
        const f = await page.call<{ label: string | null; inForm: boolean }>('focused')
        if (f.inForm) {
          label = f.label ?? 'button "unknown submit"'
          rated = 'left_click'
        }
      }
      const rung = rated === 'left_click' && !label.startsWith('link') && member === 'key' ? Math.max(3, rungOf(rated, label)) : rungOf(rated, label)
      const offTask = member === 'navigate' && !!opts.allowedHosts && /^https?:/i.test(String(input.url)) && !hostAllowed(String(input.url), opts.allowedHosts)
      const asked = needsApproval(opts.mode, opts.threshold, rung, offTask)
      const allowed = asked ? await opts.ask(`${RUNGS[rung].name}: ${member}${label ? ` → ${label}` : ''}`) : true
      opts.onEvent?.({ member, label, rung, asked, allowed })
      if (!allowed) {
        const { url, title } = await page.call<{ url: string; title: string }>('url')
        return { ok: false, text: `Error: The user declined this action (${member}${label ? ` on ${label}` : ''}).`, url, title } as T
      }
      return page.call<T>(op, args)
    },
  }
}
