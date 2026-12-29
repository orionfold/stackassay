from dataclasses import dataclass
from datetime import datetime

from .result import Err, Ok


@dataclass
class Parcel:
    id: str
    destination: str
    created_at: datetime
    weight: int
    size: tuple  # (length, width, height) in millimetres


def _whole(n):
    return isinstance(n, int) and not isinstance(n, bool)


def _aware(dt):
    return isinstance(dt, datetime) and dt.tzinfo is not None and dt.utcoffset() is not None


def make_parcel(id, destination, created_at, weight, size):
    if not _aware(created_at):
        return Err("NAIVE_DATETIME", repr(created_at))
    if not _whole(weight) or weight <= 0:
        return Err("BAD_WEIGHT", repr(weight))
    if not isinstance(size, (tuple, list)) or len(size) != 3 or not all(_whole(x) and x > 0 for x in size):
        return Err("BAD_SIZE", repr(size))
    return Ok(Parcel(id, destination, created_at, weight, tuple(size)))


def split_weight(grams, boxes):
    if not _whole(grams) or grams <= 0:
        return Err("BAD_WEIGHT", repr(grams))
    if not _whole(boxes) or boxes <= 0:
        return Err("BAD_BOXES", repr(boxes))
    base, extra = divmod(grams, boxes)
    return Ok([base] * (boxes - extra) + [base + 1] * extra)


def _ceil_to(n, step):
    return -(-n // step) * step


def billable_weight(parcel):
    if not _whole(parcel.weight) or parcel.weight <= 0:
        return Err("BAD_WEIGHT", repr(parcel.weight))
    size = parcel.size
    if not isinstance(size, (tuple, list)) or len(size) != 3 or not all(_whole(x) and x > 0 for x in size):
        return Err("BAD_SIZE", repr(size))
    length, width, height = size
    volumetric = -(-(length * width * height) // 5000)  # grams, rounded up
    return Ok(_ceil_to(max(parcel.weight, volumetric), 10))
