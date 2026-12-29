/**
 * The Agent simulation Stack's state document (`sim station --state --json`), and the site's recording of it. The
 * Stack writes the document (the Stacks repo, `packages/agent-simulation/src/state.ts`); this file mirrors its shape
 * and turns it into what the stages draw. A test holds every generated document to the keys named here.
 */
import type { Help, Reading, StationState, Trade } from '../state'

export type VerdictWord = 'yes' | 'no' | 'none'
export type AgentKind = 'plain' | 'known-better' | 'check-plain'
export type RunKind = 'assay' | 'baseline' | 'gate'
/** `task` is shown as "the task": the task expects a value its scenario never gives the simulated user. */
export type Cause = 'simulated user' | 'task' | 'agent' | 'unclear'

/** The gate's criterion: the agent it judges, and what counts as worse. */
export interface GateConfig {
  agent: string
  /** A drop in pass rate under a trusted simulated user counts only above this many points. */
  maxDropPts: number
  /** How many tasks may pass every baseline trial and fail every candidate trial. */
  maxLostTasks: number
}

/** An agent or a simulated user as the config names it. */
export interface NamedModel {
  name: string
  label: string
  id: string
  vendor: string
  /** Your own agent (SIM_AGENT_URL). */
  own: boolean
  /** Your flat-plan endpoint (SIM_PLAN_URL). */
  plan: boolean
  measured: boolean
}

export interface PlannedCell {
  id: string
  agent: string
  simulator: string
  kind: AgentKind
  conversations: number
  estimateUsd: number
}

export interface SetupState {
  agents: NamedModel[]
  simulators: NamedModel[]
  trials: number
  /** The config's own selection of task ids, or null for every task. */
  tasks: string[] | null
  knownBetter: { on: boolean; agent: string | null }
  gate: GateConfig
  caps: { maxUsd: number; timeoutMs: number; concurrency: number }
  /** Your own agent's endpoint. Of its token only whether its variable is set. */
  own: { listed: boolean; url: string | null; from: 'environment' | 'config' | null; model: string; command: string | null; startTimeoutMs: number; tokenSet: boolean; problem: string | null }
  plan: { listed: boolean; urlSet: boolean; modelSet: boolean; tokenSet: boolean }
  /** The grid today's config would run, with each cell's estimate. */
  cells: PlannedCell[]
  estimateUsd: number
  dir: string | null
}

export interface StateTool {
  name: string
  description: string
  mock: string | null
  writes: boolean
  arguments: string[]
  required: string[]
}

export interface Action {
  name: string
  arguments: Record<string, unknown>
}

export interface TaskCheck {
  id: string
  ok: boolean
  actions: number
  changesState: boolean
  graded: 'state' | 'said' | 'actions'
  wrong: { name: string; caught: boolean }[]
  problems: string[]
}

export interface StateTask {
  id: string
  /** The simulated user's scenario: why it calls, what it knows, what it does not, and how to behave. */
  scenario: { reason: string; known: string; unknown: string; instructions: string }
  actions: Action[]
  communicate: string[]
  wrong: { name: string; actions: Action[] }[]
  check: TaskCheck | null
}

export interface DomainState {
  dir: string
  /** τ²-bench's own retail test set: no files of yours. */
  builtIn: boolean
  exists: boolean
  problem: string | null
  problems: string[]
  hash: string | null
  policy: { chars: number; lines: number; opening: string } | null
  tools: StateTool[]
  collections: { name: string; records: number }[]
  tasks: StateTask[]
  /** Tasks on file that the cap left out of `tasks`. */
  tasksLeft: number
  tasksFrom: 'domain' | 'conversations' | 'ids'
  wrongEndings: number
  validated: { ok: boolean; cases: number; stack: string; at: string; current: boolean | null; tasks: number; wrong: number; wrongCaught: number; detail: boolean } | null
}

export interface CellState {
  id: string
  agent: string
  simulator: string
  kind: AgentKind
  onFile: boolean
  planned: boolean
  conversations: number
  /** Conversations judged, and how many passed. */
  n: number
  k: number
  /** The pass rate with its 95% interval, as shares from 0 to 1; null for a cell not on file. */
  rate: number | null
  lo: number | null
  hi: number | null
  infra: number
  trials: number
  trialRates: number[]
  usd: number | null
  calls: number
  planCalls: number
  agentCalls: number
  unpriced: number
  recordedAt: string | null
  /** Its conversations are kept beside it. */
  words: boolean
  estimateUsd: number | null
}

export interface KnownBetter {
  simulator: string
  agent: string
  tasks: number
  plain: number
  kb: number
  marginPts: number
  passes: boolean
  headroom: boolean
}

export interface TrustRow {
  simulator: string
  label: string
  trusted: boolean
  check: KnownBetter | null
  /** The known-worse arm under this simulated user, when it ran: the same model with the policy withheld. */
  knownWorse?: { simulator: string; agent: string; tasks: number; plain: number; kw: number; gapPts: number; lower: boolean }
  /** Trusted on the known-worse arm, where the known-better check had nothing to tell. */
  onKnownWorse?: boolean
  why: string
}

export interface AssayState {
  dir: string
  at: string | null
  current: boolean
  agents: string[]
  simulators: string[]
  trials: number
  tasks: string[]
  cells: CellState[]
  finished: boolean | null
  missing: string[]
  knownBetter: KnownBetter[]
  trust: TrustRow[]
  agreement: { a: string; b: string; tau: number | null; taskAgreement: number }[]
  noisePts: number
  winner: string | null
  verdict: VerdictWord
  reason: string
  verdictOnFile: boolean
  taskResults: { task: string; cells: number; clean: number; failed: Record<string, { passed: number; judged: number }> }[]
  /** Each agent as quality, time and cost: the agent's own, without the simulated customer. Beside the verdict. */
  triangle?: SimTriangle
  spend: { usd: number; unpriced: number; calls: number; planCalls: number; agentCalls: number; conversations: number }
}

export interface AgentCorners {
  agent: string
  reading: Reading
  /** One reply of the agent: the median and the slowest tenth. Null when no reply was timed apart. */
  reply: { replies: number; medianMs: number; slowestTenthMs: number } | null
  /** How the agent's cost was reached, or null when no conversation carries one. */
  costBasis: 'by-model' | 'list-price' | 'mixed' | null
  /** Conversations recorded before the agent's part was counted apart, of all its conversations. */
  notApart: number
  conversations: number
}

export interface SimTriangle {
  unit: 'conversation'
  agents: AgentCorners[]
  /** Every other agent set against the first one named. */
  trades: { a: string; b: string; trade: Trade }[]
}

export interface StateMessage {
  /** Its place in the conversation, counted from 1, as triage's evidence names it. */
  n: number
  role: 'user' | 'assistant' | 'tool'
  text: string
  /** Characters of the text left out. */
  cut: number
  calls?: { name: string; arguments: string }[]
  error?: boolean
}

export interface Checks {
  db: boolean | null
  actions: { name: string; arguments: Record<string, unknown>; match: boolean; write: boolean }[]
  said: { text: string; met: boolean }[]
  breakdown: Record<string, number> | null
}

export interface Evidence {
  rule: string
  side: string
  message: number | null
  says: string
}

export interface FailedConversation {
  cell: string
  agent: string
  simulator: string
  task: string
  trial: number
  end: string
  messages: StateMessage[]
  messagesLeft: number
  checks: Checks | null
  /** From triage, when it ran on this run: the cause and what it rests on. */
  cause: Cause | null
  by: 'rules' | 'judge' | null
  evidence: Evidence[]
  notes: string[]
}

export interface Caps {
  conversations: number
  messages: number
  messageChars: number
  toolChars: number
  chars: number
  triaged: number
  tasks: number
  scenarioChars: number
}

export interface ConversationsState {
  run: string | null
  kind: RunKind | null
  kept: boolean
  cells: number
  total: number
  failed: number
  shown: FailedConversation[]
  left: { conversations: number; messages: number; chars: number }
  caps: Caps
}

export interface RestatedRate {
  agent: string
  simulator: string
  n: number
  passed: number
  rate: number
  simulatedUser: number
  task: number
  agentCaused: number
  unclear: number
  /** The conversations left when the simulated user's failures and the task's are set aside. */
  restatedN: number
  restatedRate: number
}

export interface TriageTotals {
  simulatedUser: number
  task: number
  agent: number
  unclear: number
}

export interface TriageState {
  run: string
  at: string
  stack: string
  failed: number
  totals: TriageTotals
  unclear: number
  judge: { calls: number; model: string } | null
  rates: RestatedRate[]
  rules: { rule: string; side: string; n: number; sees: string; limit: string }[]
  conversations: { cell: string; agent: string; simulator: string; task: string; trial: number; cause: Cause; by: 'rules' | 'judge' | null; rule: string | null; message: number | null; says: string }[]
  left: number
  stale: boolean
}

export interface FidelityRow {
  key: string
  label: string
  unit: string
  measure: string
  real: number | null
  simulated: number | null
  gap: number | null
  threshold?: number
  within?: boolean | null
}

export interface FidelityState {
  run: string
  at: string
  stack: string
  real: { n: number; minReal: number }
  agents: string[]
  thresholds: Record<string, number>
  simulators: { simulator: string; n: number; thin: boolean; rows: FidelityRow[]; within: boolean | null }[]
  verdict: VerdictWord | null
  note: string
}

export interface BaselineSim {
  simulator: string
  trialRates: number[]
  mean: number
  /** The widest gap between two trials' pass rates, in points. */
  swingPts: number
  trusted: boolean
  /** Per task, how many trials passed. */
  tasks: Record<string, number>
  conversations: number
  infra: number
}

export interface BaselineState {
  file: string
  at: string
  stack: string
  agent: string
  criterion: GateConfig
  domain: { hash: string; cases: string; own: boolean }
  domainChanged: boolean | null
  tasks: string[]
  trials: number
  knownBetter: { ran: boolean; on: string | null }
  simulators: BaselineSim[]
  run: string | null
}

export interface GateSim {
  simulator: string
  trusted: boolean
  finished: boolean
  baselineMean: number
  candidateMean: number | null
  /** Baseline minus candidate, in points; negative when the candidate did better. */
  dropPts: number | null
  swingPts: number
  /** What a drop must pass to count: the larger of the criterion's points and the swing. */
  thresholdPts: number
  regressed: boolean
  lost: string[]
}

export interface GateState {
  dir: string
  at: string
  stack: string
  verdict: VerdictWord
  reason: string
  agent: string
  criterion: GateConfig
  baseline: { at: string; stack: string; agent: string; domainHash: string; tasks: number; trials: number }
  finished: boolean
  stopped: string | null
  simulators: GateSim[]
  lostTasks: string[]
  againstCurrent: boolean | null
}

export interface RunRow {
  dir: string
  kind: RunKind
  at: string | null
  cells: number
  conversations: number
  verdict: VerdictWord | null
  reason: string | null
  by: string | null
}

export interface Transcripts {
  conversations: number
  bySource: { import: number; serve: number }
  redactions: { email: number; phone: number; card: number; number: number; custom: number }
  first: string | null
  last: string | null
  dir: string
}

/** What `sim status --json` prints: the kit's status with this Stack's baseline, gate, fidelity and triage. */
export type SimStatus = StationState['status'] & {
  stack: string
  verdict: { verdict: VerdictWord; reason: string; stack: string; by: string; at: string; dir: string } | null
  validated: { ok: boolean; cases: number; stack: string; at: string } | null
  baseline: { file: string; at: string; agent: string; tasks: number; trials: number; trusted: string[]; domainChanged: boolean | null } | null
  gate: { verdict: string; reason: string; at: string; agent: string; dir: string } | null
  fidelity: { at: string; real: number; verdict: VerdictWord | null; thresholds: Record<string, number> } | null
  triage: { at: string; failed: number; totals: TriageTotals; judged: number; rates: RestatedRate[] } | null
}

export interface SimState extends StationState {
  status: SimStatus
  setup: SetupState
  domain: DomainState
  /** The newest assay on file, or null. */
  assay: AssayState | null
  conversations: ConversationsState
  triage: TriageState | null
  fidelity: FidelityState | null
  /** Real conversations on file (`sim record`): counts only, never their content. */
  transcripts: Transcripts
  baseline: BaselineState | null
  baselineProblem: string | null
  /** The newest gate on file, or null. */
  gate: GateState | null
  runs: RunRow[]
}

/**
 * The keys of each part of the document, as this file mirrors them. The generated documents are held to these in a
 * test, both ways: a key the Stack adds or drops fails here before a stage reads it wrong.
 */
export const STATE_KEYS = {
  state: ['stack', 'at', 'status', 'config', 'ledger', 'done', 'outcome', 'models', 'guide', 'setup', 'domain', 'assay', 'conversations', 'triage', 'fidelity', 'transcripts', 'baseline', 'baselineProblem', 'gate', 'runs'],
  status: ['stack', 'verdict', 'validated', 'stage', 'why', 'waits', 'next', 'baseline', 'gate', 'fidelity', 'triage'],
  setup: ['agents', 'simulators', 'trials', 'tasks', 'knownBetter', 'gate', 'caps', 'own', 'plan', 'cells', 'estimateUsd', 'dir'],
  named: ['name', 'label', 'id', 'vendor', 'own', 'plan', 'measured'],
  planned: ['id', 'agent', 'simulator', 'kind', 'conversations', 'estimateUsd'],
  domain: ['dir', 'builtIn', 'exists', 'problem', 'problems', 'hash', 'policy', 'tools', 'collections', 'tasks', 'tasksLeft', 'tasksFrom', 'wrongEndings', 'validated'],
  tool: ['name', 'description', 'mock', 'writes', 'arguments', 'required'],
  task: ['id', 'scenario', 'actions', 'communicate', 'wrong', 'check'],
  assay: ['dir', 'at', 'current', 'agents', 'simulators', 'trials', 'tasks', 'cells', 'finished', 'missing', 'knownBetter', 'trust', 'agreement', 'noisePts', 'winner', 'verdict', 'reason', 'verdictOnFile', 'taskResults', 'triangle', 'spend'],
  cell: ['id', 'agent', 'simulator', 'kind', 'onFile', 'planned', 'conversations', 'n', 'k', 'rate', 'lo', 'hi', 'infra', 'trials', 'trialRates', 'usd', 'calls', 'planCalls', 'agentCalls', 'unpriced', 'recordedAt', 'words', 'estimateUsd'],
  knownBetter: ['simulator', 'agent', 'tasks', 'plain', 'kb', 'marginPts', 'passes', 'headroom'],
  trust: ['simulator', 'label', 'trusted', 'check', 'why'],
  conversations: ['run', 'kind', 'kept', 'cells', 'total', 'failed', 'shown', 'left', 'caps'],
  conversation: ['cell', 'agent', 'simulator', 'task', 'trial', 'end', 'messages', 'messagesLeft', 'checks', 'cause', 'by', 'evidence', 'notes'],
  triage: ['run', 'at', 'stack', 'failed', 'totals', 'unclear', 'judge', 'rates', 'rules', 'conversations', 'left', 'stale'],
  rate: ['agent', 'simulator', 'n', 'passed', 'rate', 'simulatedUser', 'task', 'agentCaused', 'unclear', 'restatedN', 'restatedRate'],
  triaged: ['cell', 'agent', 'simulator', 'task', 'trial', 'cause', 'by', 'rule', 'message', 'says'],
  fidelity: ['run', 'at', 'stack', 'real', 'agents', 'thresholds', 'simulators', 'verdict', 'note'],
  transcripts: ['conversations', 'bySource', 'redactions', 'first', 'last', 'dir'],
  baseline: ['file', 'at', 'stack', 'agent', 'criterion', 'domain', 'domainChanged', 'tasks', 'trials', 'knownBetter', 'simulators', 'run'],
  baselineSim: ['simulator', 'trialRates', 'mean', 'swingPts', 'trusted', 'tasks', 'conversations', 'infra'],
  gate: ['dir', 'at', 'stack', 'verdict', 'reason', 'agent', 'criterion', 'baseline', 'finished', 'stopped', 'simulators', 'lostTasks', 'againstCurrent'],
  gateSim: ['simulator', 'trusted', 'finished', 'baselineMean', 'candidateMean', 'dropPts', 'swingPts', 'thresholdPts', 'regressed', 'lost'],
  run: ['dir', 'kind', 'at', 'cells', 'conversations', 'verdict', 'reason', 'by'],
} as const

/**
 * The site's recording (the Stacks repo, `packages/agent-simulation/scripts/station-sample.ts`): the lab's finished
 * retail grid as the Stack's own state document, `sim help --json`, and where each state came from.
 */
export interface Recording {
  grid: SimState
  help: Help
  from: Record<string, { says: string; lab: string[] }>
}

/** What only the lab knows about its run (`lab.gen.json`, written here by `build:sample` from the sim lab's traces). */
export interface Lab {
  /** The day the grid's cells were recorded, YYYY-MM-DD. */
  recordedOn: string
  /** The τ²-bench release the lab ran. */
  tau2: string
  /** Each model as the lab names it, by the name the Stack's document uses. `plan` is the lab's own access path. */
  labels: Record<string, string>
  /** The lab's repeat trials: one agent under one simulated user, several trials, and the widest gap between two. */
  trials: { agent: string; simulator: string; recordedOn: string; tasks: number; passed: number[]; swingPts: number }[]
  /** τ²-bench's own published retail runs on the same tasks: how far one pair's trials swung. */
  published: { source: string; agents: number; trials: number; maxSwingPts: number }
}

/** What the stages draw: the state document, the Stack's help, and the lab's facts where the state is its recording. */
export interface Sample extends SimState {
  help: Help
  lab: (Lab & { says: string }) | null
}

/** The lab's recording as the stages draw it. Pure. */
export function fromState(rec: Recording, lab: Lab): Sample & { lab: Lab & { says: string } } {
  if (!rec.grid.assay) throw new Error('the recording holds no assay')
  return { ...rec.grid, help: rec.help, lab: { ...lab, says: rec.from.grid?.says ?? rec.from['assay-finished']?.says ?? '' } }
}

/** What the stages draw on a buyer's machine: the repo's own state document and nothing of the lab's. Pure. */
export function fromLive(s: SimState, help: Help): Sample {
  return { ...s, help, lab: null }
}
