import hashlib


def bucket(key, user_id):
    """A stable number from 0 to 99 for this key and user (docs/flags.md, Bucketing)."""
    digest = hashlib.sha256(f"{key}:{user_id}".encode()).hexdigest()
    return int(digest[:8], 16) % 100
