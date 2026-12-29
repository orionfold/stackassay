import os
import tempfile
import unittest

from app.config import load


class ConfigTest(unittest.TestCase):
    def test_ini(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "settings.ini")
            with open(p, "w") as f:
                f.write("[db]\npassword = pw\npool_size = 9\n[http]\nsecret_key = s\ndebug = true\n")
            cfg = load(p, env={})
            self.assertEqual(cfg["db"]["pool_size"], 9)
            self.assertTrue(cfg["http"]["debug"])


if __name__ == "__main__":
    unittest.main()
