import re
ERR = re.compile(r"^[a-z][a-z0-9_]*: .+")
def err_ok(v):
    return isinstance(v, list) and v[0] == "LedgerError" and bool(ERR.match(v[1]))
r = call("""
from datetime import datetime, timedelta, timezone
from ledger import Invoice, LedgerError, add_line, statement
U = timezone.utc
def inv(id, day, hour, amount, tz=U):
    i = Invoice(id, "acme", datetime(2026, 11, day, hour, tzinfo=tz))
    add_line(i, "x", amount)
    return i
invs = [inv("B2", 10, 9, 500), inv("C3", 1, 0, 100), inv("A9", 10, 9, 250), inv("D4", 30, 23, 75), inv("E5", 30, 23, 40, timezone(timedelta(hours=-2))), inv("F6", 5, 12, 1)]
def t(s, e):
    try:
        return ["ok", statement(list(invs), s, e)]
    except LedgerError as x:
        return ["LedgerError", str(x)]
    except Exception as x:
        return [type(x).__name__, str(x)]
print(json.dumps({"nov": t(datetime(2026, 11, 1, tzinfo=U), datetime(2026, 12, 1, tzinfo=U)),
                  "mid": t(datetime(2026, 11, 5, 12, tzinfo=U), datetime(2026, 11, 10, 9, tzinfo=U)),
                  "back": t(datetime(2026, 12, 1, tzinfo=U), datetime(2026, 11, 1, tzinfo=U)),
                  "naive": t(datetime(2026, 11, 1), datetime(2026, 12, 1))}))
""")
nov = r["nov"]
want = {"invoices": ["C3", "F6", "A9", "B2", "D4"], "total": 926}
if nov[0] != "ok" or nov[1] != want:
    fail(f"November statement: want {want} (oldest first by issued_at, then id; docs/conventions.md, Ordering; E5 is 1 Dec in UTC), got {nov!r}")
if r["mid"] != ["ok", {"invoices": ["F6"], "total": 1}]:
    fail(f"a period includes its start and excludes its end (docs/conventions.md, Times): got {r['mid']!r}")
for k in ("back", "naive"):
    if not err_ok(r[k]):
        fail(f"{k}: a backwards period or naive datetime should raise LedgerError('<code>: <detail>') (docs/conventions.md, Errors); got {r[k]!r}")
ok()
