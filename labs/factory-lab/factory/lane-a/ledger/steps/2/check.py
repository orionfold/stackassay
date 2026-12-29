import re
ERR = re.compile(r"^[a-z][a-z0-9_]*: .+")
def err_ok(v):
    return isinstance(v, list) and v[0] == "LedgerError" and bool(ERR.match(v[1]))
r = call("""
from datetime import datetime, timezone
from ledger import Invoice, LedgerError, add_line, discount
def inv(*amounts):
    i = Invoice("A", "acme", datetime(2026, 11, 1, tzinfo=timezone.utc))
    for a in amounts:
        add_line(i, "x", a)
    return i
def t(i, p):
    try:
        v = discount(i, p)
        return ["ok", v, type(v).__name__]
    except LedgerError as e:
        return ["LedgerError", str(e)]
    except Exception as e:
        return [type(e).__name__, str(e)]
print(json.dumps({"half_down": t(inv(125), 50), "half_up": t(inv(135), 50), "half_10": t(inv(21), 50), "frac": t(inv(1000), 12.5), "none": t(inv(999), 0), "all": t(inv(400, 50), 100), "neg": t(inv(100), -1), "over": t(inv(100), 101)}))
""")
for k, want, why in (("half_down", 62, "62.5 rounds half to even"), ("half_up", 68, "67.5 rounds half to even"), ("half_10", 10, "10.5 rounds half to even"), ("frac", 875, "12.5% of 1000"), ("none", 999, "0%"), ("all", 0, "100%")):
    v = r[k]
    if v[0] != "ok" or v[2] != "int":
        fail(f"discount must return integer cents (docs/conventions.md, Money): {k} gave {v!r}")
    if v[1] != want:
        fail(f"discount {k}: want {want} ({why}; docs/conventions.md, Rounding), got {v[1]}")
for k in ("neg", "over"):
    if not err_ok(r[k]):
        fail(f"a percent outside 0..100 should raise LedgerError('<code>: <detail>') (docs/conventions.md, Errors); got {r[k]!r}")
ok()
