import { OutcomeLine } from '../outcome'
import { Panel } from '@stackassay/lab-kit'
import { RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { httpHost, readStation, setApiBase, type HostDocument } from '../host'
import { Act } from '../shell'
import { folderName, StationFrame } from '../frame'
import { MonthSpend } from '../spend'
import type { Help } from '../state'
import { Station, type StationSpec } from '../station'
import type { Own } from './ask-parts'
import type { Sample } from './sample'
import { makeSpec, type StageId } from './spec'
import { fromLive, type MigrationState } from './state'

/**
 * The Model migration station on the buyer's own machine, served by `swap station`. It draws what the Stack's own
 * command prints about this repo (`swap station --state --json`, `swap help --json`), runs every command here as the
 * terminal would and saves settings to the same file. It talks only to the address it was served from.
 *
 * The six stages are the ones the site plays on the lab's recording, drawn here on this repo's own files, and the
 * station opens on the stage the next step belongs to. Ask answers prepared questions from this repo's files, and a
 * typed one through `swap ask` on the buyer's own model key. Nothing is replayed here: a run is the real one.
 */
export const LIVE_SPEC: StationSpec<StageId, Sample, Own> = makeSpec()

/** The repo's state as the host hands it, read again when a command ends or a setting is saved. */
function useLive() {
  const [doc, setDoc] = useState<HostDocument<MigrationState> | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  // The candidate drawn in full: the Stack's own choice (the first named) until the reader picks another.
  const [candidate, setCandidate] = useState<string>()
  const load = useCallback(() => {
    readStation<MigrationState>(candidate ? `?candidate=${encodeURIComponent(candidate)}` : '').then(
      (d) => {
        setDoc(d)
        setProblem(null)
      },
      (e: Error) => setProblem(e.message),
    )
  }, [candidate])
  useEffect(load, [load])
  // One host for the page's life: its runs are the ones on file when the page loaded.
  const first = useMemo(() => doc, [Boolean(doc)])
  const host = useMemo(() => (first ? httpHost(first, load) : undefined), [first, load])
  // Asked for one candidate, an older Stack names only that one; the others are kept from the read of all of
  // them, so the reader can go back. The state now names every candidate the config does, whichever is drawn.
  const [every, setEvery] = useState<Sample['alternatives']>([])
  const live = useMemo<Sample | null>(() => {
    if (!doc) return null
    const now = fromLive(doc.state, doc.help as Help)
    const drawn = now.alternatives.find((a) => a.named)?.to
    const kept = every.filter((a) => !now.alternatives.some((b) => b.to === a.to)).map((a) => ({ ...a, named: false }))
    return { ...now, alternatives: drawn ? [...now.alternatives, ...kept] : now.alternatives, draw: setCandidate }
  }, [doc, every])
  useEffect(() => {
    if (doc && !candidate) setEvery(fromLive(doc.state, doc.help as Help).alternatives)
  }, [doc, candidate])
  return { doc, problem, load, host, live }
}

/** The page `swap station` serves: the state read from the host, read again when a command ends or a setting is saved. */
export function LiveStation() {
  const { doc, problem, load, host, live } = useLive()
  const models = live ? LIVE_SPEC.commands?.models?.(live) : undefined
  return (
    <StationFrame
      name={LIVE_SPEC.name}
      stack={doc?.stack}
      repo={doc?.repo}
      repoShown={doc?.repoShown}
      readAt={doc?.state.at}
      onRead={load}
      spend={models && <MonthSpend models={models} />}
      problem={problem}
      purpose={<OutcomeLine outcome={live?.outcome} />}
      site="https://stackassay.com/stacks/model-migration/"
    >
      {live && host ? <Station spec={LIVE_SPEC} state={live} host={host} settings={doc?.settings} repoName={doc ? folderName(doc.repo) : undefined} lede={LIVE_SPEC.job} /> : !problem && <p className="text-[16px] text-ink-2">Reading this repo.</p>}
    </StationFrame>
  )
}

/**
 * The same live station inside another product's page (Assay Platform), which has its own header, footer and spend
 * line: the station's screens on one project's files, with a short line naming the project and when its files were
 * read. `apiBase` is where that product passes the station's calls on (`setApiBase`); the station's own host answers
 * them, so every command, setting and question does what it does in `swap station`.
 */
export function EmbeddedLiveStation({ apiBase }: { apiBase: string }) {
  // Set before the first read, which the hook starts in an effect.
  useMemo(() => setApiBase(apiBase), [apiBase])
  const { doc, problem, load, host, live } = useLive()
  return (
    <div className="space-y-6" data-live-station>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <p className="text-[15.5px] text-ink-2">
          {doc && (
            <>
              Working in <span className="font-medium text-ink" title={doc.repoShown ?? doc.repo}>{folderName(doc.repo)}</span>.
            </>
          )}
        </p>
        <div className="ml-auto flex items-center gap-3">
          {doc && <span className="text-[14px] text-ink-3">Files read at {new Date(doc.state.at).toLocaleTimeString()}</span>}
          <Act icon={RotateCcw} onClick={load}>
            Read again
          </Act>
        </div>
      </div>
      {problem && (
        <Panel className="px-5 py-4">
          <p className="text-[16px] text-warn" role="alert">
            The station could not read this project. {problem}
          </p>
        </Panel>
      )}
      {live && host ? <Station spec={LIVE_SPEC} state={live} host={host} settings={doc?.settings} repoName={doc ? folderName(doc.repo) : undefined} lede={LIVE_SPEC.job} /> : !problem && <p className="text-[16px] text-ink-2">Reading this project.</p>}
    </div>
  )
}
