export interface Tell { id: string; name: string; why: string; blocking: boolean; sources: string[] }
export interface Border { w: number; c: string }
export interface SnapElement {
  i: number; tag: string; path: string; role: string | null; selected: boolean; ok: string; text: string
  w: number; h: number; parent: number; headingAncestor: number; inNav: boolean
  font: string; generic: string | null; fontSize: number; fontStyle: string; color: string; upper: boolean; tracking: number
  bg: string; bgImage: string; bgClip: string; borders: Border[]; radius: number; shadow: string; backdrop: string; before: number | null
}
export interface Snapshot { url?: string; title?: string; body: { bg: string; font: string; fontSize: number }; html: { bg: string }; elements: SnapElement[] }
export interface TellHit { id: string; count: number; examples: string[] }
export interface TellReport { tells: TellHit[]; distinct: number; tier: 'low' | 'medium' | 'high'; blocking: string[] }
export const TELLS: Tell[]
export const DEFAULT_FONTS: string[]
export function parseRgb(s: string): [number, number, number, number] | null
export function oklch(rgb: [number, number, number] | number[]): { l: number; c: number; h: number }
export function firstFamily(f: string): string
export function shadows(s: string): { inset: boolean; x: number; y: number; blur: number; spread: number; color: string }[]
export function sideTab(el: SnapElement): 'top' | 'bottom' | 'left' | 'right' | null
export function detectTells(snap: Snapshot): TellReport
