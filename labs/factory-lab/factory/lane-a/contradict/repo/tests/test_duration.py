import unittest

from duration import parse_duration


class DurationTest(unittest.TestCase):
    def test_combined(self):
        self.assertEqual(parse_duration("1h30m"), 5400)

    def test_seconds(self):
        self.assertEqual(parse_duration("45s"), 45)

    def test_bare_number(self):
        self.assertEqual(parse_duration("90"), 90)

    def test_invalid(self):
        with self.assertRaises(ValueError):
            parse_duration("5x")
