/** How a case moved between the retiring model and its successor, from its passes on each side. */
export type Kind = 'held' | 'regression' | 'unsteady' | 'noise' | 'fixed' | 'better-unsteady' | 'fails-both'

export interface Totals {
  /** The model's id on OpenRouter. */
  model: string
  label: string
  passRate: number
  refusals: number
  /** How the 160 JSON answers arrived: bare, inside a code fence, or inside prose. */
  shape: { bare: number; fenced: number; inProse: number }
  usd: number
  usdPerCall: number
  medianMs: number
  outTokens: number
}

export interface SideRow {
  passed: number
  trials: number
  /** Why trials failed, most frequent first. */
  reasons: string[]
  /** The distinct raw answers and how many trials gave each. */
  answers: { text: string; n: number }[]
}

export interface CaseRow {
  id: string
  set: 'triage' | 'tools'
  /** What the product asks the model. */
  ask: string
  /** What the checks expect. */
  want: string
  kind: Kind
  before: SideRow
  after: SideRow
}

export interface Pair {
  id: string
  /** The date the vendor retires the current model. */
  retires: string
  vendor: string
  current: Totals
  candidate: Totals
  trials: number
  counts: Record<Kind, number>
  verdict: 'go' | 'no-go' | 'none'
  reason: string
  notes: string[]
  cases: CaseRow[]
  /** What one run of each model would have shown: passes per trial, and the apparent losses in each of the 16 pairings. */
  oneRun: { current: number[]; candidate: number[]; apparentLosses: number[]; min: number; max: number }
}

export interface Recording {
  recordedOn: string
  /** The engine that ran and graded the records. */
  engine: string
  cases: number
  trials: number
  calls: number
  usd: number
  pairs: Pair[]
}

/** Experiment 6: the Stack's grading against the lab's own grader on the same stored answers. */
export interface StackArm {
  engine: string
  /** Stored answers graded by the lab's own grader. */
  answers: number
  /** Grades compared with the Stack's reports (each model's answers once). */
  compared: number
  /** Model and case pairs where the two graders count a different number of passing trials. */
  differ: { model: string; case: string; title: string; lab: number; stack: number; trials: number }[]
  pairs: { id: string; stackVerdict: string; labVerdict: string; stackLost: number; labLost: number; sameKind: number; cases: number }[]
  /** The lab grader checked on the suite's own expected answers and planted wrong ones. */
  planted: { expected: number; expectedPassed: number; wrong: number; wrongCaught: number }
}

/** Which rewrite: `blind` saw the prompt, the tools and the new model's name; `informed` also saw the lost cases. */
export type PortArm = 'blind' | 'informed'

/** Experiment 4: the no-go successors replayed on a system prompt rewritten for them. */
export interface PromptPort {
  at: string
  /** The model that rewrote the prompts. */
  porter: string
  ports: { arm: PortArm; model: string; suite: 'triage' | 'tools'; before: string; after: string }[]
  cells: {
    arm: PortArm
    /** The successor, and the retiring models it replaces. */
    model: string
    from: string[]
    /** The suites whose prompt was rewritten and replayed. */
    suites: ('triage' | 'tools')[]
    /** Per case: lost before the rewrite, and the successor's passing trials before and after it. */
    cases: { id: string; lost: boolean; before: number; after: number; trials: number }[]
    usd: number
    calls: number
  }[]
}

type RequestCell = { passed: number; rejected: number; trials: number; cut: number }

/** Experiments 7 and 8: request features across all eleven models, and every switch between them. */
export interface Switch {
  recordedOn: string
  trials: number
  requests: { cases: number; calls: number; usd: number }
  suite: { cases: number; calls: number }
  /** A retiring model names the successor its vendor points to. */
  models: { id: string; label: string; vendor: string; successor?: string }[]
  features: {
    id: string
    title: string
    on: 'triage' | 'tools'
    /** The vendors whose migration guides name the feature. */
    guides: string[]
    /** Per model: passing trials, trials the endpoint rejected, and trials cut off at the reply limit. */
    cells: Record<string, RequestCell>
  }[]
  /** The reply-limit cases again with the request adapted, on the models that failed them. `fixes` is the feature adapted. */
  adapted: { calls: number; usd: number; cases: { id: string; title: string; fixes: string; cells: Record<string, RequestCell> }[] }
  /**
   * The Model migration Stack's three request rules, each replayed on the models whose request break it answers:
   * the request changed by the rule, graded by the case's own checks.
   */
  rules: { calls: number; usd: number; rows: { model: string; feature: string; rule: 'prefill' | 'forced tool' | 'reply limit'; passed: number; trials: number }[] }
  /**
   * The sampling features sent to two vendors' own APIs instead of through the gateway. A cell is answered (with
   * its passing trials), rejected by the API with its reason, or not sent because that API has no such parameter.
   */
  direct: {
    recordedOn: string
    calls: number
    trials: number
    usd: number
    models: { id: string; label: string; api: string }[]
    features: { id: string; title: string; cells: Record<string, { state: 'answered' | 'rejected' | 'not sent'; passed: number; trials: number; reason?: string }> }[]
  }
  pairs: {
    from: string
    to: string
    sameVendor: boolean
    /** The successor the vendor names for the retiring model. */
    named: boolean
    /** Both models are current: a switch between vendors with no retirement behind it. */
    latest: boolean
    verdict: 'go' | 'no-go' | 'none'
    /** Cases the old model always passed and the new one always failed, on the 100-case suite. */
    lost: string[]
    unsteady: number
    noise: number
    fixed: number
    passRate: { before: number; after: number }
    /** Request features the old model passed on every trial that the new model rejected, cut off or failed on every trial. */
    breaks: { feature: string; how: 'rejected' | 'cut' | 'failed' }[]
  }[]
}

/** Experiment 9: plans that make fewer calls, replayed on the stored answers and set against all four trials. */
export interface RunPlan {
  models: number
  cases: number
  trials: number
  /** Every ordered pair of models as a switch, old to new, under the lab's go and no-go rule. */
  switches: {
    n: number
    /** The candidate's calls when every trial runs. */
    fullCalls: number
    verdicts: { go: number; 'no-go': number; none: number }
    /** No-goes the early plan ended before every trial (all of them, by construction). */
    endedEarly: number
    noGoCalls: { mean: number; least: number; most: number }
    /** The six switches of Experiment 1, each vendor's named successor. */
    named: { id: string; verdict: string; suspects: number; lost: number; calls: number }[]
  }
  /** Which of two models is better on quality, every pair, read from fewer trials against all of them. */
  quality: {
    pairs: number
    full: { winner: number; same: number }
    byTrials: { trials: number; callsASide: number; same: number; missed: number; extra: number; opposite: number }[]
  }
  /** Cases every other model passed on every trial, per pair, and what the pair's own models did on them. */
  alwaysPassed: { fewestCases: number; mostCases: number; trials: number; failed: number; pairs: number; pairsWithAFailure: number }
  /** Time and cost of a call from the first trial of every case, against all four trials. */
  firstTrial: {
    medianMs: { typical: number; worst: number }
    usdPerCall: { typical: number; worst: number }
    /** The model whose first trial cost most unlike its later ones. */
    repeatCheaper: { model: string; firstUsd: number; lastUsd: number }
  }
}
