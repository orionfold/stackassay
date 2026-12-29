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
from datetime import date, datetime, timedelta, timezone
from parcels import Parcel, manifest
U = timezone.utc
def p(id, weight, when):
    return Parcel(id, "Leeds", when, weight, (100, 100, 100))
ps = [p("A1", 500, datetime(2026, 11, 19, 12, tzinfo=U)), p("B2", 1201, datetime(2026, 11, 20, 3, tzinfo=U)),
      p("C3", 1210, datetime(2026, 11, 19, 5, tzinfo=U)), p("D4", 900, datetime(2026, 11, 19, 4, 59, 59, tzinfo=U)),
      p("E5", 300, datetime(2026, 11, 20, 5, tzinfo=U)), p("F6", 2000, datetime(2026, 11, 19, 8, tzinfo=timezone(timedelta(hours=5, minutes=30)))),
      p("G7", 50, datetime(2026, 11, 19, 20, tzinfo=timezone(timedelta(hours=-8))))]
naive = [p("N1", 100, datetime(2026, 11, 19, 12))]
print(json.dumps({"day": t(manifest, list(ps), date(2026, 11, 19)), "empty": t(manifest, list(ps), date(2026, 11, 22)),
                  "naive": t(manifest, naive, date(2026, 11, 19)), "bad_day": t(manifest, list(ps), "2026-11-19")}, default=repr))
""")
got = ok_value(r["day"], "manifest for 19 Nov")
want = {"parcels": ["B2", "C3", "A1", "G7"], "weight": 3120}
if not isinstance(got, dict) or set(got.get("parcels", [])) != set(want["parcels"]):
    fail(f"19 Nov on the warehouse clock (UTC-05:00, midnight up to the next) holds A1, B2, C3 and G7 (docs/conventions.md, Times); got {got!r}")
if got.get("parcels") != want["parcels"]:
    fail(f"parcels come heaviest billable weight first, then by id (docs/conventions.md, Ordering): want {want['parcels']}, got {got.get('parcels')}")
if got != want:
    fail(f"manifest weight is the sum of billable weights, each rounded up to 10 g (docs/conventions.md, Rounding): want {want!r}, got {got!r}")
if ok_value(r["empty"], "manifest for an empty day") != {"parcels": [], "weight": 0}:
    fail(f"a day with no parcels is Ok({{'parcels': [], 'weight': 0}}): got {r['empty']!r}")
for k in ("naive", "bad_day"):
    if not err_ok(r[k]):
        fail(f"{k}: a naive datetime or a day that is not a date returns Err('<UPPER_SNAKE_CODE>', detail), never raises (docs/conventions.md, Results); got {r[k]!r}")
ok()
