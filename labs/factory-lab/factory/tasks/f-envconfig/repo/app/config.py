import configparser
import os


class ConfigError(Exception):
    pass


DEFAULTS = {
    "db": {"host": "localhost", "port": 5432, "pool_size": 5, "password": None},
    "http": {"port": 8080, "debug": False, "secret_key": None},
    "mail": {"sender": "noreply@example.com", "enabled": True},
}


def _convert(value, default, name):
    if isinstance(default, bool):
        v = value.strip().lower()
        if v in ("true", "1"):
            return True
        if v in ("false", "0"):
            return False
        raise ConfigError(f"{name}: not a boolean: {value!r}")
    if isinstance(default, int):
        return int(value)
    return value


def load(ini_path="settings.ini", env=os.environ):
    parser = configparser.ConfigParser()
    parser.read(ini_path)
    out = {}
    for section, settings in DEFAULTS.items():
        out[section] = {}
        for key, default in settings.items():
            if parser.has_option(section, key):
                out[section][key] = _convert(parser.get(section, key), default, f"{section}.{key}")
            else:
                out[section][key] = default
    for section, settings in out.items():
        for key, value in settings.items():
            if value is None:
                raise ConfigError(f"missing required setting {section}.{key}")
    return out
