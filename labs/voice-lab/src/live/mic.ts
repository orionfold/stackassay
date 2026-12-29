/**
 * Microphone capture at 16 kHz with a simple energy voice-activity detector.
 * Audio stays in this tab: frames go into an 8-second ring buffer that Smart Turn reads.
 */
const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) this.port.postMessage(ch.slice(0))
    return true
  }
}
registerProcessor('tap', Tap)
`

export interface MicFrame {
  /** ms since the mic started */
  t: number
  rms: number
  speech: boolean
}

export interface Mic {
  stop: () => void
  /** The most recent `seconds` of audio, oldest first. */
  recent: (seconds: number) => Float32Array
  sampleRate: number
}

export async function startMic(onFrame: (f: MicFrame) => void): Promise<Mic> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
  const ctx = new AudioContext({ sampleRate: 16000 })
  const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))
  await ctx.audioWorklet.addModule(url)
  URL.revokeObjectURL(url)
  const src = ctx.createMediaStreamSource(stream)
  const tap = new AudioWorkletNode(ctx, 'tap')
  src.connect(tap)

  const N = ctx.sampleRate * 8
  const ring = new Float32Array(N)
  let write = 0
  let filled = 0
  const t0 = performance.now()
  // Adaptive noise floor: speech is energy well above the quietest recent level.
  let floor = 0.003
  let pending: Float32Array[] = []
  let pendingLen = 0
  const FRAME = Math.round(ctx.sampleRate * 0.02)

  tap.port.onmessage = (e: MessageEvent<Float32Array>) => {
    const chunk = e.data
    for (let i = 0; i < chunk.length; i++) {
      ring[write] = chunk[i]
      write = (write + 1) % N
    }
    filled = Math.min(N, filled + chunk.length)
    pending.push(chunk)
    pendingLen += chunk.length
    if (pendingLen < FRAME) return
    let sum = 0
    for (const c of pending) for (let i = 0; i < c.length; i++) sum += c[i] * c[i]
    const rms = Math.sqrt(sum / pendingLen)
    pending = []
    pendingLen = 0
    floor = rms < floor ? floor * 0.9 + rms * 0.1 : floor * 0.999 + rms * 0.001
    onFrame({ t: performance.now() - t0, rms, speech: rms > Math.max(0.012, floor * 3.5) })
  }

  return {
    sampleRate: ctx.sampleRate,
    recent: (seconds) => {
      const n = Math.min(filled, Math.round(seconds * ctx.sampleRate))
      const out = new Float32Array(n)
      for (let i = 0; i < n; i++) out[i] = ring[(write - n + i + N) % N]
      return out
    },
    stop: () => {
      tap.port.onmessage = null
      src.disconnect()
      tap.disconnect()
      stream.getTracks().forEach((t) => t.stop())
      void ctx.close()
    },
  }
}
