/**
 * Experiment 4 Live: a cascaded voice loop in the tab, timed stage by stage.
 * mic + energy VAD → end of turn (Smart Turn, or a plain silence timeout) → Web Speech transcript →
 * Haiku 5.5 through the model bridge → speechSynthesis. Speaking over the agent cancels its speech (barge-in).
 */
import { orTurn } from '@stackassay/lab-kit'
import { startMic, type Mic, type MicFrame } from './mic'
import { smartTurnWeb } from './smart-turn-web'
import { speak, startTranscriber, type Transcriber } from './speech'

export type Endpointing = 'smart-turn' | 'silence'

export interface LiveTurn {
  n: number
  endpointing: Endpointing
  /** All times are ms after the user's last voiced frame. */
  decidedAt: number
  decidedBy: 'smart-turn' | 'silence' | 'fallback'
  smartTurnChecks: { at: number; p: number; ms: number }[]
  transcript: string
  transcriptAt: number
  reply: string
  replyAt: number | null
  speechAt: number | null
  bargeIn: { after: number; stopMs: number } | null
  error: string | null
}

export const SILENCE_TIMEOUT_MS = 800
const GATE_MS = 200 // minimum silence before Smart Turn is asked
const FALLBACK_MS = 2000 // answer anyway after this much silence
const BARGE_MS = 250 // speech this long while the agent talks stops it

const SYSTEM =
  'You are a friendly voice assistant in a demo. Reply in one or two short spoken sentences, no lists or markdown. If the user seems cut off, say so briefly.'

export interface ConversationOptions {
  endpointing: () => Endpointing
  onDevice: boolean
  onFrame: (f: MicFrame, state: string) => void
  onTurn: (t: LiveTurn) => void
  onStatus: (s: string) => void
}

export class Conversation {
  private mic: Mic | null = null
  private stt: Transcriber | null = null
  private inSpeech = false
  private speechStart = 0
  private lastVoiced = 0
  private checking = false
  private lastCheckAt = 0
  private turn: Partial<LiveTurn> & { checks: LiveTurn['smartTurnChecks'] } = { checks: [] }
  private state: 'listening' | 'thinking' | 'speaking' = 'listening'
  private cancelSpeech: (() => void) | null = null
  private speakingSince = 0
  private voicedWhileSpeaking = 0
  private history: string[] = []
  private n = 0
  private frameOrigin = 0

  private opts: ConversationOptions

  constructor(opts: ConversationOptions) {
    this.opts = opts
  }

  async start() {
    this.frameOrigin = performance.now()
    this.stt = startTranscriber({ onDevice: this.opts.onDevice, onError: (m) => this.opts.onStatus(`speech recognition: ${m}`) })
    this.mic = await startMic((f) => this.frame(f))
    this.opts.onStatus('listening')
  }

  stop() {
    this.cancelSpeech?.()
    this.mic?.stop()
    this.stt?.stop()
    this.mic = null
    this.stt = null
  }

  private frame(f: MicFrame) {
    this.opts.onFrame(f, this.state)
    const now = this.nowMs() // one clock for frames, Smart Turn callbacks and turn timings
    if (this.state === 'speaking') {
      // Barge-in: sustained speech while the agent talks.
      this.voicedWhileSpeaking = f.speech ? this.voicedWhileSpeaking + 20 : Math.max(0, this.voicedWhileSpeaking - 20)
      if (this.voicedWhileSpeaking >= BARGE_MS && this.cancelSpeech) {
        const t0 = performance.now()
        this.cancelSpeech()
        this.cancelSpeech = null
        const last = this.lastEmitted
        if (last) last.bargeIn = { after: Math.round(performance.now() - this.speakingSince), stopMs: Math.round(performance.now() - t0) }
        if (last) this.opts.onTurn({ ...last })
        this.state = 'listening'
        this.stt?.reset()
        this.inSpeech = true
        this.speechStart = now - BARGE_MS
        this.lastVoiced = now
      }
      return
    }
    if (this.state !== 'listening') return
    if (f.speech) {
      if (!this.inSpeech) {
        this.inSpeech = true
        this.speechStart = now
        this.turn = { checks: [] }
      }
      this.lastVoiced = now
      return
    }
    if (!this.inSpeech || now - this.speechStart < 300) return
    const silent = now - this.lastVoiced
    const mode = this.opts.endpointing()
    if (mode === 'silence') {
      if (silent >= SILENCE_TIMEOUT_MS) void this.endTurn('silence', silent)
      return
    }
    if (silent >= FALLBACK_MS) return void this.endTurn('fallback', silent)
    if (silent >= GATE_MS && !this.checking && now - this.lastCheckAt > 250) {
      this.checking = true
      this.lastCheckAt = now
      const audio = this.mic!.recent(8)
      void smartTurnWeb(audio).then(({ p, ms }) => {
        this.checking = false
        const at = Math.round(this.nowMs() - this.lastVoiced)
        this.turn.checks.push({ at, p: Math.round(p * 1000) / 1000, ms: Math.round(ms) })
        if (this.state === 'listening' && this.inSpeech && p > 0.5) void this.endTurn('smart-turn', at)
      })
    }
  }

  private nowMs() {
    return performance.now() - this.frameOrigin
  }

  private lastEmitted: LiveTurn | null = null

  private async endTurn(by: LiveTurn['decidedBy'], decidedAt: number) {
    if (this.state !== 'listening') return
    this.state = 'thinking'
    this.inSpeech = false
    const voicedAt = this.lastVoiced + this.frameOrigin // performance.now() of the last voiced frame
    const rel = () => Math.round(performance.now() - voicedAt)
    const t: LiveTurn = {
      n: ++this.n,
      endpointing: this.opts.endpointing(),
      decidedAt: Math.round(decidedAt),
      decidedBy: by,
      smartTurnChecks: this.turn.checks,
      transcript: '',
      transcriptAt: 0,
      reply: '',
      replyAt: null,
      speechAt: null,
      bargeIn: null,
      error: null,
    }
    // Recognition may lag the audio; give it up to 600 ms to settle.
    const until = performance.now() + 600
    while (performance.now() < until && performance.now() - (this.stt?.changedAt() ?? 0) < 250) await new Promise((r) => setTimeout(r, 50))
    t.transcript = this.stt?.text() ?? ''
    t.transcriptAt = rel()
    this.stt?.reset()
    this.opts.onStatus('thinking')
    try {
      const r = await orTurn({ model: 'anthropic/claude-haiku-5.5', effort: 'none', system: SYSTEM, prompt: [...this.history.slice(-6), `User: ${t.transcript || '(inaudible)'}`, 'Assistant:'].join('\n') })
      t.reply = r.text.trim()
      t.replyAt = rel()
      this.history.push(`User: ${t.transcript}`, `Assistant: ${t.reply}`)
    } catch (e) {
      t.error = (e as Error).message
      this.state = 'listening'
      this.opts.onTurn(t)
      this.opts.onStatus('listening')
      return
    }
    this.state = 'speaking'
    this.voicedWhileSpeaking = 0
    this.opts.onStatus('speaking')
    const s = speak(t.reply, () => {
      if (this.state === 'speaking') {
        this.state = 'listening'
        this.opts.onStatus('listening')
      }
      this.stt?.reset()
    })
    this.cancelSpeech = s.cancel
    this.lastEmitted = t
    const started = await s.started
    this.speakingSince = started ?? performance.now()
    t.speechAt = started === null ? null : Math.round(started - voicedAt)
    this.opts.onTurn({ ...t })
  }
}
