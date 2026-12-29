import { Box, Compass, Database, FlaskConical, FolderPlus, GitPullRequest, Mic, PenLine, Receipt, Ruler, ScrollText, ShieldCheck, Stethoscope, Wrench } from 'lucide-react'
import type { Estimate, Values } from '../actions'
import type { StationSpec } from '../station'
import type { Own } from './parts'
import { isLab, label, longDate, pct, plural, read, usd, type LabSample, type Sample } from './sample'
import type { StageId } from './spec'

/**
 * What the Agent simulation Stack adds to its commands on the station: a verb as people say it, its estimate at what
 * a conversation cost in the recording, and what it has left on file. The verbs, their flags and the settings
 * themselves are the Stack's own `sim help --json`.
 */

/** An estimate at the recording's cost a conversation: said only of the lab's recording. On a buyer's machine the command's own dry run states it. */
const onLab =
  <A extends unknown[], R>(f: (s: LabSample, ...a: A) => R) =>
  (s: Sample, ...a: A): R | null =>
    isLab(s) ? f(s, ...a) : null

const count = (v: Values, flag: string, fallback: number) =>
  String(v[flag] ?? '')
    .split(',')
    .filter((x) => x.trim()).length || fallback

/** Conversations a run holds: agents by simulated users by tasks by trials, and the known-better check's cells on top. */
function conversations(s: LabSample, v: Values, agents: number, minTrials: number) {
  const sims = count(v, 'simulators', s.setup.simulators.length)
  const tasks = count(v, 'tasks', read(s).tasks)
  const trials = Math.max(minTrials, Number(v.trials) || s.setup.trials)
  const check = v['no-known-better'] === true || !s.setup.knownBetter.on ? 0 : 1
  return (agents + check) * sims * tasks * trials
}

/** A run at what one conversation took in the recording: its model calls and its cost. */
const atRecorded = (s: LabSample, n: number, note: string): Estimate => {
  const sp = s.assay.spend
  return { calls: Math.round((n * sp.calls) / sp.conversations), usd: (n * sp.usd) / sp.conversations, note }
}

/** Settings the cells on file were recorded on. */
const PROVEN_ON = ['agents', 'simulators', 'domain', 'tasks', 'trials', 'knownBetter', 'knownBetterOn']

export const COMMANDS: NonNullable<StationSpec<StageId, Sample, Own>['commands']> = {
  help: (s) => s.help,
  config: (s) => s.config.values,
  verbs: {
    init: { label: 'Set up this repo', icon: FolderPlus },
    image: { label: 'Build the simulation image', icon: Box },
    doctor: { label: 'Check the setup', icon: Stethoscope },
    mock: { label: 'Draft mocks for your tools', icon: PenLine },
    validate: {
      label: 'Prove the tasks',
      icon: ShieldCheck,
      onFile: (s) => {
        const v = s.domain.validated
        return v ? `${v.ok ? 'Every task holds' : 'A task does not hold'} on ${plural(v.tasks, 'task')}, and ${v.wrongCaught} of ${v.wrong} planted wrong endings are caught${v.current === false ? '. The domain has changed since' : ''}.` : null
      },
    },
    assay: {
      label: 'Run the grid',
      icon: FlaskConical,
      opens: 'verdict',
      estimate: onLab((s, v: Values) => {
        const n = conversations(s, v, count(v, 'agents', s.setup.agents.length), 1)
        return atRecorded(s, n, `${plural(n, 'conversation')}, at what one took in the lab’s recording. Your own agent’s model spend is on your endpoint and is in no estimate.`)
      }),
      onFile: (s) => {
        const a = s.assay
        if (!a) return null
        const r = read(s)
        return `${r.done} of ${plural(r.cells, 'cell')} on file${a.spend.usd ? `, for ${usd(a.spend.usd)}` : ''}. Verdict ${a.verdict}${a.winner ? `, ${label(s, a.winner)} wins` : ''}.`
      },
    },
    report: { label: 'Read the verdict again', icon: ScrollText },
    reprice: { label: 'Fill in missing cost records', icon: Receipt },
    record: {
      label: 'Keep real conversations',
      icon: Mic,
      onFile: (s) => (s.transcripts.conversations ? `${plural(s.transcripts.conversations, 'real conversation')} on file, redacted by pattern.` : null),
    },
    fidelity: {
      label: 'Compare with real conversations',
      icon: Ruler,
      onFile: (s) => (s.fidelity ? `Compared with ${plural(s.fidelity.real.n, 'real conversation')} on ${longDate(s.fidelity.at)}.` : null),
    },
    triage: {
      label: 'Name each failure’s cause',
      icon: Wrench,
      onFile: (s) => (s.triage ? `Of ${plural(s.triage.failed, 'failed conversation')}, the rules put ${s.triage.totals.simulatedUser} on the simulated user, ${s.triage.totals.task} on the task and ${s.triage.totals.agent} on the agent, and ${s.triage.totals.unclear} are unclear.` : null),
    },
    baseline: {
      label: 'Store the baseline',
      icon: Database,
      opens: 'gate',
      estimate: onLab((s, v: Values) => {
        const n = conversations(s, v, 1, 2)
        return atRecorded(s, n, `One agent, two trials or more: ${plural(n, 'conversation')}, at what one took in the lab’s recording.`)
      }),
      onFile: (s) => {
        const b = s.baseline
        return b ? `${label(s, b.agent)} on ${plural(b.tasks.length, 'task')}, ${plural(b.trials, 'trial')}, stored on ${longDate(b.at)}. ${b.simulators.map((x) => `${pct(x.mean)} under ${label(s, x.simulator)}`).join(', ')}.` : null
      },
    },
    gate: {
      label: 'Gate a changed agent',
      icon: GitPullRequest,
      opens: 'gate',
      // The gate takes its tasks, trials and simulated users from a stored baseline, and the recording holds none.
      estimate: () => null,
      onFile: (s) => (s.gate ? `${label(s, s.gate.agent)} against the stored baseline: ${s.gate.verdict}. ${s.gate.reason}` : null),
    },
    status: { label: 'See where you are', icon: Compass },
  },
  without: {
    ask: 'Ask’s panel is this command. A question typed there is answered by it, on the model you name for Ask.',
    station: 'This screen is what it starts, drawn from what it prints.',
    help: 'The actions and the settings are drawn from what it prints.',
    version: 'The version is shown with the Stack’s name.',
  },
  // What the Stack's own commands left behind in this repo. The recording's document carries the two commands that
  // read the lab's files when it was written, which are no part of the lab's run, so the site lists none.
  done: (s) => ({ events: s.lab ? [] : (s.done ?? []), spent: s.ledger }),
  models: (s) => s.models,
  outdates: (keys) => (keys.some((k) => PROVEN_ON.includes(k)) ? 'The cells and the verdict on file were recorded on the settings as they were. After this change, run the grid again. A stored baseline keeps the settings it was stored on.' : null),
  leaves: [
    'Your tasks’ scenarios and each conversation go to the model providers you name for the agents and the simulated users, on your own keys, and to no one else.',
    'With your own agent listed, each conversation goes to the endpoint you name for it. Its model spend is on that endpoint and outside every estimate and cap here.',
    'A question you type to Ask goes to the model you name for Ask, on your own key. With it go this repo’s records in words, which hold the settings, the grid, the verdict and, for a failed conversation, the customer’s and the agent’s words, and the last few questions and answers in Ask’s panel.',
    'Name claude-code or codex for Ask and the same goes to Anthropic or OpenAI through that command line, on the sign-in you already have. It is started with no key from this machine and no access to this repo.',
    'Real conversations you keep with sim record are redacted by pattern and stay in this repo. They are compared here and sent nowhere.',
    'With --judge, sim triage sends each unclear conversation and its scenario to your flat-plan endpoint, and to no one else. Building the image downloads what Docker needs for the build.',
    'One call goes out besides your model calls. sim doctor asks the public npm registry for a newer release.',
  ],
}
