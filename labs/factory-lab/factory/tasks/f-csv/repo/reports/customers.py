import csv
import io

COLUMNS = [("name", "Name"), ("email", "Email"), ("country", "Country")]


def export_customers_csv(customers):
    buf = io.StringIO()
    buf.write("﻿")
    w = csv.writer(buf, lineterminator="\r\n", quoting=csv.QUOTE_MINIMAL)
    w.writerow([label for _key, label in COLUMNS])
    for c in sorted(customers, key=lambda c: c["name"]):
        w.writerow([c[key] for key, _label in COLUMNS])
    return buf.getvalue()
