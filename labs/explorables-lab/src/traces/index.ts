import type { SpecVsCodeRun, ViewRun } from './types'

const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true })
const get = <T,>(name: string, fallback: T): T => (files[`./${name}.json`]?.default as T | undefined) ?? fallback

export const SPEC_VS_CODE = get<{ runs: SpecVsCodeRun[] }>('spec-vs-code', { runs: [] })
export const VIEWS_TRACE = get<{ measuredAt: string; runs: ViewRun[] }>('views', { measuredAt: '', runs: [] })
