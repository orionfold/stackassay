/**
 * Product shots of a Stack's station, placed in a lab story with `:::station <id>` (scripts/stories/compile.ts). The
 * files are served from `public/stations/<stack>/shots/<id>.webp`, taken at twice the size shown.
 */
export interface StationShot {
  id: string
  /** The Stack whose station the shot shows. */
  stack: string
  alt: string
  /** The file's size in pixels; a story shows it at half. */
  w: number
  h: number
  /** A shot of a narrow window, shown at a narrower measure. */
  narrow?: boolean
}

/**
 * What a story says under a Stack's shots, by the Stack's id: where they were taken, and the words of the link to
 * the Stack's station on the site. A Stack's shots need an entry here, and a test holds each to a station that exists.
 */
export const STATION_SHOT_SOURCE: Record<string, { note: string; link: string }> = {
  'model-migration': { note: 'From the station on a repository of Tallowbrook, a made-up business. The runs are real calls to real models.', link: 'The station on a recorded switch' },
  'agent-simulation': { note: 'From the station on the licence desk, the made-up help desk that ships with the Stack as its worked example. The runs are real calls to real models.', link: 'The station on a recorded screening' },
}

/** One Stack's shots, each at the size the showcase is taken at. */
const shotsOf = (stack: string, shots: [id: string, alt: string][]): StationShot[] => shots.map(([id, alt]) => ({ id, stack, alt, w: 2880, h: 1800 }))

// Taken on the showcase's tallowbrook-reception project (synthetic) after a real run from the station on
// 2026-12-02: GPT-5 mini recorded, GPT-6.1 Terra and Gemini 3.8 Flash judged, one request rule replayed.
export const STATION_SHOTS: StationShot[] = [
  ...shotsOf('model-migration', [
    ['journey', 'The Model migration station on the tallowbrook-reception repository. Controls for what the station and Ask may do, then six steps in a row: set up, three models named; your calls, 5 cases; the run, 40 answers on file; the verdict, no-go, 1 lost; what needs you, 1 accepted, 0 not; switch and watch, no name mapped. Below, the heading No-go, and the one call behind it.'],
    ['calls', 'The station’s Your calls step. Five tiles, one per case, each with two rows of four passing trials, and the line The checks hold: 5 of 5 expected answers pass and 8 of 8 planted wrong answers are caught. Buttons to prove the checks, draft more cases from a log, and price the baseline or a candidate’s run.'],
    ['run', 'The station’s run step. Two full bars, the model you run at 20 of 20 calls and the candidate at 20 of 20 calls, the amount taken from the repository’s ledger so far, buttons to record the model you run and judge a candidate, and five tiles of answered calls.'],
    ['verdict', 'The station’s verdict step. No-go: openai/gpt-5-mini passed 100.0% of its trials and google/gemini-3.8-flash 80.0%, and 1 of 5 calls that passed every time on the model you run fails every time on the one you would move to. Below, the next step and the lost call, extract-visit, opened on the answers of the model you would move to.'],
    ['call', 'One lost call in the station. On the left, five tiles sorted into Lost, 1 and Held, 4. On the right, extract-visit at step 4, the check that caught it: the endpoint rejected the request with HTTP 400 because this Gemini model does not support assistant prefill. Below, a grid of what one run of each model would have shown, 1 in every cell.'],
    ['fix', 'The station’s What needs you step. For extract-visit the prefill rule answers the rejected request: send no prefilled answer and ask for the opening in the instruction. Replayed on the candidate, 4 of 4, accepted.'],
    ['switch', 'The station’s Switch and watch step. A table of the names the product sends and the model that answers each: openai/gpt-5-mini set to be answered by openai/gpt-6.1-terra, marked Go, nothing lost on your 5 calls; google/gemini-3.8-flash marked No-go. Below, the change to the config file as one line, with a button to open it in settings.'],
    ['ask', 'The station with Ask open. The question typed is which candidate is safe to move to and what the other one broke on. The answer names openai/gpt-6.1-terra as a go with 0 cases lost and google/gemini-3.8-flash as a no-go on the case extract-visit, lists the records it read, and ends by saying that every number above was checked against them and that it was answered on a Claude Code sign-in.'],
    ['commands', 'The station’s Commands screen. Every command of the Stack as a button under Adopt, Prove, Fix, and Run and watch, with Read the verdict again open as a form with its flags, the line to copy and a Run button.'],
    ['done', 'The station’s list of what has been done in the repository. Twelve commands, newest first, each with its time, whether it was run from the station or from Claude Code, what it cost, and how it ended: validate, baseline, assay, report and adapt, with the verdicts Yes and No.'],
    ['settings', 'The station’s Models and spend settings. One cap for the calendar month across every provider, 20 US dollars by default, the amount taken this month, each provider’s share, and the models this Stack calls with the host each key goes to and the name of its variable, marked set.'],
    ['platform', 'The same station inside Assay Platform, under Platform’s menu. The header line shows the month’s amount against Platform’s 20 dollar cap and that Ask answers on Claude Code. The six steps show the verdict as no-go, 1 lost.'],
  ]),
  // Taken on the showcase's licence-desk project (the Stack's worked example) after a real run on 2026-12-10: an
  // assay of two models with the known-worse arm, a baseline of the reference agent, its quick-refund edit gated.
  ...shotsOf('agent-simulation', [
    ['sim-journey', 'The Agent simulation station on the licence-desk repository. Six steps in a row: set up, 2 agents, 2 simulated users; the tasks, 12 tasks, proved; the run, 6 cells on file; the verdict, no winner; the fix, 0 of 2 named; the gate, a regression. Below, where the repo stands: the last gate said no, a regression against the baseline, with the task refund-moved-licence named.'],
    ['sim-tasks', 'The station’s tasks step. 12 tasks with 29 planted wrong endings. The tasks hold: offline and free, each of the 12 tasks was replayed on the mocks and 29 of 29 planted wrong endings were caught. Buttons to prove the tasks and draft mocks, then the tools and their mocks.'],
    ['sim-verdict', 'The station’s verdict step. No winner: GLM-5.3 Flash and Claude Haiku 5.5 tie under GLM-5.3 Flash. Beside it, who led under each simulated user. Below, the next step, where the last gate said no, and the heading of the quality, time and cost table.'],
    ['sim-trust', 'The verdict step, lower down: which simulated users to trust. A table with GLM-5.3 Flash and Claude Haiku 5.5 as simulated users, the plain agent and the agent handed the expected actions both at 100%, a margin of 0 points, and the agent with the policy withheld at 54.2% and 50%. Both are marked Count. Below, a panel saying no comparison with real conversations is on file.'],
    ['sim-check', 'The station’s fix step. On the left, two failed conversations of the task refund-moved-licence under Claude Haiku 5.5. On the right, the first one opened at step 4, what the check found: the end state is not the expected one, and all 2 expected actions were made.'],
    ['sim-fault', 'The same failed conversation at step 5, whose fault, by the rules. Unclear: no rule fired on this conversation. The agent’s state-changing calls, refund_order and set_auto_renew, are the wrong ending refund-and-renewal-off in the file of planted wrong endings.'],
    ['sim-gate', 'The station’s gate step. The stored baseline: the agent at 100% on both trials under both simulated users, each marked Count, with the criterion for a regression. Below, the changed agent against it, marked Worse: under GLM-5.3 Flash it held at 100%, and under Claude Haiku 5.5 it went from 100% to 91.7%, a drop of 8.3 points past the 5 point threshold, with the task refund-moved-licence lost.'],
  ]),
]

/** A shot's public path. Ids are unique across Stacks. */
export function stationShotPath(id: string): string {
  const s = STATION_SHOTS.find((x) => x.id === id)
  if (!s) throw new Error(`unknown station shot ${id}`)
  return `/stations/${s.stack}/shots/${id}.webp`
}
