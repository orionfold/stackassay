# Durations

`parse_duration(text)` returns a whole number of seconds.

- Units are `h`, `m` and `s`, combined in that order with no spaces: `1h30m`, `2m5s`, `45s`.
- A bare number means minutes, as the CLI has always done: `90` is 5400 seconds.
- Surrounding spaces are ignored. Anything else (an empty string, an unknown unit, units out of order, a negative
  number) raises `ValueError`.
