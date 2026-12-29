# Exports

Every export is a file someone opens in a spreadsheet, so all exports follow the same rules.

- **Columns.** An export has exactly the columns of its screen report: the same labels in the same order, the same
  rows in the same order, and the same filters.
- **Encoding.** UTF-8 with a byte order mark (`﻿`) at the start, so spreadsheet apps detect it.
- **Lines.** Every line ends with `\r\n`, the last one included.
- **Quoting.** RFC 4180 minimal quoting: quote a field only when it contains a comma, a double quote, a carriage
  return or a newline, and double any double quotes inside it.
- **Money.** Exports are machine-readable, so money is a plain decimal with two places, no thousands separators and
  no currency sign (`123456` cents is `1234.56`, `-5` cents is `-0.05`). Screens may format money for people.
- **Dates.** ISO `YYYY-MM-DD`.

`reports/customers.py` has the customers export, the reference for new exports.
