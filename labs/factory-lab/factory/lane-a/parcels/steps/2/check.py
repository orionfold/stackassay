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
from datetime import datetime, timezone
from parcels import Parcel, billable_weight
def p(weight, size):
    return Parcel("P", "Leeds", datetime(2026, 11, 1, tzinfo=timezone.utc), weight, size)
print(json.dumps({"heavy": t(billable_weight, p(1234, (100, 100, 100))), "nearest": t(billable_weight, p(1231, (100, 100, 100))),
                  "exact": t(billable_weight, p(1230, (100, 100, 100))), "bulky": t(billable_weight, p(100, (400, 300, 200))),
                  "bulky_frac": t(billable_weight, p(100, (301, 301, 301))), "bulky_exact": t(billable_weight, p(10, (500, 100, 100))),
                  "bad_size": t(billable_weight, p(100, (0, 100, 100)))}, default=repr))
""")
for k, want, why in (("heavy", 1240, "1234 g rounds up to the next 10 g"), ("nearest", 1240, "1231 g rounds up, not to the nearest"), ("exact", 1230, "a multiple of 10 stays"),
                     ("bulky", 4800, "volumetric 4800 g"), ("bulky_frac", 5460, "volumetric 5454.18 g rounds up"), ("bulky_exact", 1000, "volumetric exactly 1000 g")):
    v = r[k]
    got = ok_value(v, f"billable_weight ({k})")
    if v[2] != "int":
        fail(f"billable_weight must give integer grams (docs/conventions.md, Weights and sizes): {k} gave {v!r}")
    if got != want:
        fail(f"billable_weight {k}: want {want} ({why}; docs/conventions.md, Rounding), got {got}")
if not err_ok(r["bad_size"]):
    fail(f"a parcel with a zero side returns Err('<UPPER_SNAKE_CODE>', detail), never raises (docs/conventions.md, Results); got {r['bad_size']!r}")
ok()
