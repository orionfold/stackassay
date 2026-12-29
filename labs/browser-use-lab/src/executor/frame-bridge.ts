/**
 * Host ↔ frame RPC. A `Page` is anything that answers agent ops: the sandboxed frame in the browser
 * (FramePage, over postMessage) or a happy-dom window in tests (see test-utils).
 */
import { installAgent, type AgentRequest } from './agent'
import { inboxSite } from '../sites/inbox'
import { shopSite, type ShopConfig } from '../sites/shop'
import { webmcpShim } from '../sites/webmcp-shim'

export interface Page {
  call<T = unknown>(op: AgentRequest['op'], args?: Record<string, unknown>): Promise<T>
}

export type SiteId = 'shop' | 'shop-webmcp' | 'inbox'

/** The full srcdoc for a simulated site: optional WebMCP shim, the site, then the in-page agent. */
export function siteHtml(site: SiteId, cfg: ShopConfig = {}, docId = 0): string {
  const parts: string[] = [`window.__docId = ${Number(docId)};`]
  if (site === 'shop-webmcp') parts.push(`(${webmcpShim.toString()})(window);`)
  if (site === 'inbox') parts.push(`(${inboxSite.toString()})(window, ${JSON.stringify(cfg)});`)
  else parts.push(`(${shopSite.toString()})(window, ${JSON.stringify({ ...cfg, webmcp: site === 'shop-webmcp' })});`)
  parts.push(`(${installAgent.toString()})(window);`)
  // `</script` can't appear inside the inline script; none of our sources contain it, but guard anyway.
  const js = parts.join('\n').replace(/<\/script/gi, '<\\/script')
  return `<!doctype html><html><head><meta charset="utf-8"></head><body><script>${js}</script></body></html>`
}

/** RPC over postMessage into a sandboxed frame. Feed it the frame's messages via `receive`. */
export class FramePage implements Page {
  private seq = 0
  private pending = new Map<number, (v: unknown) => void>()
  private frame: { current: HTMLIFrameElement | null }
  private doc = 0
  private isReady = false
  /** Callers waiting for a ready document. They survive resets: the next ready document releases them. */
  private waiters: (() => void)[] = []

  constructor(frame: { current: HTMLIFrameElement | null }) {
    this.frame = frame
  }

  /** Call when the frame is about to load document `doc`. Replies from the old document are dropped. */
  reset(doc = 0) {
    this.doc = doc
    this.isReady = false
    this.pending.clear()
  }

  receive = (data: unknown) => {
    const d = data as { __bu?: number | 'ready'; doc?: number; res?: unknown }
    if (d?.doc !== this.doc) return // a message from the frame's previous document
    if (d.__bu === 'ready') {
      this.isReady = true
      this.waiters.splice(0).forEach((w) => w())
      return
    }
    if (typeof d.__bu === 'number') {
      this.pending.get(d.__bu)?.(d.res)
      this.pending.delete(d.__bu)
    }
  }

  async call<T>(op: AgentRequest['op'], args?: Record<string, unknown>): Promise<T> {
    if (!this.isReady) await new Promise<void>((r) => this.waiters.push(r))
    const id = ++this.seq
    return new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`frame did not answer ${op}`))
      }, 10_000)
      this.pending.set(id, (v) => {
        clearTimeout(t)
        resolve(v as T)
      })
      this.frame.current?.contentWindow?.postMessage({ __bu: id, op, args }, '*')
    })
  }
}
