import { Button, ExperimentSection, Panel, Pill, Segmented } from '@stackassay/lab-kit'
import { fullDuplexVoice } from '@stackassay/tracks'
import { useEffect, useRef, useState } from 'react'
import { Conversation, SILENCE_TIMEOUT_MS, type Endpointing, type LiveTurn } from '../live/conversation'
import { loadSmartTurn, smartTurnWeb } from '../live/smart-turn-web'
import { installOnDevice, onDeviceStatus, recognitionCtor } from '../live/speech'
import { ms } from '../lib/format'
import { Budget } from './Budget'

const exp = fullDuplexVoice.experiments.find((e) => e.id === 'latency-budget')!

/** Stage colors: validated categorical slots (blue, aqua, olive) plus neutral for waiting. */
const STAGE = {
  wait: { label: 'Waiting for the end of the turn', color: '#8a867e' },
  stt: { label: 'Transcript settling', color: '#0b63b6' },
  think: { label: 'Model reply (Haiku 5.5)', color: '#0f9d8a' },
  tts: { label: 'Speech starting', color: '#6f7d1c' },
} as const

export function Latency() {
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          A cascaded voice turn spends time in four places: waiting to be sure the person has finished, getting the final transcript, the model’s reply, and starting speech. The budget below adds up the medians measured in Experiments 1 and 3. Live mode runs the whole loop in this tab, with your microphone, and times each stage of every turn.
        </>
      }
    >
      <Budget />
      <LivePanel />
    </ExperimentSection>
  )
}

function LivePanel() {
  const [endpointing, setEndpointing] = useState<Endpointing>('smart-turn')
  const epRef = useRef(endpointing)
  epRef.current = endpointing
  const [onDevice, setOnDevice] = useState<string>('checking')
  const [allowCloud, setAllowCloud] = useState(false)
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('idle')
  const [level, setLevel] = useState({ rms: 0, speech: false })
  const [turns, setTurns] = useState<LiveTurn[]>([])
  const [selfTest, setSelfTest] = useState<string | null>(null)
  const conv = useRef<Conversation | null>(null)

  useEffect(() => {
    void onDeviceStatus().then(setOnDevice)
    return () => conv.current?.stop()
  }, [])

  const supported = typeof window !== 'undefined' && !!recognitionCtor() && 'speechSynthesis' in window
  const canRun = supported && (onDevice === 'available' || allowCloud)

  async function testModel() {
    setSelfTest('loading…')
    try {
      await loadSmartTurn()
      const tone = new Float32Array(16000 * 2).map((_, i) => Math.sin((2 * Math.PI * 220 * i) / 16000) * 0.2)
      const runs = []
      for (let i = 0; i < 3; i++) runs.push(await smartTurnWeb(tone))
      setSelfTest(`Smart Turn loaded; ${runs.map((r) => ms(r.ms)).join(', ')} per call in this tab`)
    } catch (e) {
      setSelfTest(`failed: ${(e as Error).message}`)
    }
  }

  async function toggle() {
    if (running) {
      conv.current?.stop()
      conv.current = null
      setRunning(false)
      setStatus('idle')
      return
    }
    const c = new Conversation({
      endpointing: () => epRef.current,
      onDevice: onDevice === 'available',
      onFrame: (f) => setLevel({ rms: f.rms, speech: f.speech }),
      onTurn: (t) => setTurns((prev) => [t, ...prev.filter((p) => p.n !== t.n)].slice(0, 12)),
      onStatus: setStatus,
    })
    conv.current = c
    try {
      await c.start()
      setRunning(true)
    } catch (e) {
      setStatus(`could not start: ${(e as Error).message}`)
    }
  }

  return (
    <Panel className="mt-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-ink">Live: talk to a cascade</h3>
        <Pill tone={running ? 'ai' : 'neutral'}>{status}</Pill>
      </div>
      <p className="mt-1 text-sm text-ink-3">
        Use headphones: the agent’s voice comes from your speakers, and without echo cancellation it can interrupt itself. Audio stays in this tab except the transcript, which goes to Haiku 5.5 through the local model bridge.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Segmented<Endpointing>
          label="End of turn"
          value={endpointing}
          onChange={setEndpointing}
          options={[
            { value: 'smart-turn', label: 'Smart Turn (in this tab)' },
            { value: 'silence', label: `Silence ${SILENCE_TIMEOUT_MS} ms` },
          ]}
        />
        <Button onClick={() => void toggle()} disabled={!canRun && !running}>
          {running ? 'Stop' : 'Start talking'}
        </Button>
        <Button variant="ghost" onClick={() => void testModel()}>
          Load Smart Turn
        </Button>
        <div className="flex items-center gap-2 text-xs text-ink-3" aria-label="Microphone level">
          <span className="h-2 w-24 overflow-hidden rounded bg-surface-2">
            <span className="block h-full" style={{ width: `${Math.min(100, level.rms * 900)}%`, background: level.speech ? '#0f9d8a' : '#8a867e' }} />
          </span>
          {level.speech ? 'speech' : 'quiet'}
        </div>
      </div>
      <div className="mt-2 text-xs text-ink-3">
        On-device speech recognition: <b className="text-ink-2">{onDevice}</b>
        {(onDevice === 'downloadable' || onDevice === 'downloading') && (
          <button
            className="ml-2 underline decoration-dotted"
            onClick={() => {
              setOnDevice('downloading')
              void installOnDevice().then(() => onDeviceStatus().then(setOnDevice))
            }}
          >
            Install Chrome’s on-device English model
          </button>
        )}
        {onDevice !== 'available' && supported && (
          <label className="ml-3 inline-flex items-center gap-1.5">
            <input type="checkbox" checked={allowCloud} onChange={(e) => setAllowCloud(e.target.checked)} />
            Use Chrome’s server recognition instead (sends audio to Google)
          </label>
        )}
        {!supported && <span className="ml-2 text-warn">This browser lacks Web Speech recognition or synthesis.</span>}
        {selfTest && <span className="ml-3">{selfTest}</span>}
      </div>

      <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink-2" aria-label="Legend">
        {Object.values(STAGE).map((s) => (
          <span key={s.label} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      {!turns.length ? (
        <p className="mt-3 text-sm text-ink-3">No turns yet. Start, say something, and pause.</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {turns.map((t) => (
            <TurnRow key={t.n} t={t} />
          ))}
        </ol>
      )}
    </Panel>
  )
}

function TurnRow({ t }: { t: LiveTurn }) {
  const end = Math.max(t.speechAt ?? t.replyAt ?? t.transcriptAt, 1)
  const scale = Math.max(end, 2500)
  const seg = (from: number, to: number | null, color: string, label: string) =>
    to === null || to <= from ? null : <span key={label} title={`${label}: ${ms(to - from)}`} className="absolute top-0 h-full rounded-[3px]" style={{ left: `${(from / scale) * 100}%`, width: `${((to - from) / scale) * 100}%`, background: color }} />
  return (
    <li className="rounded bg-surface-2 p-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-ink">“{t.transcript || '(nothing transcribed)'}”</span>
        <span className="font-mono text-[13px] text-ink-3">
          ended by {t.decidedBy === 'smart-turn' ? 'Smart Turn' : t.decidedBy === 'silence' ? 'silence timeout' : 'fallback timeout'}, first audio {ms(t.speechAt)}
        </span>
      </div>
      <div className="relative mt-2 h-3 w-full" role="img" aria-label={`Turn ${t.n} timeline`}>
        {seg(0, t.decidedAt, STAGE.wait.color, STAGE.wait.label)}
        {seg(t.decidedAt, t.transcriptAt, STAGE.stt.color, STAGE.stt.label)}
        {seg(t.transcriptAt, t.replyAt, STAGE.think.color, STAGE.think.label)}
        {seg(t.replyAt ?? 0, t.speechAt, STAGE.tts.color, STAGE.tts.label)}
      </div>
      <div className="mt-1 font-mono text-[13px] text-ink-3">
        wait {ms(t.decidedAt)}, transcript {ms(t.transcriptAt - t.decidedAt)}, reply {t.replyAt === null ? '–' : ms(t.replyAt - t.transcriptAt)}, speech start {t.speechAt === null || t.replyAt === null ? '–' : ms(t.speechAt - t.replyAt)}
        {t.smartTurnChecks.length > 0 && `, Smart Turn checks: ${t.smartTurnChecks.map((c) => `${c.p.toFixed(2)} @${c.at} ms (${c.ms} ms)`).join(', ')}`}
        {t.bargeIn && `, you interrupted after ${ms(t.bargeIn.after)}; speech stopped in ${ms(t.bargeIn.stopMs)}`}
        {t.error && <span className="text-warn">, {t.error}</span>}
      </div>
      {t.reply && <div className="mt-1 text-ink-2">Agent: {t.reply}</div>}
    </li>
  )
}
