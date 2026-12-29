class App:
    def __init__(self, store):
        self.store = store

    def get(self, path):
        parts = path.strip("/").split("/")
        if len(parts) == 2 and parts[0] == "articles" and parts[1].isdigit():
            article = self.store.by_id(int(parts[1]))
            if article:
                return 200, {}, article.title
        return 404, {}, "not found"
