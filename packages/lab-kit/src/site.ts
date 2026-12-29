/**
 * One public site: the hub at `/` and each lab under `/labs/<slug>/`. Track data and links keep their dev URLs
 * (`http://localhost:<port>/…`); `siteUrl` maps them to site paths in a production build. Each lab's vite.config sets
 * the same path as its build `base`.
 */
export const SITE_PATHS: Record<number, string> = {
  5170: '/',
  5173: '/labs/genui/',
  5174: '/labs/browser-use/',
  5175: '/labs/system-one/',
  5176: '/labs/harnesses/',
  5177: '/labs/voice/',
  5178: '/labs/agents/',
  5179: '/labs/design-systems/',
  5180: '/labs/explorables/',
  5181: '/labs/factory/',
  5182: '/labs/simulation/',
  5183: '/labs/migration/',
}

const DEV_URL = /^http:\/\/localhost:(\d{4})\/(.*)$/

/**
 * Map a lab's dev URL to its path on the built site. Other URLs pass through unchanged. In dev, a link to the hub
 * (:5170) goes to the hub this tab is using instead, so several variants can run side by side (a second hub on
 * another port) without a click jumping to the hub on :5170.
 */
export function siteUrl(url: string, dev: boolean = isDev()): string {
  if (dev) return toHub(url, devHub())
  const m = url.match(DEV_URL)
  const base = m && SITE_PATHS[Number(m[1])]
  return base ? base + m[2] : url
}

const HUB_PORT = 5170
const isLabPort = (port: number) => port !== HUB_PORT && port in SITE_PATHS

/** Point a dev hub URL at another hub origin (`http://localhost:5190`). Pure. */
export function toHub(url: string, hub: string | null): string {
  const m = url.match(DEV_URL)
  return hub && m && Number(m[1]) === HUB_PORT ? `${hub}/${m[2]}` : url
}

/**
 * Which hub a page belongs to. A page served from a port that is not a lab's is a hub, itself. A lab is shared by
 * every hub, so it remembers, per tab, the hub that linked to it. Pure.
 */
export function hubFor(here: { origin: string; port: string }, referrer: string, remembered: string | null): string | null {
  if (!isLabPort(Number(here.port))) return here.origin
  const from = referrer.match(/^(http:\/\/localhost:(\d{4}))\//)
  return from && !isLabPort(Number(from[2])) ? from[1] : remembered
}

const HUB_KEY = 'stackassay:hub'

function devHub(): string | null {
  try {
    if (typeof window === 'undefined') return null
    let remembered: string | null = null
    try {
      remembered = window.sessionStorage.getItem(HUB_KEY)
    } catch {
      /* storage blocked: fall back to :5170 */
    }
    const hub = hubFor(window.location, document.referrer, remembered)
    if (hub && isLabPort(Number(window.location.port)) && hub !== remembered) {
      try {
        window.sessionStorage.setItem(HUB_KEY, hub)
      } catch {
        /* storage blocked */
      }
    }
    return hub
  } catch {
    return null
  }
}

function isDev(): boolean {
  try {
    return Boolean((import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV)
  } catch {
    return true
  }
}

/**
 * Which Stack Assay the dev server is running (VITE_STACKASSAY_VARIANT): `public` (the default) matches the public site
 * build; `platform` is Assay Platform. Built sites have no variant. Founder-only pages are not in this repo: they are the
 * business OS, a separate private app (ADR 0024, 2026-11-22 addendum).
 */
export type Variant = 'public' | 'platform'
export const VARIANT_LABEL: Record<Variant, string> = { public: 'Public', platform: 'Platform' }

type SiteEnv = { DEV?: boolean; VITE_STACKASSAY_VARIANT?: string }

/** The dev variant, or null outside dev. An unknown value throws, so a typo can't quietly show the wrong pages. */
export function variantFrom(env: SiteEnv | undefined): Variant | null {
  if (!env?.DEV) return null
  const v = env.VITE_STACKASSAY_VARIANT || 'public'
  if (v === 'public' || v === 'platform') return v
  throw new Error(`VITE_STACKASSAY_VARIANT must be public or platform, not "${v}"`)
}

export function devVariant(): Variant | null {
  return variantFrom((import.meta as ImportMeta & { env?: SiteEnv }).env)
}

