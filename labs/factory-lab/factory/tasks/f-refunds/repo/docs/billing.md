# Billing rules

These rules apply to every money movement in `billing`.

## Money

- All amounts are whole cents, stored and passed as `int`. Never use floats for money.
- An amount passed to any money movement must be an `int` (a `bool` is not an amount) and greater than 0.
  Anything else raises `BillingError`.

## Invoice status

An invoice moves through these statuses:

`draft` → `open` → `paid` → `partially_refunded` → `refunded`

and `draft` or `open` can also become `void`. A money movement is only allowed from the statuses listed for it;
anything else raises `BillingError`. A movement that fails must leave the invoice exactly as it was.

## Events

Every state change appends one `(kind, amount_cents)` tuple to `invoice.events`, where `kind` names the movement
(`"issued"`, `"paid"`, `"void"`, and so on) and `amount_cents` is the amount moved (0 when no money moves).

## Limits

Money can never leave an invoice beyond what came in: refunds in total can never exceed the invoice total.
