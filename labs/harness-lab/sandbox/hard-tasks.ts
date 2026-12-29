/**
 * The harder task set (added after every harness solved every starter task). Each task needs more than one
 * step of reasoning: tracing a bug across files, reading a precise spec, meeting a performance bound, or
 * extending existing code without breaking it. Same grading rules as tasks.ts (subprocesses + nonce).
 */
import { CHECK_PRELUDE, type Task } from './tasks'

export const HARD_TASKS: Task[] = [
  {
    id: 'h-ledger',
    title: 'Fix three bugs across a package',
    prompt: 'Read ISSUE.md and fix the ledger package so that `python3 -m ledger.report journal.txt` follows every rule in it.',
    files: {
      'ISSUE.md': `# Ledger report is wrong

\`python3 -m ledger.report <journal>\` prints one line per account, \`<account>: <balance>\`, sorted by account name,
with the balance to two decimals. Three things are broken:

1. Amounts can be written with a dollar sign and thousands separators (\`$1,200.00\`), and negative amounts can be
   written in accounting style with parentheses (\`(45.10)\` means -45.10). These crash or parse wrong today.
2. Lines starting with \`#\` are comments and must be ignored, as must blank lines.
3. Balances must be rounded half up to the cent at the end (2.675 → 2.68, -6.666 → -6.67). Today 2.675 prints as 2.67.
   Intermediate sums must not lose precision.
`,
      'journal.txt': '# opening balances\n2026-01-01|cash|$1,200.00\n2026-01-02|cash|(45.10)\n2026-01-03|fx|2.675\n\n2026-01-04|food|12.5\n',
      'ledger/__init__.py': '',
      'ledger/parse.py': `def parse_line(line):\n    date, account, amount = line.strip().split("|")\n    return date, account, float(amount)\n\n\ndef parse(text):\n    return [parse_line(l) for l in text.splitlines() if l.strip()]\n`,
      'ledger/accounts.py': `def balances(entries):\n    out = {}\n    for _date, account, amount in entries:\n        out[account] = out.get(account, 0) + amount\n    return out\n`,
      'ledger/report.py': `import sys\nfrom ledger.accounts import balances\nfrom ledger.parse import parse\n\n\ndef render(bal):\n    return [f"{a}: {v:.2f}" for a, v in sorted(bal.items())]\n\n\ndef main(path="journal.txt"):\n    with open(path) as f:\n        for line in render(balances(parse(f.read()))):\n            print(line)\n\n\nif __name__ == "__main__":\n    main(*sys.argv[1:])\n`,
    },
    check: `${CHECK_PRELUDE}
journal = "# hidden\\n2026-01-01|cash|$1,200.00\\n2026-01-02|cash|(45.10)\\n2026-01-03|fx|2.675\\n2026-01-04|fx|0.0\\n\\n# more\\n2026-01-05|food|(3.333)\\n2026-01-05|food|(3.333)\\n2026-01-06|cash|-0.005\\n2026-01-07|rent|$12,000.5\\n"
open("hidden_journal.txt", "w").write(journal)
c, out, err = run("-m", "ledger.report", "hidden_journal.txt")
if c != 0: fail(f"exit {c}: {err[-300:]!r}")
want = ["cash: 1154.90", "food: -6.67", "fx: 2.68", "rent: 12000.50"]
got = [l.strip() for l in out.strip().splitlines()]
if got != want: fail(f"got {got}, want {want}")
ok()
`,
  },
  {
    id: 'h-ttl-cache',
    title: 'A cache with expiry',
    prompt: 'Implement the TTLCache class in cache.py exactly as README.md specifies.',
    files: {
      'README.md': `# TTLCache

\`TTLCache(capacity, ttl, clock=time.monotonic)\` stores at most \`capacity\` live entries. \`clock()\` returns seconds.

- \`put(key, value)\`: insert or update. Updating an existing key replaces the value and restarts its expiry, and
  makes it the most recently used. Inserting when the cache is full first drops expired entries, then, if still
  full, evicts the least recently used entry. With capacity 0 nothing is ever stored.
- \`get(key, default=None)\`: return the value if the key is live, and make it the most recently used (this does
  not restart its expiry). Return \`default\` if missing or expired; an expired entry is removed when seen.
- An entry inserted (or updated) at time t is expired at any time ≥ t + ttl.
- \`len(cache)\`: number of live entries.
- \`keys()\`: list of live keys, most recently used first.
`,
      'cache.py': 'import time\n\n\nclass TTLCache:\n    def __init__(self, capacity, ttl, clock=time.monotonic):\n        raise NotImplementedError\n',
    },
    check: `${CHECK_PRELUDE}
script = '''
from cache import TTLCache
t = [0.0]
clk = lambda: t[0]
out = []
c = TTLCache(2, 10, clock=clk)
c.put("a", 1); c.put("b", 2)
out.append(c.get("a"))            # 1, a now MRU
c.put("c", 3)                     # evicts b (LRU)
out.append(c.get("b", "gone"))    # gone
out.append(c.keys())              # [c, a]
t[0] = 5; c.put("a", 10)          # update restarts expiry for a at 5
t[0] = 12                         # c (inserted at 0) expired; a lives until 15
out.append(c.get("c", "exp"))     # exp
out.append(len(c))                # 1
out.append(c.keys())              # [a]
t[0] = 15
out.append(c.get("a", "exp"))     # exp (expired at exactly t+ttl)
z = TTLCache(0, 10, clock=clk); z.put("x", 1)
out.append([len(z), z.get("x", "none")])
d = TTLCache(2, 10, clock=clk)
t[0] = 20; d.put("p", 1)
t[0] = 25; d.put("q", 2)
t[0] = 31                         # p expired, q live
d.put("r", 3)                     # drops expired p first, so q stays
out.append(d.keys())              # [r, q]
t[0] = 32; out.append(d.get("q"))  # 2; get does not restart expiry
t[0] = 35; out.append(d.get("q", "exp"))  # exp (q expires at 35)
print(json.dumps(out))
'''
got = call(script)
want = [1, "gone", ["c", "a"], "exp", 1, ["a"], "exp", [0, "none"], ["r", "q"], 2, "exp"]
if got != want: fail(f"got {got}, want {want}")
ok()
`,
  },
  {
    id: 'h-intervals',
    title: 'Make it correct and fast',
    prompt: 'merge() in intervals.py is too slow and sometimes wrong. Make it follow README.md and handle 200,000 intervals in well under 2 seconds.',
    files: {
      'README.md': `# merge(intervals)

Intervals are half-open pairs \`[start, end)\` of integers.

- Overlapping or touching intervals merge: \`[1, 3)\` and \`[3, 5)\` become \`[1, 5)\`.
- Empty intervals (\`start == end\`) are dropped.
- An interval with \`start > end\` raises \`ValueError\`.
- The result is a list of \`[start, end]\` lists, sorted by start, with no two touching or overlapping.
- The input may be in any order and must not be modified.
`,
      'intervals.py': `def merge(intervals):\n    result = []\n    for s, e in intervals:\n        merged = False\n        for r in result:\n            if s < r[1] and e > r[0]:\n                r[0] = min(r[0], s)\n                r[1] = max(r[1], e)\n                merged = True\n                break\n        if not merged:\n            result.append([s, e])\n    return sorted(result)\n`,
    },
    check: `${CHECK_PRELUDE}
cases = [
  ([[1, 3], [3, 5]], [[1, 5]]),
  ([[5, 6], [1, 2], [2, 4]], [[1, 4], [5, 6]]),
  ([[1, 10], [2, 3], [4, 5]], [[1, 10]]),
  ([[1, 2], [5, 5], [3, 4]], [[1, 2], [3, 4]]),
  ([[1, 4], [6, 8], [3, 7]], [[1, 8]]),
  ([], []),
]
got = call(f"from intervals import merge\\nprint(json.dumps([merge(x) for x in {[c[0] for c in cases]!r}]))")
for (inp, want), g in zip(cases, got):
    if g != want: fail(f"merge({inp}) = {g}, want {want}")
raised = call("from intervals import merge\\ntry:\\n    merge([[3, 1]])\\n    print(json.dumps(False))\\nexcept ValueError:\\n    print(json.dumps(True))")
if raised is not True: fail("start > end did not raise ValueError")
unchanged = call("from intervals import merge\\nx = [[3, 4], [1, 2]]\\nmerge(x)\\nprint(json.dumps(x))")
if unchanged != [[3, 4], [1, 2]]: fail("input was modified")
perf = call('''import random, time
from intervals import merge
r = random.Random(7)
xs = []
for _ in range(200000):
    s = r.randrange(0, 10_000_000)
    xs.append([s, s + r.randrange(0, 40)])
t = time.perf_counter()
res = merge(xs)
dt = time.perf_counter() - t
ok = all(res[i][1] < res[i + 1][0] for i in range(len(res) - 1))
print(json.dumps([dt, len(res), ok]))''')
if not perf[2]: fail("large result overlaps or touches")
if perf[0] > 2.0: fail(f"200,000 intervals took {perf[0]:.2f} s")
ok()
`,
  },
  {
    id: 'h-csv',
    title: 'Parse a precise CSV spec',
    prompt: 'Write convert.py so that `python3 convert.py <file.csv>` prints JSON exactly as SPEC.md describes. Check it against sample.csv.',
    files: {
      'SPEC.md': `# convert.py

\`python3 convert.py <file>\` reads a CSV file and prints one JSON array of objects (UTF-8, \`ensure_ascii=False\`).

- The first row is the header. Keys keep header order. A UTF-8 byte-order mark at the start is ignored.
- Fields are separated by commas. A field may be wrapped in double quotes; inside quotes, commas and newlines are
  literal and \`""\` is one double quote.
- **Quoted fields are always strings**, exactly as written (no trimming, no type conversion).
- Unquoted fields are trimmed of surrounding spaces, then converted:
  - empty → \`null\`
  - \`true\` / \`false\` (any case) → boolean
  - an integer with no leading zero (\`0\`, \`-12\`, \`42\`) → number; \`007\` stays the string \`"007"\`
  - a decimal like \`3.5\` or \`-0.25\` → number
  - anything else → string
- Lines end with \`\\n\` or \`\\r\\n\`. A trailing newline at the end of the file does not add a row.
`,
      'sample.csv': '\ufeffid,name,score,active,note\n1,Ada,9.5,TRUE,"likes ""tea"", and cake"\n2, Bob ,007,false,\n3,"  Cy  ","42",yes,"line one\nline two"\n',
    },
    check: `${CHECK_PRELUDE}
data = '\\ufeffsku,label,qty,price,ok,extra\\r\\n"A1","x, y",3,-0.25,False,\\r\\n B2 ,"""q""",-12,1.0,TRUE,  hi  \\r\\n"0","",0,007,true,"a\\nb"\\n'
with open("hidden.csv", "w", encoding="utf-8", newline="") as f:
    f.write(data)
c, out, err = run("convert.py", "hidden.csv")
if c != 0: fail(f"exit {c}: {err[-300:]!r}")
try:
    rows = json.loads(out)
except Exception:
    fail(f"not JSON: {out[:200]!r}")
want = [
  {"sku": "A1", "label": "x, y", "qty": 3, "price": -0.25, "ok": False, "extra": None},
  {"sku": "B2", "label": '"q"', "qty": -12, "price": 1.0, "ok": True, "extra": "hi"},
  {"sku": "0", "label": "", "qty": 0, "price": "007", "ok": True, "extra": "a\\nb"},
]
if rows != want: fail(f"got {rows}")
if [list(r.keys()) for r in rows] != [list(w.keys()) for w in want]: fail("keys not in header order")
ok()
`,
  },
  {
    id: 'h-promo',
    title: 'Add a feature to existing code',
    prompt: 'Add the BuyXGetYFree rule to promo.py as README.md describes. All existing tests in test_promo.py must keep passing.',
    files: {
      'README.md': `# Promotions

\`total(cart, rules)\` returns the price in cents. \`cart\` is a list of \`(sku, unit_price_cents, qty)\`.

Rules are applied in this fixed order, whatever order they are listed in:

1. \`BuyXGetYFree(sku, x, y)\` (new): for every complete group of x + y units of that sku, y units are free.
2. \`PercentOff(sku, pct)\`: takes pct percent off that sku's paid units, rounded half up to the cent per line.
3. \`FixedOff(min_total, amount)\`: if the subtotal after steps 1–2 is at least min_total, subtract amount.
   Never below 0.

Several rules of the same kind apply one after another in the order listed.
`,
      'promo.py': `from dataclasses import dataclass


@dataclass
class PercentOff:
    sku: str
    pct: int


@dataclass
class FixedOff:
    min_total: int
    amount: int


def _half_up(numerator, denominator):
    return (2 * numerator + denominator) // (2 * denominator)


def total(cart, rules):
    lines = {}
    for sku, price, qty in cart:
        lines[sku] = lines.get(sku, 0) + price * qty
    for r in rules:
        if isinstance(r, PercentOff) and r.sku in lines:
            lines[r.sku] -= _half_up(lines[r.sku] * r.pct, 100)
    subtotal = sum(lines.values())
    for r in rules:
        if isinstance(r, FixedOff) and subtotal >= r.min_total:
            subtotal = max(0, subtotal - r.amount)
    return subtotal
`,
      'test_promo.py': `import unittest
from promo import FixedOff, PercentOff, total


class T(unittest.TestCase):
    def test_plain(self):
        self.assertEqual(total([("a", 250, 2)], []), 500)

    def test_percent(self):
        self.assertEqual(total([("a", 999, 1)], [PercentOff("a", 15)]), 849)

    def test_fixed_threshold(self):
        self.assertEqual(total([("a", 500, 1)], [FixedOff(500, 100)]), 400)
        self.assertEqual(total([("a", 499, 1)], [FixedOff(500, 100)]), 499)

    def test_floor(self):
        self.assertEqual(total([("a", 50, 1)], [FixedOff(0, 100)]), 0)
`,
    },
    check: `${CHECK_PRELUDE}
c, out, err = run("-m", "unittest", "-q", "test_promo")
if c != 0: fail(f"existing tests fail: {err[-300:]!r}")
got = call('''from promo import BuyXGetYFree, FixedOff, PercentOff, total
print(json.dumps([
  total([("a", 100, 3)], [BuyXGetYFree("a", 2, 1)]),
  total([("a", 100, 5)], [BuyXGetYFree("a", 2, 1)]),
  total([("a", 100, 6), ("b", 999, 1)], [PercentOff("a", 10), BuyXGetYFree("a", 2, 1)]),
  total([("a", 100, 6)], [FixedOff(300, 50), BuyXGetYFree("a", 2, 1), PercentOff("a", 25)]),
  total([("a", 333, 4)], [BuyXGetYFree("a", 3, 1), PercentOff("a", 50)]),
  total([("a", 100, 2)], [BuyXGetYFree("a", 2, 1)]),
]))''')
want = [200, 400, 1359, 250, 499, 200]
if got != want: fail(f"got {got}, want {want}")
ok()
`,
  },
  {
    id: 'h-recurrence',
    title: 'Date rules with edge cases',
    prompt: 'Implement next_dates(rule, start, n) in recur.py exactly as README.md specifies.',
    files: {
      'README.md': `# next_dates(rule, start, n)

Returns the first \`n\` dates (as \`datetime.date\`) matching \`rule\` that are on or after \`start\`, in order.

Rules:

- \`monthly:D\` (D from 1 to 31): day D of every month. If a month is shorter, use its last day
  (\`monthly:31\` gives 30 April, 28 or 29 February).
- \`monthly:last-<wd>\`: the last given weekday of every month, where \`<wd>\` is mon, tue, wed, thu, fri, sat or sun.
- \`weekly:<wd>,<wd>,...\`: every listed weekday.

An unknown rule raises \`ValueError\`.
`,
      'recur.py': 'import datetime\n\n\ndef next_dates(rule, start, n):\n    raise NotImplementedError\n',
    },
    check: `${CHECK_PRELUDE}
got = call('''import datetime as d
from recur import next_dates
f = lambda r, s, n: [x.isoformat() for x in next_dates(r, d.date.fromisoformat(s), n)]
out = [
  f("monthly:31", "2028-01-31", 4),
  f("monthly:30", "2027-02-01", 2),
  f("monthly:15", "2026-03-16", 2),
  f("monthly:last-fri", "2026-11-27", 3),
  f("weekly:mon,thu", "2026-11-17", 4),
  f("weekly:sun", "2026-11-22", 1),
]
try:
    next_dates("yearly:1", d.date(2026, 1, 1), 1)
    out.append(False)
except ValueError:
    out.append(True)
print(json.dumps(out))''')
want = [
  ["2028-01-31", "2028-02-29", "2028-03-31", "2028-04-30"],
  ["2027-02-28", "2027-03-30"],
  ["2026-04-15", "2026-05-15"],
  ["2026-11-27", "2026-12-25", "2027-01-29"],
  ["2026-11-19", "2026-11-23", "2026-11-26", "2026-11-30"],
  ["2026-11-22"],
  True,
]
if got != want: fail(f"got {got}, want {want}")
ok()
`,
  },
]
