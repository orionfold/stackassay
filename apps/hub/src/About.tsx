import { SectionHeader } from '@stackassay/lab-kit'
import { TRACKS } from '@stackassay/tracks'
import { hubUrl } from '@stackassay/pages'

/**
 * The public About page: written for readers deciding whether to trust a result. Strategy, pricing and internal
 * process stay in the founder-only business OS (ADR 0024).
 */

const METHOD = [
  {
    step: 'Read the field',
    detail: 'Primary sources come first, which means papers, docs, changelogs and the vendors’ own benchmarks. Every number links to where it came from, and numbers a vendor reports about itself are labelled as such.',
  },
  {
    step: 'Ask one question per experiment',
    detail: 'Each experiment asks one question a team would actually face, such as which harness solves the task for the least money, or whether a voice agent acts on what you said before you changed your mind.',
  },
  {
    step: 'Run the options side by side',
    detail: 'The same tasks, the same model and the same grader for every option. Agents that run code work in locked-down containers whose only way out is the model call, and where an agent acts for you, anything consequential waits for a person to approve it.',
  },
  {
    step: 'Record every run',
    detail: 'Each run is saved with its full trace, so it can be graded again later and replayed in the lab in your browser. Results give the sample size, and the pass rate, latency and cost per solved task.',
  },
  {
    step: 'Recommend a stack, with confidence',
    detail: 'Each track ends in a recommended stack. Every pick carries a confidence level (high, medium, low, or a bet) and the open questions that would change it.',
  },
]

const RULES = [
  'No vendor pays to be measured or ranked, and we take no sponsorship from a category we measure.',
  'A vendor named in a recommended stack is an option, not an endorsement. Check current pricing and terms before you choose.',
  'Every published result ships with its traces, its harness and its cost, so you can re-run it.',
  'Where we publish software in a category (a Stack), the track says so beside its Players table, the Stack runs as an arm in that lab, and its results are published whether it wins or loses.',
  'Each page says when it was measured. Models and tools change every few weeks, so treat dates as part of the result.',
]

const VERDICTS: [string, string][] = [
  ['Supported', 'Our runs agree with the claim.'],
  ['Mixed', 'Our runs agree in part, or only under some conditions.'],
  ['Contradicted', 'Our runs disagree with the claim.'],
  ['Untested', 'We haven’t run it yet. The entry names the experiment that would settle it.'],
  ['Not testable here', 'The claim needs data or scale our labs don’t have.'],
]

const TERMS: [string, string][] = [
  ['Track', 'One fast-moving layer of the AI stack, such as agent harnesses or full-duplex voice, researched end to end.'],
  ['Lab', 'The interactive app for a track, where you can run its experiments yourself.'],
  ['Experiment', 'One question, answered by running several options on the same tasks.'],
  ['Option', 'One contender in an experiment, such as a model, a harness, a format or a design.'],
  ['Recorded run', 'A saved run the lab replays in your browser, with no model calls and no keys needed.'],
  ['Recommended stack', 'What we would build on for each layer, with a confidence level and the reasons.'],
  ['Claim', 'One testable statement from an outside source, put in our words with that source’s evidence beside it.'],
]

export function About() {
  return (
    <>
      <section id="method" className="scroll-mt-32">
        <SectionHeader title="How we test">
          The same five steps for every track, so results compare across tracks. {TRACKS.length} tracks so far, each with a{' '}
          <a href={hubUrl('tracks/')} className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent">
            page of results
          </a>{' '}
          and a lab you can open.
        </SectionHeader>
        <ol className="max-w-6xl divide-y divide-line border-y border-line">
          {METHOD.map((m, i) => (
            <li key={m.step} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[3rem_minmax(0,1fr)]">
              <span className="font-mono text-[15px] text-ink-3">{i + 1}.</span>
              <div>
                <h3 className="font-semibold text-ink">{m.step}</h3>
                <p className="mt-0.5 text-[16px] text-ink-2">{m.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="independence" className="scroll-mt-32">
        <SectionHeader title="Independence">A measurement is only worth as much as the trust behind it. These rules hold for every track.</SectionHeader>
        <ul className="max-w-3xl list-disc space-y-2 pl-5 text-[17px] leading-relaxed text-ink-2">
          {RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section id="reading" className="scroll-mt-32">
        <SectionHeader title="Reading a result">
          When we check an outside claim against our own runs, the{' '}
          <a href={`${hubUrl('findings/')}#claims`} className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent">
            claims ledger
          </a>{' '}
          gives it one of five verdicts.
        </SectionHeader>
        <dl className="max-w-6xl divide-y divide-line border-y border-line">
          {VERDICTS.map(([v, d]) => (
            <div key={v} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <dt className="font-semibold text-ink">{v}</dt>
              <dd className="text-[16px] text-ink-2">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="terms" className="scroll-mt-32">
        <SectionHeader title="Terms we use" />
        <dl className="max-w-6xl divide-y divide-line border-y border-line">
          {TERMS.map(([t, d]) => (
            <div key={t} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
              <dt className="font-semibold text-ink">{t}</dt>
              <dd className="text-[16px] text-ink-2">{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}
