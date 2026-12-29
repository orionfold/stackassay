import { Panel } from '@stackassay/lab-kit'
import { History } from 'lucide-react'
import { Part } from './shell'
import { FROM_SAYS, type StackEvent } from './state'

/**
 * What has been done: the commands that did work on this repo, newest first, read from the Stack's events file. The
 * station keeps no history of its own, so a command run in a terminal, in CI or by a coding agent is in the same list
 * as one started here. `spent` is the ledger's total, which holds Ask's questions too.
 */

const when = (at: string) => {
  const d = new Date(at)
  return Number.isNaN(d.getTime()) ? at : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function Done({ events, exit, spent, recorded }: { events: StackEvent[]; exit: Record<string, string>; spent: { usd: number; tracks: { track: string; usd: number }[] }; /** The page is a recording: the list is the reader's own on their machine. */ recorded: boolean }) {
  return (
    <Part title="What has been done" icon={History} aside={spent.usd > 0 ? <span className="text-[14px] text-ink-2">${spent.usd.toFixed(4)} spent in all</span> : undefined}>
      <Panel className="px-5 py-4">
        {events.length === 0 ? (
          <p className="text-[15.5px] text-ink-2">
            {recorded
              ? 'This page is a recording, so there is no history here. On your own machine this lists every command that did work on the repo, with how it ended and whether it was run from the terminal, CI, Claude Code, Codex or the station.'
              : 'Nothing yet. A command that does work on this repo is listed here with how it ended and where it was run from, whether that is the terminal, CI, Claude Code, Codex or this station.'}
          </p>
        ) : (
          <ol className="divide-y divide-line">
            {events.map((e, i) => (
              <li key={`${e.at}-${i}`} className="grid gap-x-6 gap-y-0.5 py-2.5 first:pt-0 last:pb-0 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                <div>
                  <p className="font-mono text-[14px] break-words text-ink">{e.line}</p>
                  <p className="text-[13.5px] text-ink-3">
                    {when(e.at)}, from {FROM_SAYS[e.from] ?? e.from}
                    {e.usd ? `, $${e.usd.toFixed(4)}` : ''}
                  </p>
                </div>
                <p className="text-[15px] leading-snug text-ink">
                  <strong className={`font-semibold ${e.exit === 0 ? 'text-ai' : 'text-warn'}`}>{e.exit === 0 ? 'Yes.' : e.exit === 1 ? 'No.' : 'Could not run.'}</strong> {e.summary.replace(/^Could not run: /, '')}
                  <span className="sr-only"> Exit {e.exit}: {exit[String(e.exit)] ?? ''}.</span>
                </p>
              </li>
            ))}
          </ol>
        )}
        {spent.tracks.length > 0 && (
          <p className="mt-3 border-t border-line pt-3 text-[14.5px] text-ink-2">
            The spend ledger, by command. {spent.tracks.map((t) => `${t.track} $${t.usd.toFixed(4)}`).join(', ')}.
          </p>
        )}
      </Panel>
    </Part>
  )
}
