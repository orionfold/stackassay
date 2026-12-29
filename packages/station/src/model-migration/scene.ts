import type { Scene } from '@stackassay/scenes'
import { longDate, pct, read, type LabSample } from './sample'

/** The switch as a scene: your calls go to both models, the old model's answers are kept, typed checks give the verdict. */
export function switchScene(s: LabSample): Scene {
  const r = read(s)
  const answers = r.calls * 2
  const rates = `${(s.current.passRate * 100).toFixed(1)} to ${(s.candidate.passRate * 100).toFixed(1)}`
  const verdict = s.verdict === 'no-go' ? 'no-go' : s.verdict
  const steps: Scene['steps'] = [
    {
      title: 'Where this switch stands',
      chapter: 'setup',
      body: `${s.lab.vendor} set ${longDate(s.lab.retires)} as the retirement date for ${s.current.label}. Both models answered the same ${s.cases.length} calls ${s.trials} times, ${answers} answers in all, and the old model’s answers are kept.`,
      state: { old: { badge: `retires ${longDate(s.lab.retires)}` }, kept: { badge: `${r.calls} answers kept` } },
      flows: [
        { path: ['calls', 'old'], kind: 'request' },
        { path: ['calls', 'new'], kind: 'request' },
      ],
    },
    {
      title: `The same pass rate, and ${r.lost.length} calls lost`,
      chapter: 'problem',
      body: `The old model passed ${pct(s.current.passRate)} of its trials and the new one ${pct(s.candidate.passRate)}. Under that average, ${r.lost.length} calls the old model passed on every trial fail on every trial now, ${s.counts.fixed} others were fixed and ${s.counts.unsteady} became unsteady.`,
      state: { new: { status: 'busy', badge: `${r.lost.length} lost, ${s.counts.fixed} fixed` }, report: { badge: verdict } },
      flows: [
        { path: ['new', 'checks'], kind: 'fail', label: `${r.lost.length} lost` },
        { path: ['checks', 'report'], kind: 'response', label: verdict },
      ],
      metrics: { pass: rates, lost: r.lost.length },
    },
  ]
  if (r.wonBack)
    steps.push({
      title: 'A rewritten prompt, replayed on every call',
      chapter: 'technique',
      body: `A stronger model rewrote the system prompt after seeing the lost calls, and the new model answered every call again. ${r.wonBack} of ${r.lost.length} came back. ${r.newlyLost.length} call the old model always passed was newly lost, so the verdict is still ${verdict}.`,
      state: { new: { status: 'half-open', badge: `${r.wonBack} won back, ${r.newlyLost.length} new loss` }, report: { badge: `still ${verdict}` } },
      flows: [
        { path: ['calls', 'new'], kind: 'request', label: 'new prompt' },
        { path: ['new', 'checks'], kind: 'fail', label: `${r.newlyLost.length} lost` },
      ],
      metrics: { pass: `${(s.current.passRate * 100).toFixed(1)} to ${(r.portPassRate * 100).toFixed(1)}`, lost: r.newlyLost.length },
    })
  return {
    title: `${s.current.label} to ${s.candidate.label}`,
    summary: `The lab’s recorded run of this pair: ${s.cases.length} calls, ${s.trials} trials a side.`,
    entities: [
      { id: 'calls', kind: 'page', label: `Your ${s.cases.length} calls`, col: 0, row: 1 },
      { id: 'old', kind: 'model', label: s.current.label, col: 2, row: 0 },
      { id: 'new', kind: 'model', label: s.candidate.label, col: 2, row: 2 },
      { id: 'kept', kind: 'database', label: 'Kept answers', col: 4, row: 0 },
      { id: 'checks', kind: 'gate', label: 'Typed checks', col: 4, row: 2 },
      { id: 'report', kind: 'page', label: 'Verdict', col: 5, row: 1 },
    ],
    links: [
      { from: 'calls', to: 'old' },
      { from: 'calls', to: 'new' },
      { from: 'old', to: 'kept', label: 'answers' },
      { from: 'kept', to: 'checks' },
      { from: 'new', to: 'checks', label: 'answers' },
      { from: 'checks', to: 'report' },
    ],
    metrics: [
      { key: 'pass', label: 'Trials passed', unit: '%' },
      { key: 'lost', label: 'Lost on every trial' },
    ],
    steps,
  }
}
