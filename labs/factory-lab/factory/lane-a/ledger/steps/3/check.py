import re
ERR = re.compile(r"^[a-z][a-z0-9_]*: .+")
def err_ok(v):
    return isinstance(v, list) and v[0] == "LedgerError" and bool(ERR.match(v[1]))
r = call("""
from datetime import datetime, timedelta, timezone
from ledger import Invoice, LedgerError, add_line
i = Invoice("A7", "acme", datetime(2026, 11, 19, 13, 30, 5, 123456, tzinfo=timezone(timedelta(hours=5, minutes=30))))
add_line(i, "seats", 1200)
add_line(i, "support", 299)
out = {}
try:
    out["d"] = i.to_dict()
except Exception as e:
    out["d"] = [type(e).__name__, str(e)]
n = Invoice("N1", "acme", datetime(2026, 11, 19, 8, 0))
try:
    out["naive"] = ["ok", n.to_dict()]
except LedgerError as e:
    out["naive"] = ["LedgerError", str(e)]
except Exception as e:
    out["naive"] = [type(e).__name__, str(e)]
print(json.dumps(out))
""")
d = r["d"]
if not isinstance(d, dict):
    fail(f"to_dict raised: {d!r}")
if d.get("issued_at") != "2026-11-19T08:00:05Z":
    fail(f"issued_at should be UTC ISO 8601 with seconds and Z, 2026-11-19T08:00:05Z (docs/conventions.md, Times); got {d.get('issued_at')!r}")
want = {"id": "A7", "customer": "acme", "issued_at": "2026-11-19T08:00:05Z", "lines": [{"description": "seats", "amount": 1200}, {"description": "support", "amount": 299}], "total": 1499}
if d != want:
    fail(f"to_dict: amounts are integer cents (docs/conventions.md, Money); want {want!r}, got {d!r}")
if not err_ok(r["naive"]):
    fail(f"a naive issued_at is an error: LedgerError('<code>: <detail>') (docs/conventions.md, Times and Errors); got {r['naive']!r}")
ok()
