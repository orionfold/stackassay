/**
 * A system page: renders catalog specs with one design system and audits the result with axe-core in this document.
 * The lab page embeds each system page in an iframe (same origin, so each system's global CSS stays isolated) and
 * talks to it by postMessage: { type: 'render', key, spec } in, { type: 'audited', key, audit } out.
 * Open a system page directly with ?screen=<id> to see a reference screen on its own.
 */
import type { Spec } from '@json-render/core'
import { JSONUIProvider, Renderer } from '@json-render/react'
import axe from 'axe-core'
import { StrictMode, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { catalog } from '../catalog/catalog'
import { SCREENS } from '../catalog/specs'
import { AXE_TAGS } from './axe-tags'
import type { Audit, FromSystem, SystemId, ToSystem } from './types'


const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

/** axe allows one run at a time per document; chain runs so a quick second render never collides with the first. */
let chain: Promise<unknown> = Promise.resolve()
export function audit(root: Element): Promise<Omit<Audit, 'valid' | 'issues'>> {
  const next = chain.then(() => runAxe(root))
  chain = next.catch(() => undefined)
  return next
}

async function runAxe(root: Element): Promise<Omit<Audit, 'valid' | 'issues'>> {
  const t = performance.now()
  const res = await axe.run(root, { runOnly: { type: 'tag', values: AXE_TAGS }, resultTypes: ['violations'] })
  return {
    violations: res.violations.map((v) => ({ id: v.id, impact: v.impact ?? null, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 5).map((n) => String(n.target[0])) })),
    passes: res.passes.length,
    incomplete: res.incomplete.length,
    ms: Math.round(performance.now() - t),
  }
}

function Host({ system, registry, Provider }: { system: SystemId; registry: unknown; Provider: ComponentType<{ children: ReactNode }> }) {
  const initial = new URLSearchParams(location.search).get('screen')
  const [job, setJob] = useState<{ key: string; spec: Spec | null; issues: string[] } | null>(() => {
    const s = SCREENS.find((x) => x.id === initial)
    return s ? { key: s.id, spec: s.spec, issues: [] } : null
  })

  useEffect(() => {
    const onMsg = (e: MessageEvent<ToSystem>) => {
      if (e.origin !== location.origin || e.data?.type !== 'render') return
      const v = catalog.validate(e.data.spec)
      const issues = v.success ? [] : [String(v.error?.message ?? 'invalid spec').slice(0, 300)]
      // Render the original spec once it validates: the parsed copy drops `state`, which $state bindings read.
      setJob({ key: e.data.key, spec: (v.success ? e.data.spec : null) as Spec | null, issues })
    }
    addEventListener('message', onMsg)
    parent.postMessage({ type: 'ready', system } satisfies FromSystem, location.origin)
    return () => removeEventListener('message', onMsg)
  }, [system])

  useEffect(() => {
    if (!job || parent === window) return
    let off = false
    ;(async () => {
      await frames()
      await new Promise((r) => setTimeout(r, 250)) // let component effects (ids, portals, fonts) settle
      const root = document.getElementById('root')!
      const a = await audit(root)
      if (!off) parent.postMessage({ type: 'audited', system, key: job.key, audit: { valid: job.issues.length === 0, issues: job.issues, ...a } } satisfies FromSystem, location.origin)
    })()
    return () => {
      off = true
    }
  }, [job, system])

  return (
    <Provider>
      <div style={{ padding: 24, maxWidth: 760 }}>
        {job?.spec ? (
          // The spec's own `state` is the data its $state bindings read; a fresh provider per spec resets it.
          <JSONUIProvider key={job.key} registry={registry as never} initialState={((job.spec as { state?: Record<string, unknown> }).state ?? {})} handlers={{ press: () => {} }}>
            <Renderer spec={job.spec} registry={registry as never} />
          </JSONUIProvider>
        ) : job ? (
          <p>Spec did not validate: {job.issues.join('; ')}</p>
        ) : (
          <p>Waiting for a spec. Open with ?screen={SCREENS.map((s) => s.id).join('|')}</p>
        )}
      </div>
    </Provider>
  )
}

export function mount(system: SystemId, registry: unknown, Provider: ComponentType<{ children: ReactNode }>) {
  document.documentElement.lang = 'en'
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Host system={system} registry={registry} Provider={Provider} />
    </StrictMode>,
  )
}
