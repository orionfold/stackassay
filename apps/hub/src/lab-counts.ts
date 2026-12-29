import { CLAIMS, SIGNALS, TRACKS, TRENDS } from '@stackassay/tracks'

/**
 * The lab's counts as the site states them (home hero, Tracks), from the data, so they move when
 * the work does. Only what has been run or read is counted: a planned experiment has no traces, and an untested or
 * not-testable claim has no run behind it. Sources are every track's sources, the posts and documents the trend
 * reads cite and the source of each watched trend, each address once.
 */
export function labCounts() {
  const urls = new Set<string>()
  for (const t of TRACKS) for (const s of t.sources) urls.add(s.url)
  for (const s of SIGNALS) for (const p of s.posts) urls.add(p.url)
  for (const t of TRENDS) urls.add(t.source.url)
  const dates = [...TRACKS.map((t) => t.asOf), ...SIGNALS.map((s) => s.updated), ...TRENDS.map((t) => t.source.date).filter((d) => d.length === 10)].sort()
  return {
    tracks: TRACKS.length,
    experiments: TRACKS.reduce((n, t) => n + t.experiments.filter((e) => e.status === 'built').length, 0),
    sources: urls.size,
    claims: CLAIMS.filter((c) => c.verdict === 'supported' || c.verdict === 'mixed' || c.verdict === 'contradicted').length,
    reads: SIGNALS.length,
    /** The newest date across the tracks and the reads, YYYY-MM-DD. */
    asOf: dates[dates.length - 1],
  }
}
