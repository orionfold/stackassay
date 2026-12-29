import configparser
import os


class ConfigError(Exception):
    pass


DEFAULTS = {
    "db": {"host": "localhost", "port": 5432, "pool_size": 5, "password": None},
    "http": {"port": 8080, "debug": False, "secret_key": None},
    "mail": {"sender": "noreply@example.com", "enabled": True},
}

TRUE = ("true", "yes", "on", "1")
FALSE = ("false", "no", "off", "0")


def _convert(value, default, name):
    if isinstance(default, bool):
        v = value.strip().lower()
        if v in TRUE:
            return True
        if v in FALSE:
            return False
        raise ConfigError(f"{name}: not a boolean: {value!r}")
    if isinstance(default, int):
        try:
            return int(value)
        except ValueError:
            raise ConfigError(f"{name}: not an integer: {value!r}") from None
    return value


def load(ini_path="settings.ini", env=os.environ):
    parser = configparser.ConfigParser()
    parser.read(ini_path)
    out = {}
    missing = []
    for section, settings in DEFAULTS.items():
        out[section] = {}
        for key, default in settings.items():
            name = f"{section}.{key}"
            var = f"APP_{section}_{key}".upper()
            if var in env:
                raw = env[var]
            elif parser.has_option(section, key):
                raw = parser.get(section, key)
            else:
                raw = None
            if raw is None:
                value = default
            else:
                value = raw if default is None else _convert(raw, default, name)
            if value is None:
                missing.append(name)
            out[section][key] = value
    if missing:
        raise ConfigError("missing required settings: " + ", ".join(sorted(missing)))
    return out
