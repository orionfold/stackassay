import type { StackCommerce } from '@stackassay/pages'
import { PlatformShot } from './PlatformShot'
import { PLATFORM_FOR } from './platform-data'

/**
 * The public site's fill for the Stacks pages' slots (ADR 0039). Nothing is sold (2026-12-28): every Stack and Assay
 * Platform are free and open source, and the pages themselves show the install line, so the site adds only Platform's
 * line in the catalogue and its picture.
 */
export const SITE_COMMERCE: StackCommerce = {
  platform: { name: 'Assay Platform', forWhom: PLATFORM_FOR, status: 'Every Stack and the lab, installed on your own machine or server with one command.' },
  Buy: () => null,
  // Assay Platform's Home beside its hero under Other Stacks: the Stacks it runs, regressions caught, spend against caps.
  platformPicture: <PlatformShot id="home-hero" caption="Assay Platform Home, on a demo instance with sample runs." />,
}
