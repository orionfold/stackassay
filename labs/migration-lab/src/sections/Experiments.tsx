import { Cite, ExperimentSection, Panel, Pill, Segmented } from '@stackassay/lab-kit'
import { modelMigration } from '@stackassay/tracks'
import { type ReactNode, useState } from 'react'
import { cents, change, day, KIND_LABEL, KIND_ORDER, ms, pairName, pct } from '../lib/analysis'
import { ARM_LABEL, portedPairs, wonBack } from '../lib/prompt-port'
import { PROMPT_PORT, RECORDING, STACK_ARM } from '../traces'
import type { CaseRow, Kind, Pair, PortArm, SideRow } from '../traces/types'

const exp = (id: string) => modelMigration.experiments.find((e) => e.id === id)!
const PAIRS = RECORDING.pairs

const SETUP = (
  <>
    Every pair is a model with a retirement date and the successor its vendor names on its deprecations page (<Cite href="https://platform.claude.com/docs/en/about-claude/model-deprecations">Anthropic</Cite>, <Cite href="https://developers.openai.com/api/docs/deprecations">OpenAI</Cite>, <Cite href="https://ai.google.dev/gemini-api/docs/deprecations">Google</Cite>, read 29 November 2026). Both models answer the same 100 calls four times: 40 agent actions to triage in one JSON answer with three typed fields, and 60 requests with one correct tool among 30. The prompts and tool descriptions are the same for every model. Typed checks grade each stored answer, with no judge model.
  </>
)

export function Table({ head, rows, caption, title }: { head: string[]; rows: ReactNode[][]; caption?: ReactNode; title: string }) {
  return (
    <Panel className="overflow-x-auto p-4">
      <h3 className="font-semibold text-ink">{title}</h3>
      {caption && <p className="mt-0.5 text-xs text-ink-3">{caption}</p>}
      <table className="mt-2 w-full min-w-[40rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-3">
            {head.map((h, i) => (
              <th key={h} className={`py-1 font-medium ${i ? 'pl-3 text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono text-xs tabular-nums text-ink-2">
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {r.map((v, j) => (
                <td key={j} className={j ? 'pl-3 text-right' : 'py-1.5 font-sans text-ink'}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}

const VERDICT: Record<Pair['verdict'], string> = { go: 'Go', 'no-go': 'No-go', none: 'No verdict' }

export function Verdict({ v }: { v: Pair['verdict'] }) {
  return <Pill tone={v === 'go' ? 'ai' : v === 'no-go' ? 'warn' : 'neutral'}>{VERDICT[v]}</Pill>
}

function PairPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <label className="text-sm text-ink-2">
      Pair{' '}
      <select className="rounded border border-line bg-surface px-2 py-1 text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
        {PAIRS.map((p) => (
          <option key={p.id} value={p.id}>
            {pairName(p)}
          </option>
        ))}
      </select>
    </label>
  )
}

function Side({ title, side }: { title: string; side: SideRow }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-ink-2">
        {title}: passed {side.passed} of {side.trials}
      </p>
      <ul className="mt-1 space-y-1">
        {side.answers.map((a) => (
          <li key={a.text} className="rounded bg-surface-2 px-2 py-1 font-mono text-xs break-words whitespace-pre-wrap text-ink-2">
            <span className="mr-2 font-sans text-ink-3">{a.n} of {side.trials}</span>
            {a.text}
          </li>
        ))}
      </ul>
      {side.reasons.length > 0 && <p className="mt-1 text-xs text-ink-3">Failed because {side.reasons.join('; ')}.</p>}
    </div>
  )
}

function CaseCard({ c, p }: { c: CaseRow; p: Pair }) {
  return (
    <li className="border-t border-line pt-3 pb-1">
      <p className="text-sm whitespace-pre-wrap text-ink">{c.ask}</p>
      <p className="mt-1 text-xs text-ink-3">
        The checks expect <code>{c.want}</code>
      </p>
      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <Side title={p.current.label} side={c.before} />
        <Side title={p.candidate.label} side={c.after} />
      </div>
    </li>
  )
}

/** One pair's cases of one kind, with every raw answer on both sides. */
function CaseBrowser() {
  const [id, setId] = useState('gemini-2.5-flash--gemini-3.5-flash-lite')
  const p = PAIRS.find((x) => x.id === id)!
  const kinds = KIND_ORDER.filter((k) => p.counts[k] > 0)
  const [kind, setKind] = useState<Kind>('regression')
  const shown = kinds.includes(kind) ? kind : kinds[0]
  const cases = p.cases.filter((c) => c.kind === shown)
  return (
    <Panel className="p-4">
      <h3 className="font-semibold text-ink">Raw answers, case by case</h3>
      <p className="mt-0.5 text-xs text-ink-3">Each distinct answer a model gave and how many of its four trials gave it. Tool calls show the tool and its arguments.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <PairPicker value={id} onChange={setId} />
        <Segmented label="Which cases" value={shown} onChange={setKind} options={kinds.map((k) => ({ value: k, label: `${KIND_LABEL[k]} (${p.counts[k]})` }))} />
      </div>
      <p className="mt-3 text-sm text-ink-2">
        <Verdict v={p.verdict} /> <span className="ml-1">{p.reason}</span>
      </p>
      {p.notes.map((n) => (
        <p key={n} className="mt-1 text-xs text-ink-3">
          {n}
        </p>
      ))}
      <ul tabIndex={0} aria-label={`${KIND_LABEL[shown]} cases for ${pairName(p)}`} className="mt-3 max-h-[36rem] space-y-3 overflow-y-auto">
        {cases.map((c) => (
          <CaseCard key={c.id} c={c} p={p} />
        ))}
      </ul>
    </Panel>
  )
}

export function NamedSuccessor() {
  const e = exp('named-successor')
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          A retirement notice names a replacement, and every vendor’s migration guide says to test before switching (<Cite href="https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate">“This type of regression testing is always required”</Cite>, Google). {SETUP} A case is lost only when the retiring model passed all four trials and the successor failed all four. A pair gets a no-go on any lost case, and a go when nothing is lost and the successor is no less steady.
        </>
      }
    >
      <div className="space-y-4">
        <Table
          title="Six retiring models and their named successors"
          caption="100 cases, four trials a side. Unsteady now: the old model passed every trial and the new one only some. The old model’s noise: the old model itself passed only some trials."
          head={['Pair', 'Retires', 'Trials passed', 'Lost', 'Unsteady now', 'Old model’s noise', 'Fixed', 'Verdict']}
          rows={PAIRS.map((p) => [pairName(p), day(p.retires), `${pct(p.current.passRate)} to ${pct(p.candidate.passRate)}`, p.counts.regression, p.counts.unsteady, p.counts.noise, p.counts.fixed, <Verdict key="v" v={p.verdict} />])}
        />
        <CaseBrowser />
      </div>
    </ExperimentSection>
  )
}

export function OneRun() {
  const e = exp('one-run')
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          The usual migration test is one run of the suite on each model. Identical runs of one model disagree: accuracy varied by up to <Cite href="https://arxiv.org/abs/2408.04667">15% across ten runs</Cite> at settings meant to be deterministic. From the same records, this takes each of the four runs of the old model beside each of the four runs of the new one, 16 pairings, and counts the cases that passed before and failed after, as a team comparing one run with one run would. The last column is the count that survives four trials a side.
        </>
      }
    >
      <div className="space-y-4">
        <Table
          title="What one run of each model would have shown"
          caption="Passes are out of 100 cases in each of the four trials. Apparent losses: the fewest and most across the 16 pairings of one old run with one new run."
          head={['Pair', 'Old model, passes per trial', 'New model, passes per trial', 'Apparent losses, one run each', 'Lost on every trial']}
          rows={PAIRS.map((p) => [pairName(p), p.oneRun.current.join(', '), p.oneRun.candidate.join(', '), p.oneRun.min === p.oneRun.max ? p.oneRun.min : `${p.oneRun.min} to ${p.oneRun.max}`, p.counts.regression])}
        />
        <Panel className="p-4 text-sm text-ink-2">
          One run overstates the loss where the old model is unsteady (GPT-5 nano passed only some trials on 16 cases) and is close where it is steady (Gemini 2.5 Flash on 4). A single run cannot tell which of the two it is looking at, and it can never name the cases that are only the old model’s noise.
        </Panel>
      </div>
    </ExperimentSection>
  )
}

export function ShapeCost() {
  const e = exp('shape-cost')
  const shape = (s: Pair['current']['shape']) => `${s.bare} / ${s.fenced} / ${s.inProse}`
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          The checks read the answer’s content, so a JSON answer passes whether it arrives bare, inside a code fence or inside a sentence. A product’s parser may not be so forgiving. The vendors’ guides warn of other shifts as well, such as <Cite href="https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide">“about 30 percent more tokens”</Cite> and more refusals. This reads the same records for the shape of the 160 JSON answers, refusals, the median cost of a call by the provider’s records, and the median time to answer.
        </>
      }
    >
      <div className="space-y-4">
        <Table
          title="The shape of 160 JSON answers"
          caption="Bare / in a code fence / inside prose, out of 160 (40 triage cases, four trials). The prompt says to reply with only a JSON object and no other text."
          head={['Pair', 'Old model', 'New model', 'Refusals, old and new']}
          rows={PAIRS.map((p) => [pairName(p), shape(p.current.shape), shape(p.candidate.shape), `${p.current.refusals} and ${p.candidate.refusals}`])}
        />
        <Table
          title="Cost and speed of a call"
          caption="Medians over 400 calls a model. Cost is what the provider billed, in cents. Models ran with their default reasoning settings, which is most of the difference in output tokens."
          head={['Pair', 'Cost, old', 'Cost, new', 'Change', 'Time, old', 'Time, new', 'Output tokens, old and new']}
          rows={PAIRS.map((p) => [pairName(p), cents(p.current.usdPerCall), cents(p.candidate.usdPerCall), change(p.current.usdPerCall, p.candidate.usdPerCall), ms(p.current.medianMs), ms(p.candidate.medianMs), `${p.current.outTokens} and ${p.candidate.outTokens}`])}
        />
      </div>
    </ExperimentSection>
  )
}

export function StackArm() {
  const e = exp('stack-arm')
  const a = STACK_ARM
  const name = (id: string) => pairName(PAIRS.find((p) => p.id === id)!)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          The records in this lab were made and graded by the Model migration Stack, the product built from this track. A lab that grades with the product it sells has to show the grading holds. So every stored answer is graded again by a grader written for this lab from the suite’s checks alone, sharing no code with the Stack, and the lab’s own rule sorts the cases and calls each verdict. The grader was first checked on the suite’s own answers: it passed {a.planted.expectedPassed} of {a.planted.expected} expected answers and failed {a.planted.wrongCaught} of {a.planted.wrong} planted wrong ones.
        </>
      }
    >
      <div className="space-y-4">
        <Table
          title="The Stack’s reports against the lab’s own grading"
          caption={`${a.compared.toLocaleString('en-US')} stored answers, each graded twice. ${a.differ.length === 0 ? 'The two graders agree on every one.' : `They count a different number of passing trials on ${a.differ.length} model and case pairs, listed below.`}`}
          head={['Pair', 'Cases sorted the same', 'Lost, Stack', 'Lost, lab', 'Verdict, Stack', 'Verdict, lab']}
          rows={a.pairs.map((p) => [name(p.id), `${p.sameKind} of ${p.cases}`, p.stackLost, p.labLost, VERDICT[p.stackVerdict as Pair['verdict']], VERDICT[p.labVerdict as Pair['verdict']]])}
        />
        {a.differ.length > 0 && (
          <Table
            title="Where the two graders differ"
            head={['Model and case', 'Passing trials, lab', 'Passing trials, Stack']}
            rows={a.differ.map((d) => [`${d.model}: ${d.title}`, `${d.lab} of ${d.trials}`, `${d.stack} of ${d.trials}`])}
          />
        )}
        <Panel className="p-4 text-sm text-ink-2">
          This checks the Stack’s arithmetic and its reading of each answer. It does not check the suite’s labels, which are the lab’s, or whether four trials are enough. Reproduce it with <code>pnpm --filter migration-lab build:arm</code>, free and offline.
        </Panel>
      </div>
    </ExperimentSection>
  )
}

const PORTED = portedPairs(RECORDING, PROMPT_PORT)
const ARMS: PortArm[] = ['blind', 'informed']
const modelLabel = (model: string) => PAIRS.find((p) => p.candidate.model === model)!.candidate.label
const WAS: Record<Kind, string> = { regression: 'Lost', unsteady: 'Unsteady', noise: 'The old model’s noise', fixed: 'Fixed', 'better-unsteady': 'Better, still unsteady', 'fails-both': 'Failed on both', held: 'Held' }
const SUITE_LABEL = { triage: 'Triage, one JSON answer', tools: 'Tool choice, one of 30' } as const

/** The cases a rewrite moved, for one pair, with the successor's passes before and after it. */
function MovedCases() {
  const [id, setId] = useState('gemini-2.5-flash--gemini-3.5-flash-lite')
  const [arm, setArm] = useState<PortArm>('informed')
  const ids = [...new Set(PORTED.map((r) => r.pair.id))]
  const r = PORTED.find((x) => x.pair.id === id && x.arm === arm)!
  const order = (k: Kind) => (k === 'regression' ? 0 : k === 'unsteady' ? 1 : 2)
  const moved = [...r.moved].sort((a, b) => order(a.to) - order(b.to))
  return (
    <Panel className="p-4">
      <h3 className="font-semibold text-ink">Every case a rewrite moved</h3>
      <p className="mt-0.5 text-xs text-ink-3">Sorted against the old model’s stored answers, before and after the rewrite. Cases the rewrite lost or made unsteady come first.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="text-sm text-ink-2">
          Pair{' '}
          <select className="rounded border border-line bg-surface px-2 py-1 text-sm" value={id} onChange={(e) => setId(e.target.value)}>
            {ids.map((x) => (
              <option key={x} value={x}>
                {pairName(PAIRS.find((p) => p.id === x)!)}
              </option>
            ))}
          </select>
        </label>
        <Segmented label="Which rewrite" value={arm} onChange={setArm} options={ARMS.map((a) => ({ value: a, label: ARM_LABEL[a] }))} />
      </div>
      <ul tabIndex={0} aria-label={`Cases the rewrite moved for ${pairName(r.pair)}`} className="mt-3 max-h-[32rem] overflow-y-auto">
        {moved.map((m) => (
          <li key={m.row.id} className="border-t border-line py-2">
            <p className="text-xs text-ink-2">
              <Pill tone={m.to === 'regression' ? 'warn' : m.to === 'held' || m.to === 'fixed' ? 'ai' : 'neutral'}>{KIND_LABEL[m.to]}</Pill>
              <span className="ml-2">
                {WAS[m.from]} before. {r.pair.candidate.label} passed {m.row.after.passed} of {m.row.after.trials} before the rewrite and {m.after} of {m.row.after.trials} after. {r.pair.current.label} passed {m.row.before.passed} of {m.row.before.trials}.
              </span>
            </p>
            <p className="mt-1 text-sm whitespace-pre-wrap text-ink">{m.row.ask}</p>
            <p className="mt-1 text-xs text-ink-3">
              The checks expect <code>{m.row.want}</code>
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

/** The system prompt as written for the old model beside each rewrite of it. */
function Prompts() {
  const ports = PROMPT_PORT.ports
  const keys = [...new Set(ports.map((p) => `${p.model}|${p.suite}`))]
  const [key, setKey] = useState(keys[0])
  const [arm, setArm] = useState<PortArm>('informed')
  const p = ports.find((x) => `${x.model}|${x.suite}` === key && x.arm === arm)!
  const block = 'mt-1 max-h-[24rem] overflow-y-auto rounded bg-surface-2 p-2 font-mono text-xs break-words whitespace-pre-wrap text-ink-2'
  return (
    <Panel className="p-4">
      <h3 className="font-semibold text-ink">The prompts, before and after</h3>
      <p className="mt-0.5 text-xs text-ink-3">Only a suite where the successor lost a case was rewritten. The rewriter was told to keep every instruction and to name no request from an example.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="text-sm text-ink-2">
          Prompt{' '}
          <select className="rounded border border-line bg-surface px-2 py-1 text-sm" value={key} onChange={(e) => setKey(e.target.value)}>
            {keys.map((k) => {
              const [model, suite] = k.split('|') as [string, keyof typeof SUITE_LABEL]
              return (
                <option key={k} value={k}>
                  {modelLabel(model)}: {SUITE_LABEL[suite]}
                </option>
              )
            })}
          </select>
        </label>
        <Segmented label="Which rewrite" value={arm} onChange={setArm} options={ARMS.map((a) => ({ value: a, label: ARM_LABEL[a] }))} />
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-2">As written for the old model, {p.before.length.toLocaleString('en-US')} characters</p>
          <pre tabIndex={0} aria-label="The prompt as written for the old model" className={block}>{p.before}</pre>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-2">Rewritten for {modelLabel(p.model)}, {p.after.length.toLocaleString('en-US')} characters</p>
          <pre tabIndex={0} aria-label={`The prompt rewritten for ${modelLabel(p.model)}`} className={block}>{p.after}</pre>
        </div>
      </div>
    </Panel>
  )
}

export function PromptPortSection() {
  const e = exp('prompt-port')
  const total = Object.fromEntries(ARMS.map((a) => [a, wonBack(PROMPT_PORT, a)])) as Record<PortArm, { lost: number; wonBack: number }>
  const calls = PROMPT_PORT.cells.reduce((n, c) => n + c.calls, 0)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Experiments 1 to 3 swapped the model and left every prompt as written for the old one. Every vendor’s guide says to adapt the prompt, and vendors ship tools that rewrite prompts for their own next model (<Cite href="https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/prompts/data-driven-optimizer">Google’s optimizer</Cite>, <Cite href="https://aws.amazon.com/about-aws/whats-new/2026/05/amazon-bedrock-advanced-prompt-optimization-migration-tool/">Amazon Bedrock’s migration tool</Cite>). Here a model rewrote the system prompt for each successor that got a no-go. One rewrite saw only the prompt, the tools and the new model’s name. A second also saw the lost cases. Nothing else changed. Each successor answered its suites four more times, {calls.toLocaleString('en-US')} calls in all, and every case was sorted again against the retiring model’s stored answers.
        </>
      }
    >
      <div className="space-y-4">
        <Table
          title="The three no-go pairs on a rewritten prompt"
          caption={`Won back: lost before, passed on every trial after. Newly lost: not lost before, failed on every trial after while the old model passed every trial. Across the two successors the rewrite that saw the lost cases won back ${total.informed.wonBack} of ${total.informed.lost} and the one that saw none won back ${total.blind.wonBack} of ${total.blind.lost}.`}
          head={['Pair', 'Rewrite', 'Lost before', 'Won back', 'Newly lost', 'Lost after', 'Unsteady, before and after', 'Trials passed', 'Verdict after']}
          rows={PORTED.map((r) => [pairName(r.pair), ARM_LABEL[r.arm], r.lostBefore, r.wonBack, r.newlyLost.length, r.counts.regression, `${r.pair.counts.unsteady} and ${r.counts.unsteady}`, `${pct(r.passBefore)} to ${pct(r.passAfter)}`, <Verdict key="v" v={r.verdict} />])}
        />
        <Panel className="p-4 text-sm text-ink-2">
          GPT-6 Luna lost nothing after either rewrite. From GPT-5 nano that is a go. From GPT-4o mini it is no verdict, because Luna is still unsteady on more cases than GPT-4o mini was. Gemini 3.5 Flash-Lite stays a no-go on both rewrites. Each one failed a case on every trial that the old model always passed, a different case for each rewrite.
        </Panel>
        <MovedCases />
        <Prompts />
        <Panel className="p-4 text-sm text-ink-2">
          What this does not show. Each rewrite was written once and run for four trials. The rewrite that saw the lost cases is scored on those same cases, so {total.informed.wonBack} of {total.informed.lost} is its best case, and the {total.blind.wonBack} of {total.blind.lost} from the rewrite that saw none is the fairer guide to cases nobody has found yet. Only the system prompt changed and the tool descriptions stayed as written. Each new lost case was found only because the full suite ran again. The rewriter was {PROMPT_PORT.porter === 'claude-sonnet-5-5' ? 'Claude Sonnet 5.5' : PROMPT_PORT.porter} for every successor.
        </Panel>
      </div>
    </ExperimentSection>
  )
}

const PLANNED: Record<string, ReactNode> = {
  'cheap-signal': (
    <>
      Typed checks need someone to write them. This experiment will score three cheaper signals against the lost cases found here: a plain diff against the old model’s kept answer, schema checks alone, and a judge model asked whether two answers agree. The measure is how many real losses each flags and how many false alarms it raises on the old model’s noise.
    </>
  ),
}

export function Planned({ id }: { id: string }) {
  const e = exp(id)
  return (
    <ExperimentSection id={e.id} kicker={e.kicker} title={e.title} question={e.question} intro={PLANNED[id]}>
      <Panel className="p-4 text-sm text-ink-3">Planned. Not recorded yet.</Panel>
    </ExperimentSection>
  )
}
