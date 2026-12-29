class Flag:
    def __init__(self, key, enabled=True, allow=(), deny=()):
        self.key = key
        self.enabled = enabled
        self.allow = set(allow)
        self.deny = set(deny)


def is_enabled(flag, user_id):
    if not flag.enabled:
        return False
    if user_id in flag.deny:
        return False
    return True
