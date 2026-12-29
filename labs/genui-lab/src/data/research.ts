/** Research data now lives in @stackassay/tracks; this re-exports the format colors the labs use. */
export { GENUI_FORMAT_COLORS as FORMAT_COLORS } from '@stackassay/tracks'
export type FormatKey = keyof typeof import('@stackassay/tracks').GENUI_FORMAT_COLORS
