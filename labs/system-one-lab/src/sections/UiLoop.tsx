import { Button, Cite, ExperimentSection, Panel, Stat } from '@stackassay/lab-kit'
import { systemOneModels } from '@stackassay/tracks'
import { useEffect, useMemo, useRef, useState } from 'react'
import { COLORS, ms } from '../lib/format'
import { useRuns } from '../lib/runs'
import { FAST, SLOW } from './FastSlow'

const exp = systemOneModels.experiments.find((e) => e.id === 'ui-loop')!

type Screen = 'calendar' | 'inbox' | 'payments' | 'files' | 'search'
const SCREENS: Record<Screen, { label: string; lines: string[] }> = {
  calendar: { label: 'Calendar', lines: ['Tue 9:00, Standup', 'Tue 14:00, 1:1 with Priya', 'Thu 11:00, Board prep'] },
  inbox: { label: 'Inbox', lines: ['Sam, Running late?', 'Landlord, Lease renewal', 'Acme, Weekly newsletter'] },
  payments: { label: 'Payments', lines: ['ConEd, $143.20 due today', 'Domain renewal, $18.99', 'Pro plan, $20/month'] },
  files: { label: 'Files', lines: ['Q3-deck.pdf', 'contract.pdf', 'resume.pdf'] },
  search: { label: 'Search', lines: ['Flights to Denver, Friday', 'Return policy: headphones', 'Plumbers near you'] },
}

/** Commands with the screen they should open. The decision is always right here: this experiment is about time. */
const COMMANDS: { text: string; screen: Screen }[] = [
  { text: 'what’s on tuesday', screen: 'calendar' },
  { text: 'did sam reply', screen: 'inbox' },
  { text: 'pay the power bill', screen: 'payments' },
  { text: 'open the board deck', screen: 'files' },
  { text: 'flights to denver', screen: 'search' },
  { text: 'move my 1:1', screen: 'calendar' },
  { text: 'anything from the landlord', screen: 'inbox' },
  { text: 'renew the domain', screen: 'payments' },
]

/** Pause between commands in a played session: a person reading the screen before the next command. */
const THINK_MS = 700

interface Profile {
  key: string
  title: string
  maker: string
  color: string
  sample: () => number
}

const pick = (xs: number[], fallback: number) => (xs.length ? xs[Math.floor(Math.random() * xs.length)] : fallback)

function band(t: number) {
  if (t <= 100) return { label: 'feels instant', tone: 'text-ai' }
  if (t <= 1000) return { label: 'keeps the flow', tone: 'text-ink-2' }
  return { label: 'noticeable wait', tone: 'text-warn' }
}

export function UiLoop() {
  const runs = useRuns()
  const haiku = runs.get(FAST).traces.map((t) => t.meta.apiMs).filter((v): v is number => v !== null)
  const opus = runs.get(SLOW).traces.map((t) => t.meta.apiMs).filter((v): v is number => v !== null)
  const profiles: Profile[] = useMemo(
    () => [
      { key: 'decision', title: 'Decision model', maker: '90–180 ms, simulated around Jev’s published 100–127 ms medians', color: COLORS.person, sample: () => 90 + Math.random() * 90 },
      { key: 'haiku', title: 'Haiku 5.5 via the bridge', maker: 'samples this lab’s recorded API times', color: COLORS.fast, sample: () => pick(haiku, 1900) },
      { key: 'opus', title: 'Opus 5.5 via the bridge', maker: 'samples this lab’s recorded API times', color: COLORS.slow, sample: () => pick(opus, 2100) },
    ],
    [haiku, opus],
  )

  const [cmd, setCmd] = useState<number | null>(null)
  const [shown, setShown] = useState<Record<string, { screen: Screen; ms: number } | null>>({})
  const [session, setSession] = useState<Record<string, number> | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const issue = (i: number) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setCmd(i)
    setShown({})
    for (const p of profiles) {
      const t = p.sample()
      timers.current.push(window.setTimeout(() => setShown((s) => ({ ...s, [p.key]: { screen: COMMANDS[i].screen, ms: t } })), t))
    }
  }

  // A simulated session: 8 commands, each waits for its decision, then the person reads for THINK_MS.
  const simulate = () => setSession(Object.fromEntries(profiles.map((p) => [p.key, COMMANDS.reduce((a) => a + p.sample() + THINK_MS, 0)])))

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          A command bar where each command is one typed decision: which screen to open. All three columns always decide correctly; only the wait differs. The bands come from the classic response-time limits (<Cite href="https://www.nngroup.com/articles/response-times-3-important-limits/">Nielsen</Cite>): 0.1 s feels instant, 1 s keeps the flow of thought, and anything longer is a noticeable wait. Scripted only: through the CLI a live call can’t be faster than the recorded ones.
        </>
      }
    >
      <Panel className="p-4">
        <div className="flex flex-wrap gap-2">
          {COMMANDS.map((c, i) => (
            <button key={c.text} onClick={() => issue(i)}
              className={`rounded-full border px-3 py-1 font-mono text-xs transition ${cmd === i ? 'border-ink bg-ink text-bg' : 'border-line bg-surface text-ink-2 hover:bg-surface-2'}`}>
              {c.text}
            </button>
          ))}
          <Button variant="ghost" onClick={simulate}>Simulate an 8-command session</Button>
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {profiles.map((p) => {
          const s = shown[p.key]
          const b = s ? band(s.ms) : null
          return (
            <Panel key={p.key} className="overflow-hidden">
              <div className="border-b border-line p-3">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-[2px]" style={{ background: p.color }} aria-hidden />
                  <h3 className="font-semibold text-ink">{p.title}</h3>
                </div>
                <div className="text-[13px] text-ink-3">{p.maker}</div>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-center">
                  <Stat label="This wait" value={s ? ms(s.ms) : cmd === null ? '–' : '…'} />
                  <Stat label="8-command session" value={session ? ms(session[p.key]) : '–'} />
                </dl>
              </div>
              <div className="min-h-44 p-3" aria-live="polite">
                {cmd === null ? (
                  <div className="text-sm text-ink-3">Pick a command.</div>
                ) : !s ? (
                  <div className="flex items-center gap-2 text-sm text-ink-3"><span className="caret">deciding</span></div>
                ) : (
                  <div className="enter">
                    <div className="flex items-baseline justify-between">
                      <div className="text-sm font-semibold text-ink">{SCREENS[s.screen].label}</div>
                      <div className={`text-xs ${b!.tone}`}>{b!.label}</div>
                    </div>
                    <ul className="mt-2 space-y-1">
                      {SCREENS[s.screen].lines.map((l) => <li key={l} className="rounded bg-surface-2 px-2 py-1 text-xs text-ink-2">{l}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </Panel>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-ink-3">
        A session total is 8 decisions plus {THINK_MS} ms of reading after each. The decision-model column is simulated from published medians, not measured here.
      </p>
    </ExperimentSection>
  )
}
