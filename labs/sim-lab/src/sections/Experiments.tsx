import { Cite, ExperimentSection, Panel } from '@stackassay/lab-kit'
import { agentSimulation } from '@stackassay/tracks'
import type { ReactNode } from 'react'
import { ConversationViewer, GridTable, NotRecorded, RECORD, shortLabel } from '../components'
import { accessPath, leaderboards, persona, publicNoise, publicSwitch, sameFamily, simulatorProfile, spend, spreadByAgent, stackArmRows, tauMatrix, tester } from '../lib/analysis'
import { pct, usd } from '../lib/format'
import { PUBLIC, RECORDING, STACK_ARM, TRIALS } from '../traces'

const exp = (id: string) => agentSimulation.experiments.find((e) => e.id === id)!
const signed = (x: number) => `${x > 0 ? '+' : ''}${x.toFixed(1)} pts`

const SETUP = (
  <>
    Every run is Sierra’s <Cite href="https://github.com/sierra-research/tau2-bench">τ²-bench 2.0.0</Cite> on its 40 retail test tasks, unmodified except one config line that sends its assertion judge (used on 11 of the tasks) through OpenRouter: a simulated customer with a hidden goal talks to an agent that holds the store’s policy and tools over a mock order database. τ²-bench scores the run by the database’s end state and the required actions, not by a judge. Each cell runs in the harness lab’s locked-down Docker sandbox; model calls leave only through the egress gateway, and costs come from OpenRouter’s generation records.
  </>
)

function Table({ head, rows, caption, title }: { head: string[]; rows: ReactNode[][]; caption?: string; title: string }) {
  return (
    <Panel className="overflow-x-auto p-4">
      <h3 className="font-semibold text-ink">{title}</h3>
      {caption && <p className="mt-0.5 text-xs text-ink-3">{caption}</p>}
      <table className="mt-2 w-full min-w-[36rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-3">
            {head.map((h, i) => (
              <th key={h} className={`py-1 font-medium ${i ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono text-xs tabular-nums text-ink-2">
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {r.map((v, j) => (
                <td key={j} className={j ? 'text-right' : 'py-1.5 font-sans text-ink'}>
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

export function WinnerFlip() {
  const e = exp('winner-flip')
  const boards = leaderboards(RECORDING)
  const taus = tauMatrix(RECORDING)
  const spread = spreadByAgent(RECORDING)
  const profile = simulatorProfile(RECORDING).filter((p) => p.runs)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Teams pick an agent by its simulation score, and vendors sell that score as a forecast of production. Published work shows the simulator moves the score: with the agent fixed, swapping the simulated user shifted mean reward by <Cite href="https://arxiv.org/abs/2609.38043v1">15.2 points</Cite>, and simulated users let agents pass more often than <Cite href="https://arxiv.org/html/2603.11245v2">451 real people</Cite> did (up to 77.8% against 63.6%). Nobody had published whether it changes which agent wins. Here three agent models (Claude Haiku 5.5, DeepSeek V4.1 Flash and GLM-5.3 Flash, the cheapest) each meet five simulated users: Haiku 5.5 on the Claude Code plan, GPT-6 Luna, DeepSeek V4.1 Flash, Qwen3.8 Flash and GLM-5.3 Flash. All are small, cheap models from five vendors, the kind a team would run thousands of screens on; τ²-bench’s 1.x default user, GPT-4.1, costs 20 to 50 times as much per token and was left out. {SETUP}
        </>
      }
    >
      {!boards.length ? (
        <NotRecorded command={`${RECORD} -- --plan grid`} />
      ) : (
        <div className="space-y-4">
          <GridTable />
          <Table
            title="Leaderboard under each simulated user"
            caption="Agents in order of pass rate. A tie for first is shown as a tie."
            head={['Simulated user', 'Top agent', 'Full order']}
            rows={boards.map((b) => [shortLabel(b.user), b.top.map(shortLabel).join(' and '), b.order.map((a) => `${shortLabel(a)} ${pct(b.scores[a])}`).join(', ')])}
          />
          <Table
            title="Do two simulators agree on the order?"
            caption="Kendall τ between leaderboards: 1 is the same order, 0 unrelated, −1 reversed. Three agents give three pairs, so one swapped pair moves τ by 0.67; a tie in either order gives ±0.82."
            head={['Simulator A', 'Simulator B', 'Kendall τ']}
            rows={taus.map((t) => [shortLabel(t.a), shortLabel(t.b), t.tau.toFixed(2)])}
          />
          <Table
            title="How far one agent’s score moves with the simulator"
            head={['Agent', 'Lowest', 'Highest', 'Spread']}
            rows={spread.map((s) => [shortLabel(s.agent), pct(s.min), pct(s.max), `${s.spreadPts.toFixed(1)} pts`])}
          />
          <Table
            title="How each simulated user behaves"
            caption="Pooled over the three agents. Volunteered: the opening message already held an order id, email or zip before the agent asked. Cost is the simulator’s side only, list price."
            head={['Simulated user', 'Conversations', 'User turns (mean)', 'Volunteered', 'Hit max steps', 'User cost per conversation']}
            rows={profile.map((p) => [shortLabel(p.user), p.runs, p.meanUserTurns.toFixed(1), pct(p.volunteered), pct(p.maxSteps), usd(p.userUsdPerConv)])}
          />
          <ConversationViewer cells={RECORDING.cells.filter((c) => c.agentKind === 'llm_agent' && c.persona === 'default')} />
        </div>
      )}
    </ExperimentSection>
  )
}

export function SameFamily() {
  const e = exp('same-family')
  const rows = sameFamily(RECORDING).filter((r) => r.ownUsers.length)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          A vendor’s simulator may suit its own agent: same training data, same habits of phrasing. <Cite href="https://arxiv.org/pdf/2610.19638">One paper</Cite> checked a single pairing. The grid already holds the test: each agent met a simulated user from its own vendor and four from others (GPT-6 Luna and Qwen3.8 Flash are simulators only). Haiku’s own-vendor user is Haiku on the Claude Code plan, so its row also carries the access-path difference in Experiment 5. Read from the same runs as Experiment 1.
        </>
      }
    >
      {!rows.length ? (
        <NotRecorded command={`${RECORD} -- --plan grid`} />
      ) : (
        <Table
          title="Own-vendor simulated user against the others"
          caption="Mean pass rate. With 40 tasks per cell, a difference under about 13 points is within single-trial noise (see Experiment 5)."
          head={['Agent', 'Own-vendor users', 'Own vendor', 'Other vendors', 'Difference']}
          rows={rows.map((r) => [shortLabel(r.agent), r.ownUsers.map(shortLabel).join(', '), pct(r.own), pct(r.others), signed(r.deltaPts)])}
        />
      )}
    </ExperimentSection>
  )
}

export function TersePersona() {
  const e = exp('terse-user')
  const rows = persona(RECORDING).filter((r) => r.recorded)
  const before = rows.map((r) => [r.agent, r.default.rate] as const)
  const after = rows.map((r) => [r.agent, r.minimal.rate] as const)
  const order = (xs: readonly (readonly [string, number])[]) => [...xs].sort((a, b) => b[1] - a[1]).map(([a]) => shortLabel(a)).join(', ')
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Real customers say less than simulated ones: simulated users asked questions in 18.8% of turns against 9.8% for people, and were polite twice as often (<Cite href="https://arxiv.org/html/2601.17087v2">Lost in Simulation</Cite>). τ²-bench 2.0 ships a terse persona (<code>verbosity: minimal</code>: one- or two-word answers when enough). Same simulator (Haiku 5.5 on the Claude Code plan), the DeepSeek and GLM agents, same tasks, persona on and off. Does a less helpful user only lower every score, or reorder the agents?
        </>
      }
    >
      {!rows.length ? (
        <NotRecorded command={`${RECORD} -- --plan persona`} />
      ) : (
        <div className="space-y-4">
          <Table
            title="Default persona against the terse persona"
            head={['Agent', 'Default', 'Terse', 'Change', 'User turns, default', 'User turns, terse', 'Volunteered, default', 'Volunteered, terse']}
            rows={rows.map((r) => [shortLabel(r.agent), pct(r.default.rate), pct(r.minimal.rate), signed((r.minimal.rate - r.default.rate) * 100), r.turnsDefault.toFixed(1), r.turnsMinimal.toFixed(1), pct(r.volDefault), pct(r.volMinimal)])}
          />
          <Panel className="p-4 text-sm text-ink-2">
            Order with the default persona: {order(before)}. With the terse persona: {order(after)}.
          </Panel>
          <ConversationViewer cells={RECORDING.cells.filter((c) => c.persona === 'minimal')} />
        </div>
      )}
    </ExperimentSection>
  )
}

export function KnownBetter() {
  const e = exp('known-better')
  const rows = tester(RECORDING).filter((r) => r.recorded)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Without real users, a simulator can still be checked the way <Cite href="https://usersim.ai/files/aaai2024-tutorial.pdf">Balog and Zhai</Cite> suggest: give it two agents whose order is known, and see whether it ranks them that way. τ²-bench ships the known-better agent: <code>llm_agent_gt</code> is the same model handed the task’s expected actions. Here GLM-5.3 Flash runs with and without them under each simulated user, on the tasks the ground-truth agent accepts. A simulator that cannot separate them cannot be trusted to separate two real candidates.
        </>
      }
    >
      {!rows.length ? (
        <NotRecorded command={`${RECORD} -- --plan tester`} />
      ) : (
        <div className="space-y-4">
          <Table
            title="GLM-5.3 Flash with and without the expected actions"
            caption="Pass rate on the tasks both ran. One trial each, so a margin under about 13 points is within noise."
            head={['Simulated user', 'Tasks', 'Plain agent', 'Given the actions', 'Margin', 'Ranks them right']}
            rows={rows.map((r) => (r.recorded ? [shortLabel(r.user), r.tasks, pct(r.plain.rate), pct(r.gt.rate), signed(r.marginPts), r.passes ? 'Yes' : 'No'] : []))}
          />
          <ConversationViewer cells={RECORDING.cells.filter((c) => c.agentKind === 'llm_agent_gt')} />
        </div>
      )}
    </ExperimentSection>
  )
}

const PUBLIC_LABEL: Record<string, string> = {
  'claude-3-7-sonnet-20250219': 'Claude 3.7 Sonnet',
  'gpt-4.1-2025-04-14': 'GPT-4.1',
  'gpt-4.1-mini-2025-04-14': 'GPT-4.1 mini',
  'o4-mini-2025-04-16': 'o4-mini',
}
const pub = (id: string) => PUBLIC_LABEL[id] ?? id

export function NoiseAndCost() {
  const e = exp('noise-cost')
  const rows = publicNoise(PUBLIC.agents)
  const switches = publicSwitch(PUBLIC.agents)
  const ownNoise = publicNoise(TRIALS)
  const ownSwitches = publicSwitch(TRIALS)
  const range = (xs: number[]) => (Math.min(...xs) === Math.max(...xs) ? String(xs[0]) : `${Math.min(...xs)} to ${Math.max(...xs)}`)
  const ap = accessPath(RECORDING)
  const s = spend(RECORDING)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Simulated conversations are not deterministic even at temperature 0: providers batch requests, and the user and agent feed each other. τ-bench introduced <Cite href="https://arxiv.org/abs/2406.12045">pass^k</Cite>, the chance that k tries of a task all pass, for this reason. Repeat trials cost money, so this experiment reads them for free from <Cite href="https://github.com/sierra-research/tau2-bench">τ²-bench’s own published runs</Cite>: four agents, four trials each, on the same 40 retail tasks with GPT-4.1 as the user. It also runs one simulator model through two access paths, and counts the cost of every call in the recording, including calls in conversations that later failed.
        </>
      }
    >
      <div className="space-y-4">
        {rows.length ? (
          <Table
            title="Trial-to-trial noise in τ²-bench’s published runs"
            caption="Same agent, same simulator, same tasks, four trials. Mixed: tasks that passed in some trials and failed in others."
            head={['Agent', 'Tasks', 'Lowest trial', 'Highest trial', 'Mixed tasks', 'pass^1', 'pass^2', 'pass^4']}
            rows={rows.map((r) => [pub(r.agent), r.tasks, pct(r.trialMin), pct(r.trialMax), `${r.mixed} of ${r.tasks}`, pct(r.pass1), pct(r.pass2), pct(r.pass4)])}
          />
        ) : (
          <NotRecorded command="pnpm --filter sim-lab import:public" />
        )}
        {switches.length ? (
          <>
            <Table
              title="A model switch, read from one trial and from four"
              caption="The same published runs, one agent model against another. Lost: tasks that passed before the switch and failed after it. One trial compares the first trial of each; all four counts only tasks that passed every trial before and failed every trial after."
              head={['Switch', 'Lost, one trial', 'Gained, one trial', 'Lost, all four trials']}
              rows={switches.map((r) => [`${pub(r.from)} to ${pub(r.to)}`, `${r.lostOnce} of ${r.tasks}`, `${r.gainedOnce} of ${r.tasks}`, `${r.lostEvery} of ${r.tasks}`])}
            />
            <Panel className="p-4 text-sm text-ink-2">
              One run before a model switch and one after overstates what broke. Across the {switches.length} switches, a single trial shows {Math.min(...switches.map((r) => r.lostOnce))} to {Math.max(...switches.map((r) => r.lostOnce))} tasks lost; with four trials on each side, {Math.min(...switches.map((r) => r.lostEvery))} to {Math.max(...switches.map((r) => r.lostEvery))} failed every time after passing every time before. Repeat the old model before judging the new one.
            </Panel>
          </>
        ) : null}
        {ownSwitches.length ? (
          <>
            <Table
              title="Trial-to-trial noise in this lab’s runs, on current models"
              caption="Four trials of each agent on the same 40 tasks, with Haiku 5.5 on the Claude Code plan as the simulated user."
              head={['Agent', 'Tasks', 'Lowest trial', 'Highest trial', 'Mixed tasks', 'pass^1', 'pass^2', 'pass^4']}
              rows={ownNoise.map((r) => [shortLabel(r.agent), r.tasks, pct(r.trialMin), pct(r.trialMax), `${r.mixed} of ${r.tasks}`, pct(r.pass1), pct(r.pass2), pct(r.pass4)])}
            />
            <Table
              title="A switch between current models, read from one trial and from four"
              caption="This lab’s runs. Lost: tasks that passed before the switch and failed after it. One trial compares the first trial of each; all four counts only tasks that passed every trial before and failed every trial after."
              head={['Switch', 'Lost, one trial', 'Gained, one trial', 'Lost, all four trials']}
              rows={ownSwitches.map((r) => [`${shortLabel(r.from)} to ${shortLabel(r.to)}`, `${r.lostOnce} of ${r.tasks}`, `${r.gainedOnce} of ${r.tasks}`, `${r.lostEvery} of ${r.tasks}`])}
            />
            <Panel className="p-4 text-sm text-ink-2">
              The same holds on current models. Across these {ownSwitches.length} switches, one trial of each shows {range(ownSwitches.map((r) => r.lostOnce))} tasks lost; four trials of each leave {range(ownSwitches.map((r) => r.lostEvery))} that failed every time after passing every time before.
            </Panel>
          </>
        ) : null}
        {ap ? (
          <>
            <Table
              title="One simulator model, two access paths"
              caption="Haiku 5.5 as the simulated user for the GLM-5.3 Flash agent, through the API and through the Claude Code plan. The plan route sends earlier turns as one transcript prompt and has no temperature setting."
              head={['Access path', 'Pass rate', 'User turns (mean)', 'User cost per conversation']}
              rows={[
                ['API (OpenRouter)', pct(ap.api.rate), ap.turnsApi.toFixed(1), usd(ap.apiUserUsdPerConv)],
                ['Claude Code plan (bridge)', pct(ap.plan.rate), ap.turnsPlan.toFixed(1), 'In the plan'],
              ]}
            />
            <Panel className="p-4 text-sm text-ink-2">
              The two paths agree on {ap.agree} of {ap.tasks} tasks; the plan path scores {Math.abs(ap.deltaPts).toFixed(1)} points {ap.deltaPts < 0 ? 'lower' : 'higher'}. The access path is part of the simulator, so record it with the score.
            </Panel>
          </>
        ) : (
          <NotRecorded command={`${RECORD} -- --plan access`} />
        )}
        <Panel className="p-4 text-sm text-ink-2">
          The whole recording: {s.convs.toLocaleString('en-US')} conversations and {s.calls.toLocaleString('en-US')} model calls for {usd(s.total)} on OpenRouter, {(s.perConv * 100).toFixed(2)}¢ a conversation on average.
        </Panel>
      </div>
    </ExperimentSection>
  )
}

const KIND: Record<string, string> = { plain: '', 'known-better': 'Ground-truth ' }

export function StackArm() {
  const e = exp('stack-arm')
  const rows = STACK_ARM ? stackArmRows(RECORDING, STACK_ARM) : []
  const total = rows.reduce((s, r) => s + r.usd, 0)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Stack Assay publishes an agent simulation Stack built on this lab’s recommendation: the same pinned τ²-bench, a domain built from a team’s own tools, two simulated users from different vendors, the known-better check, and a verdict that names a winner only above the noise. Here it ran its own <code>sim assay</code> on the same 40 retail tasks with DeepSeek V4.1 Flash and GLM-5.3 Flash as the agents, the closest pair in Experiment 1, under its defaults: GLM-5.3 Flash and Claude Haiku 5.5 (through the API) as simulated users. Its code is not in this repo; its results are shown whether they flatter it or not.
        </>
      }
    >
      {!STACK_ARM ? (
        <NotRecorded command="pnpm --filter sim-lab exec tsx scripts/import-stack-runs.ts <sim assay records>" />
      ) : (
        <div className="space-y-4">
          <Table
            title={`${STACK_ARM.stack} beside the lab’s own cells`}
            caption="Pass rate on the 40 tasks, one trial each. Lab: the same agent, simulated user and agent kind recorded by this lab’s grid, where it ran one. Tasks alike: tasks both scored the same way."
            head={['Agent with simulated user', 'Stack', 'Lab', 'Tasks alike', 'Cost']}
            rows={rows.map((r) => [`${KIND[r.kind]}${shortLabel(r.agent)} with ${shortLabel(r.simulator)}`, pct(r.stack.rate), r.lab ? pct(r.lab.rate) : '—', r.shared ? `${r.agree} of ${r.shared}` : '—', usd(r.usd)])}
          />
          <Panel className="p-4 text-sm text-ink-2">
            The Stack’s verdict: {STACK_ARM.verdict.winner ? `${shortLabel(STACK_ARM.verdict.winner)} wins.` : 'no winner.'} {STACK_ARM.verdict.reason}. Simulated users that passed its known-better check: {STACK_ARM.trusted.map(shortLabel).join(' and ') || 'none'}; the lead an agent had to beat was {STACK_ARM.noisePts} points. The run cost {usd(total)} on OpenRouter.
          </Panel>
        </div>
      )}
    </ExperimentSection>
  )
}
