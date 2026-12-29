/**
 * Extract the English, human-recorded clips from one shard of Pipecat's Smart Turn v3.2 test set
 * (CC BY 4.0, https://huggingface.co/datasets/pipecat-ai/smart-turn-data-v3.2-test) into 16 kHz mono WAV files.
 *
 *   pnpm --filter voice-lab fetch:clips
 *
 * Audio stays in the gitignored .cache/ folder; only ids, labels and durations are committed (src/traces/clips.json).
 * Needs ffmpeg on PATH.
 */
import { spawnSync } from 'node:child_process'
import { createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet'
import type { Clip } from '../src/traces/types'

const SHARD = 'train-00000-of-00010.parquet'
const URL_ = `https://huggingface.co/datasets/pipecat-ai/smart-turn-data-v3.2-test/resolve/main/data/${SHARD}`
const CACHE = new URL('../.cache/', import.meta.url).pathname
const CLIPS = `${CACHE}clips/`
const local = `${CACHE}test-00000.parquet`

mkdirSync(CLIPS, { recursive: true })
if (!existsSync(local)) {
  console.log(`downloading ${SHARD} (~490 MB)…`)
  const r = await fetch(URL_)
  if (!r.ok || !r.body) throw new Error(`download failed: ${r.status}`)
  await pipeline(Readable.fromWeb(r.body as never), createWriteStream(local))
}

const file = await asyncBufferFromFile(local)
type Row = { id: string; language: string; endpoint_bool: boolean; synthetic: boolean; dataset: string }
const rows = (await parquetReadObjects({ file, columns: ['id', 'language', 'endpoint_bool', 'synthetic', 'dataset'] })) as Row[]
const picked = rows.map((r, i) => ({ ...r, i })).filter((r) => r.language === 'eng' && !r.synthetic)

const clips: Clip[] = []
for (const r of picked) {
  const wav = `${CLIPS}${r.id}.wav`
  if (!existsSync(wav)) {
    const [row] = (await parquetReadObjects({ file, columns: ['audio'], rowStart: r.i, rowEnd: r.i + 1, utf8: false })) as { audio: { bytes: Uint8Array } }[]
    const dec = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', 'pipe:0', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav], { input: row.audio.bytes })
    if (dec.status !== 0) throw new Error(`ffmpeg failed on ${r.id}: ${dec.stderr}`)
  }
  const durationS = Math.round(((statSync(wav).size - 44) / 32000) * 100) / 100
  clips.push({ id: r.id, complete: r.endpoint_bool, dataset: r.dataset, durationS })
}

clips.sort((a, b) => a.id.localeCompare(b.id))
writeFileSync(new URL('../src/traces/clips.json', import.meta.url), JSON.stringify({ source: URL_, licence: 'CC BY 4.0', clips }, null, 1) + '\n')
console.log(`${clips.length} clips: ${clips.filter((c) => c.complete).length} complete, ${clips.filter((c) => !c.complete).length} cut off mid-thought`)
