import { READER_BUILDS, setBuilds, track as fire, useReaderRead, type ReaderBuilds } from '@stackassay/lab-kit'
import { Code2, Handshake, Hourglass, type LucideIcon } from 'lucide-react'
import { PRESS } from './IdeaRead'
import { hubUrl } from './links'

/**
 * What you build with (2026-12-07, decision 8 of the reader's file): the builder's twin of "Is this you?". Three
 * presses where a page says a Stack is a command-line tool, on a brief and on a Stack page. It is a fact in the
 * reader's file like the others, shown on the account with where it was said, and it decides what a brief offers
 * first: the Stack, or the help form.
 */
export const BUILDS_COPY = {
  ask: 'What do you build with?',
  choice: { self: 'I build with Claude Code or Codex', with: 'I work with someone who does', notyet: 'Not yet' } satisfies Record<ReaderBuilds, string>,
  /** What the press changes, said under the presses once a reader has answered. */
  edge: {
    self: 'Then a Stack runs from your own Claude Code or Codex, on your own model keys.',
    with: 'Then a Stack runs on their machine, on your model keys. Send them this page.',
    notyet: 'The help form now comes first on this brief.',
  } satisfies Record<ReaderBuilds, string>,
  /** On a Stack page, where there is no help form. */
  stackNotYet: 'Then help comes first. The help form on any idea brief asks for someone who builds to work with you.',
  /** On a brief, for a reader who does not build yet: the help form comes first. */
  briefNotYet: 'Help building it comes first, since you said you do not build with Claude Code or Codex yet.',
}
const C = BUILDS_COPY
const ICON: Record<ReaderBuilds, LucideIcon> = { self: Code2, with: Handshake, notyet: Hourglass }

/** The three presses, said on `on` (`idea:<slug>` or `stack:<id>`). */
export function BuildsWith({ on, from, className = '' }: { on: string; /** Where it was pressed, for the count. */ from: string; className?: string }) {
  const { read, change } = useReaderRead()
  const now = read.me.builds
  return (
    <div className={className}>
      <p className="text-[15px] font-medium text-ink">{C.ask}</p>
      <div role="group" aria-label={C.ask} className="mt-2 flex flex-wrap gap-2">
        {READER_BUILDS.map((b) => {
          const Icon = ICON[b]
          return (
            <button
              key={b}
              type="button"
              aria-pressed={now === b}
              className={PRESS}
              onClick={() => {
                change((r) => setBuilds(r, b, on))
                fire('idea_read', { action: now === b ? 'builds_off' : `builds_${b}`, idea: on, from })
              }}
            >
              <Icon aria-hidden="true" size={14} strokeWidth={1.75} />
              {C.choice[b]}
            </button>
          )
        })}
      </div>
      {now && (
        <p role="status" className="mt-2 text-[14.5px] text-ink-2">
          {now === 'notyet' && on.startsWith('stack:') ? (
            <>
              {C.stackNotYet}{' '}
              <a href={hubUrl('ideas/')} className="text-accent underline underline-offset-2">
                Browse the ideas
              </a>
            </>
          ) : (
            C.edge[now]
          )}
        </p>
      )}
    </div>
  )
}
