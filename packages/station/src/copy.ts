/**
 * The words a station's page opens and closes with, per Stack, so the site's page, its HTML entry and its share card
 * say the same thing. A Stack with no entry here has no station on the site yet.
 */
export interface StationCopy {
  /** The Stack's id in @stackassay/tracks. */
  stack: string
  /** The browser title and the search result. */
  title: string
  description: string
  headline: string
  /** The job in one sentence, the first line under the headline, set in the ink of the headline. */
  hook: string
  lede: string[]
  /** What a host that carries the station (Assay Platform) says around it, in this Stack's own words. */
  host: {
    /** The link from a project's own station back to the recording. */
    recording: string
    /** The heading over the owner's own projects, under the recording. */
    own: string
    /** What a project's own station shows, after "that project’s own". */
    holds: string
  }
}

export const STATIONS: StationCopy[] = [
  // In the Stacks' own order (packages/tracks), which the site's menu follows.
  {
    stack: 'agent-simulation',
    title: 'Agent simulation station, a recorded screening to play | Stack Assay',
    description: 'Three agents met five simulated users on the same 40 tasks. Each agent topped a leaderboard, and three of the five simulated users failed a check. Play the recording.',
    headline: 'Every agent won. It depended on who played the customer.',
    hook: 'Screen every change to your customer-facing agent against simulated customers before a real one meets it, on one screen where whoever decides can read each failure and whose fault it was.',
    lede: [
      'Teams now screen a support agent against simulated customers before real ones meet it. Our lab ran three agents against five simulated users on the same 40 retail tasks. Haiku topped two leaderboards, GLM two and DeepSeek one. Each agent’s score moved 12.5 to 17.5 points with the simulated user, about the size of the swing between two trials of the same pair. Three of the five simulated users ranked an agent that was handed the right actions no higher than the same agent without them. A team that trusted one simulated user would have named a winner that the next one reverses.',
      'This is that run in the agent simulation Stack’s station, the screen where a screening is set up, run and judged. Step through it the way you would with your own agent, tools and tasks. It is a recording, and nothing here calls a model.',
    ],
    host: { recording: 'The recorded screening', own: 'The station on your own agent', holds: 'tasks, runs and verdict' },
  },
  {
    stack: 'model-migration',
    title: 'Model migration station, a recorded switch you can play | Stack Assay',
    description: 'A retiring model and its named successor answered the same 100 calls four times each. The pass rate held and eight calls were lost. Play the recording.',
    headline: 'The pass rate held. Eight calls did not.',
    hook: 'Replay your own calls on the next model before you switch, on one screen where whoever signs off can see go or no-go and every call that breaks.',
    lede: [
      'Google set 1 December 2026 as the retirement date for Gemini 2.5 Flash and named a successor. Our lab ran both on the same 100 calls, four times each. They passed 79.5% and 80.0% of trials, and 8 calls that passed every time on the old model fail every time on the new one. A team that compared pass rates would have switched.',
      'This is that run in the model migration Stack’s station, the screen where a switch is set up, run and judged. Step through it the way you would on your own calls. It is a recording, and nothing here calls a model.',
    ],
    host: { recording: 'The recorded switch', own: 'The station on your own calls', holds: 'cases, runs and verdict' },
  },
]

export const stationCopy = (stack: string) => STATIONS.find((s) => s.stack === stack)
