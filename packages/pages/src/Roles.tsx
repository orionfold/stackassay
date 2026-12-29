import { ROLES, ROLE_CHANGE_WORD, roleBySlug, roleJobWorks, roleFace, roleIdeas, roleJobsBy, roleTally, rolesForIdea, type Role, type RoleCard, type RoleChange, type RoleEra, type RoleJob, type RoleLine, type RoleSource } from '@stackassay/tracks'
import { hubUrl } from './links'

/**
 * Role profiles (2026-12-20): how a job is changing, traced across eras in its sources' own words, and the idea
 * briefs its jobs already answer. The data is `@stackassay/tracks` roles; every line carries its quote and source.
 */
const faceUrl = (face: string) => hubUrl(`ideas/faces/${face}.jpg`)
const faceLgUrl = (face: string) => hubUrl(`ideas/faces/lg/${face}.jpg`)
const FACE = 'object-cover object-[50%_18%]'
export const rolePath = (slug: string) => `roles/${slug}/`

export const ROLES_TITLE = 'How your job is changing with AI.'
export const ROLES_SUB = 'And the business it already equips you to build.'
export const ROLES_LEDE = 'Most of what is written about AI and jobs is a forecast. This is a record. Each role is a short list of jobs, traced from the oldest source we could find to this year’s job postings, in the words of the people who do the work and the companies hiring for it. Every line stands beside the page it was read on. Each role then lists the idea briefs its jobs already answer.'
export const ROLES_MODELS = 'The people pictured are AI-generated models, not customers.'
export const roleTitle = (r: { title: string }) => `${r.title}: how the job is changing with AI`

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** A day as the page writes it: 17 Dec 2026. A year alone stays a year. */
export const roleDay = (iso: string): string =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : /^\d{4}-\d{2}$/.test(iso) ? `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : iso
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** One square per kind of change, on the site's blue: the newest work is the strongest colour. */
const KIND_BOX: Record<RoleChange, string> = { new: 'bg-accent', changed: 'bg-ink-2', persisted: 'bg-ink-3', faded: 'border border-ink-3 bg-surface' }
function Kind({ c }: { c: RoleChange }) {
  return (
    <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-ink">
      <i aria-hidden="true" className={`size-2.5 rounded-[2px] ${KIND_BOX[c]}`} />
      {ROLE_CHANGE_WORD[c]}
    </span>
  )
}

const T2 = 'font-display text-[1.55rem] leading-tight font-medium text-ink'
const SAY = 'mt-1.5 text-[15.5px] text-ink-2'
const META = 'text-[14px] text-ink-3'
const OUT = 'underline decoration-line underline-offset-2 hover:text-ink hover:decoration-ink-3'

function Cite({ s }: { s?: RoleSource }) {
  if (!s) return null
  return (
    <p className={`mt-1.5 ${META}`}>
      {/^https?:\/\//.test(s.url) ? (
        <a href={s.url} target="_blank" rel="noopener noreferrer" className={OUT}>
          {s.publisher}
        </a>
      ) : (
        s.publisher
      )}
      , {roleDay(s.date)}
    </p>
  )
}
function Line({ l, cite }: { l: RoleLine; cite: Map<string, RoleSource> }) {
  return (
    <li>
      <p className="text-[16px] leading-snug text-ink">{l.text}</p>
      <blockquote className="mt-2 rounded bg-surface-2 px-3 py-2 text-[15px] leading-snug text-ink-2">{l.quote}</blockquote>
      <Cite s={cite.get(l.source)} />
    </li>
  )
}
const When = ({ e }: { e: RoleEra }) => (
  <p className={META}>
    {e.name}, {e.from} to {e.to}
  </p>
)

/** A job is one row: its name and what it is on the left, the newest thing a source says of it on the right, the rest behind one press. */
function Job({ j, role, eras, cite }: { j: RoleJob; role: string; eras: RoleEra[]; cite: Map<string, RoleSource> }) {
  const shown = roleJobWorks(role, j.id)
  const held = eras.filter((e) => j.eras[e.id]?.length)
  const lead = held[0]
  const rest = held.map((e) => [e, j.eras[e.id].slice(e === lead ? 1 : 0)] as const).filter(([, list]) => list.length)
  const more = rest.reduce((n, [, list]) => n + list.length, 0)
  return (
    <article id={j.id} className="grid scroll-mt-32 gap-x-8 gap-y-3 border-t border-line py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
      <div>
        <h4 className="text-[17px] font-semibold text-ink">{j.name}</h4>
        <p className="mt-1 text-[15px] text-ink-2">{j.what}</p>
        {shown && (
          <p className="mt-2 text-[15px] text-ink-2">
            <a href={hubUrl(shown.path)} className={OUT}>
              Shown in {plural(shown.works, 'work')} by {shown.person}
            </a>
          </p>
        )}
      </div>
      <div>
        {lead && (
          <>
            <When e={lead} />
            <ul className="mt-1.5 grid gap-4">
              <Line l={j.eras[lead.id][0]} cite={cite} />
            </ul>
          </>
        )}
        {more > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-[15px] text-ink-2 hover:text-ink">
              {plural(more, 'more line')}
              {held.length > 1 ? `, back to ${held[held.length - 1].from}` : ''}
            </summary>
            {rest.map(([e, list]) => (
              <div key={e.id} className="mt-4">
                <When e={e} />
                <ul className="mt-1.5 grid gap-4">
                  {list.map((l) => (
                    <Line key={l.quote} l={l} cite={cite} />
                  ))}
                </ul>
              </div>
            ))}
          </details>
        )}
      </div>
    </article>
  )
}

/** A long list shows its first few and keeps the rest behind one press that says how many there are. */
function Capped<T>({ items, n, what, list, row }: { items: T[]; n: number; what: string; list: string; row: (x: T, i: number) => React.ReactNode }) {
  const whole = items.length <= n + 2
  return (
    <>
      <ul className={list}>{(whole ? items : items.slice(0, n)).map(row)}</ul>
      {!whole && (
        <details className="mt-3">
          <summary className="cursor-pointer text-[15px] text-ink-2 hover:text-ink">
            Show all {items.length} {what}
          </summary>
          <ul className={`mt-3 ${list}`}>{items.slice(n).map((x, i) => row(x, i + n))}</ul>
        </details>
      )}
    </>
  )
}

export const roleNav = (r: Role | undefined) => !r ? [] : [
  { id: 'jobs', label: 'The jobs' },
  ...(r.eras.length > 1 ? [{ id: 'past', label: 'How it got here' }] : []),
  ...(r.splits.length ? [{ id: 'splits', label: 'One title, more jobs' }] : []),
  ...(r.briefs.length ? [{ id: 'builds', label: 'Ideas it can build' }] : []),
  { id: 'sources', label: 'Sources' },
]

export function RoleBody({ role: r }: { role: Role }) {
  const cite = new Map(r.sources.map((s) => [s.id, s]))
  // Newest era first, since what changed lately is what a reader came for.
  const eras = [...r.eras].reverse()
  const kinds = roleJobsBy(r)
  const ideas = roleIdeas(r)
  const card = roleBySlug(r.role)
  const span = card?.span ?? ''
  return (
    <div className="grid gap-x-12 gap-y-8 py-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-10">
      <header className="flex gap-5 lg:col-start-1">
        <img src={faceUrl(roleFace(r.role))} alt="" width={512} height={640} className={`h-[6.5rem] w-[5.25rem] shrink-0 rounded-md ${FACE}`} />
        <div>
          <h1 className="font-display text-[2.1rem] leading-[1.12] font-medium text-ink sm:text-[2.5rem]">{r.title}</h1>
          <p className="mt-3 max-w-2xl text-[18px] leading-relaxed text-ink-2">{r.summary}</p>
          <p className={`mt-3 ${META}`}>{ROLES_MODELS}</p>
        </div>
      </header>
      <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="rounded-md border border-line bg-surface px-5 py-5 lg:sticky lg:top-32">
          <p className="text-[15px] font-semibold text-ink">{plural(r.jobs.length, 'job')} in this role today</p>
          <div aria-hidden="true" className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-[2px]">
            {kinds.map(([c, list]) => (
              <i key={c} className={KIND_BOX[c]} style={{ flexGrow: list.length }} />
            ))}
          </div>
          <ul className="mt-3 grid gap-1.5">
            {kinds.map(([c, list]) => (
              <li key={c}>
                <a href={`#kind-${c}`} className="flex items-center justify-between rounded px-1 py-0.5 hover:bg-surface-2">
                  <Kind c={c} />
                  <b className="font-mono text-[15px] text-ink">{list.length}</b>
                </a>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-3 border-t border-line pt-4 text-[15px]">
            <div>
              <dt className={META}>Rests on</dt>
              <dd className="text-ink">
                <a href="#sources" className={OUT}>
                  {plural(r.sources.length, 'source')}
                </a>
                {span ? `, ${span}` : ''}
              </dd>
            </div>
            <div>
              <dt className={META}>Lines, each with its quote</dt>
              <dd className="text-ink">{card?.lines}</dd>
            </div>
            <div>
              <dt className={META}>Reviewed</dt>
              <dd className="text-ink">{roleDay(r.reviewed)}</dd>
            </div>
          </dl>
          {ideas.length > 0 && (
            <a href="#builds" className="mt-5 flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-surface hover:bg-ink-2">
              See {plural(ideas.length, 'idea')} this role can build
            </a>
          )}
        </div>
      </aside>
      <div className="grid gap-10 lg:col-start-1">
        <section id="jobs" aria-labelledby="jobs-title" className="scroll-mt-32">
          <h2 id="jobs-title" className={T2}>
            What the job is now
          </h2>
          <p className={SAY}>Each job shows the newest thing a source says of it, in the source’s own words.</p>
          {kinds.map(([c, list]) => (
            <div key={c}>
              <h3 id={`kind-${c}`} className="mt-7 flex scroll-mt-32 items-center gap-3 pb-2">
                <Kind c={c} />
                <span className={META}>{plural(list.length, 'job')}</span>
              </h3>
              {list.map((j) => (
                <Job key={j.id} j={j} role={r.role} eras={eras} cite={cite} />
              ))}
            </div>
          ))}
        </section>
        {r.eras.length > 1 && (
          <section id="past" aria-labelledby="past-title" className="scroll-mt-32">
            <h2 id="past-title" className={T2}>
              How it got here
            </h2>
            <ol className="mt-4 grid gap-4">
              {r.eras.map((e) => (
                <li key={e.id} className="grid gap-x-6 gap-y-1 border-t border-line pt-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
                  <div>
                    <b className="block text-[16px] font-semibold text-ink">{e.name}</b>
                    <span className={META}>
                      {e.from} to {e.to}
                    </span>
                  </div>
                  {e.why && <p className="text-[16px] text-ink-2">{e.why}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}
        {r.splits.length > 0 && (
          <section id="splits" aria-labelledby="splits-title" className="scroll-mt-32">
            <h2 id="splits-title" className={T2}>
              One title, more than one job
            </h2>
            <ul className="mt-4 grid gap-5">
              {r.splits.map((s) => (
                <li key={s.name}>
                  <p className="text-[16px] leading-snug text-ink">
                    <b className="font-semibold">{s.name}.</b> {s.text}
                  </p>
                  <blockquote className="mt-2 rounded bg-surface-2 px-3 py-2 text-[15px] leading-snug text-ink-2">{s.quote}</blockquote>
                  <Cite s={cite.get(s.source)} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {ideas.length > 0 && (
          <section id="builds" aria-labelledby="builds-title" className="scroll-mt-32">
            <h2 id="builds-title" className={T2}>
              Ideas this role can build
            </h2>
            <p className={SAY}>Beside each idea is how many of the capabilities it takes this role’s jobs answer.</p>
            <div className="mt-4">
              <Capped
                items={ideas}
                n={6}
                what="ideas"
                list="grid gap-0"
                row={({ idea, met, of }) => (
                  <li key={idea.slug} className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
                    <a href={hubUrl(`ideas/${idea.slug}/`)} className="text-[16px] text-ink hover:underline">
                      {idea.name}
                    </a>
                    <span className={`shrink-0 ${META}`}>
                      {met} of {of} capabilities
                    </span>
                  </li>
                )}
              />
            </div>
            <p className={`mt-3 ${META}`}>
              <a href={hubUrl('ideas/')} className={OUT}>
                All ideas
              </a>
            </p>
          </section>
        )}
        {r.notFound.length > 0 && (
          <section aria-labelledby="gaps-title">
            <h2 id="gaps-title" className={T2}>
              What we could not source
            </h2>
            <ul className="mt-4 grid list-disc gap-2 pl-5 text-[15.5px] text-ink-2">
              {r.notFound.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        )}
        <section id="sources" aria-labelledby="sources-title" className="scroll-mt-32">
          <h2 id="sources-title" className={T2}>
            Sources
          </h2>
          <p className={SAY}>{plural(r.sources.length, 'source')}, each read and kept on file. Every quote on this page was found word for word in the page it cites.</p>
          <div className="mt-4">
            <Capped
              items={r.sources}
              n={5}
              what="sources"
              list="grid gap-0"
              row={(s) => (
                <li key={s.id} className="border-t border-line py-2.5">
                  {/^https?:\/\//.test(s.url) ? (
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-[16px] text-ink hover:underline">
                      {s.title}
                    </a>
                  ) : (
                    <span className="text-[16px] text-ink">{s.title}</span>
                  )}
                  <span className={`mt-0.5 block ${META}`}>
                    {[s.author, s.publisher].filter(Boolean).join(', ')} · {s.kind} · {roleDay(s.date)}
                    {s.note ? ` · ${s.note}` : ''}
                  </span>
                </li>
              )}
            />
          </div>
        </section>
      </div>
    </div>
  )
}

/** A role before its full record is in: its face, title and summary, as the page opens. */
export function RoleOpening({ role: r }: { role: RoleCard }) {
  return (
    <header className="flex gap-5 py-8 lg:py-10">
      <img src={faceUrl(roleFace(r.role))} alt="" width={512} height={640} className={`h-[6.5rem] w-[5.25rem] shrink-0 rounded-md ${FACE}`} />
      <div>
        <h1 className="font-display text-[2.1rem] leading-[1.12] font-medium text-ink sm:text-[2.5rem]">{r.title}</h1>
        <p className="mt-3 max-w-2xl text-[18px] leading-relaxed text-ink-2">{r.summary}</p>
        <p className={`mt-3 ${META}`}>{ROLES_MODELS}</p>
      </div>
    </header>
  )
}

export function RolesIndexBody() {
  return (
    <>
      <section aria-labelledby="roles-title" className="lk-blueprint-band grid items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
        <div>
          <h1 id="roles-title" className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[2.75rem]">
            {ROLES_TITLE}
            <span className="mt-1.5 block text-ink-3">{ROLES_SUB}</span>
          </h1>
          <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-ink-2">{ROLES_LEDE}</p>
          <p className={`mt-3.5 max-w-xl ${META}`}>{ROLES_MODELS}</p>
        </div>
        <div>
          <p className="mb-2.5 text-[15px] text-ink-2">Roles written so far</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {ROLES.slice(0, 8).map((r) => (
              <a key={r.role} href={hubUrl(rolePath(r.role))} className="group overflow-hidden rounded-md border border-line bg-surface hover:border-ink-3">
                <img src={faceLgUrl(roleFace(r.role))} alt="" loading="lazy" width={1024} height={1280} className={`aspect-[4/4.2] w-full ${FACE}`} />
                <span className="block px-2.5 py-2 text-[14.5px] leading-snug font-medium text-ink group-hover:underline">{r.title}</span>
              </a>
            ))}
          </div>
          {ROLES.length > 8 && (
            <p className={`mt-2.5 ${META}`}>
              Not here?{' '}
              <a href="#list" className={OUT}>
                See all {ROLES.length} roles
              </a>
              .
            </p>
          )}
        </div>
      </section>
      <section id="list" aria-labelledby="list-title" className="scroll-mt-32 py-10">
        <h2 id="list-title" className={T2}>
          Every role, with what changed
        </h2>
        <div className="mt-4">
          {ROLES.map((r) => (
            <article key={r.role} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-5 border-t border-line py-5">
              <img src={faceUrl(roleFace(r.role))} alt="" loading="lazy" width={512} height={640} className={`h-[5.25rem] w-[4.5rem] rounded-md ${FACE}`} />
              <div>
                <h3 className="text-[19px] font-semibold text-ink">
                  <a href={hubUrl(rolePath(r.role))} className="hover:underline">
                    {r.title}
                  </a>
                </h3>
                <p className="mt-1 max-w-3xl text-[15.5px] text-ink-2">{r.summary}</p>
                <dl className="mt-2.5 flex flex-wrap gap-x-8 gap-y-1 text-[14.5px]">
                  <div className="flex gap-2">
                    <dt className="text-ink-3">Jobs</dt>
                    <dd className="text-ink">
                      {plural(r.jobs.length, 'job')}: {roleTally(r)}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="text-ink-3">Rests on</dt>
                    <dd className="text-ink">
                      {plural(r.sources, 'source')}, reviewed {roleDay(r.reviewed)}
                    </dd>
                  </div>
                  {r.briefs.length > 0 && (
                    <div className="flex gap-2">
                      <dt className="text-ink-3">Can build</dt>
                      <dd className="text-ink">{plural(r.briefs.length, 'idea')}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

/** On a brief: the roles whose jobs answer three in five or more of what it takes, with the jobs that answer it. */
export function RolesForIdea({ slug }: { slug: string }) {
  const roles = rolesForIdea(slug)
  if (!roles.length) return null
  return (
    <ul className="mt-3 grid gap-3">
      {roles.map(({ role, met, of, jobs }) => (
        <li key={role.role} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3">
          <img src={faceUrl(roleFace(role.role))} alt="" loading="lazy" width={512} height={640} className={`size-10 rounded ${FACE}`} />
          <span>
            <a href={hubUrl(rolePath(role.role))} className="text-[15.5px] font-medium text-ink hover:underline">
              {role.title}
            </a>
            <span className={`block ${META}`}>
              Its jobs answer {met} of {of} of the capabilities this takes{jobs.length ? `: ${jobs.join(', ')}` : ''}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
