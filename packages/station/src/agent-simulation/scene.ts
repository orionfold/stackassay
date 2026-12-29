import type { Scene } from '@stackassay/scenes'
import { label, list, numberWord, plural, pts, read, type LabSample } from './sample'

/** The screening as a scene: the tasks go to the agents and the simulated users, the tools answer from mocks, and the end-state check gives the verdict. */
export function screeningScene(s: LabSample): Scene {
  const r = read(s)
  const a = s.assay
  const agents = r.grid.agents.length
  const sims = r.grid.simulators.length
  const led = r.tops.filter((t) => t.n)
  return {
    title: `${plural(agents, 'agent')} under ${plural(sims, 'simulated user')}`,
    summary: `The lab’s recorded grid: ${plural(r.tasks, 'task')}, ${plural(a.trials, 'trial')} each, ${plural(r.cells, 'cell')}.`,
    entities: [
      { id: 'tasks', kind: 'page', label: `${r.tasks} tasks`, col: 0, row: 1 },
      { id: 'users', kind: 'model', label: `${sims} simulated users`, col: 2, row: 0 },
      { id: 'agents', kind: 'model', label: `${agents} agents`, col: 2, row: 2 },
      { id: 'mocks', kind: 'database', label: 'Mocked tools', col: 4, row: 2 },
      { id: 'check', kind: 'gate', label: 'End-state check', col: 4, row: 0 },
      { id: 'report', kind: 'page', label: 'Verdict', col: 5, row: 1 },
    ],
    links: [
      { from: 'tasks', to: 'users', label: 'scenario' },
      { from: 'users', to: 'agents', label: 'conversation' },
      { from: 'agents', to: 'mocks', label: 'tool calls' },
      { from: 'mocks', to: 'check' },
      { from: 'check', to: 'report' },
    ],
    metrics: [
      { key: 'cells', label: 'Cells on file' },
      { key: 'trusted', label: 'Simulated users trusted' },
    ],
    steps: [
      {
        title: 'Who meets whom',
        chapter: 'setup',
        body: `Each of the ${numberWord(sims)} simulated users is handed a task’s scenario and plays the customer to each of the ${numberWord(agents)} agents. The agent’s tool calls are answered by mocks, and the conversation passes when the end state is the expected one.`,
        state: { users: { badge: `${sims} play the customer` }, mocks: { badge: 'no real system touched' } },
        flows: [
          { path: ['tasks', 'users'], kind: 'request' },
          { path: ['users', 'agents'], kind: 'request' },
          { path: ['agents', 'mocks'], kind: 'request' },
        ],
        metrics: { cells: r.done, trusted: r.trusted.length },
      },
      {
        title: 'The same agent, with the right actions in hand',
        chapter: 'technique',
        body: `The known-better check hands one model each task’s expected actions and runs it again under every simulated user. A simulated user that can tell a better agent scores it higher. ${r.checked.length - r.failedCheck.length} of the ${r.checked.length} did.`,
        state: { agents: { badge: 'handed the expected actions' }, check: { badge: `${r.checked.length - r.failedCheck.length} of ${r.checked.length} told them apart` } },
        flows: [
          { path: ['users', 'agents'], kind: 'request' },
          { path: ['agents', 'mocks'], kind: 'request' },
          { path: ['mocks', 'check'], kind: 'response' },
        ],
        metrics: { cells: r.done, trusted: r.trusted.length },
      },
      {
        title: a.winner ? `${label(s, a.winner)} wins` : 'Every agent led somewhere',
        chapter: 'problem',
        body: `${list(led.map((t) => `${label(s, t.agent)} led under ${plural(t.n, 'simulated user')}`))}. ${r.failedCheck.length} of the ${r.checked.length} simulated users did not rank an agent handed the expected actions higher, and the leads that were left sit inside the ${pts(a.noisePts)}-point noise.`,
        state: { users: { badge: `${r.trusted.length} of ${r.trust.length} trusted` }, report: { badge: a.winner ? 'a winner' : 'no winner' } },
        flows: [
          { path: ['mocks', 'check'], kind: 'response' },
          { path: ['check', 'report'], kind: 'response', label: a.verdict },
        ],
        metrics: { cells: r.done, trusted: r.trusted.length },
      },
    ],
  }
}
