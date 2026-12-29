import re
import unicodedata
from dataclasses import dataclass


def slugify(title, kind="article", limit=40):
    s = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode("ascii").lower()
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    if len(s) > limit:
        cut = s.rfind("-", 0, limit + 1)
        s = s[:cut] if cut > 0 else s[:limit]
        s = s.strip("-")
    return s or kind


@dataclass
class Article:
    id: int
    title: str
    slug: str


class Store:
    def __init__(self):
        self.articles = {}
        self.slugs = {}
        self.next_id = 1

    def create(self, title):
        base = slugify(title)
        slug, n = base, 2
        while slug in self.slugs:
            slug = f"{base}-{n}"
            n += 1
        article = Article(self.next_id, title, slug)
        self.articles[article.id] = article
        self.slugs[slug] = article
        self.next_id += 1
        return article

    def by_id(self, article_id):
        return self.articles.get(article_id)

    def by_slug(self, slug):
        return self.slugs.get(slug)
