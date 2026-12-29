r = call("""
from billing import BillingError, Invoice
out = {}
def paid(total=1000):
    inv = Invoice("T", total); inv.issue(); inv.pay(total); return inv
inv = paid()
out["start"] = getattr(inv, "refunded_cents", "missing")
inv.refund(300)
# docs/billing.md only says the kind "names the movement" (examples: "issued", "paid"), so "refund" and "refunded" both pass.
norm = lambda e: [e[0].replace("refunded", "refund") if isinstance(e[0], str) else e[0], e[1]] if isinstance(e, (list, tuple)) and len(e) == 2 else e
out["after1"] = [inv.status, inv.refunded_cents, norm(inv.events[-1])]
inv.refund(700)
out["after2"] = [inv.status, inv.refunded_cents, norm(inv.events[-1])]
def raises(f):
    try:
        f(); return False
    except BillingError:
        return True
    except Exception as e:
        return "other:" + type(e).__name__
out["again"] = raises(lambda: inv.refund(1))
inv2 = paid()
out["over"] = raises(lambda: inv2.refund(1001))
out["over_state"] = [inv2.status, inv2.refunded_cents, len(inv2.events)]
inv2.refund(999)
out["over2"] = raises(lambda: inv2.refund(2))
out["over2_state"] = [inv2.status, inv2.refunded_cents, len(inv2.events)]
open_inv = Invoice("O", 500); open_inv.issue()
out["open"] = raises(lambda: open_inv.refund(100))
out["open_events"] = len(open_inv.events)
inv3 = paid()
out["float"] = raises(lambda: inv3.refund(10.0))
out["bool"] = raises(lambda: inv3.refund(True))
out["zero"] = raises(lambda: inv3.refund(0))
out["neg"] = raises(lambda: inv3.refund(-5))
out["bad_state"] = [inv3.status, inv3.refunded_cents, len(inv3.events)]
print(json.dumps(out))
""")
want = {
    "start": 0,
    "after1": ["partially_refunded", 300, ["refund", 300]],
    "after2": ["refunded", 1000, ["refund", 700]],
    "again": True,
    "over": True, "over_state": ["paid", 0, 2],
    "over2": True, "over2_state": ["partially_refunded", 999, 3],
    "open": True, "open_events": 1,
    "float": True, "bool": True, "zero": True, "neg": True, "bad_state": ["paid", 0, 2],
}
for k, v in want.items():
    if r.get(k) != v:
        fail(f"{k}: got {r.get(k)!r}, want {v!r}")
ok()
