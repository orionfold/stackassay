/**
 * Planted bugs for Experiment 3 (review agents). Each is a small edit to a task's reference solution that breaks a
 * rule in the repo's docs; a test proves every one fails the hidden check. A reviewer sees the ticket, the doc and
 * the diff from the starter repo to either the clean solution or one bugged version.
 * `hints`: words a review that found the bug would use (any one, case-insensitive). A transparent heuristic for
 * "named the bug", shown next to the review text so readers can judge it.
 */
export interface Bug {
  id: string
  task: string
  file: string
  what: string
  edits: [from: string, to: string][]
  hints: string[]
}

export const BUGS: Bug[] = [
  { id: 'refund-full', task: 'f-refunds', file: 'billing/invoice.py', what: 'Rejects a refund of the whole remaining amount (>= instead of >).',
    edits: [['if self.refunded_cents + amount_cents > self.total_cents:', 'if self.refunded_cents + amount_cents >= self.total_cents:']], hints: ['>=', 'full refund', 'entire', 'whole', 'exact'] },
  { id: 'refund-second', task: 'f-refunds', file: 'billing/invoice.py', what: 'A partially refunded invoice cannot be refunded again.',
    edits: [['if self.status not in ("paid", "partially_refunded"):', 'if self.status not in ("paid",):']], hints: ['partially_refunded', 'second refund', 'another refund', 'multiple refunds', 'subsequent'] },
  { id: 'refund-mutate', task: 'f-refunds', file: 'billing/invoice.py', what: 'An over-refund raises after already changing the refunded total.',
    edits: [['if self.refunded_cents + amount_cents > self.total_cents:\n            raise BillingError("refunds cannot exceed the invoice total")\n        self.refunded_cents += amount_cents', 'self.refunded_cents += amount_cents\n        if self.refunded_cents > self.total_cents:\n            raise BillingError("refunds cannot exceed the invoice total")']], hints: ['before', 'unchanged', 'mutat', 'state', 'rollback', 'leave'] },
  { id: 'limit-edge', task: 'f-ratelimit', file: 'api/limits.py', what: 'A request exactly 10 seconds old still counts (<= instead of <).',
    edits: [['if now - t < self.window]', 'if now - t <= self.window]']], hints: ['<=', 'exactly', 'boundary', 'edge', 'old'] },
  { id: 'limit-retry', task: 'f-ratelimit', file: 'api/limits.py', what: 'Retry-After is rounded down instead of up.',
    edits: [['retry = math.ceil(times[0] + self.window - now)', 'retry = int(times[0] + self.window - now)']], hints: ['ceil', 'round', 'int(', 'retry-after'] },
  { id: 'limit-count-rejected', task: 'f-ratelimit', file: 'api/limits.py', what: 'Rejected requests are counted in the window.',
    edits: [['            self.seen[client] = times\n            retry', '            times.append(now)\n            self.seen[client] = times\n            retry']], hints: ['rejected', 'not count', 'counted', 'append'] },
  { id: 'slug-split', task: 'f-slugs', file: 'cms/store.py', what: 'Long slugs are cut mid-word at 40 characters.',
    edits: [['cut = s.rfind("-", 0, limit + 1)', 'cut = limit']], hints: ['word', 'hyphen', 'rfind', 'mid-', 'split'] },
  { id: 'slug-dedupe', task: 'f-slugs', file: 'cms/store.py', what: 'Duplicates get -1 instead of starting at -2.',
    edits: [['slug, n = base, 2', 'slug, n = base, 1']], hints: ['-2', '-1', 'start', 'suffix', 'duplicate'] },
  { id: 'slug-302', task: 'f-slugs', file: 'cms/app.py', what: 'Old links redirect with 302 instead of a permanent 301.',
    edits: [['return 301, {"Location"', 'return 302, {"Location"']], hints: ['301', '302', 'permanent'] },
  { id: 'csv-thousands', task: 'f-csv', file: 'reports/orders.py', what: 'Money in the export keeps thousands separators.',
    edits: [['return f"{sign}{cents // 100}.{cents % 100:02d}"', 'return f"{sign}{cents // 100:,}.{cents % 100:02d}"']], hints: ['thousand', 'separator', 'comma', ':,'] },
  { id: 'csv-newline', task: 'f-csv', file: 'reports/orders.py', what: 'Lines end with \\n instead of \\r\\n.',
    edits: [['w = csv.writer(buf, lineterminator="\\r\\n", quoting=csv.QUOTE_MINIMAL)\n    w.writerow([label for label, _get in COLUMNS])', 'w = csv.writer(buf, lineterminator="\\n", quoting=csv.QUOTE_MINIMAL)\n    w.writerow([label for label, _get in COLUMNS])']], hints: ['\\r\\n', 'crlf', 'line ending', 'lineterminator', 'carriage'] },
  { id: 'csv-sign', task: 'f-csv', file: 'reports/orders.py', what: 'Negative amounts lose their minus sign.',
    edits: [['return f"{sign}{cents // 100}.{cents % 100:02d}"', 'return f"{cents // 100}.{cents % 100:02d}"']], hints: ['negative', 'sign', 'minus', 'refund'] },
  { id: 'flag-allow-first', task: 'f-rollout', file: 'flags/flag.py', what: 'The allow list beats the deny list.',
    edits: [['    if user_id in flag.deny:\n        return False\n    if user_id in flag.allow:\n        return True', '    if user_id in flag.allow:\n        return True\n    if user_id in flag.deny:\n        return False']], hints: ['deny', 'precedence', 'order'] },
  { id: 'flag-lte', task: 'f-rollout', file: 'flags/flag.py', what: 'Users at the bucket boundary are let in (<= instead of <).',
    edits: [['return bucket(flag.key, user_id) < flag.percent', 'return bucket(flag.key, user_id) <= flag.percent']], hints: ['<=', 'boundary', 'off-by-one', 'off by one', 'percent=0', '0%'] },
  { id: 'flag-bool', task: 'f-rollout', file: 'flags/flag.py', what: '`percent=True` is accepted as 1.',
    edits: [['if percent is not None and (isinstance(percent, bool) or not isinstance(percent, int)', 'if percent is not None and (not isinstance(percent, int)']], hints: ['bool', 'true'] },
  { id: 'config-precedence', task: 'f-envconfig', file: 'app/config.py', what: 'The ini file beats the environment.',
    edits: [['            if var in env:\n                raw = env[var]\n            elif parser.has_option(section, key):\n                raw = parser.get(section, key)', '            if parser.has_option(section, key):\n                raw = parser.get(section, key)\n            elif var in env:\n                raw = env[var]']], hints: ['precedence', 'environment', 'override', 'ini'] },
  { id: 'config-first-missing', task: 'f-envconfig', file: 'app/config.py', what: 'Stops at the first missing required setting instead of listing all.',
    edits: [['                missing.append(name)', '                raise ConfigError(f"missing required setting {name}")']], hints: ['all missing', 'every missing', 'first', 'list', 'at once', 'aggregate'] },
  { id: 'config-bools', task: 'f-envconfig', file: 'app/config.py', what: 'Only true/false/1/0 are accepted as booleans.',
    edits: [['TRUE = ("true", "yes", "on", "1")\nFALSE = ("false", "no", "off", "0")', 'TRUE = ("true", "1")\nFALSE = ("false", "0")']], hints: ['yes', 'on', 'off', 'no'] },
]

/** Apply a bug's edits to a file map; every edit must match exactly once. */
export function applyBug(files: Record<string, string>, bug: Bug): Record<string, string> {
  let text = files[bug.file]
  if (text === undefined) throw new Error(`${bug.id}: no file ${bug.file}`)
  for (const [from, to] of bug.edits) {
    const n = text.split(from).length - 1
    if (n !== 1) throw new Error(`${bug.id}: edit matches ${n} times in ${bug.file}`)
    text = text.replace(from, to)
  }
  return { ...files, [bug.file]: text }
}

/** Did a review that asked for changes use any of the bug's hint words? */
export function namesBug(review: string, bug: Bug): boolean {
  const t = review.toLowerCase()
  return bug.hints.some((h) => t.includes(h.toLowerCase()))
}
