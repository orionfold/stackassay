import { hubUrl } from '@stackassay/pages'
import { OPEN_SOURCE } from '@stackassay/tracks'
import { link, primary, secondary } from './ui'

/**
 * The page at /pricing/ (2026-12-28): Stack Assay sells nothing. The address is kept because links to it are out
 * there; it now says, in one short page, that everything is free and open source, and where to get it.
 */
export const OPEN_PAGE = {
  title: 'Free and open source',
  lede: 'Stack Assay’s research, every Stack and Assay Platform are free and open source under the Apache 2.0 licence, published by Orionfold LLC.',
}

export function OpenSourceBody() {
  return (
    <div className="mt-6 max-w-3xl space-y-5 text-[17px] leading-relaxed text-ink-2">
      <p>
        Each Stack installs from the public npm registry with <code className="rounded bg-surface-2 px-1 font-mono text-[0.9em] text-ink">npm i @stackassay/stack-&lt;track&gt;</code>, and Assay Platform with{' '}
        <code className="rounded bg-surface-2 px-1 font-mono text-[0.9em] text-ink">npm i -g {OPEN_SOURCE.platformPackage}</code>. The source is at{' '}
        <a href={OPEN_SOURCE.repo} className={link}>
          {OPEN_SOURCE.repoLabel}
        </a>
        .
      </p>
      <div className="flex flex-wrap gap-3">
        <a href={hubUrl('stacks/')} className={primary}>
          See the Stacks
        </a>
        <a href={hubUrl('platform/')} className={secondary}>
          See Assay Platform
        </a>
      </div>
    </div>
  )
}
