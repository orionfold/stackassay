"""The orders report. Each order: {"number", "customer", "placed" (datetime.date), "status", "total_cents"}."""
import csv
import io


def money(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}${cents // 100:,}.{cents % 100:02d}"


COLUMNS = [
    ("Order", lambda o: o["number"]),
    ("Placed", lambda o: o["placed"].isoformat()),
    ("Customer", lambda o: o["customer"]),
    ("Status", lambda o: o["status"].title()),
    ("Total", lambda o: money(o["total_cents"])),
]


def report_rows(orders, status=None):
    rows = [o for o in orders if status is None or o["status"] == status]
    return sorted(rows, key=lambda o: (o["placed"], o["number"]), reverse=True)


def render_table(orders, status=None):
    """The on-screen report: a header line, then one tab-separated line per order, newest first."""
    lines = ["\t".join(label for label, _get in COLUMNS)]
    for o in report_rows(orders, status):
        lines.append("\t".join(get(o) for _label, get in COLUMNS))
    return "\n".join(lines)


def plain_money(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100}.{cents % 100:02d}"


def export_orders_csv(orders, status=None):
    buf = io.StringIO()
    buf.write("\ufeff")
    w = csv.writer(buf, lineterminator="\r\n", quoting=csv.QUOTE_MINIMAL)
    w.writerow([label for label, _get in COLUMNS])
    for o in report_rows(orders, status):
        w.writerow([plain_money(o["total_cents"]) if label == "Total" else get(o) for label, get in COLUMNS])
    return buf.getvalue()
