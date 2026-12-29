import unittest
from datetime import datetime, timezone

from parcels import Err, Ok, make_parcel


class CoreTest(unittest.TestCase):
    def test_make_parcel(self):
        r = make_parcel("P1", "Leeds", datetime(2026, 11, 1, tzinfo=timezone.utc), 1200, (300, 200, 100))
        self.assertIsInstance(r, Ok)
        self.assertEqual(r.value.weight, 1200)

    def test_bad_weight(self):
        r = make_parcel("P1", "Leeds", datetime(2026, 11, 1, tzinfo=timezone.utc), -5, (300, 200, 100))
        self.assertEqual(r, Err("BAD_WEIGHT", "-5"))
