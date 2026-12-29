import { CALL_ICONS } from '@stackassay/lab-kit'
import type { RecordReading, SignalRoute } from '@stackassay/tracks'
import { CircleOff, Megaphone, Scale, ThumbsDown, ThumbsUp, type LucideIcon } from 'lucide-react'

export { CALL_ICONS }

/**
 * One icon per reading of the public record on a Signal read (the founder, 2026-12-08), the same wherever it is named:
 * the read at a glance and a claim's record line. Thin is companies' own claims and opinions, so a megaphone.
 */
export const RECORD_ICONS: Record<RecordReading | 'none', LucideIcon> = { for: ThumbsUp, against: ThumbsDown, split: Scale, thin: Megaphone, none: CircleOff }

/** A call's icon (CALL_ICONS), the same wherever the call is named on Signal. */
export function CallIcon({ call, size = 16, className = 'text-ink-2' }: { call: SignalRoute; size?: number; className?: string }) {
  const Icon = CALL_ICONS[call]
  return <Icon aria-hidden="true" size={size} strokeWidth={1.75} className={`shrink-0 ${className}`} />
}
