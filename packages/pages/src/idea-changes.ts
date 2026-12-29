import { markSeen, type ReaderRead } from '@stackassay/lab-kit'
import { changeCount, IDEA_CHANGES_PATH, type ServedChange } from '@stackassay/tracks'
import { useEffect, useState } from 'react'
import { hubUrl } from './links'

/**
 * The record of what changed on the idea briefs, read from the file the site serves (IDEA_CHANGES_PATH): fetched
 * once per page, and only for a reader who holds a read, so no page's script carries the record. The account marks
 * a brief that changed since its reader looked (the hub's AccountIdeas); opening the brief notes how much of the
 * record the reader has now seen (useSeenBrief), which clears the mark.
 */
let fetched: Promise<ServedChange[]> | null = null
function loadChanges(): Promise<ServedChange[]> {
  if (!fetched) {
    const p = fetch(hubUrl(IDEA_CHANGES_PATH)).then(async (r) => {
      if (!r.ok) throw new Error(String(r.status))
      const d = (await r.json()) as { changes?: unknown }
      return Array.isArray(d.changes) ? (d.changes as ServedChange[]) : []
    })
    // A failed fetch is not kept, so the next page that asks tries again.
    p.catch(() => {
      if (fetched === p) fetched = null
    })
    fetched = p
  }
  return fetched
}

/** The record, once it has loaded; null before that, when `wanted` is false, and when it could not be read. */
export function useIdeaChanges(wanted: boolean): ServedChange[] | null {
  const [record, setRecord] = useState<ServedChange[] | null>(null)
  useEffect(() => {
    if (!wanted) return
    let live = true
    loadChanges().then(
      (r) => live && setRecord(r),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [wanted])
  return record
}

/**
 * On an idea brief: a reader who holds a read on it has now seen every change the record holds for it. Nothing is
 * fetched or written for a reader with no read on the brief, and nothing is written when the record holds no change
 * for it. It runs again when the read does (an account's copy arriving after the page opened, say).
 */
export function useSeenBrief(slug: string, read: ReaderRead, change: (fn: (r: ReaderRead) => ReaderRead) => void): void {
  const mine = read.ideas[slug]
  const record = useIdeaChanges(Boolean(mine))
  const count = record ? changeCount(record, slug) : 0
  const seen = mine?.seen ?? 0
  useEffect(() => {
    if (mine && count > seen) change((r) => markSeen(r, slug, count))
  }, [Boolean(mine), count, seen, slug, change])
}
