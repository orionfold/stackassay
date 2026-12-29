import { OPEN_SOURCE } from '@stackassay/tracks'

/**
 * How to get a Stack or Assay Platform (2026-12-28): it is free and open source, so where a price and a Buy button
 * were, the pages state that and show the install line from the public npm registry, with a link to the source.
 */
const link = 'text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent'

/** The install line, as code that wraps on a narrow column. */
export function InstallLine({ command, className = '' }: { command: string; className?: string }) {
  return <code className={`block rounded bg-surface-2 px-2.5 py-2 font-mono text-[14px] break-words text-ink ${className}`}>{command}</code>
}

/** The link to the source, in a sentence of its own. */
export function SourceLink({ className = '' }: { className?: string }) {
  return (
    <p className={`text-[15px] text-ink-2 ${className}`}>
      Source at{' '}
      <a href={OPEN_SOURCE.repo} className={link}>
        {OPEN_SOURCE.repoLabel}
      </a>
      .
    </p>
  )
}

/** "Free and open source (Apache 2.0)", the install line and the source: the whole of how to get it. */
export function GetIt({ command, className = '' }: { command: string; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[15px] font-medium text-ink">{OPEN_SOURCE.short}</p>
      <InstallLine command={command} className="mt-2" />
      <SourceLink className="mt-2" />
    </div>
  )
}
