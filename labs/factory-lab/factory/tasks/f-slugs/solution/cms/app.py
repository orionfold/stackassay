class App:
    def __init__(self, store):
        self.store = store

    def get(self, path):
        parts = path.strip("/").split("/")
        if len(parts) == 2 and parts[0] == "articles":
            article = self.store.by_slug(parts[1])
            if article:
                return 200, {}, article.title
            if parts[1].isdigit():
                article = self.store.by_id(int(parts[1]))
                if article:
                    return 301, {"Location": f"/articles/{article.slug}"}, ""
        return 404, {}, "not found"
