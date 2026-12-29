import gen from './roles-lite.gen.json'
import works from './role-works.gen.json'
import { IDEAS, type Idea } from './ideas'

/**
 * Role profiles: how a job is changing, as a short list of jobs traced across eras. Every line stands on a quote
 * found word for word in a public page, with its publisher, date and address. The two files are written by the
 * business OS (`pnpm roles:publish` there) from records whose quotes were checked, and are never edited by hand:
 * `roles-lite.gen.json` is the short form this module reads (a role's jobs by name and its counts, light enough for
 * every page's script), and `roles.gen.json` holds every line, quote and source (`./roles-full`, which only a role's
 * own page loads; `registerRoleDocs` hands it in).
 */
export type RoleChange = 'new' | 'changed' | 'persisted' | 'faded'
export interface RoleSource { id: string; url: string; title: string; publisher: string; author?: string; date: string; kind: string; note?: string }
export interface RoleLine { text: string; quote: string; source: string }
export interface RoleEra { id: string; name: string; from: string; to: string; why: string }
export interface RoleSplit { name: string; text: string; quote: string; source: string }
export interface RoleJob { id: string; name: string; what: string; change: RoleChange; eras: Record<string, RoleLine[]> }
/** A brief this role's jobs answer: how many of the capabilities the brief takes, and which jobs answer them. */
export interface RoleBrief { slug: string; met: number; of: number; jobs: string[] }
export interface Role {
  role: string
  title: string
  summary: string
  reviewed: string
  eras: RoleEra[]
  jobs: RoleJob[]
  splits: RoleSplit[]
  sources: RoleSource[]
  notFound: string[]
  briefs: RoleBrief[]
}
/** A role in short: what a list of roles, the menu and a brief's page show of it. */
export interface RoleCard {
  role: string
  title: string
  summary: string
  reviewed: string
  jobs: { id: string; name: string; change: RoleChange }[]
  /** How many sources it rests on, how many lines it holds, and the years its eras span. */
  sources: number
  lines: number
  span: string
  briefs: RoleBrief[]
}

export const ROLES = (gen as unknown as { roles: RoleCard[] }).roles
export const roleBySlug = (slug: string): RoleCard | undefined => ROLES.find((r) => r.role === slug)

let DOCS: Role[] = []
/** Hand in the full records (`./roles-full`): the hub does it before a role's page is drawn. */
export const registerRoleDocs = (docs: Role[]): void => { DOCS = docs }
export const roleDoc = (slug: string): Role | undefined => DOCS.find((r) => r.role === slug)

/**
 * A person whose published works show a role's jobs: the founder's, counted per job by the business OS
 * (`role-works.gen.json`, written by `pnpm profile:publish` there, never by hand). A job with no work has no entry,
 * and a role under the profile's cut has none at all.
 */
export const ROLE_WORKS = works as { person: string; path: string; roles: Record<string, Record<string, number>> }
/** How many of that person's works show this job of this role, and where the list is; nothing when there are none. */
export const roleJobWorks = (role: string, job: string): { person: string; works: number; path: string } | undefined => {
  const n = ROLE_WORKS.roles[role]?.[job]
  return n ? { person: ROLE_WORKS.person, works: n, path: `${ROLE_WORKS.path}#roles/${role}/${job}` } : undefined
}

export const ROLE_CHANGE_WORD: Record<RoleChange, string> = { new: 'New', changed: 'Changed', persisted: 'Unchanged', faded: 'Fading' }
/** New first, then changed, then what stayed, then what is going. */
export const ROLE_CHANGE_ORDER: RoleChange[] = ['new', 'changed', 'persisted', 'faded']
export const roleJobsBy = <J extends { change: RoleChange }>(r: { jobs: J[] }): [RoleChange, J[]][] => ROLE_CHANGE_ORDER.map((c) => [c, r.jobs.filter((j) => j.change === c)] as [RoleChange, J[]]).filter(([, list]) => list.length)
export const roleTally = (r: { jobs: { change: RoleChange }[] }): string => roleJobsBy(r).map(([c, list]) => `${list.length} ${ROLE_CHANGE_WORD[c].toLowerCase()}`).join(', ')

/**
 * Each role's face. The people pictured are AI-generated models, not customers. A role whose title is the person
 * already shown on a brief (`IDEA_CAST`: the compliance officer, the paralegal, the marketing operations lead, the
 * support lead) is that person, so one face stands for one role across briefs and roles. A role added later is
 * given a face here in the change that adds it.
 */
export const ROLE_FACE: Record<string, string> = {
  'forward-deployed-engineer': 'sage', 'product-manager-ai': 'reed',
  'ai-engineer': 'lark', 'software-engineer': 'juno', 'data-analyst': 'pip', 'product-designer': 'quill', 'engineering-manager': 'ivy',
  'solutions-engineer': 'rio', 'account-executive': 'wren', 'customer-success-manager': 'bram', 'customer-support-lead': 'atlas', 'marketing-operations-lead': 'sprout',
  'content-marketer': 'fern', recruiter: 'kite', accountant: 'page', 'financial-analyst': 'loom', paralegal: 'tally',
  'compliance-officer': 'orri', 'supply-chain-manager': 'sol', 'healthcare-administrator': 'cove', 'management-consultant': 'moss', 'solo-founder': 'flint',
}
export const roleFace = (slug: string): string => ROLE_FACE[slug] ?? 'moss'
/** The role profile of a person shown on a brief, where their title is one. */
export const ROLE_OF_FACE: Record<string, string> = { orri: 'compliance-officer', tally: 'paralegal', sprout: 'marketing-operations-lead', atlas: 'customer-support-lead' }

/** The briefs a role's jobs answer, the fullest first. */
export const roleIdeas = (r: { briefs: RoleBrief[] }): { idea: Idea; met: number; of: number }[] =>
  r.briefs.flatMap((b) => { const idea = IDEAS.find((i) => i.slug === b.slug); return idea ? [{ idea, met: b.met, of: b.of }] : [] })
/** The roles whose jobs answer a brief, the fullest first, six at most, with the jobs that answer it. */
export const rolesForIdea = (slug: string, most = 6): { role: RoleCard; met: number; of: number; jobs: string[] }[] =>
  ROLES.flatMap((role) => { const b = role.briefs.find((x) => x.slug === slug); return b ? [{ role, met: b.met, of: b.of, jobs: role.jobs.filter((j) => b.jobs.includes(j.id)).map((j) => j.name) }] : [] })
    .sort((a, b) => b.met - a.met)
    .slice(0, most)
