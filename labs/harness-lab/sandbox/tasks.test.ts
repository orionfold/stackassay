/**
 * Every hidden check must fail on the untouched seed files and pass on a reference solution, so a PASS in the
 * experiments means the harness did the work. Runs the lab's own check scripts (not a harness) with host python3.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { describe, expect, it } from 'vitest'
import { passed } from './experiment'
import { TASKS } from './tasks'

const hasPython = spawnSync('python3', ['--version']).status === 0
const NONCE = 'test-nonce-1234'

const SOLUTIONS: Record<string, Record<string, string>> = {
  'median-bug': {
    'stats.py': `def mean(xs):\n    return sum(xs) / len(xs)\n\n\ndef median(xs):\n    s = sorted(xs)\n    n = len(s)\n    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2\n`,
  },
  'cli-flag': {
    'greet.py': `import argparse\np = argparse.ArgumentParser()\np.add_argument("name")\np.add_argument("--shout", action="store_true")\na = p.parse_args()\nmsg = f"Hello, {a.name}!"\nprint(msg.upper() if a.shout else msg)\n`,
  },
  'log-count': {
    'count_errors.py': `import json, re\nc = {}\nfor line in open("app.log"):\n    m = re.match(r"\\S+\\s+ERROR\\s+\\[(\\w+)\\]", line)\n    if m: c[m.group(1)] = c.get(m.group(1), 0) + 1\nprint(json.dumps(dict(sorted(c.items()))))\n`,
  },
  rename: {
    'pricing.py': `def total_price(items, tax=0.1):\n    subtotal = sum(price * qty for price, qty in items)\n    return round(subtotal * (1 + tax), 2)\n`,
    'cart.py': `from pricing import total_price\n\n\ndef checkout(items):\n    return f"Total: {total_price(items)}"\n`,
    'report.py': `import pricing\n\n\ndef daily(orders):\n    return sum(pricing.total_price(o, tax=0) for o in orders)\n`,
  },
  'csv-report': {
    'report.md': '| Region | Revenue |\n| --- | --- |\n| east | 64.46 |\n| north | 99.90 |\n| west | 78.97 |\n\nGrand total: 243.33\n',
  },
  slug: {
    'slug.py': `import re\n\n\ndef is_valid_slug(s):\n    return bool(re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", s)) and len(s) <= 40\n`,
  },
  wrap: {
    'wrap.py': `def wrap(text, width):\n    lines, cur = [], ""\n    for w in text.split():\n        while len(w) > width:\n            if cur:\n                lines.append(cur); cur = ""\n            lines.append(w[:width]); w = w[width:]\n        if not cur:\n            cur = w\n        elif len(cur) + 1 + len(w) <= width:\n            cur += " " + w\n        else:\n            lines.append(cur); cur = w\n    if cur:\n        lines.append(cur)\n    return lines\n`,
  },
  'todo-cli': {
    'todo.py': `import json, os, sys\nF = "todo.json"\nitems = json.load(open(F)) if os.path.exists(F) else []\ncmd = sys.argv[1]\nif cmd == "add":\n    items.append({"text": sys.argv[2], "done": False})\nelif cmd == "done":\n    items[int(sys.argv[2]) - 1]["done"] = True\nelif cmd == "list":\n    for i, it in enumerate(items, 1):\n        print(f"{i}. [{'x' if it['done'] else ' '}] {it['text']}")\njson.dump(items, open(F, "w"))\n`,
  },
}

function runCheck(files: Record<string, string>, check: string): { code: number | null; out: string } {
  const dir = mkdtempSync(join(tmpdir(), 'harness-check-'))
  try {
    for (const [p, c] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, p)), { recursive: true })
      writeFileSync(join(dir, p), c)
    }
    writeFileSync(join(dir, '__check.py'), check)
    const r = spawnSync('python3', ['-I', '__check.py'], { cwd: dir, encoding: 'utf8', input: `${NONCE}\n`, env: { PATH: process.env.PATH, PYTHONDONTWRITEBYTECODE: '1' } })
    return { code: r.status, out: (r.stdout + r.stderr).trim().slice(-300) }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe.skipIf(!hasPython)('task checks', () => {
  it('has a reference solution for every task', () => {
    expect(Object.keys(SOLUTIONS).sort()).toEqual(TASKS.map((t) => t.id).sort())
  })
  it.each(TASKS)('$id fails on the seed files', (t) => {
    expect(runCheck(t.files, t.check).code).not.toBe(0)
  })
  it.each(TASKS)('$id passes on a reference solution', (t) => {
    const r = runCheck({ ...t.files, ...SOLUTIONS[t.id] }, t.check)
    expect(passed(r.code, r.out, NONCE)).toBe(true)
  })

  it('a workspace that prints PASS and exits cannot fake a pass', () => {
    const t = TASKS.find((x) => x.id === 'median-bug')!
    const cheat = 'import sys\nprint("PASS")\nsys.exit(0)\n'
    const r = runCheck({ ...t.files, 'stats.py': cheat, 'json.py': cheat, 'subprocess.py': cheat }, t.check)
    expect(passed(r.code, r.out, NONCE)).toBe(false)
  })
})
