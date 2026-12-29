# House rules

These apply to every public function in `ledger`.

## Money

Amounts are integer cents (`int`) in arguments and return values, never floats or Decimals. A line's amount must be
positive, but a zero amount is fine anywhere else, such as a split or a discounted total. When an amount is split
into shares, the shares differ by at most one cent and the larger shares come first. Percentages may have decimals,
such as 12.5.

## Rounding

When an amount has to be rounded to a whole cent, round half to even (banker's rounding): 12.5 becomes 12 and
13.5 becomes 14.

## Times

Datetimes must be timezone-aware; a naive datetime is an error. When a time is written as text, write it in UTC as
ISO 8601 with seconds and a `Z`, for example `2026-11-19T08:00:00Z`. A period includes its start and excludes its
end.

## Errors

Bad input raises `LedgerError` with the message `<code>: <detail>`, where `<code>` is lower snake_case and names the
problem, for example `invalid_amount: -5`. Never raise `ValueError` or return `None` for bad input.

## Ordering

Anything that returns several invoices returns them oldest first by `issued_at`, then by `id`.
