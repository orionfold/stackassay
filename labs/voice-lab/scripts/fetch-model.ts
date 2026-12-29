/**
 * Download Pipecat's Smart Turn v3.2 CPU model (BSD-2, 8.7 MB) into public/models/ (gitignored) for Live mode,
 * and into .cache/ for the recorder. Verifies the SHA-256 recorded on 2026-11-17.
 *
 *   pnpm --filter voice-lab fetch:model
 */
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const URL_ = 'https://huggingface.co/pipecat-ai/smart-turn-v3/resolve/main/smart-turn-v3.2-cpu.onnx'
const SHA256 = '2bb026316b14a660486a75b1733cd3fbab8c2fd0314dc9af7be49f8cca967e4f'
const cache = new URL('../.cache/smart-turn-v3.2-cpu.onnx', import.meta.url).pathname
const pub = new URL('../public/models/smart-turn-v3.2-cpu.onnx', import.meta.url).pathname

mkdirSync(new URL('../.cache/', import.meta.url).pathname, { recursive: true })
mkdirSync(new URL('../public/models/', import.meta.url).pathname, { recursive: true })
if (!existsSync(cache)) {
  const r = await fetch(URL_)
  if (!r.ok) throw new Error(`download failed: ${r.status}`)
  writeFileSync(cache, Buffer.from(await r.arrayBuffer()))
}
const got = createHash('sha256').update(readFileSync(cache)).digest('hex')
if (got !== SHA256) throw new Error(`checksum mismatch: ${got}`)
copyFileSync(cache, pub)
console.log('Smart Turn v3.2 ready in .cache/ and public/models/')
