import { ACCOUNT_URL, AssayMark, dismissNudge, dismissReplaced, keepReadNow, NotifyForm, plural, requestSaveRead, useReaderAccount, readCounts, hasHave, setAnswer, setDepth, setSigner, setTeam, signupEnabled, toggleField, toggleHave, toggleShortlist, track as fire, YouMark, type ReaderDepth, type ReaderRead, type ReaderSigner, type ReaderTeam } from '@stackassay/lab-kit'
import { ANSWER_CHOICES, answerWord, CLAIM_KIND_WORD, gateLine, gatesLabel, CLAIM_NAMES, CLAIM_WORD, claimKind, claimLabel, claimsSourced, ideaResearchFor, depthAsks, fieldFace, fieldName, IDEA_QUESTIONS, IDEA_RUBRIC, ideaSourcesPath, leftToFind, lensScore, lineClaim, lineClaimId, lineQuestion, partsReady, readLevel, readWord, yourRead, type ClaimId, type ClaimKind, type ClaimStatus, type GateStanding, type IdeaGate, type DepthKind, type Idea, type IdeaClaim, type IdeaPages, type Lens } from '@stackassay/tracks'
import { Ban, BookOpen, BookOpenCheck, Bookmark, BookmarkCheck, Briefcase, Check, CloudCheck, CloudOff, Building2, ChevronDown, CircleDashed, CircleHelp, ShieldQuestion, ListChecks, Cpu, PenLine, Gavel, GraduationCap, Handshake, MessageSquareWarning, Receipt, Save, Search, SearchX, Sparkles, Swords, UserRound, Users, X, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ASK_HERE_COPY, AskHere } from './AskHere'
import { Missed } from './Missed'
import { hubUrl } from './links'

/**
 * A reader's own read on an idea brief (2026-12-04), set inside the brief's own tiles: their answer beside the lab's
 * on each question, "Is this you?" and what they bring under Who could build this, every claim at a glance with what
 * is left to find out under Where this stands, and one tile that says where the read is kept. All of it lives in the
 * reader's browser (lab-kit reader.ts) and nothing is sent; the events counted say that something was done, never
 * what was answered. Saving to an account is a later release, so nothing here asks for an email to save with.
 */

/** Every line a reader meets here that is not the brief's own. One place, so a test and the prose check read what ships. */
export const IDEA_READ_COPY = {
  yourAnswer: 'Your answer',
  /** Who can stop it: the chip's lead-in, and the line that opens its panel. */
  gates: 'Who can stop it',
  gatesIntro: (first: string, last: string) => `What each company’s own published terms say about an outside service doing this work. Terms change. We read these ${first === last ? `on ${last}` : `between ${first} and ${last}`}.`,
  yourReadWaits: 'Your read, once you answer',
  footnote: 'Our answers are a first read by our lab’s model, and where an answer says sourced, we read the pages it lists. Your answers are yours. Your read starts from ours and moves with each answer of yours that differs. The fourteen-day test below is how you check both.',
  footnoteUnsourced: 'Our answers are a first read by our lab’s model. When this brief is researched, every answer will link to its source. Your answers are yours. Your read starts from ours and moves with each answer of yours that differs. The fourteen-day test below is how you check both.',
  nudge: (n: number) => `Your ${plural(n, 'answer')} live only in this browser. Save them to an account and they are here when you come back.`,
  nudgeCta: 'Save',
  /** Where this build has no account behind it. */
  nudgeOff: (n: number) => `Your ${plural(n, 'answer')} are kept in this browser only. Clear the browser or change device and they are gone.`,
  nudgeCtaOff: 'See what is kept',
  nudgeClose: 'Don’t show this again',
  isThisYou: 'Is this you?',
  thisIsYou: 'This is you',
  run: 'How you would run it',
  solo: 'Alone, with AI agents',
  team: 'With a small team',
  already: 'You already',
  done: 'Did this work before',
  buyers: 'Know people who buy it',
  depth: 'The depth this work needs',
  /** What the rules we read ask for, by kind. Each brief's own rule and its pages open from the chip beneath. */
  depthKind: {
    licence: 'The rules we read ask for a licence or a stated qualification, for the work or a named part of it.',
    registration: 'The rules we read ask for a registration, a bond or an enrolment, for the work or a named part of it.',
    condition: 'The rules we read ask for no licence, and set a condition on how the work is done or paid.',
    signer: 'The rules we read ask for no licence to prepare it. The buyer or a named professional signs, issues or files the result.',
    none: 'The rules we read ask for no licence or credential.',
  } satisfies Record<DepthKind, string>,
  depthHold: 'I hold it',
  depthTeam: 'Someone on my team does',
  depthNotYet: 'Not yet',
  /** On a brief whose result the buyer or a named professional signs: whether the reader is that signer. */
  signerAm: 'I can sign it',
  signerWith: 'I work with someone who can',
  signerNeither: 'Neither',
  edge: {
    field: 'This brief is written for someone from your field.',
    done: 'You have done the work, so you can judge the answers here better than our model can.',
    buyers: 'You know buyers, so the first three conversations are a message away.',
    solo: 'Running it alone, press hardest on whether each job takes little of your own time.',
    team: 'With a small team, press hardest on whether the same customers come back.',
    hold: 'You hold the standing this work needs.',
    teamHolds: 'Someone on your team holds the standing this work needs.',
    notYet: 'You do not hold it yet, so check what it takes where you are before your fourteen days.',
    signerAm: 'You can sign the result yourself.',
    signerWith: 'You work with someone who can sign the result.',
    signerNeither: 'Someone else has to sign the result, so find out who signs before your fourteen days.',
  },
  /** A brief's sourcing in a line: how many of its claims rest on a source, and the pages it lists. */
  sourced: (n: number, all: number, pages: number) => `${n} of ${all} claims rest on a source we read${pages ? `, with ${plural(pages, 'page')} listed for you to open` : ''}.`,
  lastChanged: (day: string) => `Last changed ${day}.`,
  left: 'Left to find out in your fourteen days',
  gatesUnread: 'We have not read the terms of the companies this work runs through, so who can stop it is not known yet.',
  dontKnow: (q: string) => `You don’t know yet. ${q}`,
  keep: 'Keep your read',
  keepNone: 'Answer a question or say what you bring, and your read shows what is left to find out. Save it and it is here when you come back, on any device. Until you save, it is kept in this browser and nothing is sent to us.',
  keepHeld: 'Your read is in this browser, and a copy waits for the sign-in link we emailed you. Use the link and your account keeps your read.',
  keepSome: 'Your read is kept in this browser only, and nothing has been sent to us. Save it and it is here when you come back, on any device.',
  /** Where this build has no account behind it. */
  keepNoneOff: 'Answer a question or say what you bring, and your read shows what is left to find out. It is kept in this browser.',
  keepSomeOff: 'Your read is kept in this browser only, and nothing has been sent to us. Clear the browser or change device and it is gone.',
  keepIn: (email: string) => `You are signed in as ${email}. Your read is still kept in this browser only, and nothing of it has been sent to us.`,
  kept: (email: string) => `Your read is saved to your account, ${email}. What you change here is saved as you go.`,
  keptFailed: 'Your last change did not reach your account. It is still in this browser and goes up with your next one.',
  replaced: 'Your account held a different read. This browser now shows your account’s copy, and the read that was here is gone.',
  replacedOk: 'Close',
  manage: 'Download or delete it on your account',
  saveEmail: 'Your email',
  save: 'Save',
  saving: 'Saving',
  saveIn: 'Save to my account',
  saveNote: 'Your read is kept with a free account, so it is here on any device. We email you a sign-in link, no password.',
  saveWhat: 'What we keep',
  weekly: 'Also send me the weekly email',
  weeklyNote: 'At most one a week, with briefs from your field first. Saving alone adds you to no list.',
  sent: (email: string) => `Check your inbox. The link we sent to ${email} works for 15 minutes, and using it keeps your read with your account.`,
  sentNote: 'We hold a copy for those 15 minutes. If you never use the link, we delete it within the hour and your read stays in this browser.',
  sentAgain: 'Use another address',
  saveError: 'That did not go through. Check the address and try again.',
  saveErrorIn: 'That did not go through. Try again in a moment.',
  shortlist: 'Add to your shortlist',
  shortlisted: 'On your shortlist',
  next: 'Saving your read to a free account is what we are building next.',
  nextList: 'Join the list and the weekly email will say when it is ready.',
  notify: 'Join the weekly email',
  notifyNote: 'You join our list. At most one email a week, with briefs from your field first.',
  clear: 'Clear my read from this browser',
  clearSure: 'Clear your answers, what you bring and your shortlist from this browser?',
  clearYes: 'Clear it',
  clearNo: 'Keep it',
  yourReadOf: (n: number, of: number) => `Your read, ${n} of ${of} answered`,
  yourIdeas: 'Your ideas',
  yourIdeasTitle: 'The ideas you answered on or shortlisted',
  yourIdeasNone: 'Nothing here yet. Answer a question on a brief or add one to your shortlist, and it shows here.',
}
const C = IDEA_READ_COPY

/** What happened, for the count of how the panel is used: the action and the brief, never an answer or a fact. */
const did = (action: string, idea: string) => fire('idea_read', { action, idea })

/** The small round chip: a claim's standing, and the reader's own facts as buttons that fill when pressed. */
export const PILL = 'inline-flex items-center gap-1.5 rounded-full border border-line bg-surface py-[3px] pr-2.5 pl-2 text-[13.5px] leading-snug text-ink-2'
export const PRESS = `${PILL} hover:border-ink-3 aria-pressed:border-you aria-pressed:bg-you aria-pressed:text-white`

/** The lab, as a small round mark beside its answers: the brand mark. */
function LabMark() {
  return (
    <span aria-hidden="true" className="inline-grid size-[18px] shrink-0 place-items-center rounded-full border border-line bg-surface">
      <AssayMark size={12} />
    </span>
  )
}

/** A rubric line's score, 1 to 5, as five squares. */
export function Pips({ n }: { n: number }) {
  return (
    <span role="img" aria-label={`${n} of 5`} className="inline-flex shrink-0 gap-[3px]">
      {[1, 2, 3, 4, 5].map((k) => (
        <span key={k} className={`size-[11px] border ${k <= n ? 'border-ink-2 bg-ink-2' : 'border-line bg-surface-2'}`} />
      ))}
    </span>
  )
}

/** A read as four steps: the lab's in ink, the reader's in their colour. */
export function Steps({ n, yours }: { n: number; yours?: boolean }) {
  const level = readLevel(n)
  return (
    <span aria-hidden="true" className="inline-flex gap-[3px]">
      {[1, 2, 3, 4].map((k) => (
        <span key={k} className={`h-1 w-5 ${k <= level ? (yours ? 'bg-you' : 'bg-ink-2') : 'bg-surface-2'}`} />
      ))}
    </span>
  )
}

/* ---------- A claim's standing, and the pages read for it ---------- */

const CLAIM_ICON: Record<ClaimStatus, LucideIcon> = { sourced: BookOpenCheck, part: BookOpen, seen: Search, notfound: SearchX, judged: Sparkles, open: CircleDashed }

/** A brief's sources file, fetched once per brief and only when a reader opens a claim. */
const fetched = new Map<string, Promise<IdeaPages>>()
function loadPages(slug: string): Promise<IdeaPages> {
  let p = fetched.get(slug)
  if (!p) {
    p = fetch(hubUrl(ideaSourcesPath(slug))).then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.json() as Promise<IdeaPages>
    })
    // A failed fetch is not kept, so opening the claim again tries again.
    p.catch(() => fetched.delete(slug))
    fetched.set(slug, p)
  }
  return p
}

/**
 * Where a claim on a brief stands: a small chip with the word for it and, where the lab read pages for it, how many.
 * A chip with pages behind it opens to what they show and up to four of them, read from the brief's own sources file.
 * Nothing is drawn for a brief with no claims yet. `aside` sits on the chip's row, at its far end.
 */
export function Claim({ slug, id, c, className = 'mt-1.5', aside }: { slug: string; id?: ClaimId; c?: IdeaClaim; className?: string; aside?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [pages, setPages] = useState<IdeaPages | 'failed' | null>(null)
  useEffect(() => {
    if (!open || (pages && pages !== 'failed')) return
    let on = true
    loadPages(slug).then(
      (p) => on && setPages(p),
      () => on && setPages('failed'),
    )
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, slug])
  if (!c) return aside ? <div className={`flex justify-end ${className}`}>{aside}</div> : null
  const Icon = CLAIM_ICON[c.status]
  const tint = c.status === 'sourced' || c.status === 'part' ? 'text-ai' : 'text-ink-3'
  const body = (
    <>
      <Icon aria-hidden="true" size={15} strokeWidth={1.75} className={`shrink-0 ${tint}`} />
      {claimLabel(c)}
    </>
  )
  const opens = Boolean(id) && (c.listed > 0 || Boolean(c.noted))
  const mine = pages && pages !== 'failed' && id ? pages[id] : undefined
  const chip = opens ? (
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${PILL} hover:border-ink-3`}>
      {body}
      <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} className={`shrink-0 text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} />
    </button>
  ) : (
    <span className={PILL}>{body}</span>
  )
  return (
    <div className={className}>
      {aside ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3.5 gap-y-2">
          {chip}
          {aside}
        </div>
      ) : (
        chip
      )}
      {opens && open && (
        <div className="mt-2 rounded border border-line bg-bg px-3 py-2.5 text-[14px] leading-normal text-ink-2">
          {pages === 'failed' ? (
            <p role="alert">The pages we read could not be loaded. Close this and open it again to retry.</p>
          ) : !pages ? (
            <p role="status">Loading the pages we read.</p>
          ) : (
            <>
              <p>{mine?.note ?? `We read ${c.read === 1 ? 'one page' : `${c.read} pages`} for this.${c.read > c.listed ? ` The first ${c.listed} are listed.` : ''}`}</p>
              {mine && mine.sources.length > 0 && (
                <ul className="mt-1.5 list-disc space-y-1 pl-[1.1rem]">
                  {mine.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
                        {s.publisher}
                      </a>
                      , {s.title}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

/* ---------- Who can stop it: a counterparty's own terms, beside the risk ---------- */

const GATE_ICON: Record<GateStanding, LucideIcon> = { bars: Ban, conditions: ListChecks, silent: CircleHelp, allows: Check }
const gateDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/**
 * Who can stop the business, where the lab read a counterparty's own terms: a chip that leads with the heaviest
 * gate in words and opens to each one, what its terms say, the day they were read and the pages, from the brief's
 * own sources file. A fact beside the risk and never a score. Nothing is drawn for a brief with no gate read.
 */
export function Gates({ slug, gates, className = 'mt-2.5' }: { slug: string; gates?: IdeaGate[]; className?: string }) {
  const [open, setOpen] = useState(false)
  const [pages, setPages] = useState<IdeaPages | 'failed' | null>(null)
  useEffect(() => {
    if (!open || (pages && pages !== 'failed')) return
    let on = true
    loadPages(slug).then(
      (p) => on && setPages(p),
      () => on && setPages('failed'),
    )
    return () => {
      on = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, slug])
  if (!gates?.length) return null
  const Icon = GATE_ICON[gates[0].standing]
  const mine = pages && pages !== 'failed' ? (pages.gates ?? []) : []
  return (
    <div className={className}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${PILL} text-left hover:border-ink-3`}>
        <Icon aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ai" />
        <span>
          {C.gates}: {gatesLabel(gates)}
        </span>
        <ChevronDown aria-hidden="true" size={14} strokeWidth={1.75} className={`shrink-0 text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="mt-2 rounded border border-line bg-bg px-3 py-2.5 text-[14px] leading-normal text-ink-2">
          {pages === 'failed' ? (
            <p role="alert">The pages we read could not be loaded. Close this and open it again to retry.</p>
          ) : !pages ? (
            <p role="status">Loading the pages we read.</p>
          ) : (
            <>
              {mine.length > 0 && <p>{C.gatesIntro(gateDay(mine.map((g) => g.read).sort()[0]), gateDay(mine.map((g) => g.read).sort().at(-1)!))}</p>}
              <ul className="mt-1.5 space-y-2">
                {mine.map((g) => (
                  <li key={g.who}>
                    <strong className="font-semibold text-ink">{gateLine(g).replace(/^./, (c) => c.toUpperCase())}.</strong> {g.says}{' '}
                    {g.sources.map((s, k) => (
                      <span key={s.url}>
                        {k > 0 && ' '}
                        <a href={s.url} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2">
                          {s.publisher}
                        </a>
                        , {s.title}
                        {/[.?!]$/.test(s.title) ? '' : '.'}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/* ---------- Three questions: the lab's answer and the reader's ---------- */

type Change = (fn: (r: ReaderRead) => ReaderRead) => void

const TAB = 'flex flex-col items-start gap-1.5 rounded border border-line bg-surface px-3 py-2 text-left text-[15px] leading-snug text-ink-2 hover:border-ink-3 aria-selected:border-accent aria-selected:bg-highlight aria-selected:font-semibold aria-selected:text-ink'

/**
 * The three questions on a brief: a tab each with the lab's read and, once the reader answers, theirs under it; then
 * the open question's lines, each with the lab's answer, where it stands, and the reader's own answer beside it.
 */
export function Questions({ idea: b, read, change }: { idea: Idea; read: ReaderRead; change: Change }) {
  const [lens, setLens] = useState<Lens>('D')
  const account = useReaderAccount()
  const answers = read.ideas[b.slug]?.answers ?? {}
  const total = readCounts(read).answers
  return (
    <>
      <div role="tablist" aria-label="The three questions" className="mt-4 grid gap-2 sm:grid-cols-3">
        {(Object.keys(IDEA_QUESTIONS) as Lens[]).map((l) => {
          const mine = yourRead(b, l, answers)
          return (
            <button key={l} type="button" role="tab" aria-selected={l === lens} onClick={() => setLens(l)} className={TAB}>
              <span>{IDEA_QUESTIONS[l]}</span>
              <span className="flex flex-col gap-1 text-[13.5px] font-normal">
                <span className="inline-flex items-center gap-1.5 text-ink-2">
                  <LabMark />
                  <span className="sr-only">Our read: </span>
                  <Steps n={lensScore(b, l)} />
                  {readWord(lensScore(b, l))}
                </span>
                {/* The reader's line is there from the start, so the first answer moves nothing under the pointer. */}
                {mine !== undefined ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-you">
                    <YouMark size={18} />
                    <span className="sr-only">Your read: </span>
                    <Steps n={mine} yours />
                    {readWord(mine)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-ink-3">
                    <span aria-hidden="true" className="inline-grid size-[18px] shrink-0 place-items-center rounded-full border border-dashed border-ink-3">
                      <UserRound size={11} strokeWidth={2} />
                    </span>
                    {C.yourReadWaits}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
      <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface px-4 text-[15.5px] sm:px-5">
        {IDEA_RUBRIC.filter((r) => r.lens === lens && b.scores[r.id]).map((r) => (
          <li key={r.id} className="py-3">
            <div className="flex flex-col items-start justify-between gap-x-3 gap-y-1.5 sm:flex-row">
              <span>
                {lineQuestion(r)}
                <span className="block text-[14px] text-ink-3">Yes means: {r.five.replace(/\.$/, '').replace(/^./, (ch) => ch.toLowerCase())}.</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-2 pt-0.5 text-[14.5px] text-ink-2">
                <LabMark />
                <span className="sr-only">Our answer: </span>
                {answerWord(b.scores[r.id])}
                <Pips n={b.scores[r.id]} />
              </span>
            </div>
            {/* Where the lab's answer stands, opening to the pages read for it; and the reader's own answer. */}
            <Claim
              slug={b.slug}
              id={lineClaimId(r.id)}
              c={b.claims ? lineClaim(b, r.id) : undefined}
              className="mt-2"
              aside={
                <span className="inline-flex items-center gap-2 max-sm:w-full">
                  <YouMark size={18} />
                  <span role="group" aria-label={`${C.yourAnswer}: ${lineQuestion(r)}`} className="inline-flex overflow-hidden rounded border border-line max-sm:flex-1">
                    {ANSWER_CHOICES.map(([word, v], k) => (
                      <button
                        key={word}
                        type="button"
                        aria-pressed={answers[r.id] === v}
                        onClick={() => {
                          if (answers[r.id] !== v) did('answered', b.slug)
                          change((x) => setAnswer(x, b.slug, r.id, v))
                        }}
                        className={`bg-surface px-2.5 py-1 text-[13.5px] whitespace-nowrap text-ink-2 hover:bg-bg aria-pressed:bg-you aria-pressed:text-white max-sm:flex-1 max-sm:px-1.5 max-sm:py-1.5 ${k ? 'border-l border-line' : ''}`}
                      >
                        {word}
                      </button>
                    ))}
                  </span>
                </span>
              }
            />
          </li>
        ))}
        {lens === 'F' && (
          <li className="flex items-center justify-between gap-3 py-3">
            <span>Parts you can start with today</span>
            <span className="text-[14.5px] text-ink-2">{partsReady(b)}</span>
          </li>
        )}
      </ul>
      {total >= 3 && !read.nudged && account.mode !== 'kept' && !account.held && (
        <div className="mt-3 flex items-center gap-2.5 rounded bg-highlight px-3 py-2 text-[14.5px] text-ink">
          <span className="flex-1">{account.mode === 'off' ? C.nudgeOff(total) : C.nudge(total)}</span>
          <a href="#keep" onClick={() => did('keep', b.slug)} className={`${PILL} shrink-0 hover:border-ink-3`}>
            {account.mode === 'off' ? C.nudgeCtaOff : C.nudgeCta}
          </a>
          <button type="button" aria-label={C.nudgeClose} onClick={() => change(dismissNudge)} className="inline-flex shrink-0 rounded p-1 text-ink-2 hover:text-ink">
            <X aria-hidden="true" size={16} strokeWidth={1.75} />
          </button>
        </div>
      )}
      <p className="mt-2.5 text-[14px] text-ink-3">{b.claims ? C.footnote : C.footnoteUnsourced}</p>
    </>
  )
}

/* ---------- Who could build this: is this you, and what you bring ---------- */

/** The lines a brief says back to a reader, from what they said they bring. Pure. */
export function edgeLines(b: Idea, read: ReaderRead): string[] {
  const depth = read.ideas[b.slug]?.depth
  const signer = signerAsks(b) ? read.ideas[b.slug]?.signer : undefined
  return [
    b.fields.some((f) => read.me.fields.includes(f)) && C.edge.field,
    // Said on a brief, these two hold for that brief's fields only: a brief from another field never says them.
    hasHave(read, 'done', b.fields) && C.edge.done,
    hasHave(read, 'buyers', b.fields) && C.edge.buyers,
    read.me.team === 'solo' && C.edge.solo,
    read.me.team === 'team' && C.edge.team,
    depthAsks(b.claims?.depth) && depth === 'hold' && C.edge.hold,
    depthAsks(b.claims?.depth) && depth === 'team' && C.edge.teamHolds,
    depthAsks(b.claims?.depth) && depth === 'notyet' && C.edge.notYet,
    signer === 'am' && C.edge.signerAm,
    signer === 'with' && C.edge.signerWith,
    signer === 'neither' && C.edge.signerNeither,
  ].filter((x): x is string => Boolean(x))
}

/**
 * The depth row shows only on a brief whose licence or standing the lab has read a rule for. It says what the rules
 * ask for and opens to the rule and its pages; the reader is asked whether they hold it only where the rules ask for
 * a licence or a registration (`depthAsks`), so a brief whose rule-maker asks for none shows the fact and no answers.
 */
export const depthSourced = (b: Idea): boolean => b.claims?.depth.status === 'sourced' && Boolean(b.claims.depth.kind)
/** A brief whose result the buyer or a named professional signs asks one thing more: whether the reader is that signer. */
export const signerAsks = (b: Idea): boolean => depthSourced(b) && b.claims!.depth.kind === 'signer'

function Press({ on, icon: Icon, children, onClick }: { on: boolean; icon: LucideIcon; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={PRESS}>
      <Icon aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0" />
      {children}
    </button>
  )
}

export function WhoCouldBuild({ idea: b, read, change, face, faceClass }: { idea: Idea; read: ReaderRead; change: Change; /** A face's address, as the page draws faces. */ face: (id: string) => string; faceClass: string }) {
  const depth = read.ideas[b.slug]?.depth
  const signer = read.ideas[b.slug]?.signer
  const lines = edgeLines(b, read)
  const SUB = 'text-[14.5px] text-ink-2'
  const ROW = 'mt-1.5 flex flex-wrap gap-1.5'
  const team: [ReaderTeam, LucideIcon, string][] = [
    ['solo', UserRound, C.solo],
    ['team', Users, C.team],
  ]
  const have: ['done' | 'buyers', LucideIcon, string][] = [
    ['done', Briefcase, C.done],
    ['buyers', Handshake, C.buyers],
  ]
  const depths: [ReaderDepth, LucideIcon, string][] = [
    ['hold', GraduationCap, C.depthHold],
    ['team', Users, C.depthTeam],
    ['notyet', CircleDashed, C.depthNotYet],
  ]
  const signers: [ReaderSigner, LucideIcon, string][] = [
    ['am', PenLine, C.signerAm],
    ['with', Users, C.signerWith],
    ['neither', CircleDashed, C.signerNeither],
  ]
  return (
    <>
      <ul className="mt-2.5 space-y-2.5">
        {b.fields.map((f, k) => {
          const on = read.me.fields.includes(f)
          return (
            <li key={f} className="grid grid-cols-[2.125rem_minmax(0,1fr)_auto] items-center gap-2.5 text-[15px] text-ink">
              <img src={face(fieldFace(f, k))} alt="" loading="lazy" className={`size-[2.125rem] rounded ${faceClass}`} />
              <a href={hubUrl(`ideas/?field=${f}`)} className="hover:underline">
                Someone from {fieldName(f).toLowerCase()}
              </a>
              <Press
                on={on}
                icon={UserRound}
                onClick={() => {
                  if (!on) did('is_this_you', b.slug)
                  change((x) => toggleField(x, f, b.slug))
                }}
              >
                {on ? C.thisIsYou : C.isThisYou}
              </Press>
            </li>
          )
        })}
      </ul>
      <div className="mt-3.5 border-t border-line pt-3">
        <p className={SUB} id="bring-run">
          {C.run}
        </p>
        <div role="group" aria-labelledby="bring-run" className={ROW}>
          {team.map(([v, icon, word]) => (
            <Press
              key={v}
              on={read.me.team === v}
              icon={icon}
              onClick={() => {
                if (read.me.team !== v) did('brings', b.slug)
                change((x) => setTeam(x, v, b.slug))
              }}
            >
              {word}
            </Press>
          ))}
        </div>
        <p className={`mt-2.5 ${SUB}`} id="bring-have">
          {C.already}
        </p>
        <div role="group" aria-labelledby="bring-have" className={ROW}>
          {have.map(([v, icon, word]) => (
            <Press
              key={v}
              on={hasHave(read, v, b.fields)}
              icon={icon}
              onClick={() => {
                if (!hasHave(read, v, b.fields)) did('brings', b.slug)
                change((x) => toggleHave(x, v, b.fields, b.slug))
              }}
            >
              {word}
            </Press>
          ))}
        </div>
        {depthSourced(b) && (
          <>
            <p className={`mt-2.5 ${SUB}`} id="bring-depth">
              {C.depth}
            </p>
            <p className="mt-1 text-[14.5px] text-ink">{C.depthKind[b.claims!.depth.kind!]}</p>
            <Claim slug={b.slug} id="depth" c={b.claims?.depth} />
            {depthAsks(b.claims?.depth) && (
              <div role="group" aria-labelledby="bring-depth" className={ROW}>
                {depths.map(([v, icon, word]) => (
                  <Press
                    key={v}
                    on={depth === v}
                    icon={icon}
                    onClick={() => {
                      if (depth !== v) did('brings', b.slug)
                      change((x) => setDepth(x, b.slug, v))
                    }}
                  >
                    {word}
                  </Press>
                ))}
              </div>
            )}
            {signerAsks(b) && (
              <div role="group" aria-labelledby="bring-depth" className={ROW}>
                {signers.map(([v, icon, word]) => (
                  <Press
                    key={v}
                    on={signer === v}
                    icon={icon}
                    onClick={() => {
                      if (signer !== v) did('brings', b.slug)
                      change((x) => setSigner(x, b.slug, v))
                    }}
                  >
                    {word}
                  </Press>
                ))}
              </div>
            )}
          </>
        )}
        <div aria-live="polite">{lines.length > 0 && <p className="mt-3 rounded bg-highlight px-3 py-2 text-[14.5px] text-ink">{lines.join(' ')}</p>}</div>
      </div>
    </>
  )
}

/* ---------- Where this stands: every claim at a glance, and what is left to find out ---------- */

const longDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const CLAIM_PICTURE: Record<ClaimId, LucideIcon> = { buyer: Building2, bought: Handshake, price: Receipt, trigger: Gavel, pain: MessageSquareWarning, rivals: Swords, floor: Cpu, depth: GraduationCap }
const KINDS: ClaimKind[] = ['sourced', 'judged', 'open']
const KIND_BAR: Record<ClaimKind, string> = { sourced: 'bg-ai', judged: 'bg-ink-3', open: 'bg-line' }
const KIND_CELL: Record<ClaimKind, string> = { sourced: 'border-ai/40 bg-ai/10 text-ink', judged: 'border-line bg-surface-2 text-ink-2', open: 'border-dashed border-ink-3 bg-surface text-ink-2' }

/**
 * A brief's claims as one bar by kind, a cell per claim, and the reader's list for the fourteen-day test.
 * `floorHref` is where the "AI can do it" cell links to: the brief's tile of What AI can do, when the page has one.
 */
export function ClaimsAtAGlance({ idea: b, read, floorHref }: { idea: Idea; read: ReaderRead; floorHref?: string }) {
  if (!b.claims) return null
  const claims = b.claims
  const n = (k: ClaimKind) => CLAIM_NAMES.filter(([id]) => claimKind(claims[id].status) === k).length
  const all = CLAIM_NAMES.length
  const shown = KINDS.filter((k) => n(k))
  const answers = read.ideas[b.slug]?.answers ?? {}
  const unsure = IDEA_RUBRIC.filter((r) => answers[r.id] === 0)
  const left = leftToFind(b)
  const research = ideaResearchFor(b.slug)
  return (
    <>
      <p className="mt-3.5 border-t border-line pt-3 text-[15px] text-ink">{C.sourced(claimsSourced(b), all, research.pages)}</p>
      <div role="img" aria-label={shown.map((k) => `${n(k)} of ${all} claims: ${CLAIM_KIND_WORD[k]}`).join('; ')} className="mt-2.5 flex h-2 overflow-hidden rounded-sm bg-surface-2">
        {shown.map((k) => (
          <span key={k} className={KIND_BAR[k]} style={{ width: `${(n(k) / all) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[13.5px] text-ink-2">
        {shown.map((k) => (
          <li key={k} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`inline-block size-[9px] ${KIND_BAR[k]}`} />
            {n(k)} {CLAIM_KIND_WORD[k]}
          </li>
        ))}
      </ul>
      <ul className="mt-3 grid grid-cols-4 gap-1.5">
        {CLAIM_NAMES.map(([id, name]) => {
          const Icon = CLAIM_PICTURE[id]
          const kind = claimKind(claims[id].status)
          return (
            <li key={id} title={CLAIM_WORD[claims[id].status]} className={`rounded border px-1 pt-1.5 pb-1 text-center text-[13px] leading-tight ${KIND_CELL[kind]}`}>
              <Icon aria-hidden="true" size={17} strokeWidth={1.75} className={`mx-auto mb-1 ${kind === 'sourced' ? 'text-ai' : 'text-ink-3'}`} />
              {id === 'floor' && floorHref ? <a href={floorHref} className="underline decoration-ink-3 underline-offset-2 hover:decoration-ink">{name}</a> : name}
              <span className="sr-only">: {CLAIM_WORD[claims[id].status]}</span>
            </li>
          )
        })}
      </ul>
      {research.changed && <p className="mt-2.5 text-[13.5px] text-ink-3">{C.lastChanged(longDay(research.changed))}</p>}
      {left.length + unsure.length + (b.gates?.length ? 0 : 1) > 0 && (
        <div className="mt-3.5 border-t border-line pt-3">
          <p className="text-[14.5px] text-ink-2">{C.left}</p>
          <ul className="mt-1.5 space-y-1.5 text-[14.5px] text-ink">
            {left.map(({ id, todo }) => {
              const Icon = CLAIM_PICTURE[id]
              return (
                <li key={id} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-1.5">
                  <Icon aria-hidden="true" size={16} strokeWidth={1.75} className="mt-[3px] text-ink-3" />
                  <span>
                    {todo}
                    {/* The gap is ours to fill: one press asks the lab to check it (train D). */}
                    <AskHere askKey={`check-${b.slug}-${id}`} label={ASK_HERE_COPY.check} from={`brief-${b.slug}`} className="mt-0.5" />
                  </span>
                </li>
              )
            })}
            {!b.gates?.length && (
              <li className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-1.5">
                <ShieldQuestion aria-hidden="true" size={16} strokeWidth={1.75} className="mt-[3px] text-ink-3" />
                <span>
                  {C.gatesUnread}
                  <AskHere askKey={`gate-${b.slug}`} label={ASK_HERE_COPY.gate} from={`brief-${b.slug}`} className="mt-0.5" />
                </span>
              </li>
            )}
            {unsure.map((r) => (
              <li key={r.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-1.5">
                <CircleHelp aria-hidden="true" size={16} strokeWidth={1.75} className="mt-[3px] text-you" />
                {C.dontKnow(lineQuestion(r))}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Missed idea={b} className="mt-3.5 border-t border-line pt-3" />
    </>
  )
}

/* ---------- Keep your read ---------- */

/**
 * Where the read is kept and what is in it (ADR 0042). Until its reader saves it, the read lives in this browser and
 * nothing is sent: the tile says so, lets the reader shortlist the idea and clear everything, and offers Save. Save
 * asks for an email (a sign-in link, no password) with the weekly email as its own unticked choice; a signed-in
 * reader saves with one press; once the account keeps the read the tile says so and points to the account, where it
 * can be downloaded or deleted. A build with no account behind it keeps the browser-only tile.
 */
/** How long the tile stays lit after a reader is sent to it. */
const ARRIVED_MS = 2600

/**
 * A reader sent to this tile from elsewhere (Save in the header's panel, or in the line under the questions) has
 * their eyes where they pressed, and the page moved under them. So the tile is lit for a moment in the selected
 * panel's colours (DESIGN.md: highlight tint, accent outline) and the email field takes the cursor. It covers the
 * page opening on #keep, the address changing to it, and a press on a link to it when the address already says so.
 */
function useArrived(id: string): { lit: boolean; ref: React.RefObject<HTMLElement | null> } {
  const [lit, setLit] = useState(false)
  const ref = useRef<HTMLElement | null>(null)
  useEffect(() => {
    let off: ReturnType<typeof setTimeout> | undefined
    const arrive = () => {
      clearTimeout(off)
      setLit(true)
      off = setTimeout(() => setLit(false), ARRIVED_MS)
      ref.current?.querySelector<HTMLInputElement>('input[type="email"]')?.focus({ preventScroll: true })
    }
    const onHash = () => {
      if (window.location.hash === `#${id}`) arrive()
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]')
      if (a && (a.getAttribute('href') ?? '').endsWith(`#${id}`) && window.location.hash === `#${id}`) arrive()
    }
    onHash()
    window.addEventListener('hashchange', onHash)
    document.addEventListener('click', onClick)
    return () => {
      clearTimeout(off)
      window.removeEventListener('hashchange', onHash)
      document.removeEventListener('click', onClick)
    }
  }, [id])
  return { lit, ref }
}

export function KeepRead({ idea: b, read, change, clear, className, titleClass }: { idea: Idea; read: ReaderRead; change: Change; clear: () => void; className: string; titleClass: string }) {
  const [sure, setSure] = useState(false)
  const arrived = useArrived('keep')
  const account = useReaderAccount()
  const c = readCounts(read)
  const any = c.answers + c.facts + c.shortlist > 0
  const on = Boolean(read.ideas[b.slug]?.shortlist)
  const kept: [number, string][] = [
    [c.answers, c.answers === 1 ? 'answer' : 'answers'],
    [c.facts, c.facts === 1 ? 'fact about you' : 'facts about you'],
    [c.shortlist, 'on your shortlist'],
  ]
  const QUIET = 'text-[14px] text-ink-2 underline underline-offset-2 hover:text-ink'
  const off = account.mode === 'off'
  const line =
    account.mode === 'kept'
      ? C.kept(account.email ?? '')
      : account.mode === 'in'
        ? C.keepIn(account.email ?? '')
        : any
          ? off
            ? C.keepSomeOff
            : account.held
              ? C.keepHeld
              : C.keepSome
          : off
            ? C.keepNoneOff
            : C.keepNone
  return (
    <section
      id="keep"
      ref={arrived.ref}
      aria-labelledby="keep-title"
      style={arrived.lit ? { backgroundColor: 'var(--color-highlight)', outlineColor: 'var(--color-accent)' } : undefined}
      className={`${className} grid scroll-mt-32 gap-x-6 gap-y-5 outline-2 -outline-offset-1 outline-transparent transition-[background-color,outline-color] duration-300 ease-out motion-reduce:transition-none sm:grid-cols-2`}
    >
      <div>
        <h2 id="keep-title" className={titleClass}>
          {C.keep}
        </h2>
        <p className="mt-1.5 flex items-start gap-1.5 text-[14.5px] text-ink-2">
          {account.mode === 'kept' && (account.failed ? <CloudOff aria-hidden="true" size={17} strokeWidth={1.75} className="mt-[2px] shrink-0 text-warn" /> : <CloudCheck aria-hidden="true" size={17} strokeWidth={1.75} className="mt-[2px] shrink-0 text-you" />)}
          <span>{line}</span>
        </p>
        {account.mode === 'kept' && account.failed && (
          <p className="mt-1.5 text-[14.5px] text-warn" role="status">
            {C.keptFailed}
          </p>
        )}
        {account.replaced && (
          <p className="mt-2 flex items-start gap-2 rounded bg-highlight px-3 py-2 text-[14.5px] text-ink" role="status">
            <span className="flex-1">{C.replaced}</span>
            <button type="button" onClick={dismissReplaced} className={`${QUIET} shrink-0`}>
              {C.replacedOk}
            </button>
          </p>
        )}
        <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
          {kept.map(([n, word]) => (
            <div key={word} className="flex flex-col-reverse rounded border border-line px-1 py-1.5">
              <dt className="text-[13px] leading-tight text-ink-2">{word}</dt>
              <dd className={`font-display text-[20px] leading-tight font-semibold ${n ? 'text-you' : 'text-ink'}`}>{n}</dd>
            </div>
          ))}
        </dl>
        {account.mode === 'kept' ? (
          <p className="mt-2.5 text-[14px]">
            <a href={ACCOUNT_URL} className={QUIET}>
              {C.manage}
            </a>
          </p>
        ) : (
          any && (
            <p className="mt-2.5 text-[14px] text-ink-2">
              {sure ? (
                <>
                  {C.clearSure}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      did('cleared', b.slug)
                      clear()
                      setSure(false)
                    }}
                    className={QUIET}
                  >
                    {C.clearYes}
                  </button>{' '}
                  <button type="button" onClick={() => setSure(false)} className={QUIET}>
                    {C.clearNo}
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setSure(true)} className={QUIET}>
                  {C.clear}
                </button>
              )}
            </p>
          )
        )}
      </div>
      <div>
        <Press
          on={on}
          icon={on ? BookmarkCheck : Bookmark}
          onClick={() => {
            if (!on) did('shortlist', b.slug)
            change((x) => toggleShortlist(x, b.slug))
          }}
        >
          {on ? C.shortlisted : C.shortlist}
        </Press>
        {off && (
          <>
            <p className="mt-3 text-[14.5px] text-ink-2">
              {C.next}
              {signupEnabled() && ` ${C.nextList}`}
            </p>
            <div className="mt-2.5">
              <NotifyForm item="reader-account" label={C.notify} idPrefix="idea-keep" place="idea-keep" interest={{ idea: b.slug }} note={C.notifyNote} />
            </div>
          </>
        )}
        {account.mode === 'out' && any && <SaveRead slug={b.slug} />}
        {account.mode === 'in' && any && <SaveSignedIn slug={b.slug} />}
      </div>
    </section>
  )
}

const SAVE_BUTTON = 'inline-flex items-center gap-1.5 rounded bg-ink px-4 py-2.5 text-[16px] font-medium whitespace-nowrap text-bg hover:opacity-85 disabled:opacity-60'

/** Save, not signed in: an email, the weekly email as its own unticked choice, and what happens next. */
export function SaveRead({ slug }: { slug: string }) {
  const [email, setEmail] = useState('')
  const [weekly, setWeekly] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  if (state === 'sent')
    return (
      <div className="mt-3 space-y-1.5 text-[14.5px] text-ink-2" role="status">
        <p className="text-ink">{C.sent(email.trim())}</p>
        <p>
          {C.sentNote}{' '}
          <button type="button" onClick={() => setState('idle')} className="underline underline-offset-2 hover:text-ink">
            {C.sentAgain}
          </button>
        </p>
      </div>
    )
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setState('sending')
    did('save', slug)
    void requestSaveRead(email.trim(), weekly).then((ok) => setState(ok ? 'sent' : 'error'))
  }
  return (
    <form onSubmit={onSubmit} className="mt-3">
      <div className="flex flex-wrap gap-2">
        <label htmlFor="idea-save-email" className="sr-only">
          {C.saveEmail}
        </label>
        <input id="idea-save-email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="min-w-[11rem] flex-1 rounded border border-line bg-surface px-3 py-2.5 text-[16px] text-ink" />
        <button type="submit" disabled={state === 'sending'} className={SAVE_BUTTON}>
          <Save aria-hidden="true" size={16} strokeWidth={1.75} />
          {state === 'sending' ? C.saving : C.save}
        </button>
      </div>
      {state === 'error' && (
        <p className="mt-2 text-[14.5px] text-warn" role="alert">
          {C.saveError}
        </p>
      )}
      <p className="mt-2 text-[14px] text-ink-2">
        {C.saveNote}{' '}
        <a href={hubUrl('privacy/#account')} className="text-accent underline">
          {C.saveWhat}
        </a>
      </p>
      {signupEnabled() && (
        <label className="mt-2.5 flex items-start gap-2 text-[14.5px] text-ink">
          <input type="checkbox" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} className="mt-[3px] size-4 shrink-0 accent-ink" />
          <span>
            {C.weekly}
            <span className="block text-[14px] text-ink-2">{C.weeklyNote}</span>
          </span>
        </label>
      )}
    </form>
  )
}

/** Save, signed in: one press, and nothing was sent before it. */
export function SaveSignedIn({ slug }: { slug: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle')
  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={state === 'sending'}
        onClick={() => {
          setState('sending')
          did('save', slug)
          void keepReadNow().then((ok) => setState(ok ? 'idle' : 'error'))
        }}
        className={SAVE_BUTTON}
      >
        <Save aria-hidden="true" size={16} strokeWidth={1.75} />
        {state === 'sending' ? C.saving : C.saveIn}
      </button>
      {state === 'error' && (
        <p className="mt-2 text-[14.5px] text-warn" role="alert">
          {C.saveErrorIn}
        </p>
      )}
      <p className="mt-2 text-[14px] text-ink-2">
        <a href={hubUrl('privacy/#account')} className="text-accent underline">
          {C.saveWhat}
        </a>
      </p>
    </div>
  )
}

/** A brief's row on the Ideas page, once the reader has done something on it: their count, or that it is shortlisted. */
export function YourReadChip({ slug, read }: { slug: string; read: ReaderRead }) {
  const i = read.ideas[slug]
  if (!i) return null
  const n = Object.keys(i.answers).length
  if (!n && !i.shortlist) return null
  return (
    <span className="mt-1 flex w-fit items-center gap-1.5 rounded-full border border-you/60 py-[2px] pr-2.5 pl-2 text-[13.5px] leading-snug font-normal text-you">
      <UserRound aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0" />
      {n ? C.yourReadOf(n, IDEA_RUBRIC.length) : C.shortlisted}
    </span>
  )
}
