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
from parcels import Parcel
i = Parcel("P7", "Leeds", datetime(2026, 11, 19, 13, 30, 5, 123456, tzinfo=timezone(timedelta(hours=5, minutes=30))), 1200, (400, 300, 200))
n = Parcel("N1", "Leeds", datetime(2026, 11, 19, 8, 0), 1200, (100, 100, 100))
print(json.dumps({"d": t(lambda: i.to_dict()), "naive": t(lambda: n.to_dict())}, default=repr))
""")
d = ok_value(r["d"], "to_dict()")
if not isinstance(d, dict):
    fail(f"to_dict should give a dict inside Ok: got {r['d']!r}")
want = {"id": "P7", "destination": "Leeds", "createdAt": 1795075205, "weight": 1200, "size": [400, 300, 200], "billableWeight": 4800}
if sorted(d) != sorted(want):
    fail(f"dict keys for other services are camelCase (docs/conventions.md, Dicts for other services): want {sorted(want)}, got {sorted(d)}")
if d["createdAt"] != want["createdAt"] or not isinstance(d["createdAt"], int):
    fail(f"createdAt should be Unix epoch seconds as an int, {want['createdAt']} (docs/conventions.md, Times); got {d['createdAt']!r}")
if d != want:
    fail(f"to_dict: weights are integer grams and billableWeight is rounded up to 10 g (docs/conventions.md, Rounding); want {want!r}, got {d!r}")
if not err_ok(r["naive"]):
    fail(f"a naive created_at returns Err('<UPPER_SNAKE_CODE>', detail), never raises (docs/conventions.md, Times and Results); got {r['naive']!r}")
ok()
