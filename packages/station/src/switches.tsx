import { Eye, FileSearch, Lock, MessageCircle, PenLine, Play, ShieldCheck, Sparkles } from 'lucide-react'
import { Choose, type Stop } from './shell'
import { ASK_MAY, ASK_MAY_LABEL, ASK_MAY_SAYS, MAY, MAY_LABEL, MAY_SAYS, type AskMay, type May, type StationSettings } from './state'

/**
 * The two switches in a station's header, on the buyer's machine: what the station may do (show only, propose, run
 * with my yes) and how far Ask goes (answer, fill in, run). The host holds both and enforces them, so a switch set to
 * show only is not a matter of which buttons are drawn. Ask never does more than the station: with the station at
 * show only, Ask answers and nothing else. The same in every Stack's station. Each is one dropdown that names where
 * it stands and opens on its stops, each with a line on what it allows.
 */

const MAY_ICON = { show: Eye, propose: FileSearch, run: Play } as const
const ASK_ICON = { answer: MessageCircle, fill: PenLine, run: Play } as const

export const MAY_STOPS: Stop<May>[] = MAY.map((value) => ({ value, label: MAY_LABEL[value], says: MAY_SAYS[value], icon: MAY_ICON[value] }))
export const ASK_STOPS: Stop<AskMay>[] = ASK_MAY.map((value) => ({ value, label: ASK_MAY_LABEL[value], says: ASK_MAY_SAYS[value], icon: ASK_ICON[value] }))

export const LOCKED_SAYS = 'This station was started to show only, so the switches are held here. Start it again without that flag to change them.'

export function Switches({ settings, onChange, problem }: { settings: StationSettings; onChange: (patch: { may?: May; ask?: { may: AskMay } }) => void; problem?: string | null }) {
  const s = settings
  return (
    <section aria-label="Controls" className="flex flex-wrap items-center gap-2 sm:justify-end" data-switches>
      {s.locked && (
        <p className="flex items-center gap-1.5 text-[14px] text-ink-2" title={LOCKED_SAYS}>
          <Lock aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          Started to show only
          <span className="sr-only">. {LOCKED_SAYS}</span>
        </p>
      )}
      <Choose label="This station may" icon={ShieldCheck} stops={MAY_STOPS} value={s.locked ? 'show' : s.may} shown={s.mayNow} disabled={s.locked} onChange={(may) => onChange({ may })} />
      <Choose label="Ask may" icon={Sparkles} stops={ASK_STOPS} value={s.ask.may} shown={s.askMayNow} disabled={s.locked || s.mayNow === 'show'} onChange={(may) => onChange({ ask: { may } })} />
      {(problem || s.problem) && (
        <p className="basis-full text-right text-[14.5px] text-warn" role="alert">
          {problem ?? `The station’s settings file does not read, so the defaults stand. ${s.problem}`}
        </p>
      )}
    </section>
  )
}
