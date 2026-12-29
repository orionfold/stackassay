/**
 * Pipecat Smart Turn v3.2 front end, matching the reference inference.py:
 * keep the last 8 s of 16 kHz mono audio (zero-pad at the start), normalise to zero mean and unit variance,
 * then Whisper's 80-bin log-mel spectrogram (chunk_length 8 → [1, 80, 800]). The model returns P(turn complete).
 * The ONNX runtime is passed in, so the same code runs in Node (onnxruntime-node) and the browser (onnxruntime-web).
 */
import { WhisperFeatureExtractor } from '@huggingface/transformers'

export const SAMPLE_RATE = 16000
export const WINDOW_S = 8
const N = SAMPLE_RATE * WINDOW_S

/** Last 8 s, zero-padded at the start, then zero-mean unit-variance (HF's zero_mean_unit_var_norm). */
export function prepareAudio(audio: Float32Array): Float32Array {
  const out = new Float32Array(N)
  const src = audio.length > N ? audio.subarray(audio.length - N) : audio
  out.set(src, N - src.length)
  let mean = 0
  for (let i = 0; i < N; i++) mean += out[i]
  mean /= N
  let v = 0
  for (let i = 0; i < N; i++) v += (out[i] - mean) ** 2
  const sd = Math.sqrt(v / N + 1e-7)
  for (let i = 0; i < N; i++) out[i] = (out[i] - mean) / sd
  return out
}

let extractor: WhisperFeatureExtractor | null = null
function fe() {
  extractor ??= new WhisperFeatureExtractor({
    feature_size: 80,
    sampling_rate: SAMPLE_RATE,
    hop_length: 160,
    n_fft: 400,
    chunk_length: WINDOW_S,
    n_samples: N,
    nb_max_frames: N / 160,
    padding_value: 0,
    return_attention_mask: false,
  })
  return extractor
}

/** [1, 80, 800] log-mel features as a flat Float32Array. */
export async function smartTurnFeatures(audio: Float32Array): Promise<Float32Array> {
  const { input_features } = await fe()._call(prepareAudio(audio))
  return input_features.data as Float32Array
}

/** Minimal shape of an onnxruntime InferenceSession and Tensor constructor (node or web). */
export interface OrtLike {
  Tensor: new (type: 'float32', data: Float32Array, dims: number[]) => unknown
}
export interface SessionLike {
  run(feeds: Record<string, unknown>): Promise<Record<string, { data: ArrayLike<number> }>>
}

/** P(turn complete) for one clip. */
export async function smartTurn(ort: OrtLike, session: SessionLike, audio: Float32Array): Promise<number> {
  const features = await smartTurnFeatures(audio)
  const out = await session.run({ input_features: new ort.Tensor('float32', features, [1, 80, N / 160]) })
  return Number(Object.values(out)[0].data[0])
}

/** 16-bit PCM WAV (mono, 16 kHz, 44-byte header) to floats in [-1, 1]. */
export function wavToFloat32(buf: Uint8Array): Float32Array {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  let off = 12
  while (off + 8 <= buf.length) {
    const id = String.fromCharCode(buf[off], buf[off + 1], buf[off + 2], buf[off + 3])
    const size = view.getUint32(off + 4, true)
    if (id === 'data') {
      const n = Math.floor(size / 2)
      const out = new Float32Array(n)
      for (let i = 0; i < n; i++) out[i] = view.getInt16(off + 8 + i * 2, true) / 32768
      return out
    }
    off += 8 + size + (size % 2)
  }
  throw new Error('no data chunk in WAV')
}
