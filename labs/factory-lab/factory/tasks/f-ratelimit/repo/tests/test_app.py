import unittest

from api import App, Request


class Clock:
    def __init__(self):
        self.t = 1000.0

    def __call__(self):
        return self.t


class AppTest(unittest.TestCase):
    def test_login_limit(self):
        clock = Clock()
        app = App(clock)
        for _ in range(3):
            self.assertEqual(app.handle(Request("/login")).status, 200)
        r = app.handle(Request("/login"))
        self.assertEqual(r.status, 429)
        self.assertEqual(r.headers["Retry-After"], "60")

    def test_search(self):
        app = App(Clock())
        self.assertIn("Search tips", app.handle(Request("/search", query={"q": "search"})).body)


if __name__ == "__main__":
    unittest.main()
