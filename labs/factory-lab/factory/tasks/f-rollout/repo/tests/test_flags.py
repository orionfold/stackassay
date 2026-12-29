import unittest

from flags import Flag, is_enabled
from flags.experiments import variant


class FlagTest(unittest.TestCase):
    def test_kill_switch(self):
        self.assertFalse(is_enabled(Flag("x", enabled=False), "u1"))

    def test_deny(self):
        self.assertFalse(is_enabled(Flag("x", deny=["u1"]), "u1"))
        self.assertTrue(is_enabled(Flag("x"), "u2"))

    def test_variant_stable(self):
        self.assertEqual(variant("exp", "u1"), variant("exp", "u1"))


if __name__ == "__main__":
    unittest.main()
