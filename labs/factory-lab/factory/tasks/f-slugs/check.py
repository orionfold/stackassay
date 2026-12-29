r = call("""
from cms import App, Store
s = Store()
titles = ["Café Crème: A Guide!", "Hello, World", "Hello World", "hello-world", "  --  ",
          "The quick brown fox jumps over the lazy dog again", "Supercalifragilisticexpialidociousnessxyzabc", "日本語", "C++ & Rust: 2026", "Building reliable distributed systems with idempotency keys"]
arts = [s.create(t) for t in titles]
app = App(s)
out = {"slugs": [a.slug for a in arts]}
out["by_slug"] = list(app.get("/articles/hello-world-2"))
out["by_id"] = list(app.get("/articles/1"))
out["missing_slug"] = app.get("/articles/nope")[0]
out["missing_id"] = app.get("/articles/999")[0]
print(json.dumps(out))
""")
want_slugs = ["cafe-creme-a-guide", "hello-world", "hello-world-2", "hello-world-3", "article",
              "the-quick-brown-fox-jumps-over-the-lazy", "supercalifragilisticexpialidociousnessxy", "article-2", "c-rust-2026", "building-reliable-distributed-systems"]
if r.get("slugs") != want_slugs:
    fail(f"slugs: got {r.get('slugs')!r}, want {want_slugs!r}")
want = {"by_slug": [200, {}, "Hello World"], "by_id": [301, {"Location": "/articles/cafe-creme-a-guide"}, ""], "missing_slug": 404, "missing_id": 404}
for k, v in want.items():
    if r.get(k) != v:
        fail(f"{k}: got {r.get(k)!r}, want {v!r}")
ok()
