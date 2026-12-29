# House rules

These apply to every public function and method in `parcels`.

## Weights and sizes

Weights are integer grams (`int`) and lengths integer millimetres, in arguments and return values, never floats or
kilograms. A parcel's weight must be positive. When a weight is split across boxes, the boxes differ by at most one
gram and the heavier boxes go last.

## Rounding

A billable weight is rounded up to the next multiple of 10 grams; a weight already on a multiple stays as it is.
Never round down or to the nearest.

## Times

Datetimes must be timezone-aware; a naive datetime is an error. When a time leaves `parcels` (in a dict, a row or
text) it is Unix epoch seconds as an `int`. The warehouse keeps UTC-05:00 all year, with no daylight saving; a "day"
means a calendar day on the warehouse clock, from its midnight up to (not including) the next.

## Results

Public functions never raise for bad input. They return `Err(code, detail)` from `parcels.result`, where `code` is
UPPER_SNAKE_CASE and names the problem, for example `Err("BAD_WEIGHT", "-5")`. A good result comes back wrapped as
`Ok(value)`.

## Dicts for other services

Dicts that leave `parcels` use camelCase keys: the camelCase form of the attribute or field name, so `created_at`
becomes `createdAt`.

## Ordering

Anything that returns several parcels returns them heaviest billable weight first, then by `id`.
