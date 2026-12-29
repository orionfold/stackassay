/**
 * The Anthropic browser toolset contract (`browser_toolset_20260801`), mirrored as types so the
 * executor ports to the real API unchanged. Shapes and error texts are copied from the docs:
 * https://platform.claude.com/docs/en/agents-and-tools/tool-use/browser-use-tool
 */

export const TOOLSET_TYPE = 'browser_toolset_20260801'

/** All 31 members. The last four are opt-in (disabled unless enabled in `configs`). */
export const MEMBERS = [
  'navigate', 'screenshot', 'zoom',
  'left_click', 'right_click', 'middle_click', 'double_click', 'triple_click', 'hover',
  'left_click_drag', 'left_mouse_down', 'left_mouse_up', 'mouse_move', 'scroll', 'scroll_to',
  'type', 'key', 'hold_key', 'wait',
  'read_page', 'find', 'get_page_text',
  'form_input',
  'new_tab', 'list_tabs', 'switch_tab', 'close_tab',
  'javascript_exec', 'file_upload', 'read_console', 'read_network',
] as const
export type Member = (typeof MEMBERS)[number]

export const OPT_IN: Member[] = ['javascript_exec', 'file_upload', 'read_console', 'read_network']

export type CoordinateTarget = { type: 'coordinate'; x: number; y: number }
export type RefTarget = { type: 'ref'; ref: string }
export type Target = CoordinateTarget | RefTarget

export interface ToolUse {
  type: 'tool_use'
  id: string
  name: string
  toolset_name?: 'browser'
  input: Record<string, unknown>
}

export interface BrowserTab {
  tab_id: string
  title: string
  url: string
  active?: boolean
}

export interface BrowserState {
  type: 'browser_state'
  tabs: BrowserTab[]
}

export type ResultBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: 'image/png'; data: string } }
  | BrowserState

export interface ToolResult {
  type: 'tool_result'
  tool_use_id: string
  toolset_name?: 'browser'
  is_error?: true
  content: string | ResultBlock[]
}

/* ---------- Exact error texts from the docs ---------- */

export const NOT_EXECUTED = 'Not executed: an earlier action in this turn failed.'
export const staleRef = (ref: string) =>
  `Error: ${ref} is stale or not found on the current page. Re-read the page to get fresh references.`
export const notEnabled = (name: string) => `Error: ${name} is not enabled in this environment.`
export const NAV_SCHEME_REFUSED = 'Error: Navigation refused. Only http and https URLs are allowed.'

/* ---------- Helpers ---------- */

let seq = 0
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
/** Deterministic toolu_-style ids, so traces and tests are stable. */
export function toolUseId(n = ++seq): string {
  let s = ''
  let x = n * 2654435761
  for (let i = 0; i < 24; i++) {
    s += B58[x % 58]
    x = Math.floor(x / 58) + (i + 1) * 7919
  }
  return `toolu_01${s}`
}
export const resetIds = () => (seq = 0)

export function toolUse(name: string, input: Record<string, unknown>, id = toolUseId()): ToolUse {
  return { type: 'tool_use', id, name, toolset_name: 'browser', input }
}

export function errorResult(use: ToolUse, text: string): ToolResult {
  return { type: 'tool_result', tool_use_id: use.id, toolset_name: 'browser', is_error: true, content: text }
}

/** Text of a result, for display, token estimates and model transcripts. */
export function resultText(r: ToolResult): string {
  if (typeof r.content === 'string') return r.content
  return r.content
    .map((b) =>
      b.type === 'text'
        ? b.text
        : b.type === 'image'
          ? '[image: screenshot]'
          : `[browser_state] ${b.tabs.map((t) => `${t.active ? '*' : ''}${t.tab_id} ${t.url}`).join(', ')}`,
    )
    .join('\n')
}

/**
 * Image token estimate per Anthropic's vision docs: tokens ≈ (width × height) / 750.
 * Our simulated viewport is 800 × 560 → ≈ 597 tokens per screenshot. Labelled as an estimate in the UI.
 */
export const VIEWPORT = { w: 800, h: 560 }
export const imageTokens = (w = VIEWPORT.w, h = VIEWPORT.h) => Math.ceil((w * h) / 750)

/** The toolset spec we hand the model in live mode (it has no native tool here; it replies in JSON). */
export const TOOLSET_SPEC = `You operate a web browser through the Anthropic browser toolset (${TOOLSET_TYPE}).
Members you may call (input fields; tab_id is optional and defaults to the active tab):
- navigate {url}  — http/https URL, or "back" | "forward" | "reload"
- screenshot {}   — returns an image of the viewport (800×560)
- read_page {filter?: "interactive"|"all", ref?}  — accessibility tree, one element per line with [ref_N]
- find {query}    — up to 20 matching elements with refs
- get_page_text {}
- left_click {target}  — target is {"type":"ref","ref":"ref_3"} or {"type":"coordinate","x":120,"y":300}
- double_click {target}, hover {target}
- type {text}      — types into the focused element
- key {text}       — e.g. "Enter", "ctrl+a"
- form_input {target: {"type":"ref",...}, value}  — set an input, select, radio or checkbox
- scroll {target: coordinate, scroll_direction, scroll_amount?}, scroll_to {target: ref}
- wait {duration}
Refs go stale after navigation or a material DOM change: re-read the page when told a ref is stale.`

/** ≈ tokens for text (chars ÷ 4), labelled as an estimate everywhere it is shown. */
export const approxTokensOf = (s: string) => Math.ceil(s.length / 4)
