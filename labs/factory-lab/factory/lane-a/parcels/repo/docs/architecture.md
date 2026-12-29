# Architecture

`parcels/core.py` holds the model: a `Parcel` has an id, a destination, the time it was created, its weight and its
size (length, width, height). `parcels/result.py` holds `Ok` and `Err`. The labelling service (another repo) reads
parcels as dicts; the dispatch job builds a manifest for each day. Keep `parcels` free of I/O so both can use it.
