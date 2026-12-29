import unittest

from billing import BillingError, Invoice


class InvoiceTest(unittest.TestCase):
    def test_pay_flow(self):
        inv = Invoice("A-1", 1000)
        inv.issue()
        inv.pay(1000)
        self.assertEqual(inv.status, "paid")
        self.assertEqual(inv.events, [("issued", 0), ("paid", 1000)])

    def test_rejects_float_amounts(self):
        with self.assertRaises(BillingError):
            Invoice("A-2", 10.5)


if __name__ == "__main__":
    unittest.main()
