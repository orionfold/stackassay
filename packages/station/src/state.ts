/**
 * The station's state: the part of `<bin> station --state --json` every Stack prints the same way. A Stack's own
 * document extends it with its units, its verdict and its fixes. On the site the document is a recording saved; on
 * the buyer's machine it is read from live files. These types mirror the kit's (the Stacks' own repo), which writes it.
 */
import type { StatusStage } from './station'

/** One setting in a Stack's config: its type, default, bounds, meaning and the verbs that read it. */
export interface ConfigField {
  key: string
  /** `text` is a word or a line and `list` several of them, each shown and saved as typed. */
  type: 'model' | 'models' | 'number' | 'usd' | 'path' | 'map' | 'text' | 'list'
  default: unknown
  /** One short line under the label; `says` is the full account the Guide gives. */
  brief?: string
  says: string
  required?: boolean
  integer?: boolean
  min?: number
  max?: number
  moreThan?: number
  usedBy: string[]
  /** The setting's name in plain words. The key stays the file's. */
  label?: string
  /** The group the form shows it under. */
  section?: string
  /** For a folder: the endings of the files the Stack reads in it (`.json`), marked in the folder picker. */
  reads?: string[]
  /** How the form shows the number: the file holds `per` of the unit shown ("seconds", 1000 for milliseconds). */
  shown?: { unit: string; per: number }
  /** A number with a natural range, drawn as a slider: its ends and step in the file's unit, and what low, the default and high do. */
  range?: { min: number; max: number; step?: number; low: string; mid: string; high: string }
}

/** The six stages of a station, the same in every Stack, as the kit names them. */
export const SLOTS = ['setup', 'units', 'run', 'verdict', 'fix', 'running'] as const
export type Slot = (typeof SLOTS)[number]
/** The stage of `status` each belongs to. */
export const STATUS_OF: Record<Slot, StatusStage> = { setup: 'adopt', units: 'adopt', run: 'prove', verdict: 'prove', fix: 'fix', running: 'watch' }

/** One flag of a verb, as `help --json` prints it. */
export interface FlagSpec {
  name: string
  type: 'boolean' | 'string' | 'number' | 'usd' | 'list' | 'path'
  says: string
  /** What stands for the value in the usage text. */
  value?: string
  default?: string | number | boolean
  /** The config key this flag overrides for one invocation. */
  config?: string
  env?: string
  required?: boolean
  hidden?: boolean
}

export interface VerbSpec {
  name: string
  says: string
  /** It may make paid calls, so it states its estimate first and takes a spend stop. */
  spends: boolean
  /** The station stage it belongs to, or null for one that belongs to none. */
  stage: Slot | null
  flags: FlagSpec[]
  longRunning?: boolean
}

/** `<bin> help --json`: the Stack's command line as data. The station's actions and settings are drawn from it. */
export interface Help {
  stack: string
  bin: string
  verbs: VerbSpec[]
  /** Flags every verb takes. */
  shared: FlagSpec[]
  notes: string
  config: { file: string; fields: ConfigField[] }
  exit: Record<string, string>
}

export interface StationState {
  /** `<id>@<version>` of the Stack that wrote the document. */
  stack: string
  /** When the files were read. */
  at: string
  /** What `status --json` prints: where the work stands, what waits on a person and the one next command. */
  status: { stage: StatusStage; why: string; waits: string[]; next: string | null }
  config: { file: string; values: Record<string, unknown> | null; problem: string | null; fields: ConfigField[] }
  /** The spend ledger's totals. */
  ledger: { usd: number; tracks: { track: string; usd: number }[] }
  /** What has been done here, newest first: the commands that did work on the repo, wherever they were run from. */
  done: StackEvent[]
  /** Models and keys. A document written before the station showed them has none. */
  models?: ModelsState
  /** The repo's outcome file, shared by every Stack. A document written before the station showed it has none. */
  outcome?: OutcomeState
  /** The Guide: the journey with the Stack and what waits now, as the Stack read them from the repo's files. */
  guide?: StationGuide
}

/** Where a Guide step or item is done: a stage by its slot, a screen beside the journey, or a part of Settings. */
export type GuideAt = { slot: string } | { screen: 'commands' | 'settings' } | { part: string }

/** The Guide as the Stack's state document carries it (the kit's `guide.ts`). */
export interface StationGuide {
  journey: { id: string; title: string; done: boolean; at?: GuideAt }[]
  items: { id: string; kind: 'blocking' | 'next' | 'stale'; title: string; reason: string; effect?: string; verb?: string; at?: GuideAt; label: string }[]
}

/** One command that did work on the repo, as the Stack's events file holds it (the kit's `events.ts`). */
export interface StackEvent {
  at: string
  stack: string
  kind: 'command'
  /** The verb. */
  subject: string
  /** The command as typed. */
  line: string
  /** How it ended, in a sentence. */
  summary: string
  exit: number
  from: 'terminal' | 'ci' | 'claude-code' | 'codex' | 'station' | 'platform'
  usd?: number
  verdict?: string
}

/** How each place a command is run from is named on screen. */
export const FROM_SAYS: Record<StackEvent['from'], string> = { terminal: 'the terminal', ci: 'CI', 'claude-code': 'Claude Code', codex: 'Codex', station: 'the station', platform: 'Platform' }

/** What the station may do, and how far Ask goes: the two switches in its header (the kit's `station-settings.ts`). */
export const MAY = ['show', 'propose', 'run'] as const
export type May = (typeof MAY)[number]
export const ASK_MAY = ['answer', 'fill', 'run'] as const
export type AskMay = (typeof ASK_MAY)[number]

export const MAY_LABEL: Record<May, string> = { show: 'Show only', propose: 'Propose', run: 'Run with my yes' }
export const ASK_MAY_LABEL: Record<AskMay, string> = { answer: 'Answer', fill: 'Fill in', run: 'Run' }
export const MAY_SAYS: Record<May, string> = {
  show: 'Nothing is started and nothing is saved from this page.',
  propose: 'A command’s own dry run may start, which spends nothing and changes nothing.',
  run: 'Every command may start, each on your click.',
}
export const ASK_MAY_SAYS: Record<AskMay, string> = {
  answer: 'Ask answers and fills in nothing.',
  fill: 'Ask fills in a command for you to look over and run.',
  run: 'Ask runs a plan of commands on one yes, up to the stop you set.',
}

/** The station's own settings as its host reports them: the file's values, and what holds right now. */
export interface StationSettings {
  may: May
  ask: { model: string; may: AskMay }
  /** Guide items the person hid, by id, kept in the station's settings file. */
  hidden?: string[]
  /** A parent (Platform) hosts this station and holds the settings they share: where they are changed, and whether Ask's model is one. */
  parent?: { name: string; settingsHref?: string; askModel: boolean }
  /** The station was started to show only, and the page cannot change that. */
  locked: boolean
  mayNow: May
  askMayNow: AskMay
  /** The Stack has an `ask` command, so a typed question can be answered on the buyer's key. */
  canAsk: boolean
  problem: string | null
}

/**
 * Models and keys, as the Stack's state document carries them (the kit's `station-models.ts`): the repo's shared
 * settings file and every model the Stack would call, with the host its key goes to and whether that key's variable
 * is set. Never a key.
 */
export interface ModelsState {
  file: string
  exists: boolean
  problem: string | null
  /** The calendar month spend is counted in, `2026-12`. The cap starts again when it turns. */
  month: string
  /** The month against the repo's one cap across every provider, from the repo's spend ledger. */
  cap: { monthlyUsd: number; isDefault: boolean; spentUsd: number; state: 'ok' | 'near' | 'reached'; /** Set when a parent (Platform) hosts this station: the cap is the parent's, covers its whole instance, and is changed there. */ parent?: { name: string; settingsHref?: string } }
  providers: {
    name: string
    /** The provider as a page names it: "OpenRouter", "Anthropic API". */
    label: string
    kind: 'openai-chat' | 'anthropic'
    baseUrl: string
    host: string
    keyEnv: string
    auth: 'key' | 'google-adc'
    builtIn: boolean
    /** Null on a recording: nobody looked. */
    keySet: boolean | null
    needsAllow: boolean
    /** What the repo's spend ledger says was spent here this month. */
    spentUsd: number
  }[]
  /** The day the price list the Stack ships was built, YYYY-MM-DD. */
  pricesAsOf?: string
  roles: { name: string; provider: string; model: string; params: Record<string, unknown> | null; inPerM: number | null; outPerM: number | null; /** The list price of this model at this provider, where the shipped list holds one. */ list?: ListPrice | null }[]
  /** Every model the Stack would call, by the setting that names it. The setting named `Ask` is the model Ask answers on. */
  used: { as: string; name: string; role: boolean; provider: string; model: string; problem: string | null; /** A sign-in on this machine in place of a model on a key: no provider and no key. */ signIn?: string; /** What a call to it is priced at: the person's own price for the role, else the list price, else none. */ price?: UsedPrice | null }[]
}

/**
 * A sign-in the person already has on this machine, which can answer for Ask in place of a model on a key, as the
 * kit names them (`stack-kit/sign-in`): `claude-code`, `codex`, each with a model after a colon when one is named.
 */
export const SIGN_INS: Record<string, { name: string; vendor: string; bin: string }> = {
  'claude-code': { name: 'Claude Code', vendor: 'Anthropic', bin: 'claude' },
  codex: { name: 'Codex', vendor: 'OpenAI', bin: 'codex' },
}

/** The sign-in a model setting names, or null when it names a model on a key. Pure. */
export function signInOf(name: string): { id: string; name: string; vendor: string; bin: string; model: string | null } | null {
  const [id, ...rest] = name.split(':')
  const s = Object.hasOwn(SIGN_INS, id) ? SIGN_INS[id] : undefined
  return s ? { id, ...s, model: rest.join(':') || null } : null
}

/** A list price: US dollars a million tokens, the day it was read, and whether on the vendor's own page or from OpenRouter's public list. */
export interface ListPrice {
  inPerM: number
  outPerM: number
  asOf: string
  from: 'vendor' | 'openrouter'
}

/** What a call to a model is priced at, and where the price is from: the person's own (`config`) or the list. */
export interface UsedPrice {
  inPerM: number
  outPerM: number
  source: 'config' | 'list'
  asOf?: string
  from?: 'vendor' | 'openrouter'
}

/** A change to the shared settings file: a role or a provider set to its new value, or to null to take it out. */
export interface ModelsPatch {
  /** The month's one cap in US dollars; null goes back to the default. */
  monthlyUsd?: number | null
  roles?: Record<string, { provider?: string; model?: string; inPerM?: number | ''; outPerM?: number | '' } | null>
  providers?: Record<string, { baseUrl?: string; keyEnv?: string } | null>
}

/** What a value in the outcome file rests on: a page or file bears it out, its author judged it, or someone on this repo set it. */
export type Basis = { kind: 'sourced'; sources: { title: string; where: string }[]; shows: string } | { kind: 'judged'; reason: string } | { kind: 'yours'; at: string }

/** One slot of the bar. Empty slots say why; a changed slot keeps the default it replaced. */
export interface BarSlot<T> {
  value: T | null
  basis?: Basis | null
  empty?: string
  was?: { value: T | null; basis?: Basis | null; empty?: string }
}

/** The repo's outcome file (the kit's `outcome.ts`): what is to be got done, and what a person achieves on it today. */
export interface Outcome {
  outcome: string
  unit?: string
  check?: string
  from?: { id: string; name: string }
  bar: {
    quality: BarSlot<{ atLeast: number; words?: string }>
    latency: BarSlot<{ words: string; atMostMs?: number; matters?: 'at every reply' | 'as turnaround' }>
    cost: BarSlot<{ words: string; usd?: { low: number; high: number }; per?: string }>
  }
}

/** A default the kit ships for this Stack's kind of work, with what it rests on. */
export interface KitDefault {
  key: string
  value: unknown
  basis: Exclude<Basis, { kind: 'yours' }> | null
  empty?: string
}

/** The outcome file as the state document carries it (the kit's `station-outcome.ts`). */
export interface OutcomeState {
  file: string
  value: Outcome | null
  problem: string | null
  work: { name: string; defaults: KitDefault[] } | null
}

/** A published outcome the Stack's release carries, as a picker lists it (the kit's `outcomes.ts`). */
export interface OutcomeChoice {
  id: string
  name: string
  outcome: string
  unit?: string
  check?: string
  price?: string
  /** The listing the site wrote for it: for a list, its filters and its tile. Not part of the outcome. */
  card?: {
    rank: number
    buyer: string
    why: string
    risk: string
    fields: { id: string; name: string; face?: string }[]
    reads: { asks: string; word: string; level: number }[]
    person: { face: string; who: string; said?: string }
  }
}

/** A change to the outcome file, in plain figures. A slot set to null goes back to the default it replaced. */
export interface OutcomePatch {
  /** Start from a published outcome, by its id. With a file on hand it needs `replace`. Nothing else goes with it. */
  from?: string
  replace?: boolean
  outcome?: string
  unit?: string
  check?: string
  bar?: { quality?: { atLeast: number } | null; latency?: { amount: number; unit: 'seconds' | 'minutes' | 'hours' | 'days' } | null; cost?: { usd: number } | null }
}

/** Where a corner stands against the bar (the kit's `triangle.ts`). */
export interface Standing {
  word: 'meets' | 'misses' | 'not settled' | 'no bar'
  says: string
}

/** One set-up as quality, time and cost, as the kit reads its records. */
export interface Corners {
  quality: { cases: number; doneRight: number; trials: number; passed: number; share: number | null; small: boolean; interval: [number, number] }
  latency: { units: number; medianMs: number; slowestTenthMs: number; of: string }
  cost: { units: number; totalUsd: number; perUnitUsd: number | null; perUnitDoneRightUsd: number | null; firstUsd: number | null; repeatUsd: number | null; unpriced: number }
}
export interface Reading extends Corners {
  against: { quality: Standing; latency: Standing; cost: Standing }
  jobs: ({ job: string } & Corners)[]
}

/** Two set-ups compared: the trade in a sentence, naming no winner where the corners disagree. */
export interface Trade {
  quality: { answer: 'a' | 'b' | 'same'; forA: number; forB: number; cases: number; p: number }
  latencyRatio: number | null
  costRatio: number | null
  says: string
}
