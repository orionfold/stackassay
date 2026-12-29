# Configuration

Settings live in sections (`[db]`, `[http]`, …). `app/config.py` lists every setting and its default in `DEFAULTS`.

## Sources

A setting can come from three places. The first that has it wins:

1. The environment: `APP_<SECTION>_<KEY>`, all upper case. `[db] pool_size` is `APP_DB_POOL_SIZE`.
2. The ini file (`settings.ini`).
3. The default in `DEFAULTS`.

## Types

A value from the environment or the ini file is a string, and is converted to the type of its default:

- `int`: with `int()`.
- `bool`: `true`, `yes`, `on`, `1` mean true and `false`, `no`, `off`, `0` mean false, in any case. Anything else is
  an error.
- `str`: as is.

A value that cannot be converted raises `ConfigError`, and the message names the setting as `section.key`.

## Required settings

A setting whose default is `None` is required. After reading all sources, if any required settings are missing,
raise a single `ConfigError` that lists every missing one as `section.key`, sorted, separated by `, `, so ops can
fix them all at once.
