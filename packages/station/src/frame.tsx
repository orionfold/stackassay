import { BrandLockup, HeaderBand, Panel, ProductFooter, ProductHeader, SiteLink } from '@stackassay/lab-kit'
import { RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Act } from './shell'

/**
 * The frame every Stack's station wears on a buyer's machine: the Stack Assay header and footer (lab-kit's product
 * chrome, the same parts as Platform's), the station's name, the repo it works in and when its files were read on one row, the band under the header for the
 * month's spend. A Stack hands
 * in its name and its page (what the station is for is said by the station, above its first stage); nothing here knows which Stack it frames.
 */

/** `model-migration@0.2.0` as its version, "0.2.0"; empty when the id carries none. Pure. */
export const versionOf = (stack: string): string => stack.split('@')[1] ?? ''

/** A folder's own name from its path, whichever way its slashes lean. Pure. */
export const folderName = (path: string): string => path.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || path

const WIDTH = 'max-w-[1400px]'

export function StationFrame({
  name,
  stack,
  repo,
  repoShown,
  readAt,
  onRead,
  spend,
  problem,
  site,
  purpose,
  children,
}: {
  /** What the repo works toward, in a line under the title: the outcome on file, or the way to start one. */
  purpose?: ReactNode
  /** The Stack's name as people say it: "Model migration". */
  name: string
  /** `<id>@<version>`, once the host has answered. */
  stack?: string
  /** The repo's full path, and the same with the home folder as `~`. */
  repo?: string
  repoShown?: string
  /** When the files were last read. */
  readAt?: string
  onRead: () => void
  /** The month's spend line, under the header on every screen. */
  spend?: ReactNode
  /** Why the repo could not be read. */
  problem?: string | null
  /** The Stack's page on the public site, for the footer's docs and release notes. */
  site: string
  children: ReactNode
}) {
  const [whole, setWhole] = useState(false)
  const version = stack ? versionOf(stack) : ''
  const shown = repoShown ?? repo
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <ProductHeader width={WIDTH} brand={<BrandLockup href="./" product="Station" />} 
        tools={
          <span className="flex items-center gap-4 text-[14.5px] text-ink-2">
            <span>{[name, version].filter(Boolean).join(' ')}</span>
          </span>
        }
      >
        {spend && <HeaderBand width={WIDTH}>{spend}</HeaderBand>}
      </ProductHeader>
      <main className={`mx-auto w-full ${WIDTH} flex-1 px-4 py-6 sm:px-6`}>
        <header className="mb-5">
          <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <h1 className="font-display text-[1.5rem] leading-tight font-medium text-ink">{name} station</h1>
            {repo && (
              <p className="min-w-0 text-[15px] text-ink-2">
                Working in{' '}
                <button type="button" aria-expanded={whole} title={shown} onClick={() => setWhole((x) => !x)} className="font-medium text-ink underline decoration-line underline-offset-[3px] hover:decoration-ink-3">
                  {folderName(repo)}
                </button>
                {whole && <span className="ml-2 font-mono text-[13.5px] [overflow-wrap:anywhere] text-ink-2">{shown}</span>}
              </p>
            )}
            <div className="ml-auto flex items-center gap-3 self-center">
              {readAt && <span className="text-[14px] text-ink-3">Files read at {new Date(readAt).toLocaleTimeString()}</span>}
              <Act icon={RotateCcw} onClick={onRead}>
                Read again
              </Act>
            </div>
          </div>
          {purpose}
        </header>
        {problem && (
          <Panel className="mb-6 px-5 py-4">
            <p className="text-[16px] text-warn" role="alert">
              The station could not read this repo. {problem}
            </p>
          </Panel>
        )}
        {children}
      </main>
      <ProductFooter
        width={WIDTH}
        product={`${name} station`}
        version={version}
        says="It runs on this machine and reads this repo’s own files. Model calls go to your providers on your own keys."
        links={[
          { label: 'Docs', href: `${site}#docs`, site: true },
          { label: 'Release notes', href: `${site}#releases`, site: true },
          { label: 'Privacy', href: 'https://stackassay.com/privacy/', site: true },
        ]}
      />
    </div>
  )
}

/** A link from a station's page to the public site, for a Stack's own stages: a new tab, and it says where it goes. */
export { SiteLink }
