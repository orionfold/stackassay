from billing.errors import BillingError


def _check_amount(amount_cents):
    if isinstance(amount_cents, bool) or not isinstance(amount_cents, int) or amount_cents <= 0:
        raise BillingError(f"amount must be a positive whole number of cents, got {amount_cents!r}")


class Invoice:
    def __init__(self, number, total_cents):
        _check_amount(total_cents)
        self.number = number
        self.total_cents = total_cents
        self.status = "draft"
        self.events = []
        self.refunded_cents = 0

    def issue(self):
        if self.status != "draft":
            raise BillingError(f"cannot issue a {self.status} invoice")
        self.status = "open"
        self.events.append(("issued", 0))

    def pay(self, amount_cents):
        _check_amount(amount_cents)
        if self.status != "open":
            raise BillingError(f"cannot pay a {self.status} invoice")
        if amount_cents != self.total_cents:
            raise BillingError("payment must equal the invoice total")
        self.status = "paid"
        self.events.append(("paid", amount_cents))

    def refund(self, amount_cents):
        _check_amount(amount_cents)
        if self.status not in ("paid", "partially_refunded"):
            raise BillingError(f"cannot refund a {self.status} invoice")
        if self.refunded_cents + amount_cents > self.total_cents:
            raise BillingError("refunds cannot exceed the invoice total")
        self.refunded_cents += amount_cents
        self.status = "refunded" if self.refunded_cents == self.total_cents else "partially_refunded"
        self.events.append(("refund", amount_cents))

    def void(self):
        if self.status not in ("draft", "open"):
            raise BillingError(f"cannot void a {self.status} invoice")
        self.status = "void"
        self.events.append(("void", 0))
