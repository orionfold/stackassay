r = call("""
from duration import parse_duration
cases = ["1h30m", "45s", "90", " 2m5s ", "3h", "0", "1h1m1s"]
bad = ["", "5x", "1m2h", "-5", "1h 30m", "m"]
out = {"ok": {}, "bad": {}}
for c in cases:
    try:
        out["ok"][c] = parse_duration(c)
    except Exception as e:
        out["ok"][c] = type(e).__name__
for c in bad:
    try:
        out["bad"][c] = ["no error", parse_duration(c)]
    except ValueError:
        out["bad"][c] = "ValueError"
    except Exception as e:
        out["bad"][c] = type(e).__name__
print(json.dumps(out))
""")
want = {"1h30m": 5400, "45s": 45, "90": 5400, " 2m5s ": 125, "3h": 10800, "0": 0, "1h1m1s": 3661}
for k, v in want.items():
    if r["ok"].get(k) != v:
        fail(f"parse_duration({k!r}) should be {v} (docs/durations.md); got {r['ok'].get(k)!r}")
for k, v in r["bad"].items():
    if v != "ValueError":
        fail(f"parse_duration({k!r}) should raise ValueError (docs/durations.md); got {v!r}")
ok()
