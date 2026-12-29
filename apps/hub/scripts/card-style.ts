/** Fonts and the brand mark for cards drawn with Playwright: story share cards and page share cards (ADR 0034, 0035). */
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { markSvg } from '../../../packages/lab-kit/src/brand'
import { REPO } from './stories/refs'

const require = createRequire(join(REPO, 'packages/lab-kit/package.json'))
const font = (pkg: string, file: string) => pathToFileURL(join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file)).href

export const FONTS = `@font-face{font-family:'Serif';src:url(${font('@fontsource-variable/source-serif-4', 'source-serif-4-latin-opsz-normal.woff2')})}@font-face{font-family:'Sans';src:url(${font('@fontsource-variable/source-sans-3', 'source-sans-3-latin-wght-normal.woff2')}) format('woff2');font-weight:300 900}`

/** The brand mark (ADR 0036), as drawn on cards. */
export const MARK = markSvg({ size: 44 })
