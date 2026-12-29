import type { DuplexRun } from '../duplex/sim'
import type { BargeRecord, TurnRecord } from './types'

const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true })
const get = <T,>(name: string, fallback: T): T => (files[`./${name}.json`]?.default as T | undefined) ?? fallback

export const TURN = get<{ judgeQuestion: string; records: TurnRecord[] }>('turn', { judgeQuestion: '', records: [] })
export const BARGE = get<{ question: string; records: BargeRecord[] }>('barge', { question: '', records: [] })
export const DUPLEX = get<{ model: string; runs: DuplexRun[] }>('duplex', { model: '', runs: [] })
