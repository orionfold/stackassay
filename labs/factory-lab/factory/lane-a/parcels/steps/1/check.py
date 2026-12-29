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
from parcels import split_weight
print(json.dumps({"a": t(split_weight, 1000, 3), "b": t(split_weight, 10, 4), "c": t(split_weight, 7, 7), "d": t(split_weight, 5, 1),
                  "zero": t(split_weight, 5, 0), "neg": t(split_weight, -5, 2)}, default=repr))
""")
for k, g, want in (("a", 1000, [333, 333, 334]), ("b", 10, [2, 2, 3, 3]), ("c", 7, [1] * 7), ("d", 5, [5])):
    v = r[k]
    got = ok_value(v, f"split_weight({g}, {len(want)})")
    if v[2] != "list" or any(x != "int" for x in v[3]):
        fail(f"split_weight({g}, ...) must give a list of integer grams (docs/conventions.md, Weights and sizes): got {v!r}")
    if got != want:
        fail(f"split_weight({g}, {len(want)}) should be {want}: boxes differ by at most a gram, heavier boxes last (docs/conventions.md, Weights and sizes); got {got}")
for k in ("zero", "neg"):
    if not err_ok(r[k]):
        fail(f"bad input to split_weight returns Err('<UPPER_SNAKE_CODE>', detail), never raises (docs/conventions.md, Results); got {r[k]!r}")
ok()
