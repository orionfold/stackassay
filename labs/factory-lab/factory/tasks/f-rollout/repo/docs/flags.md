# Feature flags

`is_enabled(flag, user_id)` decides whether a user sees a feature.

## Precedence

Rules are checked in this order, and the first that applies wins:

1. **Kill switch.** `enabled=False` turns the flag off for everyone, including allowed users.
2. **Deny list.** Users in `deny` never see the feature.
3. **Allow list.** Users in `allow` always see it.
4. **Targeting.** Any other targeting rule on the flag (for example a gradual rollout). With no targeting rule the
   flag is on for everyone.

## Bucketing

Anything that splits users by share uses `flags.bucket.bucket(key, user_id)`, which returns a stable number from 0
to 99 per key and user. A user is in a share of `p` percent when `bucket(key, user_id) < p`. Never use `random` or
`hash()` for this: they are not stable across processes.

## Validation

Flag settings are checked when the `Flag` is created, and bad settings raise `ValueError`. Percentages are whole
numbers (`int`, not `bool`) from 0 to 100.
