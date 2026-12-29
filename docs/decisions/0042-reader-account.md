# 0042: A reader's account, beside the buyer's

- **Status:** Accepted (2026-12-04)
- **Deciders:** Founder
- **Changes:** ADR 0038, decision 4 ("no account table: an account is the licences that share an email")

## Context

An idea brief lets a reader answer its questions for themselves, say what they bring and shortlist the idea. That
read lived in the browser only (one local storage key), so it was gone on another device or after a clean-up, and a
reader who came back found nothing. The account (ADR 0038) was a buyer's, and sign-in was sent only to an address
that had bought a licence.

## Decision

1. **One account for readers and buyers, at `/account/`.** An account is an email address and what is kept under it:
   licences, a saved read, or both. An account for a saved read costs nothing, and buying is never a condition of it.
   Sign-in is unchanged (a one-time emailed link, a 7-day session in local storage, no passwords, no cookies), and the
   link now goes to an address that bought or saved. Sign-in still always answers "ok".
2. **Nothing is sent until the reader saves.** The tool on a brief works in full with no email. Before a save, site
   analytics count that something was done and on which brief, never an answer. Save sends the read with the address.
3. **The emailed link proves the address before anything is kept.** Save from a browser that is not signed in holds
   the read for the 15 minutes the link works; using the link moves it into the account; one that is never used is
   deleted by the Worker's next scheduled run after it lapses. A signed-in address saves with one press.
4. **Saving is not subscribing.** The weekly email is its own choice beside Save, unticked. Ticked, the address joins
   the list when the link is used (the link proved it, so there is no second confirmation email).
5. **One copy, the account's.** Once an account keeps a read, a signed-in browser follows it. A change on a brief
   is saved a moment later, and each write names the write it was made on. A browser that worked from the latest copy
   sends its own; one that is new or behind takes the account's and says so when it held something different.
   Signing out removes the browser's copy of a read the account keeps; a read that was never saved stays.
6. **Theirs to take and to delete.** The account has Download my read (a JSON file) and Delete my read (the account's
   copy and the browser's). A reader with no licence left on the address has no account after deleting. An
   empty read never makes an account, so a page that sends its cleared copy after a delete writes nothing.
7. **Private counts only.** Answers are stored per brief so they can be counted in total, by brief and by field. No
   reader's answers are shown on the site, alone or in aggregate. Showing aggregates would need new wording and a
   separate consent, and nobody who saved under this wording would be included without being asked again.
8. **Never a forecast.** The page compares a reader's answers with ours and shows what is unchecked. It does not say
   an idea will work.

## What is kept

In the fulfilment Worker's D1 database (migration `0006_readers.sql`), emails lower-cased:

| Table | Holds |
| --- | --- |
| `readers` | Email, what the reader brings (fields of work, alone with AI agents or with a small team, did this work before, knows buyers), a write counter, when created and last changed |
| `reads` | One row per reader and brief, with answers by rubric line, shortlist, the depth they hold where a brief asks, and when last changed |
| `pending_reads` | A read waiting for its link, with its expiry |

Routes (session token as in ADR 0038 unless noted): `POST /account/save {email, read, rev?, weekly?}` (no session),
`POST /account/read` (`{}` reads, and moves a held read in; `{read, rev}` saves, 409 with the account's copy when
`rev` is behind), `POST /account/read/delete`. `GET /admin/stats` adds three counts (readers, briefs answered,
shortlisted) and nothing that names a person.

In the site: `packages/lab-kit/src/reader-account.ts` (the rules for which copy wins are pure and tested),
`account-session.ts`, the Save step in `packages/pages/src/IdeaRead.tsx`, Your ideas in
`apps/hub/src/AccountIdeas.tsx`. A build with no checkout Worker behind it keeps the browser-only read.

## Consequences

- Anyone can cause one "confirm your email" message to an address per 15 minutes, as with any email sign-up. The
  message says to ignore it, and an unused read is deleted.
- Someone who knows an address can send a read for it before its owner uses a link. It is kept only if the owner uses
  a link and the account holds no read yet, and the owner sees it and can delete it. The link is never bound to one
  browser, so a link opened on a phone still keeps a read saved from a laptop.
- Two signed-in browsers changing the same account take turns, and the one that is behind takes the account's copy.
  There is no merge of two different reads.
- Privacy gains a section on the account and the saved read; Terms gains the free account. Cloudflare's restore
  history holds a deleted row for up to 30 days.
- Not built here: a notice when something on a saved brief changes (a claim newly sourced, a price that moved), and
  the match between what a reader brings and the ideas.
- **A read moves in only on its own link** (2026-12-04, the day it went live). Save is open to anyone with an address,
  so the sign-in link sent for a read names that read, the session born from the link carries the name, and only that
  session moves the read into the account or acts on the weekly tick. Any other session leaves a held read alone. In
  the browser, a copy synced for one address is removed when a different address signs in there.
