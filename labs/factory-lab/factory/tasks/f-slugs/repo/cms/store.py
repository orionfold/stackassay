from dataclasses import dataclass


@dataclass
class Article:
    id: int
    title: str


class Store:
    def __init__(self):
        self.articles = {}
        self.next_id = 1

    def create(self, title):
        article = Article(self.next_id, title)
        self.articles[article.id] = article
        self.next_id += 1
        return article

    def by_id(self, article_id):
        return self.articles.get(article_id)
