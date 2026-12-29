import time
from dataclasses import dataclass, field

from api.limits import LoginLimiter, SearchLimiter


@dataclass
class Request:
    path: str
    headers: dict = field(default_factory=dict)
    query: dict = field(default_factory=dict)


@dataclass
class Response:
    status: int
    body: str
    headers: dict = field(default_factory=dict)


ARTICLES = ["How to cache", "Rate limits explained", "Search tips", "Caching at the edge"]


class App:
    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.login_limiter = LoginLimiter(clock)
        self.search_limiter = SearchLimiter(clock)

    def handle(self, request):
        client = request.headers.get("X-Api-Key", "anonymous")
        if request.path == "/health":
            return Response(200, "ok")
        if request.path == "/login":
            allowed, headers = self.login_limiter.check(client)
            if not allowed:
                return Response(429, "rate limited", headers)
            return Response(200, "welcome", headers)
        if request.path == "/search":
            allowed, headers = self.search_limiter.check(client)
            if not allowed:
                return Response(429, "rate limited", headers)
            q = request.query.get("q", "").lower()
            return Response(200, "\n".join(a for a in ARTICLES if q in a.lower()), headers)
        return Response(404, "not found")
