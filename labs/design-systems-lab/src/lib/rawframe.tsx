/**
 * Audit untrusted model-written HTML: each page goes into an iframe with sandbox="allow-scripts" (no same origin), a
 * strict CSP, and axe-core injected; the page posts its own result back. One iframe works through the queue, then
 * shows `display`.
 */
import axe from 'axe-core'
import { useEffect, useRef, useState } from 'react'
import { AXE_TAGS } from '../systems/axe-tags'
import type { Audit } from '../systems/types'

export interface RawJob { key: string; html: string }

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:">`

export function wrap(html: string, key: string, auditIt: boolean): string {
  const runner = auditIt
    ? `<script>${axe.source}</script><script>
addEventListener('load', () => setTimeout(async () => {
  const t = performance.now();
  try {
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ${JSON.stringify(AXE_TAGS)} }, resultTypes: ['violations'] });
    parent.postMessage({ type: 'raw-audit', key: ${JSON.stringify(key)}, audit: { valid: true, issues: [], passes: r.passes.length, incomplete: r.incomplete.length, ms: Math.round(performance.now() - t),
      violations: r.violations.map(v => ({ id: v.id, impact: v.impact || null, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 5).map(n => String(n.target[0])) })) } }, '*');
  } catch (e) { parent.postMessage({ type: 'raw-audit', key: ${JSON.stringify(key)}, error: String(e) }, '*'); }
}, 150));
</script>`
    : ''
  // CSP first so it applies to everything after it; the runner goes at the end of the document.
  const doc = /<head[^>]*>/i.test(html) ? html.replace(/<head([^>]*)>/i, `<head$1>${CSP}`) : `${CSP}${html}`
  return /<\/body>/i.test(doc) ? doc.replace(/<\/body>/i, `${runner}</body>`) : doc + runner
}

export function RawAuditFrame({ jobs, display, onAudit, height = 420, title }: { jobs: RawJob[]; display: string | null; onAudit: (key: string, audit: Audit) => void; height?: number; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const done = useRef(new Set<string>())
  const [current, setCurrent] = useState<{ key: string; audit: boolean } | null>(null)
  const onAuditRef = useRef(onAudit)
  onAuditRef.current = onAudit

  const next = () => {
    const job = jobs.find((j) => !done.current.has(j.key))
    if (job) setCurrent({ key: job.key, audit: true })
    else setCurrent(display ? { key: display, audit: false } : null)
  }

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || e.data?.type !== 'raw-audit') return
      done.current.add(e.data.key)
      if (e.data.audit) onAuditRef.current(e.data.key, e.data.audit as Audit)
      next()
    }
    addEventListener('message', onMsg)
    return () => removeEventListener('message', onMsg)
  })

  useEffect(() => {
    if (!current || (!current.audit && current.key !== display)) next()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs, display])

  // A page that never reports (broken HTML) must not stall the queue.
  useEffect(() => {
    if (!current?.audit) return
    const t = setTimeout(() => {
      if (!done.current.has(current.key)) {
        done.current.add(current.key)
        onAuditRef.current(current.key, { valid: false, issues: ['audit timed out'], violations: [], passes: 0, incomplete: 0, ms: 0 })
        next()
      }
    }, 8000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  const html = current ? jobs.find((j) => j.key === current.key)?.html ?? '' : ''
  return <iframe ref={ref} title={title} sandbox="allow-scripts" srcDoc={current ? wrap(html, current.key, current.audit) : '<p style="font:14px sans-serif;color:#888">Nothing to show</p>'} className="w-full rounded border border-line bg-white" style={{ height }} />
}
