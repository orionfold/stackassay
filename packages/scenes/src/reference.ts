import type { Scene } from './grammar'

/** A hand-written reference scene: the renderer's demo and the tests' fixture. */
export const REFERENCE_SCENE: Scene = {
  title: 'Sticky sessions',
  summary: 'Why a server that keeps sessions in memory pins its users, and what happens when it dies.',
  entities: [
    { id: 'alice', kind: 'user', label: 'Alice', col: 0, row: 1 },
    { id: 'lb', kind: 'balancer', label: 'Load balancer', col: 1, row: 1 },
    { id: 'a', kind: 'server', label: 'Server A', col: 3, row: 0 },
    { id: 'b', kind: 'server', label: 'Server B', col: 3, row: 1 },
    { id: 'c', kind: 'server', label: 'Server C', col: 3, row: 2 },
    { id: 'redis', kind: 'store', label: 'Session store', col: 5, row: 1 },
  ],
  links: [
    { from: 'alice', to: 'lb' },
    { from: 'lb', to: 'a' },
    { from: 'lb', to: 'b' },
    { from: 'lb', to: 'c' },
    { from: 'a', to: 'redis' },
    { from: 'b', to: 'redis' },
    { from: 'c', to: 'redis' },
  ],
  metrics: [
    { key: 'ok', label: 'Alice’s requests OK' },
    { key: 'survives', label: 'Survives losing a server' },
  ],
  steps: [
    { title: 'Alice logs in', chapter: 'setup', body: 'Her request lands on Server A, which keeps her session in its own memory.', state: { a: { badge: 'session: Alice' } }, flows: [{ path: ['alice', 'lb', 'a'], kind: 'request' }], metrics: { ok: '1 / 1', survives: '—' } },
    { title: 'The next request lands on B', chapter: 'problem', body: 'Round robin sends her next request to Server B, which has never heard of her. She looks signed out.', flows: [{ path: ['alice', 'lb', 'b'], kind: 'fail', label: 'no session' }], metrics: { ok: '1 / 2', survives: 'no' } },
    { title: 'Sticky sessions', chapter: 'technique', body: 'The balancer sets a cookie and keeps sending Alice to Server A. She stays signed in.', state: { a: { badge: 'session: Alice' }, lb: { badge: 'sticky: Alice → A' } }, flows: [{ path: ['alice', 'lb', 'a'], kind: 'request' }], metrics: { ok: '3 / 3', survives: 'no' } },
    { title: 'Server A dies', chapter: 'problem', body: 'Everyone pinned to A loses their session. Sticky sessions turned each server into a single point of failure for its users.', state: { a: { status: 'down' } }, flows: [{ path: ['alice', 'lb', 'b'], kind: 'fail', label: 'signed out' }], metrics: { ok: '3 / 4', survives: 'no' } },
    { title: 'A shared session store', chapter: 'solution', body: 'Servers keep sessions in a shared store instead of memory, so any server can handle any request.', state: { a: { status: 'down' }, redis: { badge: 'session: Alice' } }, flows: [{ path: ['alice', 'lb', 'b', 'redis'], kind: 'request' }], metrics: { ok: '5 / 5', survives: 'yes' } },
    { title: 'Recap', chapter: 'recap', body: 'Keep servers stateless: put sessions in a shared store or a signed token, and losing a server no longer signs anyone out.', state: { a: { status: 'down' } }, flows: [{ path: ['alice', 'lb', 'c', 'redis'], kind: 'request' }], metrics: { ok: '6 / 6', survives: 'yes' } },
  ],
}
