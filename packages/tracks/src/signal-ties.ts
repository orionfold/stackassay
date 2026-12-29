import { BRIDGE_ROWS, briefBridge } from './bridge-lite'
import { IDEAS, type Idea } from './ideas'
import { signalById, type SignalClaim } from './signals'

/**
 * Where a trend read meets a published idea brief, by what both say (2026-12-06). A join, with no model call:
 *
 *   field  a claim is about a field of work (`bears.fields`) and the brief is in that field. It stands alone.
 *   task   the brief is in the claim's field, and one of its own tasks is on a capability row the claim is about
 *          (`bears.rows`; the brief's rows are the ones two readers matched by its task). The task is quoted.
 *
 * A row shared without the field lists nothing: a row is a family of work, and a claim about mathematics is not
 * about a tax filing because both take reasoning. It says which claim and which brief are about the same work. It
 * does not say what the trend does to the business.
 */
export interface FieldMeeting {
  field: string
  /** The read's claims about this field, in the read's order. */
  claims: SignalClaim[]
  /** The published briefs in the field, in the order of the list, each with its tasks of a kind a claim here is about. */
  briefs: { idea: Idea; tasks: { row: string; rowName: string; words: string; claims: string[] }[] }[]
}

export const READ_TIE_RULE = {
  field: 'A claim that is about a field of work is listed with the published briefs in that field.',
  task: 'Where a brief in the claim’s field has a task on a capability the claim is about, the task is quoted in the brief’s words.',
  never: 'A shared capability without the field lists nothing, and no tie says what a trend does to a business.',
}

/** The fields a read's claims are about that have a published brief, most claims first, with their claims and briefs. */
export function readMeetsBriefs(signalId: string): FieldMeeting[] {
  const claims = signalById(signalId)?.claims.filter((c) => c.bears?.fields.length) ?? []
  const fields = [...new Set(claims.flatMap((c) => c.bears!.fields))]
  return fields
    .map((field) => {
      const about = claims.filter((c) => c.bears!.fields.includes(field))
      const briefs = IDEAS.filter((i) => i.fields.includes(field)).map((idea) => {
        const b = briefBridge(idea.slug)
        const rows = b.matched ? b.rows : []
        const tasks = BRIDGE_ROWS.filter((r) => rows.includes(r.id))
          .map((r) => ({ row: r.id, rowName: r.name, words: b.words[r.id], claims: about.filter((c) => c.bears!.rows.includes(r.id)).map((c) => c.id) }))
          .filter((t) => t.claims.length)
        return { idea, tasks }
      })
      return { field, claims: about, briefs }
    })
    .filter((m) => m.briefs.length)
    .sort((a, b) => b.claims.length - a.claims.length)
}
