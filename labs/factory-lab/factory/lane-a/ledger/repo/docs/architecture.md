# Architecture

`ledger/core.py` holds the model: an `Invoice` has an id, a customer, the time it was issued and its lines. The API
layer (another repo) turns invoices into JSON and back; the reporting job builds statements for a period. Keep
`ledger` free of I/O so both can use it.
