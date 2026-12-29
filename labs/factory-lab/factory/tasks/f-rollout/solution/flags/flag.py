from flags.bucket import bucket


class Flag:
    def __init__(self, key, enabled=True, percent=None, allow=(), deny=()):
        if percent is not None and (isinstance(percent, bool) or not isinstance(percent, int) or not 0 <= percent <= 100):
            raise ValueError(f"percent must be an int from 0 to 100, got {percent!r}")
        self.key = key
        self.enabled = enabled
        self.percent = percent
        self.allow = set(allow)
        self.deny = set(deny)


def is_enabled(flag, user_id):
    if not flag.enabled:
        return False
    if user_id in flag.deny:
        return False
    if user_id in flag.allow:
        return True
    if flag.percent is None:
        return True
    return bucket(flag.key, user_id) < flag.percent
