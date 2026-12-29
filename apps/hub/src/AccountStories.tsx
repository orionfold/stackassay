import { readStories, storyFinished, useReaderRead, type ReaderRead, type ReaderStory } from '@stackassay/lab-kit'
import { hubUrl, storyOutlineFromText } from '@stackassay/pages'
import { useEffect, useState } from 'react'
import { link } from './ui'

/**
 * Your stories on the account (the founder, 2026-12-08): every lab story the reader has opened, newest first, with
 * where they stopped, how many parts they read through and when, and a story read to its end marked as read. Each
 * goes back to the part they were in. The place is part of the saved read, so it follows the reader to another device.
 */
export const ACCOUNT_STORIES_COPY = {
  title: 'Your stories',
  lede: 'The lab stories you have opened, the one you read last first. Each goes back to the part you were in.',
  none: 'You have not opened a lab story yet. Each one follows a question from our lab to the Stack that answers it, and this page keeps your place in it.',
  noneCta: 'See the stories',
  stopped: (part: string, day: string) => `You stopped in “${part}” on ${day}.`,
  finished: (day: string) => `Read to the end. Last opened on ${day}.`,
  parts: (done: number, of: number) => `${done} of ${of} parts read`,
  goOn: 'Go on from there',
  again: 'Read it again',
  cardAction: 'See your stories',
  card: (n: number, finished: number) => `${n === 1 ? 'One story' : `${n} stories`} opened${finished ? `, ${finished} read to the end` : ''}.`,
}
const C = ACCOUNT_STORIES_COPY
const h2 = 'font-display text-[1.6rem] leading-tight font-medium text-ink'
const dayOf = (ms: number): string => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

/** The stories a reader has opened, newest first. Pure. */
export const yourStories = (r: ReaderRead): ({ slug: string } & ReaderStory)[] => readStories(r)

interface Outline {
  title: string
  parts: { id: string; label: string }[]
}

/** The stories' titles and parts, read from their pages once the view needs them (kept out of the account's script). */
function useOutlines(slugs: string): Record<string, Outline> | null {
  const [out, setOut] = useState<Record<string, Outline> | null>(null)
  useEffect(() => {
    if (!slugs) return setOut({})
    let live = true
    void import('@stackassay/pages/stories').then(({ STORIES }) => {
      if (!live) return
      const o: Record<string, Outline> = {}
      for (const slug of slugs.split(' ')) {
        const s = STORIES.stories.find((x) => x.slug === slug)
        if (s) {
          const outline = storyOutlineFromText(s.body)
          o[slug] = { title: s.title, parts: outline.nav }
        }
      }
      setOut(o)
    })
    return () => {
      live = false
    }
  }, [slugs])
  return out
}

/** Parts read through, as a row of small blocks, one per part. */
function PartBar({ parts, done, at }: { parts: { id: string }[]; done: string[]; at: string }) {
  return (
    <span aria-hidden="true" className="mt-2 flex max-w-sm gap-1">
      {parts.map((p) => (
        <span key={p.id} className={`h-1.5 flex-1 rounded-sm ${done.includes(p.id) ? 'bg-you' : p.id === at ? 'bg-you/40' : 'bg-surface-2'}`} />
      ))}
    </span>
  )
}

export function YourStoriesView() {
  const { read } = useReaderRead()
  const rows = yourStories(read)
  const outlines = useOutlines(rows.map((r) => r.slug).join(' '))
  return (
    <section aria-labelledby="stories-title">
      <h2 id="stories-title" className={h2}>
        {C.title}
      </h2>
      {rows.length === 0 ? (
        <div className="mt-3 max-w-3xl space-y-4 text-[16px] text-ink-2">
          <p>{C.none}</p>
          <p>
            <a className={link} href={hubUrl('stories/')}>
              {C.noneCta}
            </a>
          </p>
        </div>
      ) : outlines === null ? (
        <p className="mt-3 text-[16px] text-ink-3" role="status">
          Loading
        </p>
      ) : (
        <>
          <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{C.lede}</p>
          <ul className="mt-5 max-w-3xl divide-y divide-line border-y border-line">
            {rows.flatMap((r) => {
              const o = outlines[r.slug]
              // A story no longer published is not listed.
              if (!o) return []
              const of = r.of ?? o.parts.length
              const done = r.done.filter((id) => o.parts.some((p) => p.id === id))
              const finished = storyFinished({ ...r, of })
              const part = o.parts.find((p) => p.id === r.part)?.label ?? o.parts[0]?.label ?? ''
              const href = hubUrl(`stories/${r.slug}/${finished ? '' : `#${r.part}`}`)
              return [
                <li key={r.slug} className="py-4">
                  <p className="text-[16.5px] font-semibold text-ink">
                    <a className="underline decoration-line underline-offset-4 hover:decoration-ink" href={href}>
                      {o.title}
                    </a>
                  </p>
                  <p className="mt-1 text-[15px] text-ink-2">
                    {finished ? C.finished(dayOf(r.at)) : C.stopped(part, dayOf(r.at))} {C.parts(Math.min(done.length, of), of)}.{' '}
                    <a className={link} href={href}>
                      {finished ? C.again : C.goOn}
                    </a>
                  </p>
                  <PartBar parts={o.parts} done={done} at={r.part} />
                </li>,
              ]
            })}
          </ul>
        </>
      )}
    </section>
  )
}
