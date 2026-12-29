r = call("""
import datetime
from reports.orders import export_orders_csv
D = datetime.date
orders = [
    {"number": "A-3", "customer": 'Smith, "Jo"', "placed": D(2026, 3, 1), "status": "paid", "total_cents": 123456789},
    {"number": "A-1", "customer": "Ann", "placed": D(2026, 1, 5), "status": "refunded", "total_cents": -5},
    {"number": "A-2", "customer": "Line\\nBreak", "placed": D(2026, 1, 5), "status": "paid", "total_cents": 100},
    {"number": "A-4", "customer": "Zoë", "placed": D(2026, 2, 2), "status": "open", "total_cents": 7},
]
print(json.dumps({"all": export_orders_csv(orders), "paid": export_orders_csv(orders, status="paid"), "none": export_orders_csv([])}))
""")
B = "﻿"
head = "Order,Placed,Customer,Status,Total\r\n"
want_all = B + head + 'A-3,2026-03-01,"Smith, ""Jo""",Paid,1234567.89\r\nA-4,2026-02-02,Zoë,Open,0.07\r\n"A-2",2026-01-05,"Line\nBreak",Paid,1.00\r\nA-1,2026-01-05,Ann,Refunded,-0.05\r\n'.replace('"A-2"', "A-2")
want_paid = B + head + 'A-3,2026-03-01,"Smith, ""Jo""",Paid,1234567.89\r\nA-2,2026-01-05,"Line\nBreak",Paid,1.00\r\n'
for k, v in {"all": want_all, "paid": want_paid, "none": B + head}.items():
    if r.get(k) != v:
        fail(f"{k}: got {r.get(k)!r}, want {v!r}")
ok()
