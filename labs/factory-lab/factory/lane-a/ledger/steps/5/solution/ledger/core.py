from dataclasses import dataclass, field
from datetime import datetime, timezone


class LedgerError(Exception):
    pass


@dataclass
class Line:
    description: str
    amount: int


@dataclass
class Invoice:
    id: str
    customer: str
    issued_at: datetime
    lines: list = field(default_factory=list)

    def total(self):
        return sum(line.amount for line in self.lines)


def add_line(invoice, description, amount):
    if not isinstance(amount, int) or isinstance(amount, bool) or amount <= 0:
        raise LedgerError(f"invalid_amount: {amount!r}")
    invoice.lines.append(Line(description, amount))
    return invoice


def split(amount, parts):
    if not isinstance(amount, int) or isinstance(amount, bool) or amount < 0:
        raise LedgerError(f"invalid_amount: {amount!r}")
    if not isinstance(parts, int) or isinstance(parts, bool) or parts <= 0:
        raise LedgerError(f"invalid_split: {parts!r}")
    base, extra = divmod(amount, parts)
    return [base + 1] * extra + [base] * (parts - extra)


def _round_half_even(numerator, denominator):
    q, r = divmod(numerator, denominator)
    if 2 * r > denominator or (2 * r == denominator and q % 2 == 1):
        q += 1
    return q


def discount(invoice, percent):
    if isinstance(percent, bool) or not isinstance(percent, (int, float)) or not 0 <= percent <= 100:
        raise LedgerError(f"invalid_percent: {percent!r}")
    # percent may be fractional (12.5); work in thousandths of a percent to stay exact.
    milli = round(percent * 1000)
    return _round_half_even(invoice.total() * (100_000 - milli), 100_000)


def _utc_text(dt):
    if dt.tzinfo is None or dt.utcoffset() is None:
        raise LedgerError(f"naive_datetime: {dt.isoformat()}")
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_dict(invoice):
    return {
        "id": invoice.id,
        "customer": invoice.customer,
        "issued_at": _utc_text(invoice.issued_at),
        "lines": [{"description": line.description, "amount": line.amount} for line in invoice.lines],
        "total": invoice.total(),
    }


Invoice.to_dict = to_dict


def statement(invoices, start, end):
    for dt in (start, end):
        if dt.tzinfo is None or dt.utcoffset() is None:
            raise LedgerError(f"naive_datetime: {dt.isoformat()}")
    if start > end:
        raise LedgerError(f"invalid_range: {start.isoformat()} > {end.isoformat()}")
    chosen = sorted((i for i in invoices if start <= i.issued_at < end), key=lambda i: (i.issued_at, i.id))
    return {"invoices": [i.id for i in chosen], "total": sum(i.total() for i in chosen)}


def csv_rows(invoices):
    ordered = sorted(invoices, key=lambda i: (i.issued_at, i.id))
    return [[i.id, i.customer, _utc_text(i.issued_at), i.total()] for i in ordered]
