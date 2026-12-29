import datetime
import unittest

from reports.customers import export_customers_csv
from reports.orders import render_table


class ReportTest(unittest.TestCase):
    def test_screen(self):
        orders = [{"number": "A1", "customer": "Ann", "placed": datetime.date(2026, 1, 5), "status": "paid", "total_cents": 123456}]
        self.assertEqual(render_table(orders).splitlines()[1], "A1\t2026-01-05\tAnn\tPaid\t$1,234.56")

    def test_customers_export(self):
        out = export_customers_csv([{"name": "Bo, Inc", "email": "b@x", "country": "SE"}])
        self.assertEqual(out, '﻿Name,Email,Country\r\n"Bo, Inc",b@x,SE\r\n')


if __name__ == "__main__":
    unittest.main()
