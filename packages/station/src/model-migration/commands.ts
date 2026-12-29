import { Compass, Database, FileInput, FlaskConical, FolderPlus, PenLine, Replace, ScrollText, Server, ShieldCheck, Stethoscope, Target } from 'lucide-react'
import type { Estimate, Values } from '../actions'
import type { StationSpec } from '../station'
import type { Own } from './ask-parts'
import { isLab, longDate, plural, read, usd, type LabSample, type Sample } from './sample'
import type { StageId } from './spec'

/**
 * What the Model migration Stack adds to its commands on the station: a verb as people say it, its estimate at the
 * cost a call measured in the recording, and what it has left on file. The verbs, their flags and the settings
 * themselves are the Stack's own `swap help --json`.
 */

/** An estimate at the recording's cost a call, and what the recording left on file: said only of the lab's recording. */
const onLab =
  <A extends unknown[], R>(f: (s: LabSample, ...a: A) => R) =>
  (s: Sample, ...a: A): R | null =>
    isLab(s) ? f(s, ...a) : null

const trials = (s: Sample, v: Values) => Number(v.trials) || s.trials
const named = (v: Values) =>
  String(v.candidates ?? '')
    .split(',')
    .filter((x) => x.trim()).length || 1

/** A run of every case: so many trials, on so many models, at what one call cost that model in the recording. */
const everyCase = (s: LabSample, v: Values, perCall: number, models: number, note: string): Estimate => {
  const calls = s.cases.length * trials(s, v) * models
  return { calls, usd: calls * perCall, note }
}

/** Settings the answers on file were recorded on. */
const PROVEN_ON = ['current', 'candidates', 'trials', 'cases', 'baseline', 'maxTokens']

export const COMMANDS: NonNullable<StationSpec<StageId, Sample, Own>['commands']> = {
  help: (s) => s.help,
  config: (s) => s.config,
  verbs: {
    init: { label: 'Set up this repo', icon: FolderPlus },
    outcome: {
      label: 'From an outcome to an answer',
      icon: Target,
      opens: 'verdict',
      estimate: onLab((s, v: Values) => {
        const base = everyCase(s, v, read(s).perCall.current, 1, '')
        const run = everyCase(s, v, read(s).perCall.candidate, named(v), '')
        return { calls: base.calls + run.calls, usd: base.usd + run.usd, note: 'The most it could be, at what a call cost each model in the lab’s recording: every step run, and every trial of every case. A no-go ends the run sooner.' }
      }),
    },
    doctor: { label: 'Check the setup', icon: Stethoscope },
    capture: { label: 'Draft cases from a log', icon: FileInput },
    validate: {
      label: 'Prove the checks',
      icon: ShieldCheck,
      onFile: (s) => (s.cases.length ? `${s.planted.expectedPassed} of ${s.planted.expected} expected answers pass and ${s.planted.wrongCaught} of ${s.planted.wrong} planted wrong answers are caught.` : null),
    },
    baseline: {
      label: 'Record the model you run',
      icon: Database,
      estimate: onLab((s, v: Values) => everyCase(s, v, read(s).perCall.current, 1, `At what a call cost ${s.current.label} in the lab’s recording.`)),
      onFile: onLab((s) => `${read(s).calls} answers by ${s.current.label}, recorded on ${longDate(s.lab.recordedOn)} for ${usd(s.current.usd)}.`),
    },
    assay: {
      label: 'Judge a candidate',
      icon: FlaskConical,
      opens: 'verdict',
      estimate: onLab((s, v: Values) => everyCase(s, v, read(s).perCall.candidate, named(v), `At what a call cost ${s.candidate.label} in the lab’s recording.`)),
      onFile: onLab((s) => `${s.candidate.label} is a ${s.verdict}, with ${plural(s.counts.regression, 'call')} lost on every trial and ${s.counts.fixed} fixed. The run cost ${usd(s.candidate.usd)}.`),
    },
    report: { label: 'Read the verdict again', icon: ScrollText },
    adapt: {
      label: 'Adapt a rejected request',
      icon: Replace,
      estimate: onLab((s, v: Values) => {
        const calls = read(s).breaks.length * trials(s, v) * named(v)
        return { calls, usd: calls * read(s).perCall.candidate, note: 'Only a request the endpoint rejected or cut off is sent again, changed by a rule.' }
      }),
      onFile: (s) => {
        const rule = s.rules[0]
        return rule ? `The ${rule.rule} rule, replayed ${rule.passed} of ${rule.trials} and ${rule.passed === rule.trials ? 'accepted' : 'not accepted'}.` : null
      },
    },
    port: {
      label: 'Rewrite the prompt and replay',
      icon: PenLine,
      estimate: onLab((s, v: Values) => everyCase(s, v, read(s).perCall.candidate, named(v), 'Every case is answered again on the rewritten prompt. One call to the rewriter for each system prompt the lost calls share comes on top.')),
      onFile: (s) => {
        const r = read(s)
        const a = r.arms.find((x) => x.arm === 'informed')
        return a && r.lost.length ? `A rewrite by ${s.port.by}. ${a.back} of ${r.lost.length} lost calls came back and ${a.newly.length} ${a.newly.length === 1 ? 'was' : 'were'} newly lost, so it is ${a.accepted ? 'accepted' : 'not accepted'}.` : null
      },
    },
    serve: { label: 'Start the endpoint', icon: Server },
    status: { label: 'See where you are', icon: Compass },
  },
  without: {
    ask: 'Ask’s panel is this command. A question typed there is answered by it, on the model you name for Ask.',
    station: 'This screen is what it starts, drawn from what it prints.',
    help: 'The actions and the settings are drawn from what it prints.',
    version: 'The version is shown with the Stack’s name.',
  },
  done: (s) => ({ events: s.done, spent: s.ledger }),
  models: (s) => s.models,
  outdates: (keys) => (keys.some((k) => PROVEN_ON.includes(k)) ? 'The answers and the verdict on file were recorded on the settings as they were. After this change, record the model you run and judge the candidate again.' : null),
  leaves: [
    'Your cases, and the answers to them, go to the model providers you name, on your own keys, and to no one else.',
    'A question you type to Ask goes to the model you name for Ask, on your own key. With it go this repo’s records in words, which hold the settings, the verdict and, for a case that moved, what it sends and what each model answered, and the last few questions and answers in Ask’s panel.',
    'Name claude-code or codex for Ask and the same goes to Anthropic or OpenAI through that command line, on the sign-in you already have. It is started with no key from this machine and no access to this repo.',
    'A key goes only to its own provider. Any other host has to be named by you, with --allow-hosts, when you start a command.',
    'One call goes out besides your model calls. swap doctor asks the public npm registry for a newer release.',
  ],
}
