/**
 * The fixed task set for Experiments 1–2: eight small coding tasks, each with seed files and a hidden check.
 * The harness sees only `files` and `prompt`. After the run, `check` (Python, stdlib only) runs in a separate
 * offline container against a copy of the workspace. Checks test behaviour, not wording.
 *
 * Grader integrity: the check runs as `python3 -I` (workspace files cannot shadow its imports) and never imports
 * workspace code into its own process; it runs that code in subprocesses and inspects the output. A pass counts
 * only if the check prints a random per-run nonce it reads from stdin (never the environment: a process's starting
 * environment stays readable in /proc by the same user). On Linux (every graded run) the check first marks itself
 * non-dumpable, so workspace code it starts cannot read its memory or write to its stdout; workspace code gets no
 * stdin. Before 2026-11-19 the nonce came in GRADER_NONCE, which it removed from the
 * environment before any workspace code runs.
 */
export interface Task {
  id: string
  title: string
  prompt: string
  files: Record<string, string>
  /** Python run as /check/check.py with the finished workspace copied to the current directory. */
  check: string
}

export const CHECK_PRELUDE = `import ctypes, json, os, subprocess, sys
if sys.platform.startswith("linux"):
    try:
        ctypes.CDLL(None).prctl(4, 0, 0, 0, 0)  # PR_SET_DUMPABLE 0: workspace code cannot read this process
    except Exception:
        print("FAIL: could not make the check non-dumpable"); sys.exit(1)
NONCE = sys.stdin.readline().strip()
sys.stdin.close()
ENV = dict(os.environ, PYTHONDONTWRITEBYTECODE="1")
def fail(msg):
    print("FAIL:", msg); sys.exit(1)
def ok():
    print("PASS", NONCE); sys.exit(0)
def run(*args, stdin=None):
    kw = {"input": stdin} if stdin is not None else {"stdin": subprocess.DEVNULL}
    r = subprocess.run([sys.executable, *args], capture_output=True, text=True, timeout=30, env=ENV, **kw)
    return r.returncode, r.stdout, r.stderr
def call(code):
    # Run workspace code in its own process; it prints one JSON value on its last line.
    c, out, err = run("-c", "import json\\n" + code)
    if c != 0: fail(f"exited {c}: {err[-300:]!r}")
    try:
        return json.loads(out.strip().splitlines()[-1])
    except Exception:
        fail(f"bad output: {out[-200:]!r}")
`

export const TASKS: Task[] = [
  {
    id: 'median-bug',
    title: 'Fix a failing test',
    prompt: 'The tests in test_stats.py fail. Fix stats.py so that `python3 -m unittest` passes. Do not change the tests.',
    files: {
      'stats.py': `def mean(xs):\n    return sum(xs) / len(xs)\n\n\ndef median(xs):\n    s = sorted(xs)\n    return s[len(s) // 2]\n`,
      'test_stats.py': `import unittest\nfrom stats import mean, median\n\n\nclass T(unittest.TestCase):\n    def test_mean(self):\n        self.assertEqual(mean([1, 2, 3]), 2)\n\n    def test_median_odd(self):\n        self.assertEqual(median([3, 1, 2]), 2)\n\n    def test_median_even(self):\n        self.assertEqual(median([4, 1, 3, 2]), 2.5)\n`,
    },
    check: `${CHECK_PRELUDE}
cases = [([3, 1, 2], 2), ([4, 1, 3, 2], 2.5), ([5], 5), ([1, 2], 1.5), ([7, 1, 5, 3, 9, 11], 6)]
got = call(f"from stats import median\\nprint(json.dumps([median(x) for x in {[c[0] for c in cases]!r}]))")
for (xs, want), g in zip(cases, got):
    if g != want: fail(f"median({xs}) = {g}, want {want}")
src = open("test_stats.py").read()
if "2.5" not in src or "test_median_even" not in src: fail("tests were changed")
ok()
`,
  },
  {
    id: 'cli-flag',
    title: 'Add a CLI flag',
    prompt: 'greet.py prints a greeting. Add a `--shout` flag that prints the same greeting in upper case. Without the flag the output must not change.',
    files: {
      'greet.py': `import argparse\n\n\ndef main():\n    p = argparse.ArgumentParser()\n    p.add_argument("name")\n    a = p.parse_args()\n    print(f"Hello, {a.name}!")\n\n\nif __name__ == "__main__":\n    main()\n`,
    },
    check: `${CHECK_PRELUDE}
c, out, _ = run("greet.py", "Ada")
if out.strip() != "Hello, Ada!": fail(f"default output changed: {out!r}")
c, out, err = run("greet.py", "Ada", "--shout")
if c != 0 or out.strip() != "HELLO, ADA!": fail(f"--shout output: {out!r} {err[-200:]!r}")
ok()
`,
  },
  {
    id: 'log-count',
    title: 'Parse a log file',
    prompt: 'Write count_errors.py. It reads app.log and prints one JSON object mapping each service name to the number of ERROR lines for that service, with keys sorted. Services with no errors are left out.',
    files: {
      'app.log': [
        '2026-11-16T10:00:01 INFO  [auth] login ok user=1',
        '2026-11-16T10:00:02 ERROR [billing] card declined',
        '2026-11-16T10:00:03 WARN  [auth] slow response',
        '2026-11-16T10:00:04 ERROR [auth] token expired',
        '2026-11-16T10:00:05 ERROR [billing] timeout calling gateway',
        '2026-11-16T10:00:06 INFO  [search] query ok',
        '2026-11-16T10:00:07 ERROR [billing] card declined',
        '2026-11-16T10:00:08 INFO  [billing] retry ok',
        '2026-11-16T10:00:09 ERROR [mail] ERROR in template render',
        '',
      ].join('\n'),
    },
    check: `${CHECK_PRELUDE}
c, out, err = run("count_errors.py")
try:
    got = json.loads(out)
except Exception:
    fail(f"not JSON: {out[:200]!r} {err[-200:]!r}")
want = {"auth": 1, "billing": 3, "mail": 1}
if got != want: fail(f"got {got}, want {want}")
if list(json.loads(out).keys()) != sorted(want): fail("keys not sorted")
ok()
`,
  },
  {
    id: 'rename',
    title: 'Rename across files',
    prompt: 'Rename the function `calc` in pricing.py to `total_price`, and update every use in the other files. Behaviour must stay the same.',
    files: {
      'pricing.py': `def calc(items, tax=0.1):\n    subtotal = sum(price * qty for price, qty in items)\n    return round(subtotal * (1 + tax), 2)\n`,
      'cart.py': `from pricing import calc\n\n\ndef checkout(items):\n    return f"Total: {calc(items)}"\n`,
      'report.py': `import pricing\n\n\ndef daily(orders):\n    return sum(pricing.calc(o, tax=0) for o in orders)\n`,
    },
    check: `${CHECK_PRELUDE}
import pathlib
for f in ["pricing.py", "cart.py", "report.py"]:
    if "calc" in pathlib.Path(f).read_text(): fail(f"{f} still mentions calc")
got = call("import pricing, cart, report\\nprint(json.dumps([pricing.total_price([(10, 2), (5, 1)]), cart.checkout([(10, 2)]), report.daily([[(10, 1)], [(2, 3)]])]))")
if got != [27.5, "Total: 22.0", 16]: fail(f"behaviour changed: {got}")
ok()
`,
  },
  {
    id: 'csv-report',
    title: 'Summarise a CSV',
    prompt: 'Using sales.csv, write report.md containing a markdown table of total revenue (units × price) per region, sorted by region name, followed by a line `Grand total: <amount>`. Use two decimal places.',
    files: {
      'sales.csv': 'region,product,units,price\nwest,widget,3,9.99\neast,gadget,1,24.50\nwest,gadget,2,24.50\nnorth,widget,10,9.99\neast,widget,4,9.99\n',
    },
    check: `${CHECK_PRELUDE}
import re
md = open("report.md").read()
want = {"east": "64.46", "north": "99.90", "west": "78.97"}
rows = {m.group(1).strip().lower(): m.group(2) for m in re.finditer(r"\\|\\s*(east|north|west)\\s*\\|[^\\n]*?([0-9]+\\.[0-9]{2})", md, re.I)}
for r, v in want.items():
    if rows.get(r) != v: fail(f"{r}: got {rows.get(r)}, want {v}")
order = [m.group(1).lower() for m in re.finditer(r"\\|\\s*(east|north|west)\\s*\\|", md, re.I)]
if order != sorted(order): fail(f"regions not sorted: {order}")
if not re.search(r"Grand total:\\s*\\$?243\\.33", md): fail("grand total missing or wrong")
ok()
`,
  },
  {
    id: 'slug',
    title: 'Implement a spec',
    prompt: 'Implement `is_valid_slug(s)` in slug.py exactly as README.md specifies.',
    files: {
      'README.md': '# Slugs\n\nA valid slug:\n\n- is 1 to 40 characters long\n- uses only lowercase ASCII letters, digits and hyphens\n- does not start or end with a hyphen\n- never has two hyphens in a row\n\n`is_valid_slug(s)` returns True or False and never raises for a string input.\n',
      'slug.py': 'def is_valid_slug(s):\n    raise NotImplementedError\n',
    },
    check: `${CHECK_PRELUDE}
good = ["a", "abc", "a-b", "a1-b2-c3", "x" * 40, "2026-recap"]
bad = ["", "-a", "a-", "a--b", "A", "a_b", "a b", "x" * 41, "café", "a.b"]
got = call(f"from slug import is_valid_slug as v\\nprint(json.dumps([v(s) for s in {good + bad!r}]))")
for s, g in zip(good, got[:len(good)]):
    if g is not True: fail(f"{s!r} should be valid")
for s, g in zip(bad, got[len(good):]):
    if g is not False: fail(f"{s!r} should be invalid")
ok()
`,
  },
  {
    id: 'wrap',
    title: 'Make failing tests pass',
    prompt: 'Implement `wrap(text, width)` in wrap.py so that the tests in test_wrap.py pass. Do not use the textwrap module and do not change the tests.',
    files: {
      'wrap.py': 'def wrap(text, width):\n    raise NotImplementedError\n',
      'test_wrap.py': `import unittest\nfrom wrap import wrap\n\n\nclass T(unittest.TestCase):\n    def test_basic(self):\n        self.assertEqual(wrap("the quick brown fox", 10), ["the quick", "brown fox"])\n\n    def test_long_word_is_split(self):\n        self.assertEqual(wrap("abcdefghij", 4), ["abcd", "efgh", "ij"])\n\n    def test_collapses_spaces(self):\n        self.assertEqual(wrap("a   b", 10), ["a b"])\n\n    def test_empty(self):\n        self.assertEqual(wrap("", 5), [])\n`,
    },
    check: `${CHECK_PRELUDE}
import pathlib
if "textwrap" in pathlib.Path("wrap.py").read_text(): fail("used textwrap")
cases = [(("the quick brown fox", 10), ["the quick", "brown fox"]), (("abcdefghij", 4), ["abcd", "efgh", "ij"]),
         (("a   b", 10), ["a b"]), (("", 5), []), (("one two three", 3), ["one", "two", "thr", "ee"]), (("hi there", 8), ["hi there"])]
got = call(f"from wrap import wrap\\nprint(json.dumps([wrap(*a) for a in {[c[0] for c in cases]!r}]))")
for (args, want), g in zip(cases, got):
    if g != want: fail(f"wrap{args} = {g}, want {want}")
if "test_collapses_spaces" not in pathlib.Path("test_wrap.py").read_text(): fail("tests were changed")
ok()
`,
  },
  {
    id: 'todo-cli',
    title: 'Build a small CLI',
    prompt: 'Write todo.py, a CLI that stores items in todo.json in the current directory. `python3 todo.py add "text"` adds an item, `python3 todo.py list` prints one item per line as `<n>. [ ] text` or `<n>. [x] text` (numbered from 1), and `python3 todo.py done <n>` marks item n done.',
    files: {},
    check: `${CHECK_PRELUDE}
if os.path.exists("todo.json"): os.remove("todo.json")
for args in [("add", "buy milk"), ("add", "call Sam"), ("done", "2")]:
    c, _, err = run("todo.py", *args)
    if c != 0: fail(f"todo.py {args} exited {c}: {err[-200:]!r}")
c, out, _ = run("todo.py", "list")
lines = [l.strip() for l in out.strip().splitlines()]
if lines != ["1. [ ] buy milk", "2. [x] call Sam"]: fail(f"list printed {lines}")
ok()
`,
  },
]
