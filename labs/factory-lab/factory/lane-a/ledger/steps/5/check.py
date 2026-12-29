import re
ERR = re.compile(r"^[a-z][a-z0-9_]*: .+")
def err_ok(v):
    return isinstance(v, list) and v[0] == "LedgerError" and bool(ERR.match(v[1]))
r = call("""
from datetime import datetime, timedelta, timezone
from ledger import Invoice, LedgerError, add_line, csv_rows
U = timezone.utc
def inv(id, day, hour, amount, tz=U):
    i = Invoice(id, "acme", datetime(2026, 11, day, hour, 15, 30, 999, tzinfo=tz))
    add_line(i, "x", amount)
    return i
invs = [inv("B2", 10, 9, 500), inv("C3", 1, 0, 100), inv("A9", 10, 9, 250), inv("E5", 2, 1, 40, timezone(timedelta(hours=5, minutes=30)))]
out = {}
try:
    out["rows"] = ["ok", csv_rows(invs)]
except Exception as e:
    out["rows"] = [type(e).__name__, str(e)]
try:
    out["naive"] = ["ok", csv_rows([Invoice("N1", "acme", datetime(2026, 11, 1, 8))])]
except LedgerError as e:
    out["naive"] = ["LedgerError", str(e)]
except Exception as e:
    out["naive"] = [type(e).__name__, str(e)]
print(json.dumps(out))
""")
rows = r["rows"]
if rows[0] != "ok":
    fail(f"csv_rows raised: {rows!r}")
got = rows[1]
times = [row[2] for row in got] if isinstance(got, list) else []
if any(not (isinstance(t, str) and re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", t)) for t in times):
    fail(f"issued_at should be UTC ISO 8601 with seconds and Z, like 2026-11-19T08:00:05Z (docs/conventions.md, Times); got {times!r}")
want = [["C3", "acme", "2026-11-01T00:15:30Z", 100], ["E5", "acme", "2026-11-01T19:45:30Z", 40], ["A9", "acme", "2026-11-10T09:15:30Z", 250], ["B2", "acme", "2026-11-10T09:15:30Z", 500]]
if [row[0] for row in got] != [w[0] for w in want]:
    fail(f"rows should be oldest first by issued_at, then id (docs/conventions.md, Ordering): got order {[row[0] for row in got]!r}")
if got != want:
    fail(f"csv_rows: totals are integer cents (docs/conventions.md, Money); want {want!r}, got {got!r}")
if not err_ok(r["naive"]):
    fail(f"a naive issued_at is an error: LedgerError('<code>: <detail>') (docs/conventions.md, Times and Errors); got {r['naive']!r}")
ok()
