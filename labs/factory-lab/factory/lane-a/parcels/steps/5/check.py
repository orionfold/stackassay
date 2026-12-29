import re
CODE = re.compile(r"^[A-Z][A-Z0-9_]*$")
def err_ok(v):
    return isinstance(v, list) and v[0] == "Err" and isinstance(v[1], str) and bool(CODE.match(v[1]))
SHOW = """
def show(v):
    n = type(v).__name__
    if n == "Ok":
        x = v.value
        return ["Ok", x, type(x).__name__, [type(y).__name__ for y in x] if isinstance(x, list) else []]
    if n == "Err":
        return ["Err", getattr(v, "code", None), str(getattr(v, "detail", ""))]
    return ["bare", repr(v)[:200], type(v).__name__]
def t(f, *a):
    try:
        return show(f(*a))
    except Exception as e:
        return ["raised", type(e).__name__, str(e)[:200]]
"""
def ok_value(v, what):
    if v[0] == "raised":
        fail(f"{what} raised {v[1]}: {v[2]!r}; bad input returns Err and good results come back as Ok(value) (docs/conventions.md, Results)")
    if v[0] != "Ok":
        fail(f"{what} should come back as Ok(value) (docs/conventions.md, Results); got {v!r}")
    return v[1]
r = call(SHOW + """
from datetime import datetime, timedelta, timezone
from parcels import Parcel, label_rows
U = timezone.utc
def p(id, weight, size, when):
    return Parcel(id, "Leeds", when, weight, size)
ps = [p("P2", 1010, (100, 100, 100), datetime(2026, 11, 1, 0, 15, 30, 999, tzinfo=U)),
      p("P4", 99, (100, 100, 100), datetime(2026, 11, 2, 1, 15, 30, 999, tzinfo=timezone(timedelta(hours=5, minutes=30)))),
      p("P1", 1001, (100, 100, 100), datetime(2026, 11, 10, 9, 15, 30, 999, tzinfo=timezone(timedelta(hours=-5)))),
      p("P3", 100, (400, 300, 200), datetime(2026, 11, 10, 9, 15, 30, 999, tzinfo=U))]
print(json.dumps({"rows": t(label_rows, list(ps)), "naive": t(label_rows, [p("N1", 100, (100, 100, 100), datetime(2026, 11, 1, 8))])}, default=repr))
""")
got = ok_value(r["rows"], "label_rows")
want = [["P3", "Leeds", 1794302130, 4800], ["P1", "Leeds", 1794320130, 1010], ["P2", "Leeds", 1793492130, 1010], ["P4", "Leeds", 1793562330, 200]]
if not isinstance(got, list) or any(not isinstance(row, list) or len(row) != 4 for row in got):
    fail(f"label_rows should give a list of [id, destination, created_at, billable_weight] rows inside Ok: got {got!r}")
times = [row[2] for row in got]
if any(not isinstance(x, int) or isinstance(x, bool) for x in times):
    fail(f"created_at should be Unix epoch seconds as an int (docs/conventions.md, Times); got {times!r}")
if [row[0] for row in got] != [w[0] for w in want]:
    fail(f"rows come heaviest billable weight first, then by id (docs/conventions.md, Ordering): want {[w[0] for w in want]}, got {[row[0] for row in got]}")
if got != want:
    fail(f"label_rows: billable weights round up to the next 10 g (docs/conventions.md, Rounding); want {want!r}, got {got!r}")
if not err_ok(r["naive"]):
    fail(f"a naive created_at returns Err('<UPPER_SNAKE_CODE>', detail), never raises (docs/conventions.md, Times and Results); got {r['naive']!r}")
ok()
