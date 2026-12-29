/** Task names and prompts for the UI (the sandbox's task file has no Node dependencies). */
import { HARD_TASKS } from '../../sandbox/hard-tasks'
import { TASKS } from '../../sandbox/tasks'

export type TaskSet = 'starter' | 'hard'
const meta = (set: TaskSet) => (t: { id: string; title: string; prompt: string; files: Record<string, string> }) => ({ id: t.id, set, title: t.title, prompt: t.prompt, files: Object.keys(t.files) })

export const TASKS_META = [...TASKS.map(meta('starter')), ...HARD_TASKS.map(meta('hard'))]
export const setOf = (taskId: string): TaskSet => (taskId.startsWith('h-') ? 'hard' : 'starter')
