import { structureProblems, renderScene, REFERENCE_SCENE } from '@stackassay/scenes'
import { closeBrowser, probe } from './probe'
console.log('structure', structureProblems(REFERENCE_SCENE))
const p = await probe(renderScene(REFERENCE_SCENE))
console.log(JSON.stringify({ ...p, transcript: p.transcript.map((t) => t.slice(0, 120)) }, null, 1))
const dead = `<!doctype html><html lang="en"><head><title>x</title></head><body><h1>Queue</h1><button>Next</button><button onclick="document.querySelector('h1').textContent='Changed'">Go</button><canvas id=c width=50 height=50></canvas><script>let i=0;setInterval(()=>{const g=c.getContext('2d');g.fillRect(i++%50,0,2,2)},50)</script></body></html>`
const q = await probe(dead)
console.log(JSON.stringify({ states: q.states, hasNext: q.hasNext, controls: q.controls, animates: q.animates, axe: q.axe?.violations.map((v) => v.id) }))
await closeBrowser()
