/**
 * Smart Turn v3.2 in the browser: onnxruntime-web (WASM, one thread) plus the shared front end.
 * The model file is served from public/models/ (gitignored; `pnpm --filter voice-lab fetch:model` puts it there).
 */
import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { smartTurn } from '../turn/smart-turn'

let session: Promise<ort.InferenceSession> | null = null

export function loadSmartTurn(): Promise<ort.InferenceSession> {
  ort.env.wasm.numThreads = 1
  // transformers.js shares this runtime (vite.config.ts dedupes it) and, on import, points wasmPaths at a CDN.
  // Pin the WASM we bundle, so the lab works offline and fetches nothing from a third party.
  ort.env.wasm.wasmPaths = { wasm: wasmUrl }
  session ??= ort.InferenceSession.create(`${import.meta.env.BASE_URL}models/smart-turn-v3.2-cpu.onnx`, { executionProviders: ['wasm'] })
  return session
}

/** P(turn complete) and the time it took, including the log-mel front end. */
export async function smartTurnWeb(audio: Float32Array): Promise<{ p: number; ms: number }> {
  const s = await loadSmartTurn()
  const t = performance.now()
  const p = await smartTurn(ort as never, s as never, audio)
  return { p, ms: performance.now() - t }
}
