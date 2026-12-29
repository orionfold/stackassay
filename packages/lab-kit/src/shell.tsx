import { useEffect, useRef, useState, type ReactNode } from 'react'
import { markSvg } from './brand'
import { SignUp, useAnalytics, useAttribution, useGoogleAnalytics } from './growth'
import { siteUrl } from './site'
import { sectionIcon } from './section-icons'
import { Check, CircleUserRound, LogIn } from 'lucide-react'
import { SiteMenuBar, SitePhoneMenu, siteMenus } from './site-menu'
import { ReaderReadLink } from './reader-read'
import { ACCOUNT_EVENT, ACCOUNT_SESSION_KEY, ACCOUNT_URL, accountSessionLive } from './account-session'

export const HUB_URL = siteUrl('http://localhost:5170/')

/**
 * Site sections (DESIGN.md, Information architecture). The same links on every page, labs included. Founder-only
 * pages are not here: they are the business OS, a separate private app (ADR 0024).
 */
/** lab-kit has no Vite client types; the cast is erased, so the emitted `import.meta.env.…` still folds. */
export type SiteSection = 'ideas' | 'signal' | 'tracks' | 'findings' | 'stories' | 'inform' | 'stacks' | 'platform' | 'pricing' | 'about' | 'account' | 'models'
const ALL_NAV: { id: SiteSection; label: string; href: string }[] = [
  // Ideas (2026-12-02): a business from what you already know, each brief with the machine it takes. First in the menu.
  { id: 'ideas', label: 'Ideas', href: siteUrl('http://localhost:5170/ideas/') },
  // Signal (2026-11-29): what the feed is arguing about, read against recorded runs. First in the menu.
  { id: 'signal', label: 'Signal', href: siteUrl('http://localhost:5170/signal/') },
  // The tracks' landing (2026-11-23): home is the opening and the flywheel; the tracks list moved here.
  { id: 'tracks', label: 'Tracks', href: siteUrl('http://localhost:5170/tracks/') },
  { id: 'findings', label: 'Findings', href: siteUrl('http://localhost:5170/findings/') },
  // Stacks (ADR 0026): a track's recommended stack as software teams run themselves.
  { id: 'stacks', label: 'Stacks', href: siteUrl('http://localhost:5170/stacks/') },
  // Inform (ADR 0029): recorded worked examples on the public site, live in the platform variant.
  { id: 'inform', label: 'Inform', href: siteUrl('http://localhost:5170/inform-my-stack/') },
  // Lab stories (ADR 0034): the lab notebook made readable, one email per story.
  { id: 'stories', label: 'Stories', href: siteUrl('http://localhost:5170/stories/') },
  // Assay Platform (ADR 0028): its own place in the menu since 2026-11-29; Inform is its front door.
  { id: 'platform', label: 'Platform', href: siteUrl('http://localhost:5170/platform/') },
  // Assay Platform (ADR 0028): the model Inform runs on.
  // About is always last. It lives in the footer, not the top menu.
  { id: 'about', label: 'About', href: siteUrl('http://localhost:5170/about/') },
]
/**
 * The top menu as plain links: what the header shows when no menus are registered (site-menu.tsx), and on a phone.
 * With menus, Findings sits under Tracks and Inform under Platform, so the row is the five menus.
 */
export const SITE_NAV = ALL_NAV.filter((n) => n.id !== 'about')
/** The footer's Site list: every section with Roles after Ideas and the open-source page before About, then the founder's own site (manavsehgal.com, 2026-12-28: the profile page here moved there). */
const FOOTER_ROLES_LINK = { id: 'roles', label: 'Roles', href: siteUrl('http://localhost:5170/roles/') }
// The old pricing address, kept (2026-12-28): everything is free and open source, and this page says so.
const FOOTER_OPEN_LINK = { id: 'pricing', label: 'Free and open source', href: siteUrl('http://localhost:5170/pricing/') }
export const FOOTER_NAV: { id: string; label: string; href: string }[] = [
  ...ALL_NAV.flatMap((n) => (n.id === 'ideas' ? [n, FOOTER_ROLES_LINK] : n.id === 'about' ? [FOOTER_OPEN_LINK, n] : [n])),
  { id: 'founder', label: 'Founder', href: 'https://manavsehgal.com/' },
]

export interface Crumb { label: string; href?: string }

/**
 * The account (ADR 0038, 0042; account-session.ts holds its session). The header links to it on every page: "Account"
 * in a browser that holds a live session, "Sign in" otherwise. Every page footer links to it.
 */
/** Whether this browser holds a live account session; follows sign-in and sign-out here and in other tabs. */
export function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    const read = () => {
      try {
        setSignedIn(accountSessionLive(localStorage.getItem(ACCOUNT_SESSION_KEY), Date.now()))
      } catch {
        setSignedIn(false)
      }
    }
    read()
    window.addEventListener(ACCOUNT_EVENT, read)
    window.addEventListener('storage', read)
    return () => {
      window.removeEventListener(ACCOUNT_EVENT, read)
      window.removeEventListener('storage', read)
    }
  }, [])
  return signedIn
}

/**
 * Shared page chrome for the hub's pages and every lab: the site navigation, a breadcrumb, an optional local
 * contents bar for long pages (scroll-spy), the model-bridge mode, the sign-up and the footer.
 */
/** A section in a page's contents list. `done` marks one its reader has read; `note` is a line under it in the rail (what a story's part holds). */
export interface ShellNavItem {
  id: string
  label: string
  /** A step number or letter shown in place of the section's icon, where the sections are steps taken in order. */
  step?: number | string
  done?: boolean
  note?: string
}

export function AppShell({
  brand,
  brandSub,
  nav = [],
  onSection,
  liveOk,
  current = 'tracks',
  crumbs,
  footer,
  rail,
  signup = true,
  children,
}: {
  /** The page or lab name, used in the default breadcrumb. */
  brand: string
  /** "lab" for a lab; shown after the name in the breadcrumb. */
  brandSub?: string
  /** Local contents (anchors on this page). Shown only when there are three or more. */
  nav?: ShellNavItem[]
  /** Told the section in view each time it changes (a story notes where its reader is). */
  onSection?: (id: string) => void
  liveOk?: boolean
  current?: SiteSection | null
  crumbs?: Crumb[]
  /** @deprecated The site navigation replaces the hub link. */
  hubLink?: boolean
  footer?: ReactNode
  /**
   * Long reads (lab stories): on wide screens the contents move from the bar under the header into a sticky rail
   * beside the page, with this node under them (downloads, citation). Below xl the bar stays.
   */
  rail?: ReactNode
  /** The newsletter sign-up above the footer; off on pages about the reader's own email (/email/). */
  signup?: boolean
  children: ReactNode
}) {
  const [active, setActive] = useState(nav[0]?.id)
  const signedIn = useSignedIn()
  useAnalytics()
  useGoogleAnalytics()
  useAttribution()

  useEffect(() => {
    if (nav.length < 3) return
    // The current section is the last one whose heading is above the reading line (40% down the viewport). Checked on
    // scroll and on load, so a deep link or a long section (a lab story's part) still marks where the reader is.
    let raf = 0
    const update = () => {
      raf = 0
      const line = window.innerHeight * 0.4
      let current = nav[0]?.id
      for (const n of nav) {
        const el = document.getElementById(n.id)
        if (el && el.getBoundingClientRect().top <= line) current = n.id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    // Sections may mount after the shell; measure on the next frame.
    raf = requestAnimationFrame(update)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [nav])
  const told = useRef(onSection)
  told.current = onSection
  useEffect(() => {
    if (active) told.current?.(active)
  }, [active])

  const menus = siteMenus()
  const trail: Crumb[] = crumbs ?? [{ label: 'Tracks', href: HUB_URL }, { label: brandSub ? `${brand} ${brandSub}` : brand }]
  const contents = nav.length >= 3

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-30">
      <header className="border-b border-line bg-surface">
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <a href={HUB_URL} className="flex shrink-0 items-center gap-2 text-ink">
            <AssayMark />
            <span className="font-display text-[1.3rem] leading-none">Stack Assay</span>
          </a>
          {/* From lg the menus are a row that never scrolls, so a menu's panel can hang under the header, from its left edge.
              Under lg the row gives way to one Menu button (after the account link), which opens the same menus as a list.
              With no menus registered the plain links stay: on a phone they take their own row under the brand and scroll sideways. */}
          <nav aria-label="Site" className={menus.length ? '-mx-1 hidden min-w-0 flex-1 items-center gap-1 lg:flex' : 'order-last -mx-1 flex min-w-0 basis-full items-center gap-1 overflow-x-auto sm:order-none sm:flex-1 sm:basis-0 lg:overflow-visible'}>
            {menus.length ? <SiteMenuBar menus={menus} current={current} /> : SITE_NAV.map((n) => <NavLink key={n.id} n={n} current={current} />)}
          </nav>
          {/* Account once this browser holds a session; Sign in (a one-time emailed link, no password) until then. With the
              menus, a phone's header is the brand and the Menu button, and the account link is the menu's last row. */}
          {/* Before it, once a reader has answered on an idea brief: their own read, kept in this browser (reader-read.tsx).
              The two share the push to the right, so the header reads the same with or without it. */}
          <div className={`ml-auto flex items-center gap-1 ${menus.length ? 'lg:ml-0' : 'sm:ml-0'}`}>
            {/* Signed in, the read's button and Account share one hover target and one panel (reader-read.tsx; the
                founder, 2026-12-08); signed out, Sign in is a plain link. */}
            <ReaderReadLink signedIn={signedIn} onAccount={current === 'account'} accountClass={menus.length ? 'hidden sm:inline-flex' : 'inline-flex'} />
            {!signedIn && <AccountLink current={current} signedIn={signedIn} className={menus.length ? 'hidden sm:inline-flex' : 'inline-flex'} />}
          </div>
          {menus.length > 0 && <SitePhoneMenu menus={menus} current={current} account={<AccountLink current={current} signedIn={signedIn} className="inline-flex" />} />}
          {liveOk !== undefined && (
            <div className="ml-auto flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-2" title={liveOk ? 'Live runs use your Claude plan through the local model bridge' : SCRIPTED_HINT}>
                <span className={`size-2 rounded-[1px] ${liveOk ? 'bg-ai' : 'bg-ink-3'}`} aria-hidden />
                {liveOk ? 'Live' : 'Recorded runs'}
              </span>
            </div>
          )}
        </div>
      </header>
      {contents && (
        <div className={`border-b border-line bg-bg ${rail ? 'xl:hidden' : ''}`}>
          <nav aria-label="On this page" className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
            <span className="mr-2 shrink-0 text-[14px] text-ink-3">On this page</span>
            {nav.map((n) => (
              <a
                key={n.id}
                href={`#${n.id}`}
                className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-[14px] whitespace-nowrap transition ${active === n.id ? 'bg-highlight text-ink' : 'text-ink-2 hover:text-ink'}`}
              >
                {n.done ? <Check aria-hidden="true" size={14} strokeWidth={2} className="text-accent" /> : n.step !== undefined ? <NavStep step={n.step} active={active === n.id} /> : <NavIcon id={n.id} active={active === n.id} />}
                {n.label}
                {n.done && <span className="sr-only"> (read)</span>}
              </a>
            ))}
          </nav>
        </div>
      )}
      </div>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <Breadcrumb trail={trail} />
      </div>
      <main className="mx-auto max-w-7xl space-y-16 px-4 pt-4 pb-12 sm:px-6">
        {rail ? (
          <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-16">
            <div className="min-w-0">{children}</div>
            <aside className="hidden xl:block" aria-label="Contents and downloads">
              <div className="sticky top-24 space-y-6 pt-2">
                {contents && (
                  <nav aria-label="Contents">
                    <p className="text-[14px] font-medium text-ink-3">Contents</p>
                    <ol className="mt-2 -ml-2 space-y-0.5">
                      {nav.map((n) => (
                        <li key={n.id}>
                          <a
                            href={`#${n.id}`}
                            aria-current={active === n.id ? 'location' : undefined}
                            className={`block rounded px-2 py-1 text-[15px] leading-snug transition ${active === n.id ? 'bg-highlight text-ink' : 'text-ink-2 hover:text-ink'}`}
                          >
                            <span className="flex items-baseline gap-1.5">
                              <span className="min-w-0 flex-1">{n.label}</span>
                              {n.done && <Check aria-label="Read" size={14} strokeWidth={2} className="shrink-0 translate-y-0.5 text-accent" />}
                            </span>
                            {n.note && <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{n.note}</span>}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                )}
                {rail}
              </div>
            </aside>
          </div>
        ) : (
          children
        )}
      </main>
      {signup && <SignUp />}
      <SiteFooter note={footer} />
    </div>
  )
}

/**
 * Every track's assay page, in track order. lab-kit cannot import @stackassay/tracks (it depends on lab-kit), so the
 * hub's pages.test.ts checks this list against TRACKS.
 */
export const FOOTER_TRACKS: { id: string; label: string }[] = [
  { id: 'generative-ui', label: 'Generative UI' },
  { id: 'browser-use', label: 'Browser use' },
  { id: 'system-one-models', label: 'System One models' },
  { id: 'agent-harnesses', label: 'Agent harnesses' },
  { id: 'full-duplex-voice', label: 'Full-duplex voice' },
  { id: 'agents-and-bots', label: 'Agents and bots' },
  { id: 'design-systems', label: 'Design systems' },
  { id: 'explorables', label: 'Explorables' },
  { id: 'software-factories', label: 'Software factories' },
  { id: 'agent-simulation', label: 'Agent simulation' },
  { id: 'model-migration', label: 'Model migration' },
]

/**
 * Every field a published idea brief names, by name, for the footer's two columns (founder, 2026-12-05). The same
 * hand-kept shape as FOOTER_TRACKS, since this package does not read the briefs; a hub test holds it to them.
 */
export const FOOTER_FIELDS: { id: string; label: string }[] = [
  { id: 'accounting-finance', label: 'Accounting' },
  { id: 'clinical', label: 'Clinical' },
  { id: 'compliance-risk', label: 'Compliance' },
  { id: 'construction-trades-admin', label: 'Construction admin' },
  { id: 'consulting-strategy', label: 'Consulting' },
  { id: 'customer-support', label: 'Customer support' },
  { id: 'data-analytics', label: 'Data' },
  { id: 'design-ux', label: 'Design' },
  { id: 'education-training', label: 'Education' },
  { id: 'government-public-sector', label: 'Government' },
  { id: 'engineering-hardware', label: 'Hardware' },
  { id: 'healthcare-admin', label: 'Healthcare admin' },
  { id: 'hr-recruiting', label: 'HR and recruiting' },
  { id: 'insurance', label: 'Insurance' },
  { id: 'it-security', label: 'IT and security' },
  { id: 'legal-paralegal', label: 'Legal' },
  { id: 'marketing-content', label: 'Marketing' },
  { id: 'operations-supply-chain', label: 'Operations' },
  { id: 'real-estate', label: 'Real estate' },
  { id: 'research-science', label: 'Research' },
  { id: 'sales-revops', label: 'Sales' },
  { id: 'software-engineering', label: 'Software' },
  { id: 'tax', label: 'Tax' },
  { id: 'writing-editorial-media', label: 'Writing and media' },
]

/**
 * Every role profile, by title, for the footer's two columns (founder, 2026-12-20). Hand-kept like FOOTER_FIELDS,
 * since this package does not read the roles; a hub test holds it to them.
 */
export const FOOTER_ROLES: { id: string; label: string }[] = [
  { id: 'account-executive', label: 'Account executive' },
  { id: 'accountant', label: 'Accountant' },
  { id: 'ai-engineer', label: 'AI engineer' },
  { id: 'compliance-officer', label: 'Compliance officer' },
  { id: 'content-marketer', label: 'Content marketer' },
  { id: 'customer-success-manager', label: 'Customer success manager' },
  { id: 'customer-support-lead', label: 'Customer support lead' },
  { id: 'data-analyst', label: 'Data analyst' },
  { id: 'engineering-manager', label: 'Engineering manager' },
  { id: 'financial-analyst', label: 'Financial analyst' },
  { id: 'forward-deployed-engineer', label: 'Forward deployed engineer' },
  { id: 'healthcare-administrator', label: 'Healthcare administrator' },
  { id: 'management-consultant', label: 'Management consultant' },
  { id: 'marketing-operations-lead', label: 'Marketing operations lead' },
  { id: 'paralegal', label: 'Paralegal' },
  { id: 'product-designer', label: 'Product designer' },
  { id: 'product-manager-ai', label: 'Product manager for AI products' },
  { id: 'recruiter', label: 'Recruiter' },
  { id: 'software-engineer', label: 'Software engineer' },
  { id: 'solo-founder', label: 'Solo founder' },
  { id: 'solutions-engineer', label: 'Solutions engineer' },
  { id: 'supply-chain-manager', label: 'Supply chain manager' },
]

/**
 * Site footer: the word mark and a plain description of the lab across the top, then crawlable text links to every role profile, every field of the idea briefs, every track page and site section, the page's
 * own note (what was measured and when), and the Orionfold credit and copyright.
 */
/** Privacy, on every page's footer. */
/** Our accounts (the site's JSON-LD names them too, in apps/hub/src/seo.ts). */
export const X_URL = 'https://x.com/stackassay'

const LEGAL_NAV = [
  { label: 'Privacy', href: siteUrl('http://localhost:5170/privacy/') },
]

export function SiteFooter({ note }: { note?: ReactNode }) {
  const year = new Date().getFullYear()
  return (
    <footer className="mt-8 border-t border-line bg-surface text-[15px] text-ink-2">
      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="max-w-2xl">
          <a href={HUB_URL} className="flex items-center gap-2 text-ink">
            <AssayMark />
            <span className="font-display text-[1.2rem] leading-none">Stack Assay</span>
          </a>
          <p className="mt-3">
            An independent lab that runs AI models and agents on real tasks and publishes what failed. The research,
            the Stacks and Assay Platform are free and open source.
          </p>
          <a href={X_URL} rel="me" className="mt-4 inline-flex items-center gap-2 text-ink-2 hover:text-ink hover:underline">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L1 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
            </svg>
            <span>
              <span className="sr-only">Stack Assay on X: </span>@stackassay
            </span>
          </a>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[2.4fr_1.7fr_1fr_1.3fr]">
        <nav aria-labelledby="footer-roles">
          <h2 id="footer-roles" className="font-semibold text-ink">Roles</h2>
          <ul className="mt-3 columns-2 gap-x-6 space-y-1.5">
            {FOOTER_ROLES.map((r) => (
              <li key={r.id} className="break-inside-avoid">
                <a href={siteUrl(`http://localhost:5170/roles/${r.id}/`)} className="hover:text-ink hover:underline">{r.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-fields">
          <h2 id="footer-fields" className="font-semibold text-ink">Ideas by Fields</h2>
          {/* Two columns that read down, so the names stay in order. */}
          <ul className="mt-3 columns-2 gap-x-6 space-y-1.5">
            {FOOTER_FIELDS.map((f) => (
              <li key={f.id} className="break-inside-avoid">
                <a href={siteUrl(`http://localhost:5170/ideas/?field=${f.id}`)} className="hover:text-ink hover:underline">{f.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-tracks">
          <h2 id="footer-tracks" className="font-semibold text-ink">Tracks</h2>
          <ul className="mt-3 space-y-1.5">
            {FOOTER_TRACKS.map((t) => (
              <li key={t.id}>
                <a href={siteUrl(`http://localhost:5170/tracks/${t.id}/`)} className="hover:text-ink hover:underline">{t.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-labelledby="footer-site">
          <h2 id="footer-site" className="font-semibold text-ink">Site</h2>
          <ul className="mt-3 columns-2 gap-x-6 space-y-1.5">
            <li className="break-inside-avoid">
              <a href={siteUrl('http://localhost:5170/')} className="hover:text-ink hover:underline">Home</a>
            </li>
            {FOOTER_NAV.map((n) => (
              <li key={n.id} className="break-inside-avoid">
                <a href={n.href} className="hover:text-ink hover:underline">{n.label}</a>
              </li>
            ))}
            <li className="break-inside-avoid">
              <a href={ACCOUNT_URL} className="hover:text-ink hover:underline">Account</a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto max-w-7xl px-4 py-5 text-[14px] text-ink-3 sm:px-6">
          {note && <p className="mb-2">{note}</p>}
          {/* One row from the medium width up: legal links left, the credit centred, the copyright right. */}
          <div className="grid gap-x-6 gap-y-1 md:grid-cols-[1fr_auto_1fr] md:items-center">
            <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-1">
              {LEGAL_NAV.map((l) => (
                <a key={l.href} href={l.href} className="text-ink-2 underline hover:text-ink">
                  {l.label}
                </a>
              ))}
            </nav>
            <p className="md:text-center">
              Stack Assay is an{' '}
              <a href="https://orionfold.com" className="text-ink-2 underline hover:text-ink">
                Orionfold
              </a>{' '}
              creation.
            </p>
            <p className="md:text-right">
              <small className="text-[14px]">Copyright © {year} Orionfold LLC. All rights reserved.</small>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

export function Breadcrumb({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-[14px] text-ink-3">
        {trail.map((c, i) => (
          <li key={c.label + i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {c.href && i < trail.length - 1 ? (
              <a href={c.href} className="hover:text-ink hover:underline">
                {c.label}
              </a>
            ) : (
              <span aria-current={i === trail.length - 1 ? 'page' : undefined} className={i === trail.length - 1 ? 'text-ink-2' : ''}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** Visitors to the public site see recorded runs; locally, Scripted means the bridge is not running. */
const SCRIPTED_HINT = isProdBuild()
  ? 'Replaying recorded runs, with their traces and cost. Clone the lab and run it locally to try it live.'
  : 'Scripted mode. Run `pnpm dev` to start the model bridge'

function isProdBuild(): boolean {
  try {
    return Boolean((import.meta as ImportMeta & { env?: { PROD?: boolean } }).env?.PROD)
  } catch {
    return false
  }
}

/** The brand mark (DESIGN.md, ADR 0036): four plates stacked into a cube with an origami star on top. Decorative. */
export function AssayMark({ size = 24 }: { size?: number }) {
  return <span aria-hidden="true" className="inline-flex shrink-0" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: markSvg({ size }) }} />
}

function AccountLink({ current, signedIn, className }: { current: SiteSection | null | undefined; signedIn: boolean; className: string }) {
  return (
    <a href={ACCOUNT_URL} aria-current={current === 'account' ? 'page' : undefined} className={`${className} shrink-0 items-center gap-1.5 rounded px-2.5 py-1.5 text-[16px] whitespace-nowrap ${current === 'account' ? 'font-semibold text-ink' : 'text-ink-2 hover:text-ink'}`}>
      {signedIn ? <CircleUserRound aria-hidden="true" size={17} strokeWidth={1.75} /> : <LogIn aria-hidden="true" size={17} strokeWidth={1.75} />}
      {signedIn ? 'Account' : 'Sign in'}
    </a>
  )
}

/** The section's icon in the "On this page" bar (section-icons.ts); accent when it is the section in view. */
function NavLink({ n, current }: { n: { id: SiteSection; label: string; href: string }; current: SiteSection | null | undefined }) {
  return (
    <a href={n.href} aria-current={n.id === current ? 'page' : undefined} className={`rounded px-2.5 py-1.5 text-[16px] whitespace-nowrap transition ${n.id === current ? 'font-semibold text-ink' : 'text-ink-2 hover:text-ink'}`}>
      {n.label}
    </a>
  )
}

/** A step's number or letter in a small ring, the size of a section icon; accent when it is the section in view. */
function NavStep({ step, active }: { step: number | string; active: boolean }) {
  return (
    <span aria-hidden="true" className={`inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border font-mono text-[11px] leading-none ${active ? 'border-accent text-accent' : 'border-ink-3 text-ink-2'}`}>
      {step}
    </span>
  )
}

function NavIcon({ id, active }: { id: string; active: boolean }) {
  const Icon = sectionIcon(id)
  return <Icon aria-hidden="true" size={14} strokeWidth={1.75} className={active ? 'text-accent' : 'text-ink-3'} />
}
