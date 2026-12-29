import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Cite, Panel, Pill, SectionHeader, Segmented, live, replay, type StreamHandle } from '@stackassay/lab-kit'

export function IntraTurn({ liveOk }: { liveOk: boolean }) {
  return (
    <section id="intra-turn" className="scroll-mt-32">
      <SectionHeader kicker="Experiment 3, Interaction model" title="Beyond taking turns: intra-turn interaction">
        “Chat is still a walkie-talkie.” Bruce Liu’s{' '}
        <Cite href="https://escholarship.org/content/qt28d8b7wd/qt28d8b7wd.pdf?v=lg">dissertation</Cite> argues that
        turn-taking is an unexamined design constraint, and his{' '}
        <Cite href="https://demos.liubruce.me/intra-turn/">intra-turn demo</Cite> shows two ways out. Generative UI is
        what makes them buildable: the model’s output is structured and streamable, so the user can act on it{' '}
        <em>during</em> the turn instead of after it.
      </SectionHeader>
      <TurnTimelines />
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Feedforward liveOk={liveOk} />
        <LeavingBlanks liveOk={liveOk} />
      </div>
    </section>
  )
}

/* ---------- Timelines: who acts when ---------- */

const TIMELINES = [
  {
    name: 'Today',
    sub: 'Guesses after you send',
    you: [
      { at: 0, len: 26, say: 'typing' },
      { at: 56, len: 16, say: '“no, I meant…”' },
    ],
    ai: [
      { at: 28, len: 26, say: 'a wrong guess' },
      { at: 74, len: 24, say: 'again' },
    ],
  },
  {
    name: 'Feedforward',
    sub: 'Shows its plan as you type',
    you: [{ at: 0, len: 40, say: 'typing' }],
    ai: [
      { at: 6, len: 34, say: 'plan updates live', faint: true },
      { at: 42, len: 26, say: 'right the first time' },
    ],
  },
  {
    name: 'Leaving Blanks',
    sub: 'Leaves blanks for you',
    you: [
      { at: 0, len: 22, say: 'typing' },
      { at: 46, len: 12, say: 'fills' },
    ],
    ai: [
      { at: 24, len: 20, say: 'leaves blanks' },
      { at: 46, len: 34, say: 'goes on' },
    ],
  },
]

function TurnTimelines() {
  return (
    <Panel className="p-4">
      <div className="space-y-4">
        {TIMELINES.map((t) => (
          <div key={t.name} className="grid items-center gap-x-4 gap-y-1 md:grid-cols-[170px_1fr]">
            <div>
              <div className="text-sm font-semibold text-ink">{t.name}</div>
              <div className="text-xs text-ink-3">{t.sub}</div>
            </div>
            <div className="space-y-1" role="img" aria-label={`${t.name}: You: ${t.you.map((s) => s.say).join(', ')}. AI: ${t.ai.map((s) => s.say).join(', ')}`}>
              {(['you', 'ai'] as const).map((who) => (
                <div key={who} className="relative h-6 rounded-full bg-surface-2">
                  {t[who].map((s) => (
                    <div
                      key={s.say}
                      className={`absolute inset-y-0 flex items-center truncate rounded-full px-2.5 text-[13px] font-medium ${
                        'faint' in s && s.faint
                          ? `border border-dashed ${who === 'you' ? 'border-you bg-you/10 text-you' : 'border-ai bg-ai/10 text-ai'}`
                          : `text-white ${who === 'you' ? 'bg-you' : 'bg-ai'}`
                      }`}
                      style={{ left: `${s.at}%`, width: `${s.len}%` }}
                    >
                      {s.say}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex gap-4 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-you" />You</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-ai" />AI</span>
        <span>Time →</span>
      </div>
    </Panel>
  )
}

/* ---------- Feedforward ---------- */

interface PlanItem {
  label: string
  value: string
  known: boolean
}

/** A deterministic stand-in for the model's "plan so far" — runs on every keystroke. */
function simulatePlan(q: string): PlanItem[] {
  const s = q.toLowerCase()
  const place = q.match(/\b(?:in|to|around)\s+([A-Z][\p{L}]+(?:\s[A-Z][\p{L}]+)?)/u)?.[1]
  const dur = s.match(/\b(\d+|a|one|two|three|four|five)\s*(day|night|week|weekend)s?\b/)
  const words: Record<string, string> = { a: '1', one: '1', two: '2', three: '3', four: '4', five: '5' }
  const durText = dur ? `${words[dur[1]] ?? dur[1]} ${dur[2]}${(words[dur[1]] ?? dur[1]) === '1' ? '' : 's'}` : null
  const party = /\bkids?|children|family\b/.test(s)
    ? 'Family with kids'
    : /\b(partner|wife|husband|girlfriend|boyfriend|honeymoon)\b/.test(s)
      ? 'Couple'
      : /\b(solo|alone|myself)\b/.test(s)
        ? 'Solo'
        : null
  const interests = ['food', 'temples', 'hiking', 'museums', 'beach', 'nightlife', 'shopping', 'art', 'parks'].filter((k) => s.includes(k))
  const budget = /\b(cheap|budget|affordable)\b/.test(s) ? 'Budget' : /\b(luxury|splurge|fancy)\b/.test(s) ? 'Luxury' : null
  return [
    { label: 'Destination', value: place ?? 'Not sure yet', known: !!place },
    { label: 'Length', value: durText ?? '3 days', known: !!durText },
    { label: 'Who', value: party ?? 'Solo traveller', known: !!party },
    { label: 'Pace', value: party === 'Family with kids' ? 'Slow: naps, short hops' : 'Moderate', known: !!party },
    { label: 'Focus', value: interests.length ? interests.join(', ') : 'Top sights', known: interests.length > 0 },
    { label: 'Budget', value: budget ?? 'Mid-range', known: !!budget },
  ]
}

const FF_SYSTEM = `The user is still typing a request. Show your plan so far BEFORE they send, so they can correct you.
Output 4-6 lines, each "Label: value". Prefix a line with "? " when the value is your assumption rather than something the user said.
No prose, no markdown.`

const FF_EXAMPLES = ['Plan a week in Kyoto with my kids, we love food and temples', 'Weekend in Lisbon with my partner, budget, museums and nightlife']

function Feedforward({ liveOk }: { liveOk: boolean }) {
  const [q, setQ] = useState('')
  const [mode, setMode] = useState<'sim' | 'live'>('sim')
  const [livePlan, setLivePlan] = useState<PlanItem[] | null>(null)
  const [sent, setSent] = useState<string | null>(null)
  const typer = useRef<number | null>(null)
  const handle = useRef<StreamHandle | null>(null)

  const simPlan = useMemo(() => simulatePlan(q), [q])

  // Live feedforward: debounce keystrokes, cancel the stale request, stream the new plan.
  useEffect(() => {
    if (mode !== 'live' || !q.trim()) return
    const t = setTimeout(() => {
      handle.current?.cancel()
      handle.current = live('feedforward', q, (acc) => setLivePlan(parseLines(acc)), () => {}, FF_SYSTEM)
    }, 700)
    return () => clearTimeout(t)
  }, [q, mode])

  const autotype = (text: string) => {
    if (typer.current) clearInterval(typer.current)
    setSent(null)
    let i = 0
    setQ('')
    typer.current = window.setInterval(() => {
      i++
      setQ(text.slice(0, i))
      if (i >= text.length && typer.current) clearInterval(typer.current)
    }, 45)
  }

  const plan = mode === 'live' ? (livePlan ?? []) : simPlan
  return (
    <Panel className="flex flex-col p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink">Feedforward</h3>
          <p className="text-xs text-ink-3">Shows its plan while you type, so you correct it before sending.</p>
        </div>
        <Segmented<'sim' | 'live'>
          label="Planner"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'sim', label: 'Simulated' },
            { value: 'live', label: 'Live', disabled: !liveOk, title: liveOk ? 'Claude, debounced per keystroke' : 'Start the bridge' },
          ]}
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {FF_EXAMPLES.map((e) => (
          <button key={e} onClick={() => autotype(e)} className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-2 hover:bg-surface-2">
            {e.slice(0, 34)}…
          </button>
        ))}
      </div>
      <textarea
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setSent(null)
        }}
        placeholder="Start typing a trip request…"
        rows={2}
        className="mt-3 w-full resize-none rounded-md border border-line bg-bg p-3 text-sm text-ink outline-none focus:border-you"
      />
      <div className="mt-3 flex-1 rounded-md border border-dashed border-ai/50 bg-ai/5 p-3">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-ai">
          <span className={q && !sent ? 'caret' : ''}>Plan so far</span>
          <span className="text-ink-3">· solid = you said it, dashed = AI assumption, click to fix</span>
        </div>
        {q.trim() === '' ? (
          <p className="text-sm text-ink-3">The plan appears as soon as you start typing.</p>
        ) : (
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {plan.map((p) => (
              <li
                key={p.label}
                className={`enter rounded px-2.5 py-1.5 text-sm ${p.known ? 'border border-line bg-surface' : 'border border-dashed border-ink-3/50'}`}
              >
                <div className="text-[13px] text-ink-3">{p.label}</div>
                <button
                  className={`text-left ${p.known ? 'text-ink' : 'text-ink-3 italic hover:text-you'}`}
                  onClick={() => !p.known && setQ((v) => `${v.trimEnd()}${v.trim() ? ', ' : ''}${p.label.toLowerCase()}: `)}
                  disabled={p.known}
                >
                  {p.value}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button onClick={() => setSent(q)} disabled={!q.trim()}>Send</Button>
        {sent && (
          <span className="enter text-sm text-ai">
            ✓ Sent with {plan.filter((p) => p.known).length}/{plan.length} details confirmed, nothing to “no, I meant…”
          </span>
        )}
      </div>
    </Panel>
  )
}

function parseLines(text: string): PlanItem[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.includes(':'))
    .slice(0, 6)
    .map((l) => {
      const known = !l.startsWith('?')
      const [label, ...rest] = l.replace(/^\?\s*/, '').split(':')
      return { label: label.trim(), value: rest.join(':').trim() || '…', known }
    })
}

/* ---------- Leaving Blanks ---------- */

/**
 * Syntax the model writes: [[name|hint]] = a blank for the user, <<qty:perPerson:unit>> = a
 * quantity that scales with the `guests` blank, **x** = something the AI filled confidently.
 */
const BLANKS_SAMPLE = `Dinner for [[guests|how many]] people, on the table by **7:30**.

Menu: miso-glazed salmon, sesame greens, and rice. Any dietary needs? [[diet|e.g. no fish]]

Shopping list
- Salmon fillets: <<qty:180:g>>
- Short-grain rice: <<qty:90:g>>
- Bok choy or spinach: <<qty:120:g>>
- White miso: <<qty:15:g>>

Timeline
- 6:40: rinse rice, start the cooker
- 6:55: whisk miso, mirin and soy; glaze the salmon
- 7:10: salmon under the grill, 8 to 10 minutes
- 7:20: wilt the greens with garlic and sesame
- 7:30: plate up and serve
`

const BLANKS_SYSTEM = `You help plan a meal. Do NOT ask clarifying questions and do NOT guess unknowns.
Instead, leave a blank for the user inline with the syntax [[name|short hint]] and keep going.
Always include a blank named "guests" for the number of people.
Write every ingredient quantity that should scale with headcount as <<qty:PER_PERSON_AMOUNT:UNIT>>, e.g. <<qty:180:g>>.
Mark details you filled confidently with **bold**. Plain text with simple "- " lists; no headings syntax.`

type Seg =
  | { kind: 'text'; text: string; bold?: boolean }
  | { kind: 'blank'; name: string; hint: string }
  | { kind: 'qty'; per: number; unit: string }

function parseBlanks(src: string): Seg[] {
  const out: Seg[] = []
  const re = /\[\[([a-z_]+)\|([^\]]*)\]\]|<<qty:([\d.]+):([a-zA-Z]+)>>|\*\*([^*]+)\*\*/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ kind: 'text', text: src.slice(last, m.index) })
    if (m[1]) out.push({ kind: 'blank', name: m[1], hint: m[2] })
    else if (m[3]) out.push({ kind: 'qty', per: Number(m[3]), unit: m[4] })
    else out.push({ kind: 'text', text: m[5], bold: true })
    last = re.lastIndex
  }
  // Hide a half-streamed marker at the tail instead of flashing raw syntax.
  const tail = src.slice(last).replace(/(\[\[|<<|\*\*)[^\]>*]*$/, '')
  if (tail) out.push({ kind: 'text', text: tail })
  return out
}

function LeavingBlanks({ liveOk }: { liveOk: boolean }) {
  const [text, setText] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [values, setValues] = useState<Record<string, string>>({})
  const [ask, setAsk] = useState('Plan tonight’s dinner: something Japanese-inspired, on the table by 7:30.')
  const handle = useRef<StreamHandle | null>(null)

  const start = (useLive: boolean) => {
    handle.current?.cancel()
    setValues({})
    setText('')
    setStreaming(true)
    const onChunk = (acc: string, done: boolean) => {
      setText(acc)
      if (done) setStreaming(false)
    }
    handle.current = useLive
      ? live('blanks', ask, onChunk, (e) => (setText(`[error] ${e}`), setStreaming(false)), BLANKS_SYSTEM)
      : replay(BLANKS_SAMPLE, 14, onChunk)
  }

  useEffect(() => {
    start(false)
    return () => handle.current?.cancel()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const segs = useMemo(() => parseBlanks(text), [text])
  const guests = Number(values.guests)
  const filled = Object.values(values).filter(Boolean).length
  const blanks = segs.filter((s) => s.kind === 'blank').length

  return (
    <Panel className="flex flex-col p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink">Leaving Blanks</h3>
          <p className="text-xs text-ink-3">Leaves a blank, not a guess, and goes on. Fill it any time, even mid-stream.</p>
        </div>
        <div className="flex gap-1.5">
          <Button variant="ghost" onClick={() => start(false)}>Replay</Button>
          <Button variant="ghost" onClick={() => start(true)} disabled={!liveOk} title={liveOk ? 'Generate with Claude' : 'Start the bridge'}>
            Live
          </Button>
        </div>
      </div>
      {liveOk && (
        <input
          value={ask}
          onChange={(e) => setAsk(e.target.value)}
          className="mt-3 w-full rounded border border-line bg-bg px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
        />
      )}
      <div className="mt-3 flex-1 rounded-md border border-line bg-bg p-4 text-sm leading-7 whitespace-pre-wrap text-ink-2">
        {segs.map((s, i) => {
          if (s.kind === 'text')
            return s.bold ? (
              <mark key={i} className="rounded bg-ai/15 px-1 font-semibold text-ink">{s.text}</mark>
            ) : (
              <Fragment key={i}>{s.text}</Fragment>
            )
          if (s.kind === 'blank')
            return (
              <input
                key={i}
                aria-label={s.hint}
                placeholder={s.hint}
                value={values[s.name] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [s.name]: e.target.value }))}
                inputMode={s.name === 'guests' ? 'numeric' : undefined}
                className={`mx-0.5 inline-block rounded-md border-b-2 bg-you/10 px-1.5 py-0 text-center text-sm text-ink outline-none placeholder:text-you/70 focus:bg-you/20 ${
                  values[s.name] ? 'border-you' : 'border-dashed border-you/60'
                }`}
                style={{ width: `${Math.max(s.hint.length, (values[s.name] ?? '').length, 4) + 2}ch` }}
              />
            )
          return guests > 0 ? (
            <span key={i} className="font-medium tabular-nums text-ink">
              {fmtQty(s.per * guests, s.unit)}
            </span>
          ) : (
            <span key={i} className="text-ink-3 italic" title="Waiting for the number of guests">
              {s.per} {s.unit} × ?
            </span>
          )
        })}
        {streaming && <span className="caret" />}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-3">
        <Pill tone={filled === blanks && blanks > 0 ? 'ai' : 'you'}>
          {filled}/{blanks} blanks filled
        </Pill>
        <span>
          Quantities recompute from your answer; nothing was guessed. In a live agent, filled blanks go back to the model
          as structured context for the next turn.
        </span>
      </div>
    </Panel>
  )
}

function fmtQty(n: number, unit: string) {
  if (unit === 'g' && n >= 1000) return `${(n / 1000).toFixed(2).replace(/\.?0+$/, '')} kg`
  return `${Math.round(n)} ${unit}`
}
