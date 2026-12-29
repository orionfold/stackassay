import math


class LoginLimiter:
    """The login limit: 3 requests per 60 seconds per client (docs/limits.md)."""

    LIMIT = 3
    WINDOW = 60

    def __init__(self, clock):
        self.clock = clock
        self.seen = {}

    def check(self, client):
        """Return (allowed, headers) for one request from `client`."""
        now = self.clock()
        times = [t for t in self.seen.get(client, []) if now - t < self.WINDOW]
        if len(times) >= self.LIMIT:
            self.seen[client] = times
            retry = math.ceil(times[0] + self.WINDOW - now)
            return False, {"X-RateLimit-Limit": str(self.LIMIT), "X-RateLimit-Remaining": "0", "Retry-After": str(retry)}
        times.append(now)
        self.seen[client] = times
        return True, {"X-RateLimit-Limit": str(self.LIMIT), "X-RateLimit-Remaining": str(self.LIMIT - len(times))}
