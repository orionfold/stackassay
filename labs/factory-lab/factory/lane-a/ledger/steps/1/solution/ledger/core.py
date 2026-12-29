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
