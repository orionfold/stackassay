import type { ReactNode } from 'react'
import { AssayMark } from './shell'

/**
 * The chrome a Stack Assay product wears on a buyer's own machine: Assay Platform, and every Stack's station. It is
 * the public site's header and footer in the same type, colours and spacing, with the product named beside the
 * brand, so a person moving from the site to a station to Platform meets one product. The site's own header
 * (AppShell) carries the site's menus, account link and analytics, which a buyer's machine does not; these parts
 * carry none of that and make no request.
 */

/** The brand as every header opens: the mark, "Stack Assay", and the product in a quieter word beside it. */
export function BrandLockup({ href, product }: { /** Where the brand goes: the product's own first screen. */ href: string; /** "Platform", "Model migration station". */ product?: string }) {
  return (
    <a href={href} className="flex min-w-0 shrink-0 items-center gap-2 text-ink">
      <AssayMark />
      <span className="font-display text-[1.3rem] leading-none">Stack Assay</span>
      {product && <span className="truncate text-[15px] text-ink-3">{product}</span>}
    </a>
  )
}

/** A link that leaves this machine for the public site: always a new tab, and it says where it goes. */
export function SiteLink({ href, children, className = 'text-ink-2 hover:text-ink hover:underline' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" title="Opens stackassay.com in a new tab" className={className}>
      {children}
      <span className="text-ink-3"> (stackassay.com)</span>
    </a>
  )
}

/**
 * A product's header: the brand lockup, the product's own navigation, its tools at the right, and bands under the
 * row (the month's spend, a licence note). Sticky, as the site's header is.
 */
export function ProductHeader({ brand, nav, tools, children, width = 'max-w-7xl', raised = false }: { brand: ReactNode; nav?: ReactNode; tools?: ReactNode; /** Bands under the row, each full width. */ children?: ReactNode; /** The page's width, so the header lines up with the content under it. */ width?: string; /** Sit above a floating panel while a menu is open. */ raised?: boolean }) {
  return (
    <header className={`sticky top-0 ${raised ? 'z-50' : 'z-30'} border-b border-line bg-surface`}>
      <div className={`relative mx-auto flex ${width} flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6`}>
        {brand}
        {nav}
        {tools && <div className="ml-auto flex items-center gap-1">{tools}</div>}
      </div>
      {children}
    </header>
  )
}

/** One band under a product header's row: a line of status across the page's width. Draws nothing when empty. */
export function HeaderBand({ children, width = 'max-w-7xl' }: { children: ReactNode; width?: string }) {
  return (
    <div className="border-t border-line bg-bg empty:hidden">
      <div className={`mx-auto ${width} px-4 py-1.5 sm:px-6 empty:hidden`}>{children}</div>
    </div>
  )
}

/**
 * A product's footer on a buyer's machine: the brand, the product and its version, and the few places a person may
 * need (docs, release notes, support), each marked when it leaves this machine. No tracks list and no newsletter:
 * those are the site's.
 */
export function ProductFooter({ product, version, says, links, width = 'max-w-7xl' }: { product: string; /** "0.2.0". */ version?: string; /** One line on what runs here and where its data stays. */ says?: ReactNode; links: { label: string; href: string; /** True when the link leaves this machine for the public site. */ site?: boolean }[]; width?: string }) {
  const year = new Date().getFullYear()
  return (
    <footer className="mt-8 border-t border-line bg-surface text-[15px] text-ink-2">
      <div className={`mx-auto flex ${width} flex-wrap items-start justify-between gap-x-10 gap-y-5 px-4 py-8 sm:px-6`}>
        <div className="max-w-md">
          <p className="flex items-center gap-2 text-ink">
            <AssayMark />
            <span className="font-display text-[1.2rem] leading-none">Stack Assay</span>
          </p>
          <p className="mt-3">
            {product}
            {version ? ` ${version}` : ''}
            {says ? <>. {says}</> : null}
          </p>
        </div>
        <nav aria-label={`${product}: help`}>
          <ul className="flex flex-wrap gap-x-6 gap-y-1.5">
            {links.map((l) => (
              <li key={l.href}>
                {l.site ? (
                  <SiteLink href={l.href}>{l.label}</SiteLink>
                ) : (
                  <a href={l.href} className="hover:text-ink hover:underline">
                    {l.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className={`mx-auto ${width} px-4 py-4 text-[14px] text-ink-3 sm:px-6`}>
          <small className="text-[14px]">Copyright © {year} Orionfold LLC. All rights reserved.</small>
        </p>
      </div>
    </footer>
  )
}
