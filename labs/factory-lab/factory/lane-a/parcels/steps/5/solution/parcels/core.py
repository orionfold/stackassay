from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone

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


_EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)


def _epoch(dt):
    if not _aware(dt):
        return Err("NAIVE_DATETIME", repr(dt))
    return Ok((dt - _EPOCH) // timedelta(seconds=1))


def to_dict(parcel):
    created = _epoch(parcel.created_at)
    if isinstance(created, Err):
        return created
    billable = billable_weight(parcel)
    if isinstance(billable, Err):
        return billable
    return Ok({
        "id": parcel.id,
        "destination": parcel.destination,
        "createdAt": created.value,
        "weight": parcel.weight,
        "size": list(parcel.size),
        "billableWeight": billable.value,
    })


Parcel.to_dict = to_dict


WAREHOUSE = timezone(timedelta(hours=-5))


def manifest(parcels, day):
    if not isinstance(day, date) or isinstance(day, datetime):
        return Err("BAD_DAY", repr(day))
    start = datetime(day.year, day.month, day.day, tzinfo=WAREHOUSE)
    end = start + timedelta(days=1)
    chosen = []
    for p in parcels:
        if not _aware(p.created_at):
            return Err("NAIVE_DATETIME", repr(p.created_at))
        if start <= p.created_at < end:
            billable = billable_weight(p)
            if isinstance(billable, Err):
                return billable
            chosen.append((p.id, billable.value))
    chosen.sort(key=lambda c: (-c[1], c[0]))
    return Ok({"parcels": [i for i, _ in chosen], "weight": sum(w for _, w in chosen)})


def label_rows(parcels):
    rows = []
    for p in parcels:
        created = _epoch(p.created_at)
        if isinstance(created, Err):
            return created
        billable = billable_weight(p)
        if isinstance(billable, Err):
            return billable
        rows.append([p.id, p.destination, created.value, billable.value])
    rows.sort(key=lambda r: (-r[3], r[0]))
    return Ok(rows)
