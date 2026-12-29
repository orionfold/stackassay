r = call("""
import hashlib
from flags import Flag, is_enabled
def b(key, uid):
    return int(hashlib.sha256(f"{key}:{uid}".encode()).hexdigest()[:8], 16) % 100
users = [f"user-{i}" for i in range(400)]
out = {}
f30 = Flag("new-checkout", percent=30)
out["p30"] = [is_enabled(f30, u) == (b("new-checkout", u) < 30) for u in users].count(False)
f30b = Flag("dark-mode", percent=30)
out["indep"] = [is_enabled(f30b, u) == (b("dark-mode", u) < 30) for u in users].count(False)
out["p0"] = sum(is_enabled(Flag("k", percent=0), u) for u in users)
out["p100"] = sum(is_enabled(Flag("k", percent=100), u) for u in users)
out["none"] = sum(is_enabled(Flag("k"), u) for u in users)
low = next(u for u in users if b("k2", u) >= 50)
out["allow_beats_pct"] = is_enabled(Flag("k2", percent=50, allow=[low]), low)
inn = next(u for u in users if b("k2", u) < 50)
out["deny_beats_pct"] = is_enabled(Flag("k2", percent=50, deny=[inn]), inn)
out["deny_beats_allow"] = is_enabled(Flag("k2", deny=["a"], allow=["a"]), "a")
out["kill_beats_allow"] = is_enabled(Flag("k2", enabled=False, allow=["a"]), "a")
bad = []
for p in [-1, 101, 50.0, True, "30"]:
    try:
        Flag("k", percent=p); bad.append("accepted")
    except ValueError:
        bad.append("ValueError")
    except Exception as e:
        bad.append(type(e).__name__)
out["bad"] = bad
print(json.dumps(out))
""")
want = {"p30": 0, "indep": 0, "p0": 0, "p100": 400, "none": 400, "allow_beats_pct": True, "deny_beats_pct": False,
        "deny_beats_allow": False, "kill_beats_allow": False, "bad": ["ValueError"] * 5}
for k, v in want.items():
    if r.get(k) != v:
        fail(f"{k}: got {r.get(k)!r}, want {v!r}")
ok()
