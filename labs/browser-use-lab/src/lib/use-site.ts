import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FramePage, siteHtml, type SiteId } from '../executor/frame-bridge'
import type { ShopConfig } from '../sites/shop'

let docSeq = 0

/**
 * A simulated site in a sandboxed frame plus the RPC `page` that drives it. `remount()` reloads the
 * site with fresh state (each run starts clean) and resolves once the in-page agent is ready.
 */
export function useSite(site: SiteId, cfg: ShopConfig = {}) {
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  const [page] = useState(() => new FramePage(frameRef))
  const [nonce, setNonce] = useState(0)
  const cfgKey = JSON.stringify(cfg)
  // Every (re)load gets a fresh document id, so late messages from the previous document are ignored.
  const { html, docId } = useMemo(() => {
    void nonce // remount() bumps nonce to force a fresh document
    const id = ++docSeq
    return { html: siteHtml(site, JSON.parse(cfgKey) as ShopConfig, id), docId: id }
  }, [site, cfgKey, nonce])
  const nonceRef = useRef(0)
  const afterReset = useRef<{ nonce: number; resolve: () => void } | null>(null)
  // The frame reloads whenever html changes; drop replies from the old document.
  useLayoutEffect(() => {
    page.reset(docId)
    // StrictMode re-runs this effect on mount, so only release the remount() that asked for this nonce.
    if (afterReset.current && nonce >= afterReset.current.nonce) {
      afterReset.current.resolve()
      afterReset.current = null
    }
  }, [html, docId, nonce, page])
  /** Reload with fresh state; resolves when the new document's agent answers. */
  const remount = useCallback(async () => {
    const target = ++nonceRef.current
    await new Promise<void>((resolve) => {
      afterReset.current = { nonce: target, resolve }
      setNonce(target)
    })
    await page.call('url')
  }, [page])
  return { site, page, frameRef, html, docId, remount }
}
export type SiteHandle = ReturnType<typeof useSite>

