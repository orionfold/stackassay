import math


class SlidingLimiter:
    """A per-client sliding-window limit (docs/limits.md)."""

    LIMIT = 1
    WINDOW = 1

    def __init__(self, clock, limit=None, window=None):
        self.clock = clock
        self.limit = limit or self.LIMIT
        self.window = window or self.WINDOW
        self.seen = {}

    def check(self, client):
        now = self.clock()
        times = [t for t in self.seen.get(client, []) if now - t < self.window]
        if len(times) >= self.limit:
            self.seen[client] = times
            retry = math.ceil(times[0] + self.window - now)
            return False, {"X-RateLimit-Limit": str(self.limit), "X-RateLimit-Remaining": "0", "Retry-After": str(retry)}
        times.append(now)
        self.seen[client] = times
        return True, {"X-RateLimit-Limit": str(self.limit), "X-RateLimit-Remaining": str(self.limit - len(times))}


class LoginLimiter(SlidingLimiter):
    LIMIT = 3
    WINDOW = 60


class SearchLimiter(SlidingLimiter):
    LIMIT = 5
    WINDOW = 10
