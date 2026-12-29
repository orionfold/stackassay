/**
 * The factory task set: six small Python repos, each with a backlog ticket written three ways (thin, normal,
 * detailed) and a hidden check. The check tests only rules written in the repo's own docs, plus plain edge cases,
 * so a careful agent can pass from any ticket; the tickets differ in how much they point at those rules.
 *
 * Each task is a folder under tasks/: task.json (tickets), repo/ (what the agent sees), solution/ (files that
 * overlay repo/ to make a reference solution, used only by tests), check.py (runs in the offline grader with the
 * harness lab's CHECK_PRELUDE; never copied into the workspace).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CHECK_PRELUDE } from '../../harness-lab/sandbox/tasks'

export type TicketLevel = 'thin' | 'normal' | 'detailed'
export const TICKET_LEVELS: TicketLevel[] = ['thin', 'normal', 'detailed']

export interface FactoryTask {
  id: string
  title: string
  area: string
  tickets: Record<TicketLevel, string>
  /** path → contents: the repo the agent starts from. */
  files: Record<string, string>
  /** path → contents: overlays `files` to give a reference solution (tests only). */
  solution: Record<string, string>
  /** The hidden check, with the prelude (fail/ok/run/call and the grader nonce). */
  check: string
}

const DIR = join(dirname(fileURLToPath(import.meta.url)), 'tasks')

function readTree(root: string): Record<string, string> {
  const out: Record<string, string> = {}
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name)
      if (statSync(p).isDirectory()) walk(p)
      else out[relative(root, p)] = readFileSync(p, 'utf8')
    }
  }
  walk(root)
  return out
}

export function loadTasks(): FactoryTask[] {
  return readdirSync(DIR)
    .filter((n) => n.startsWith('f-'))
    .sort()
    .map((id) => {
      const meta = JSON.parse(readFileSync(join(DIR, id, 'task.json'), 'utf8')) as Omit<FactoryTask, 'files' | 'solution' | 'check'>
      if (meta.id !== id) throw new Error(`task.json id ${meta.id} does not match its folder ${id}`)
      return {
        ...meta,
        files: readTree(join(DIR, id, 'repo')),
        solution: readTree(join(DIR, id, 'solution')),
        check: `${CHECK_PRELUDE}\n${readFileSync(join(DIR, id, 'check.py'), 'utf8')}`,
      }
    })
}
