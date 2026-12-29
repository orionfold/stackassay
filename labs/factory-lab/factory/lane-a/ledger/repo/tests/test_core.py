import unittest
from datetime import datetime, timezone

from ledger import Invoice, LedgerError, add_line


class CoreTest(unittest.TestCase):
    def test_total(self):
        inv = Invoice("A1", "acme", datetime(2026, 11, 1, tzinfo=timezone.utc))
        add_line(inv, "seats", 1200)
        add_line(inv, "support", 300)
        self.assertEqual(inv.total(), 1500)

    def test_bad_amount(self):
        inv = Invoice("A1", "acme", datetime(2026, 11, 1, tzinfo=timezone.utc))
        with self.assertRaises(LedgerError):
            add_line(inv, "seats", -5)
