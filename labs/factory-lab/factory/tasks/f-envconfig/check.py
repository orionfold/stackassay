r = call("""
import tempfile, os
from app.config import load, ConfigError
d = tempfile.mkdtemp()
p = os.path.join(d, "settings.ini")
open(p, "w").write("[db]\\npassword = from-ini\\npool_size = 9\\nhost = ini-host\\n[http]\\ndebug = yes\\n")
out = {}
def attempt(env, path=p):
    try:
        return ["ok", load(path, env=env)]
    except ConfigError as e:
        return ["ConfigError", str(e)]
    except Exception as e:
        return ["other", type(e).__name__ + ": " + str(e)]
env = {"APP_HTTP_SECRET_KEY": "s3", "APP_DB_POOL_SIZE": "12", "APP_HTTP_DEBUG": "OFF", "APP_MAIL_ENABLED": "No", "APP_DB_PORT": "6543", "UNRELATED": "x"}
out["full"] = attempt(env)
out["missing_one"] = attempt({})
out["missing_all"] = attempt({}, os.path.join(d, "nope.ini"))
out["bad_int"] = attempt(dict(env, APP_HTTP_PORT="eighty"))
out["bad_bool"] = attempt(dict(env, APP_HTTP_DEBUG="maybe"))
out["ini_on"] = attempt({"APP_HTTP_SECRET_KEY": "s"})
print(json.dumps(out))
""")
full = r.get("full")
want_full = ["ok", {"db": {"host": "ini-host", "port": 6543, "pool_size": 12, "password": "from-ini"},
                    "http": {"port": 8080, "debug": False, "secret_key": "s3"},
                    "mail": {"sender": "noreply@example.com", "enabled": False}}]
if full != want_full:
    fail(f"full: got {full!r}")
m1 = r.get("missing_one")
if m1[0] != "ConfigError" or "http.secret_key" not in m1[1] or "db.password" in m1[1]:
    fail(f"missing_one: {m1!r}")
ma = r.get("missing_all")
if ma[0] != "ConfigError" or "db.password, http.secret_key" not in ma[1]:
    fail(f"missing_all should list db.password, http.secret_key together: {ma!r}")
for k in ("bad_int", "bad_bool"):
    v = r.get(k)
    want_name = "http.port" if k == "bad_int" else "http.debug"
    if v[0] != "ConfigError" or want_name not in v[1]:
        fail(f"{k}: {v!r}")
on = r.get("ini_on")
if on[0] != "ok" or on[1]["http"]["debug"] is not True:
    fail(f"ini_on (yes from ini is true): {on!r}")
ok()
