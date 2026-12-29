/// <reference types="vite/client" />
/**
 * Drive one system page (iframe) through a queue of specs: render each, wait for its axe audit, then show `display`.
 * Same origin, so each system's global CSS stays inside its own document.
 */
import { useEffect, useRef, useState } from 'react'
import type { Audit, FromSystem, SystemId, ToSystem } from '../systems/types'

export interface Job { key: string; spec: unknown }

export function SystemFrame({
  system,
  jobs,
  display,
  onAudit,
  height = 420,
  title,
}: {
  system: SystemId
  jobs: Job[]
  /** Key of the job to leave on screen once the queue is done. */
  display: string
  onAudit: (system: SystemId, key: string, audit: Audit) => void
  height?: number
  title: string
}) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const queue = useRef<Job[]>([])
  const busy = useRef<string | null>(null)
  const audited = useRef(new Set<string>())
  const onAuditRef = useRef(onAudit)
  onAuditRef.current = onAudit
  const displayRef = useRef(display)
  displayRef.current = display

  const send = (job: Job) => {
    busy.current = job.key
    ref.current?.contentWindow?.postMessage({ type: 'render', key: job.key, spec: job.spec } satisfies ToSystem, location.origin)
  }
  const pump = () => {
    if (busy.current) return
    const next = queue.current.shift()
    if (next) return send(next)
    const shown = jobs.find((j) => j.key === display)
    if (shown && busy.current === null) {
      busy.current = `show:${display}`
      ref.current?.contentWindow?.postMessage({ type: 'render', key: `show:${display}`, spec: shown.spec } satisfies ToSystem, location.origin)
    }
  }

  useEffect(() => {
    const onMsg = (e: MessageEvent<FromSystem>) => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return
      if (e.data.type === 'ready') setReady(true)
      if (e.data.type === 'audited') {
        if (!e.data.key.startsWith('show:')) {
          audited.current.add(e.data.key)
          onAuditRef.current(system, e.data.key, e.data.audit)
        }
        const wasShow = e.data.key.startsWith('show:')
        busy.current = null
        if (queue.current.length || !wasShow || e.data.key !== `show:${displayRef.current}`) pump()
      }
    }
    addEventListener('message', onMsg)
    return () => removeEventListener('message', onMsg)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [system])

  // New jobs: queue the ones not yet audited. Never interrupt a render in flight (axe allows one run at a time).
  useEffect(() => {
    if (!ready) return
    queue.current = jobs.filter((j) => !audited.current.has(j.key) && j.key !== busy.current)
    pump()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, jobs])

  // A different screen to show: switch only when the queue is idle; otherwise pump() shows it when the queue drains.
  useEffect(() => {
    if (ready && !busy.current && !queue.current.length) pump()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [display])

  return <iframe ref={ref} title={title} src={`${import.meta.env.BASE_URL}systems/${system}.html`} className="w-full rounded border border-line bg-white" style={{ height }} />
}
