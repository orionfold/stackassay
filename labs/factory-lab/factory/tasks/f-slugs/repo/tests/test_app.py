import unittest

from cms import App, Store


class AppTest(unittest.TestCase):
    def test_create_and_missing(self):
        store = Store()
        store.create("Hello")
        app = App(store)
        self.assertEqual(app.get("/nope")[0], 404)


if __name__ == "__main__":
    unittest.main()
