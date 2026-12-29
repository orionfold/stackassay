import { copiedLink, MAX_KEPT_WORDS, toggleKept, track as fire, useReaderRead } from '@stackassay/lab-kit'
import { Bookmark, BookmarkCheck, Check, Copy, Link2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { passageRef } from './kept'

/**
 * The bar at a selection (the reader's file, train B2): select words in a story or a Signal read and one small bar
 * offers Keep, Copy with source and Link to this. A kept passage is the words with the nearest anchor above them
 * (a heading, a figure, a claim), so it links back like any kept unit. Copy with source puts the words, the page's
 * title and that anchor's address on the clipboard, tagged as a copied link. With a mouse the bar sits above the
 * selection; on touch it sits under it, clear of the system's own menu.
 */
export const SELECTION_COPY = {
  bar: 'For the words you selected',
  keep: 'Keep',
  kept: 'Kept',
  copy: 'Copy with source',
  copied: 'Copied',
  link: 'Link to this',
  linked: 'Link copied',
}
const C = SELECTION_COPY

const MIN_WORDS = 12
const ANCHOR = /^[a-z0-9][a-z0-9-]{0,99}$/

/** The selected words as kept: one line, trimmed, capped. Empty when too short to be worth keeping. Pure. */
export function selectedWords(text: string): string {
  const w = text.replace(/\s+/g, ' ').trim()
  return w.length < MIN_WORDS ? '' : w.slice(0, MAX_KEPT_WORDS)
}

/** The nearest element with an address at or above a node: the last one in the page that contains it or comes before it. */
export function nearestAnchor(root: Element, node: Node): string | null {
  let found: string | null = null
  for (const el of root.querySelectorAll('[id]')) {
    if (!ANCHOR.test(el.id)) continue
    const pos = el.compareDocumentPosition(node)
    if (el === node || pos & Node.DOCUMENT_POSITION_CONTAINED_BY || pos & Node.DOCUMENT_POSITION_FOLLOWING) found = el.id
    else break
  }
  return found
}

/** What the clipboard gets from Copy with source: the words in quotes, the page's title, and the tagged address. Pure. */
export const copyWithSource = (words: string, title: string, url: string): string => `“${words}”\n\n${title}, Stack Assay\n${url}`

interface Picked {
  words: string
  anchor: string
  top: number
  bottom: number
  left: number
}

export function SelectionBar({ page, root, title, from }: { /** The story's slug or the read's id. */ page: string; /** A selector for the element whose words can be selected. */ root: string; title: string; from: string }) {
  const { read, change } = useReaderRead()
  const [picked, setPicked] = useState<Picked | null>(null)
  const [done, setDone] = useState<null | 'copy' | 'link'>(null)
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const look = () => {
      const sel = window.getSelection()
      const el = document.querySelector(root)
      if (!sel || sel.isCollapsed || !sel.rangeCount || !el) return setPicked(null)
      const range = sel.getRangeAt(0)
      // Only words of the page itself: both ends inside it, and never our own controls.
      const inside = (n: Node | null) => Boolean(n && el.contains(n) && !(n.nodeType === 1 ? (n as Element) : n.parentElement)?.closest('button, .story-keep, [data-selection-bar]'))
      const words = selectedWords(sel.toString())
      const anchor = inside(range.startContainer) && inside(range.endContainer) && words ? nearestAnchor(el, range.startContainer) : null
      if (!anchor) return setPicked(null)
      const r = range.getBoundingClientRect()
      setPicked({ words, anchor, top: r.top, bottom: r.bottom, left: r.left + r.width / 2 })
      setDone(null)
    }
    let t = 0
    const soon = () => {
      window.clearTimeout(t)
      t = window.setTimeout(look, 120)
    }
    const gone = () => setPicked(null)
    document.addEventListener('selectionchange', soon)
    window.addEventListener('scroll', gone, { passive: true })
    window.addEventListener('resize', gone)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('selectionchange', soon)
      window.removeEventListener('scroll', gone)
      window.removeEventListener('resize', gone)
    }
  }, [root])
  if (!picked) return null

  const ref = passageRef(page, picked.anchor, picked.words)
  const on = Boolean(read.kept?.[ref])
  const address = () => {
    const here = new URL(window.location.href)
    here.search = ''
    here.hash = picked.anchor
    return copiedLink(here.toString(), `${page}-${picked.anchor}`)
  }
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  const half = 150
  const left = Math.max(half + 8, Math.min(window.innerWidth - half - 8, picked.left))
  const style = touch || picked.top < 110 ? { top: picked.bottom + 10, left } : { top: picked.top - 46, left }
  const item = 'inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[14px] font-medium whitespace-nowrap text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white'
  return (
    <div
      ref={bar}
      data-selection-bar
      role="toolbar"
      aria-label={C.bar}
      style={style}
      // A press on the bar must not drop the selection it acts on.
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-50 flex -translate-x-1/2 gap-0.5 rounded-lg bg-ink p-1 shadow-lg"
    >
      <button
        type="button"
        aria-pressed={on}
        className={item}
        onClick={() => {
          fire('reader_keep', { action: on ? 'let_go' : 'keep', kind: 'passage', item: ref, from })
          change((r) => toggleKept(r, ref, picked.words))
        }}
      >
        {on ? <BookmarkCheck aria-hidden="true" size={15} strokeWidth={1.75} /> : <Bookmark aria-hidden="true" size={15} strokeWidth={1.75} />}
        {on ? C.kept : C.keep}
      </button>
      <button
        type="button"
        className={item}
        onClick={() => {
          fire('reader_keep', { action: 'copy', kind: 'passage', item: ref, from })
          void navigator.clipboard?.writeText(copyWithSource(picked.words, title, address())).then(() => setDone('copy'))
        }}
      >
        {done === 'copy' ? <Check aria-hidden="true" size={15} strokeWidth={1.75} /> : <Copy aria-hidden="true" size={15} strokeWidth={1.75} />}
        <span role="status">{done === 'copy' ? C.copied : C.copy}</span>
      </button>
      <button
        type="button"
        className={item}
        onClick={() => {
          fire('reader_keep', { action: 'link', kind: 'passage', item: ref, from })
          void navigator.clipboard?.writeText(address()).then(() => setDone('link'))
        }}
      >
        {done === 'link' ? <Check aria-hidden="true" size={15} strokeWidth={1.75} /> : <Link2 aria-hidden="true" size={15} strokeWidth={1.75} />}
        <span role="status">{done === 'link' ? C.linked : C.link}</span>
      </button>
    </div>
  )
}
