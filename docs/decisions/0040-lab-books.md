# 0040. Lab books: each story as an EPUB and a PDF, behind the newsletter form

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

Each Track to Stack story runs to 15,000 words or more, with figures, tables and Stack blocks. Readers asked for a
copy to keep and read offline, on a Kindle or in Apple Books. Until now `print:stories` printed each story page to a
public PDF (ADR 0034). A book is also a reason to join the email list. Assay Platform buyers should get the books
with no form.

## Options considered

1. **Gate strength.** (a) Hard: the files live only in R2, and the newsletter Worker emails a signed link that expires
   once the address is confirmed. (b) Soft: the files sit on the site at an unlisted path that the form reveals. A
   soft gate's URL leaks into search results and shares. **Chosen: (a).**
2. **Platform delivery.** (a) Bundle the books in the Platform package: offline, but every book change waits on a
   Platform release. (b) Fetch on click from the fulfilment Worker with the instance's signed licence file as proof:
   always current, and a call the owner starts. **Chosen: (b),** listed in Platform's calls home.
3. **The public story PDFs.** Keep the page-print PDF public, or put every PDF behind the form. **Chosen: every PDF
   behind the form**, so there is one download and one form. The Highwire `citation_pdf_url` tag goes too; the HTML
   page and its `citation_*` tags still carry the full text.

## Decision

`pnpm --filter @stackassay/hub build:books` builds each story as a book. The book holds the story, its sources, and as
appendices each Stack's spec and each track's research from the Markdown twins. The EPUB 3 is written directly
(Orionfold Flow's model): `mimetype` first and stored, a stable `urn:uuid`, navigation and landmarks, CSS in relative
units with no fonts or colours, no SVG and no WebP. It passes `epubcheck --failonwarnings`. The PDF prints the same
chapters with Playwright, with an outline. Covers, flat and 3D, are drawn from the lab-kit palette, fonts and mark.
The files go to `.books/` (gitignored), then to R2 with `upload:books`, never into `site/dist` (`check:site` fails
on any `.epub` or `.pdf`). Each book has a landing page, `/books/<slug>/`, with the form. Story pages carry a
"Get the book" pill and a book offer under the header. `/data/books.json` lists the books for the Worker.

## Consequences

- The newsletter Worker gains `POST /book` (record, double opt-in, deliver at once to a confirmed address) and
  `GET /books/<file>` (signed, expiring R2 download), plus a `book_requests` table. The fulfilment Worker gains
  `POST /books/<file>`, which takes a Platform licence file. Both Workers bind the books bucket.
- A changed story needs `build:books` and `upload:books` (the `/publish-story` skill runs them), and `gen:pages` for
  the landing pages' contents and counts.
- Google Scholar loses the PDF link. It indexes the HTML with `citation_*` tags, so the stories stay findable.
- Supersedes the PDF part of ADR 0034 (`print:stories` is removed).
