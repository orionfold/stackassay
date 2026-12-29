import { hubUrl } from '@stackassay/pages'
import { PLATFORM_HERO, PLATFORM_TOUR } from './platform-data'

/**
 * A real screen from Assay Platform's tour, cropped to its top, linking to it in the tour: the picture beside a small
 * hero on the site (the close of a Signal read, Assay Platform under a Stack's Other Stacks; the founder, 2026-12-08).
 */
export function PlatformShot({ id, caption }: { id: string; caption: string }) {
  const shot = [...PLATFORM_TOUR, PLATFORM_HERO].find((t) => t.id === id)!
  return (
    <figure>
      <a href={hubUrl(id === PLATFORM_HERO.id ? 'platform/' : `platform/#tour-${id}`)} tabIndex={-1} aria-hidden="true" className="block">
        <img src={hubUrl(`platform/screens/${shot.id}.webp`)} alt="" width={shot.w / 2} height={shot.h / 2} loading="lazy" decoding="async" className="block aspect-[16/10] w-full rounded-md border border-line bg-surface object-cover object-top shadow-sm" />
      </a>
      <figcaption className="mt-2 text-[14px] text-ink-3">{caption}</figcaption>
    </figure>
  )
}
