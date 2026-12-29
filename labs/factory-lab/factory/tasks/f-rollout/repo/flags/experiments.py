from flags.bucket import bucket


def variant(experiment_key, user_id, treatment_percent=50):
    """Assign a user to "treatment" or "control" (docs/flags.md, Bucketing)."""
    return "treatment" if bucket(experiment_key, user_id) < treatment_percent else "control"
