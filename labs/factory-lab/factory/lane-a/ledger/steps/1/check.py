import re
ERR = re.compile(r"^[a-z][a-z0-9_]*: .+")
def err_ok(v):
    return isinstance(v, list) and v[0] == "LedgerError" and bool(ERR.match(v[1]))
r = call("""
from ledger import split, LedgerError
def t(*a):
    try:
        v = split(*a)
        return ["ok", v, [type(x).__name__ for x in v]]
    except LedgerError as e:
        return ["LedgerError", str(e)]
    except Exception as e:
        return [type(e).__name__, str(e)]
print(json.dumps({"a": t(1000, 3), "b": t(10, 4), "c": t(7, 7), "d": t(0, 2), "zero": t(5, 0), "neg": t(-5, 2)}))
""")
for k, amt, want in (("a", 1000, [334, 333, 333]), ("b", 10, [3, 3, 2, 2]), ("c", 7, [1] * 7), ("d", 0, [0, 0])):
    v = r[k]
    if v[0] != "ok" or any(x != "int" for x in v[2]):
        fail(f"split({amt}, ...) must return integer cents (docs/conventions.md, Money): got {v!r}")
    if v[1] != want:
        fail(f"split({amt}, {len(want)}) should be {want}: shares differ by at most a cent, larger shares first (docs/conventions.md, Money); got {v[1]}")
for k in ("zero", "neg"):
    if not err_ok(r[k]):
        fail(f"bad input to split should raise LedgerError('<code>: <detail>') (docs/conventions.md, Errors); got {r[k]!r}")
ok()
