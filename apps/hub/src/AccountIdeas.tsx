import { deleteSavedRead, keepReadNow, readCounts, readerSite, savedPart, useReaderAccount, useReaderRead, type ReaderRead } from '@stackassay/lab-kit'
import { hubUrl, ReadSteps, useIdeaChanges } from '@stackassay/pages'
import { fieldName, matchBrings, matchIdea, IDEA_QUESTIONS_SHORT, IDEA_RUBRIC, ideaBySlug, leftToFind, lensScore, readWord, unseenLines, yourRead, type Idea, type Lens, type ServedChange } from '@stackassay/tracks'
import { BookmarkCheck } from 'lucide-react'
import { useState } from 'react'
import { link, primary, secondary } from './ui'

/**
 * Your ideas, on the account (ADR 0042): the read a reader saved from the idea briefs. Each idea they answered on or
 * shortlisted, their own read on its three questions, and what is still unchecked on it; what they said they bring;
 * and the two things that make it theirs, Download and Delete. A brief that changed since its reader looked says what
 * changed, in its own row, until they open it (the record at /ideas/changes.json). A signed-in address that never saved a read sees how
 * to, and nothing of a read in its browser is sent until it presses Save.
 */

/** One place for the words, so a test and the prose check read what ships. */
export const ACCOUNT_IDEAS_COPY = {
  title: 'Your ideas',
  lede: 'The ideas you answered on or shortlisted, with your own read on each. Open one to go on from where you stopped.',
  none: 'Nothing is saved yet. Open any idea brief, answer its questions for yourself, and press Save under Keep your read.',
  noneCta: 'Browse the ideas',
  local: 'This browser holds a read that is not saved to your account, and nothing of it has been sent to us.',
  localCta: 'Save to my account',
  factsOnly: 'Your account keeps what you bring. Answer a brief’s questions or shortlist one, and it shows here.',
  answered: (n: number, of: number) => `${n} of ${of} answered`,
  left: (n: number) => (n ? `${n} still to find out` : 'nothing left unchecked'),
  shortlisted: 'On your shortlist',
  changed: 'Changed since you looked.',
  changedCount: (n: number) => (n === 1 ? 'One change since you looked' : `${n} changes since you looked`),
  noAnswer: 'No answer yet',
  question: 'Question',
  ours: 'Our read',
  yours: 'Yours',
  compare: 'Compare them on Ideas',
  bring: 'What you bring',
  bringNone: 'You have not said yet. “Is this you?” on any brief asks.',
  solo: 'alone with AI agents',
  team: 'with a small team',
  done: 'did this work before',
  buyers: 'know people who buy it',
  download: 'Download my read',
  remove: 'Delete my read',
  removeSure: 'Delete your answers, what you bring and your shortlist from your account and from this browser? It cannot be brought back.',
  removeYes: 'Delete it',
  removeNo: 'Keep it',
  removeFailed: 'That did not go through. Try again in a moment.',
  failed: 'Your last change did not reach your account. It is still in this browser and goes up with your next one.',
  cardCount: (n: number, shortlisted: number) => `${n === 1 ? 'One idea' : `${n} ideas`} with your own read${shortlisted ? `, ${shortlisted} on your shortlist` : ''}.`,
  cardAll: (n: number) => (n === 1 ? 'See your read on it' : `See your read on all ${n}`),
  cardSave: 'Review and save it',
  cardOpen: 'Open your ideas',
  note: 'Your read is yours. We use it to show you your ideas here, to suggest the parts and products that fit them, and to count answers in total. Nobody else is shown your read.',
}
const C = ACCOUNT_IDEAS_COPY
const h2 = 'font-display text-[1.75rem] font-medium text-ink'
const LENSES: Lens[] = ['D', 'V', 'F']

const inFields = (fields: string[]): string => fields.map((f) => fieldName(f).toLowerCase()).join(' and ')

/** What the reader brings, as one sentence's parts. "Did this work before" and "know people who buy it" name the fields they were said for. Pure. */
export function bringParts(me: ReaderRead['me']): string[] {
  return [...me.fields.map(fieldName), ...(me.team ? [me.team === 'solo' ? C.solo : C.team] : []), ...(me.done?.length ? [`${C.done} in ${inFields(me.done)}`] : []), ...(me.buyers?.length ? [`${C.buyers} in ${inFields(me.buyers)}`] : [])]
}

/** What the reader brings as the sentence the account shows, starting with a capital; null when nothing was said. Pure. */
export function bringSentence(me: ReaderRead['me']): string | null {
  const said = bringParts(me).join(', ')
  return said ? `${said[0].toUpperCase()}${said.slice(1)}.` : null
}

/** The saved read as a file a person can keep: their address, when it was made, and the read with each brief named. Pure. */
export function readExport(email: string, read: ReaderRead, at: Date): string {
  const saved = savedPart(read)
  return JSON.stringify(
    {
      account: email,
      exported: at.toISOString(),
      whatYouBring: saved.me,
      ideas: Object.entries(saved.ideas).map(([slug, i]) => ({ idea: slug, name: ideaBySlug(slug)?.name ?? null, shortlist: Boolean(i.shortlist), ...(i.depth ? { depth: i.depth } : {}), ...(i.signer ? { signer: i.signer } : {}), answers: i.answers, lastChanged: new Date(i.at).toISOString() })),
      answerValues: { 5: 'yes', 4: 'mostly', 3: 'partly', 1: 'no', 0: 'do not know yet' },
      // What the reader kept and the calls they made (ADR 0043), as the account holds them: reference, day, words.
      kept: Object.entries(saved.kept ?? {}).map(([ref, k]) => ({ ref, kept: new Date(k.at).toISOString(), ...(k.words ? { words: k.words } : {}) })),
      calls: Object.entries(saved.calls ?? {}).map(([ref, c]) => ({ claim: ref, call: c.call, called: new Date(c.at).toISOString(), ...(c.was ? { oursWas: c.was } : {}) })),
    },
    null,
    2,
  )
}

/** The briefs a read holds, newest change first; a brief no longer published is left out. Pure. */
export function savedIdeas(read: ReaderRead): { b: Idea; i: ReaderRead['ideas'][string] }[] {
  return Object.entries(read.ideas)
    .sort((a, b) => b[1].at - a[1].at)
    .flatMap(([slug, i]) => {
      const b = ideaBySlug(slug)
      return b ? [{ b, i }] : []
    })
}

/** What changed on a saved brief since its reader looked, as lines; none until the record has loaded. Pure. */
export const changedLines = (record: ServedChange[] | null, slug: string, i: ReaderRead['ideas'][string]): string[] => (record ? unseenLines(record, slug, { at: i.at, seen: i.seen }) : [])

/** The words on the overview card's one step in. Pure. */
export function ideasCardAction(read: ReaderRead): string {
  const n = savedIdeas(read).length
  return n ? C.cardAll(n) : C.cardOpen
}

/** How many ideas the overview card lists before the step in. */
const CARD_IDEAS = 3

/** The overview card's body (AccountPage.tsx): the newest few ideas, one line each. The read on each is one step in. */
export function IdeasCardBody() {
  const { read } = useReaderRead()
  const account = useReaderAccount()
  const counts = readCounts(read)
  const ideas = savedIdeas(read)
  const record = useIdeaChanges(account.mode === 'kept' && ideas.length > 0)
  if (account.mode !== 'kept')
    return counts.answers + counts.facts + counts.shortlist > 0 ? (
      <p>
        {C.local}{' '}
        <a className={link} href="#ideas">
          {C.cardSave}
        </a>
      </p>
    ) : (
      <p>{C.none}</p>
    )
  if (!ideas.length) return <p>{C.factsOnly}</p>
  const bring = bringSentence(read.me)
  return (
    <>
      <p>{C.cardCount(ideas.length, ideas.filter(({ i }) => i.shortlist).length)}</p>
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {ideas.slice(0, CARD_IDEAS).map(({ b, i }, k) => (
          <li key={b.slug} className="py-2.5 last:pb-0">
            <a className={`${link} text-[16px] font-medium`} href={hubUrl(`ideas/${b.slug}/#questions`)}>
              {b.name}
            </a>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[14.5px] text-ink-2">
              <span>{C.answered(Object.keys(i.answers).length, IDEA_RUBRIC.length)}</span>
              {i.shortlist && (
                <span className="inline-flex items-center gap-1 text-you">
                  <BookmarkCheck aria-hidden="true" size={14} strokeWidth={1.75} />
                  {C.shortlisted}
                </span>
              )}
              {changedLines(record, b.slug, i).length > 0 && <span className="font-medium text-ink">{C.changedCount(changedLines(record, b.slug, i).length)}</span>}
            </p>
            {/* The newest idea with an answer shows your read against ours; the rest stay one line each. */}
            {k === 0 && Object.keys(i.answers).length > 0 && (
              <div className="mt-2">
                <ReadBars b={b} answers={i.answers} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-line pt-3 text-[14.5px]">
        <span className="font-medium text-ink">{C.bring}.</span> {bring ?? C.bringNone}
      </p>
    </>
  )
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export function YourIdeas({ email, onDeleted }: { email: string; /** The read is gone from the account and this browser. */ onDeleted: () => void }) {
  const { read } = useReaderRead()
  const account = useReaderAccount()
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState<null | 'save' | 'delete'>(null)
  const [failed, setFailed] = useState(false)
  const counts = readCounts(read)
  const any = counts.answers + counts.facts + counts.shortlist > 0
  const ideas = savedIdeas(read)
  const bring = bringSentence(read.me)
  const keptHere = account.mode === 'kept'
  const record = useIdeaChanges(keptHere && ideas.length > 0)

  return (
    <section aria-labelledby="ideas-title">
      <h2 id="ideas-title" className={h2}>
        {C.title}
      </h2>
      {!keptHere ? (
        <div className="mt-3 max-w-3xl space-y-4 text-[16px] text-ink-2">
          {any ? (
            <>
              <p>{C.local}</p>
              <button
                type="button"
                className={primary}
                disabled={busy !== null}
                onClick={() => {
                  setBusy('save')
                  setFailed(false)
                  void keepReadNow().then((ok) => {
                    setBusy(null)
                    setFailed(!ok)
                  })
                }}
              >
                {C.localCta}
              </button>
              {failed && (
                <p className="text-[15px] text-warn" role="alert">
                  {C.removeFailed}
                </p>
              )}
            </>
          ) : (
            <>
              <p>{C.none}</p>
              <a className={secondary} href={hubUrl('ideas/')}>
                {C.noneCta}
              </a>
            </>
          )}
        </div>
      ) : (
        <>
          <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{ideas.length ? C.lede : C.factsOnly}</p>
          {account.failed && (
            <p className="mt-2 text-[15px] text-warn" role="status">
              {C.failed}
            </p>
          )}
          {ideas.length > 0 && (
            <ul className="mt-5 divide-y divide-line border-y border-line">
              {ideas.map(({ b, i }) => (
                <IdeaRow key={b.slug} b={b} answers={i.answers} shortlist={Boolean(i.shortlist)} changed={changedLines(record, b.slug, i)} fit={read.me.fields.length ? matchIdea(b, matchBrings(read)).reason : undefined} />
              ))}
            </ul>
          )}
          {ideas.length > 1 && (
            <p className="mt-3 text-[16px]">
              <a className={link} href={readerSite()?.yours ?? hubUrl('ideas/')}>
                {C.compare}
              </a>
            </p>
          )}
          <p className="mt-6 text-[16px] text-ink-2">
            <span className="font-medium text-ink">{C.bring}.</span> {bring ?? C.bringNone}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" className={secondary} onClick={() => download('stackassay-my-read.json', readExport(email, read, new Date()))}>
              {C.download}
            </button>
            {sure ? (
              <p className="max-w-xl text-[15px] text-ink-2">
                {C.removeSure}{' '}
                <button
                  type="button"
                  className={link}
                  disabled={busy !== null}
                  onClick={() => {
                    setBusy('delete')
                    setFailed(false)
                    void deleteSavedRead().then((ok) => {
                      setBusy(null)
                      setSure(false)
                      setFailed(!ok)
                      if (ok) onDeleted()
                    })
                  }}
                >
                  {C.removeYes}
                </button>{' '}
                <button type="button" className={link} onClick={() => setSure(false)}>
                  {C.removeNo}
                </button>
              </p>
            ) : (
              <button type="button" className={`${link} text-[15px]`} onClick={() => setSure(true)}>
                {C.remove}
              </button>
            )}
          </div>
          {failed && (
            <p className="mt-2 text-[15px] text-warn" role="alert">
              {C.removeFailed}
            </p>
          )}
          <p className="mt-4 max-w-3xl text-[15px] text-ink-2">
            {C.note}{' '}
            <a className={link} href={hubUrl('privacy/#account')}>
              What we keep
            </a>
          </p>
        </>
      )}
    </section>
  )
}

/** Your read against ours on the three questions, as the four steps the Ideas pages draw: ours in ink, yours in your colour. */
export function ReadBars({ b, answers }: { b: Idea; answers: Record<string, number> }) {
  return (
    <table className="w-full text-[14.5px]">
      <thead>
        <tr className="text-left text-[13.5px] text-ink-3">
          <th scope="col" className="pb-1 font-normal">
            <span className="sr-only">{C.question}</span>
          </th>
          <th scope="col" className="pb-1 font-normal">
            {C.ours}
          </th>
          <th scope="col" className="pb-1 font-normal">
            {C.yours}
          </th>
        </tr>
      </thead>
      <tbody>
        {LENSES.map((l) => {
          const ours = lensScore(b, l)
          const mine = yourRead(b, l, answers)
          return (
            <tr key={l}>
              <th scope="row" className="py-1 pr-3 text-left font-normal text-ink-2">
                {IDEA_QUESTIONS_SHORT[l]}
              </th>
              <td className="py-1 pr-3 whitespace-nowrap text-ink">
                <span className="inline-flex items-center gap-2">
                  <ReadSteps n={ours} />
                  {readWord(ours)}
                </span>
              </td>
              <td className={`py-1 whitespace-nowrap ${mine === undefined ? 'text-ink-3' : 'font-semibold text-you'}`}>
                {mine === undefined ? (
                  C.noAnswer
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <ReadSteps n={mine} yours />
                    {readWord(mine)}
                  </span>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function IdeaRow({ b, answers, shortlist, changed, fit }: { b: Idea; answers: Record<string, number>; shortlist: boolean; /** Match's reason for this brief, once the reader named a field. */ fit?: string; /** What changed on the brief since its reader looked, as lines. */ changed: string[] }) {
  const n = Object.keys(answers).length
  return (
    <li className="grid gap-x-8 gap-y-2 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      <div>
        <a className={`${link} text-[17px] font-medium`} href={hubUrl(`ideas/${b.slug}/#questions`)}>
          {b.name}
        </a>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-ink-2">
          <span>
            {C.answered(n, IDEA_RUBRIC.length)}, {C.left(leftToFind(b).length)}
          </span>
          {shortlist && (
            <span className="inline-flex items-center gap-1 text-you">
              <BookmarkCheck aria-hidden="true" size={15} strokeWidth={1.75} />
              {C.shortlisted}
            </span>
          )}
        </p>
        {fit && <p className="mt-1.5 text-[15px] text-ink-2">{fit}</p>}
        {changed.length > 0 && (
          <p className="mt-1.5 text-[15px] text-ink-2">
            <span className="font-medium text-ink">{C.changed}</span> {changed.join(' ')}
          </p>
        )}
      </div>
      <ReadBars b={b} answers={answers} />
    </li>
  )
}
