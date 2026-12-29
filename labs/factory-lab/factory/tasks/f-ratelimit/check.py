r = call("""
from api import App, Request
class Clock:
    def __init__(self): self.t = 5000.0
    def __call__(self): return self.t
c = Clock(); app = App(c)
out = {}
def s(key=None, q="cache"):
    h = {"X-Api-Key": key} if key else {}
    resp = app.handle(Request("/search", headers=h, query={"q": q}))
    return [resp.status, resp.body if resp.status == 429 else "", resp.headers.get("X-RateLimit-Limit"), resp.headers.get("X-RateLimit-Remaining"), resp.headers.get("Retry-After")]
seq = []
for i in range(5):
    seq.append(s("k1")); c.t += 1.0
out["first5"] = seq                 # t = 5000..5004
out["sixth"] = s("k1")              # t = 5005: oldest at 5000 leaves at 5010 -> 5 s
c.t = 5009.5
out["blocked_again"] = s("k1")      # rejected does not count; ceil(0.5) = 1
out["other_client"] = s("k2")
out["anon1"] = s(None)
c.t = 5010.0
out["at_edge"] = s("k1")            # request at 5000 is exactly 10 s old: no longer counts
c.t = 5010.0
out["after_edge"] = s("k1")         # 5001..5004 + 5010 = 5 in window -> rejected, retry ceil(5011-5010)=1
h = app.handle(Request("/health"))
out["health"] = [h.status, "X-RateLimit-Limit" in h.headers, "X-RateLimit-Remaining" in h.headers]
lo = app.handle(Request("/login", headers={"X-Api-Key": "k1"}))
out["login"] = [lo.status, lo.headers.get("X-RateLimit-Limit"), lo.headers.get("X-RateLimit-Remaining")]
found = app.handle(Request("/search", headers={"X-Api-Key": "k9"}, query={"q": "search"}))
out["body"] = found.body
print(json.dumps(out))
""")
want = {
    "first5": [[200, "", "5", str(4 - i), None] for i in range(5)],
    "sixth": [429, "rate limited", "5", "0", "5"],
    "blocked_again": [429, "rate limited", "5", "0", "1"],
    "other_client": [200, "", "5", "4", None],
    "anon1": [200, "", "5", "4", None],
    "at_edge": [200, "", "5", "0", None],
    "after_edge": [429, "rate limited", "5", "0", "1"],
    "health": [200, False, False],
    "login": [200, "3", "2"],
    "body": "Search tips",
}
for k, v in want.items():
    if r.get(k) != v:
        fail(f"{k}: got {r.get(k)!r}, want {v!r}")
ok()
