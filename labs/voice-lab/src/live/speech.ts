/**
 * Web Speech recognition and synthesis. Recognition asks for on-device processing (`processLocally`, Chrome 139+);
 * without it Chrome sends audio to a server, so that is only used when the person turns it on.
 */
type Rec = {
  continuous: boolean
  interimResults: boolean
  lang: string
  processLocally?: boolean
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecCtor = (new () => Rec) & {
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string>
  install?: (o: { langs: string[]; processLocally: boolean }) => Promise<boolean>
}

export function recognitionCtor(): RecCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** 'available' | 'downloadable' | 'downloading' | 'unavailable' | 'unsupported' */
export async function onDeviceStatus(lang = 'en-US'): Promise<string> {
  const C = recognitionCtor()
  if (!C) return 'unsupported'
  if (typeof C.available !== 'function') return 'unsupported'
  try {
    return await C.available({ langs: [lang], processLocally: true })
  } catch {
    return 'unsupported'
  }
}

/** Ask Chrome to download the on-device language pack (needs a click). Resolves true when installed. */
export async function installOnDevice(lang = 'en-US'): Promise<boolean> {
  const C = recognitionCtor()
  if (!C || typeof C.install !== 'function') return false
  try {
    return await C.install({ langs: [lang], processLocally: true })
  } catch {
    return false
  }
}

export interface Transcriber {
  /** Text heard since the last reset (finals plus the current interim). */
  text: () => string
  /** ms since performance.timeOrigin when text last changed */
  changedAt: () => number
  reset: () => void
  stop: () => void
}

export function startTranscriber(opts: { onDevice: boolean; onError: (msg: string) => void }): Transcriber {
  const C = recognitionCtor()
  if (!C) throw new Error('This browser has no SpeechRecognition')
  let finals = ''
  let interim = ''
  let changed = performance.now()
  let stopped = false
  let rec: Rec
  const start = () => {
    rec = new C()
    rec.continuous = true
    rec.interimResults = true
    rec.lang = 'en-US'
    if (opts.onDevice) rec.processLocally = true
    rec.onresult = (e) => {
      interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finals += `${r[0].transcript} `
        else interim += r[0].transcript
      }
      changed = performance.now()
    }
    rec.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') opts.onError(e.error)
    }
    rec.onend = () => {
      if (!stopped) start() // Chrome ends continuous sessions on its own; keep listening
    }
    rec.start()
  }
  start()
  return {
    text: () => `${finals}${interim}`.replace(/\s+/g, ' ').trim(),
    changedAt: () => changed,
    reset: () => {
      finals = ''
      interim = ''
    },
    stop: () => {
      stopped = true
      rec.abort()
    },
  }
}

/** Speak and resolve with the time speech actually started (performance.now()), or null if it never did. */
export function speak(text: string, onEnd: () => void): { started: Promise<number | null>; cancel: () => void } {
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1.05
  const started = new Promise<number | null>((res) => {
    u.onstart = () => res(performance.now())
    u.onerror = () => res(null)
  })
  u.onend = onEnd
  speechSynthesis.speak(u)
  return { started, cancel: () => speechSynthesis.cancel() }
}
