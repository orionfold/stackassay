import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SandboxFrame } from '@stackassay/lab-kit'
import { VIEWPORT } from '../executor/toolset'
import type { SiteHandle } from './use-site'

export interface Mark {
  x: number
  y: number
  w?: number
  h?: number
  label?: string
  tone?: 'ai' | 'warn' | 'you'
}

const TONE = { ai: '#12a37f', warn: '#c2410c', you: '#2f6fed' }

/** The 800×560 viewport, scaled to fit, with overlay marks in viewport coordinates. */
export function SiteView({ handle, marks = [], url, children }: { handle: SiteHandle; marks?: Mark[]; url?: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.5)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / VIEWPORT.w)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div>
      {url !== undefined && (
        <div className="mb-1.5 flex items-center gap-2 rounded border border-line bg-surface-2 px-2 py-1 font-mono text-[13px] text-ink-2">
          <span className="text-ink-3">🔒</span>
          <span className="truncate">{url || ' '}</span>
        </div>
      )}
      <div ref={box} className="relative w-full overflow-hidden rounded-md border border-line bg-white" style={{ height: VIEWPORT.h * scale }}>
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: VIEWPORT.w, height: VIEWPORT.h, transform: `scale(${scale})` }}>
          {/* A new iframe per document: changing srcdoc mid-load can be dropped by the browser. */}
          <SandboxFrame
            key={handle.docId}
            html={handle.html}
            title={`Simulated site: ${handle.site}`}
            onMessage={handle.page.receive}
            frameRef={handle.frameRef}
            className="!rounded-none !border-0"
            style={{ width: VIEWPORT.w, height: VIEWPORT.h }}
          />
          <svg className="pointer-events-none absolute inset-0 shadow-sm" width={VIEWPORT.w} height={VIEWPORT.h} aria-hidden>
            {marks.map((m, i) => {
              const c = TONE[m.tone ?? 'ai']
              return m.w && m.h ? (
                <g key={i}>
                  <rect x={m.x - 3} y={m.y - 3} width={m.w + 6} height={m.h + 6} rx={6} fill="none" stroke={c} strokeWidth={3} />
                  {m.label && <Tag x={m.x - 3} y={m.y - 8} text={m.label} color={c} />}
                </g>
              ) : (
                <g key={i}>
                  <circle cx={m.x} cy={m.y} r={14} fill={c} fillOpacity={0.18} stroke={c} strokeWidth={2.5} />
                  <path d={`M${m.x - 22} ${m.y}h44M${m.x} ${m.y - 22}v44`} stroke={c} strokeWidth={1.5} />
                  {m.label && <Tag x={m.x + 18} y={m.y - 18} text={m.label} color={c} />}
                </g>
              )
            })}
          </svg>
        </div>
        {children}
      </div>
    </div>
  )
}

function Tag({ x, y, text, color }: { x: number; y: number; text: string; color: string }) {
  const w = Math.min(320, text.length * 7.2 + 12)
  const tx = Math.min(x, VIEWPORT.w - w - 2)
  return (
    <g>
      <rect x={tx} y={y - 16} width={w} height={20} rx={5} fill={color} />
      <text x={tx + 6} y={y - 2} fontSize={12} fontFamily="ui-monospace, monospace" fill="#fff">
        {text}
      </text>
    </g>
  )
}
