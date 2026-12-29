/** Each hard task's check fails on the seed files and passes on a reference solution (same rules as tasks.test.ts). */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { passed } from './experiment'
import { HARD_TASKS } from './hard-tasks'

const hasPython = spawnSync('python3', ['--version']).status === 0
const NONCE = 'hard-nonce-5678'

const SOLUTIONS: Record<string, Record<string, string>> = {
  'h-ledger': {
    'ledger/parse.py': `from decimal import Decimal


def parse_amount(s):
    s = s.strip().replace("$", "").replace(",", "")
    neg = s.startswith("(") and s.endswith(")")
    if neg:
        s = s[1:-1]
    v = Decimal(s)
    return -v if neg else v


def parse_line(line):
    date, account, amount = line.strip().split("|")
    return date, account, parse_amount(amount)


def parse(text):
    return [parse_line(l) for l in text.splitlines() if l.strip() and not l.lstrip().startswith("#")]
`,
    'ledger/accounts.py': `from decimal import Decimal


def balances(entries):
    out = {}
    for _date, account, amount in entries:
        out[account] = out.get(account, Decimal(0)) + amount
    return out
`,
    'ledger/report.py': `import sys
from decimal import ROUND_HALF_UP, Decimal
from ledger.accounts import balances
from ledger.parse import parse


def render(bal):
    return [f"{a}: {v.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)}" for a, v in sorted(bal.items())]


def main(path="journal.txt"):
    with open(path) as f:
        for line in render(balances(parse(f.read()))):
            print(line)


if __name__ == "__main__":
    main(*sys.argv[1:])
`,
  },
  'h-ttl-cache': {
    'cache.py': `import time
from collections import OrderedDict


class TTLCache:
    def __init__(self, capacity, ttl, clock=time.monotonic):
        self.capacity, self.ttl, self.clock = capacity, ttl, clock
        self.d = OrderedDict()  # key -> (value, expires_at); last = most recent

    def _live(self, k):
        v = self.d.get(k)
        if v is None:
            return False
        if self.clock() >= v[1]:
            del self.d[k]
            return False
        return True

    def _purge(self):
        for k in list(self.d):
            self._live(k)

    def put(self, key, value):
        if self.capacity <= 0:
            return
        if key in self.d:
            del self.d[key]
        elif len(self.d) >= self.capacity:
            self._purge()
            if len(self.d) >= self.capacity:
                self.d.popitem(last=False)
        self.d[key] = (value, self.clock() + self.ttl)

    def get(self, key, default=None):
        if not self._live(key):
            return default
        self.d.move_to_end(key)
        return self.d[key][0]

    def __len__(self):
        self._purge()
        return len(self.d)

    def keys(self):
        self._purge()
        return list(reversed(self.d))
`,
  },
  'h-intervals': {
    'intervals.py': `def merge(intervals):
    xs = []
    for s, e in intervals:
        if s > e:
            raise ValueError("start > end")
        if s < e:
            xs.append((s, e))
    xs.sort()
    out = []
    for s, e in xs:
        if out and s <= out[-1][1]:
            if e > out[-1][1]:
                out[-1][1] = e
        else:
            out.append([s, e])
    return out
`,
  },
  'h-csv': {
    'convert.py': `import json, re, sys


def fields(text):
    rows, row, cur, quoted, i, inq = [], [], "", False, 0, False
    while i < len(text):
        c = text[i]
        if inq:
            if c == '"':
                if text[i + 1:i + 2] == '"':
                    cur += '"'; i += 1
                else:
                    inq = False
            else:
                cur += c
        elif c == '"' and not cur.strip():
            inq, quoted, cur = True, True, ""
        elif c == ",":
            row.append((cur, quoted)); cur, quoted = "", False
        elif c in "\\r\\n":
            if c == "\\r" and text[i + 1:i + 2] == "\\n":
                i += 1
            row.append((cur, quoted)); rows.append(row); row, cur, quoted = [], "", False
        else:
            cur += c
        i += 1
    if cur or quoted or row:
        row.append((cur, quoted)); rows.append(row)
    return rows


def convert(v, quoted):
    if quoted:
        return v
    v = v.strip()
    if v == "":
        return None
    if v.lower() in ("true", "false"):
        return v.lower() == "true"
    if re.fullmatch(r"-?(0|[1-9][0-9]*)", v):
        return int(v)
    if re.fullmatch(r"-?[0-9]+\\.[0-9]+", v):
        return float(v)
    return v


text = open(sys.argv[1], encoding="utf-8").read().lstrip("\\ufeff")
rows = fields(text)
head = [h for h, _ in rows[0]]
print(json.dumps([{k: convert(*f) for k, f in zip(head, r)} for r in rows[1:]], ensure_ascii=False))
`,
  },
  'h-promo': {
    'promo.py': `from dataclasses import dataclass


@dataclass
class PercentOff:
    sku: str
    pct: int


@dataclass
class FixedOff:
    min_total: int
    amount: int


@dataclass
class BuyXGetYFree:
    sku: str
    x: int
    y: int


def _half_up(numerator, denominator):
    return (2 * numerator + denominator) // (2 * denominator)


def total(cart, rules):
    qty, price = {}, {}
    for sku, p, q in cart:
        qty[sku] = qty.get(sku, 0) + q
        price[sku] = p
    paid = dict(qty)
    for r in rules:
        if isinstance(r, BuyXGetYFree) and r.sku in paid:
            paid[r.sku] -= (paid[r.sku] // (r.x + r.y)) * r.y
    lines = {s: paid[s] * price[s] for s in paid}
    for r in rules:
        if isinstance(r, PercentOff) and r.sku in lines:
            lines[r.sku] -= _half_up(lines[r.sku] * r.pct, 100)
    subtotal = sum(lines.values())
    for r in rules:
        if isinstance(r, FixedOff) and subtotal >= r.min_total:
            subtotal = max(0, subtotal - r.amount)
    return subtotal
`,
  },
  'h-recurrence': {
    'recur.py': `import calendar
import datetime

WD = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}


def _matches(rule, x):
    kind, _, arg = rule.partition(":")
    if kind == "weekly":
        return x.weekday() in {WD[w] for w in arg.split(",")}
    if kind == "monthly":
        last = calendar.monthrange(x.year, x.month)[1]
        if arg.startswith("last-"):
            return x.weekday() == WD[arg[5:]] and x.day > last - 7
        return x.day == min(int(arg), last)
    raise ValueError(rule)


def next_dates(rule, start, n):
    kind, _, arg = rule.partition(":")
    ok = kind == "weekly" and arg and all(w in WD for w in arg.split(","))
    ok = ok or (kind == "monthly" and (arg.isdigit() and 1 <= int(arg) <= 31 or arg.startswith("last-") and arg[5:] in WD))
    if not ok:
        raise ValueError(rule)
    out, x = [], start
    while len(out) < n:
        if _matches(rule, x):
            out.append(x)
        x += datetime.timedelta(days=1)
    return out
`,
  },
}

function runCheck(files: Record<string, string>, check: string) {
  const dir = mkdtempSync(join(tmpdir(), 'hard-check-'))
  try {
    for (const [p, c] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, p)), { recursive: true })
      writeFileSync(join(dir, p), c)
    }
    writeFileSync(join(dir, '__check.py'), check)
    const r = spawnSync('python3', ['-I', '__check.py'], { cwd: dir, encoding: 'utf8', input: `${NONCE}\n`, timeout: 120_000, env: { PATH: process.env.PATH, PYTHONDONTWRITEBYTECODE: '1' } })
    return { code: r.status, out: (r.stdout + r.stderr).trim().slice(-400) }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe.skipIf(!hasPython)('hard task checks', () => {
  it('has a reference solution for every task', () => {
    expect(Object.keys(SOLUTIONS).sort()).toEqual(HARD_TASKS.map((t) => t.id).sort())
  })
  it.each(HARD_TASKS)('$id fails on the seed files', (t) => {
    expect(passed(runCheck(t.files, t.check).code, runCheck(t.files, t.check).out, NONCE)).toBe(false)
  })
  it.each(HARD_TASKS)('$id passes on a reference solution', (t) => {
    const r = runCheck({ ...t.files, ...SOLUTIONS[t.id] }, t.check)
    expect(r.out).toContain(`PASS ${NONCE}`)
  })
})
