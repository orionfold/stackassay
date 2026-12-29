# Rate limits

All rate limits in the API behave the same way. The login limit (`api/limits.py`) is the reference.

- **Client.** A client is identified by its `X-Api-Key` header. Requests without one share the client `anonymous`.
- **Window.** Sliding window over the client's allowed requests: a request is allowed if fewer than `limit` of that
  client's allowed requests happened in the last `window` seconds. A request exactly `window` seconds old no longer
  counts. Rejected requests are not counted.
- **Headers.** Every response from a limited route carries `X-RateLimit-Limit` (the limit) and
  `X-RateLimit-Remaining` (how many more requests the client could make right now, never below 0). Routes without a
  limit carry neither header.
- **Rejection.** Status 429, body `rate limited`, and a `Retry-After` header: the whole number of seconds until the
  oldest counted request leaves the window, rounded up.
- **Time.** Limits read time from the app's injected `clock` (seconds, float), never from the system clock, so
  tests can control it.

| Route | Limit |
| --- | --- |
| `/login` | 3 per 60 seconds |
