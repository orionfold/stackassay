# 0033. The newsletter runs in house: our own Worker, D1 and Resend

- **Status:** Accepted (2026-11-20). Supersedes [0019](0019-buttondown-for-the-email-list.md)
- **Date:** 2026-11-20

## Context

ADR 0019 chose Buttondown for the email list, but no Buttondown account was ever created and the form never went
live. Since then the lab started writing **lab stories** (ADR 0034): long-form write-ups, one email per story. The
list, the archive and the feeds now belong next to the stories on our own site.

We already run the pieces a newsletter needs for licence fulfilment (ADR 0030): a Cloudflare Worker with a D1
database, and Resend sending from `updates.stackassay.com` with open and click tracking off. Resend has Contacts,
Topics, a Broadcast API and a batch send endpoint (100 emails per call). It has no double opt-in, so we send the
confirmation ourselves. Its API keys are either full access to the whole account or sending access restricted to
one domain; Contacts and Broadcasts need full access.

## Options considered

1. **Our own Worker + D1 + Resend.** No new vendor, full ownership of the list, the same pieces as fulfilment. We
   write subscribe, confirm, preferences and send ourselves (about a day).
2. **Ghost** (self-hosted or Pro): membership and sending built in, but a second site and CMS beside the hub.
3. **Keep Buttondown** as the sender behind our own pages: its API costs a server function anyway, and the list
   would live with a vendor.

## Decision

Option 1, as its own Worker in a private repo beside fulfilment (`stackassay-newsletter`), not a route in the
fulfilment Worker: the newsletter takes public, unauthenticated sign-ups, while fulfilment holds the licence
signing seed, so the two keep separate secrets, databases and deploys.

- `POST /subscribe` (email, topics, a honeypot field) stores a pending subscriber and sends a confirmation email.
  The same response is returned whether or not the address is already on the list.
- `GET /confirm?t=` confirms (double opt-in) and sends the welcome email.
- `GET|POST /preferences` changes topics or unsubscribes. Story emails link it with a signed per-reader link and carry
  the one-click unsubscribe headers (`List-Unsubscribe`, `List-Unsubscribe-Post`, RFC 8058; the Gmail and Yahoo
  bulk-sender rule).
- The list, topics and unsubscribes live in D1; Resend only sends. One email per story: an admin CLI previews the
  story's email build, sends a test to the founder's address first, and sends to the list only when told to, through
  Resend's batch endpoint, recording each delivery so a send split across requests never emails anyone twice.
- **The Worker's Resend key has sending access on `updates.stackassay.com` only** (amended 2026-11-20, before the
  first deploy, replacing Resend Contacts, Topics and Broadcasts): a leaked key can send from that domain and
  nothing else, instead of reaching every domain and contact on the account.
- Import (CSV) and export through admin routes behind a bearer token; the subscriber count feeds the founder page.
- No open or click tracking (privacy, and Resend Forge falls back to its old engine with tracking on).

`packages/lab-kit/src/growth.tsx` posts the site's form to the Worker (`VITE_NEWSLETTER_URL`) on the same page
instead of Buttondown's embed in a new tab. The form stays hidden until a build sets the variable.

## Consequences

- We own the list and can move senders without asking subscribers to sign up again.
- We carry the work Buttondown did: confirmation, suppression, unsubscribe and bounce handling (Resend keeps its
  own suppression list for bounces and complaints).
- `VITE_SIGNUP_URL` and the Buttondown embed are removed; CI passes `VITE_NEWSLETTER_URL` instead.
- We also carry list segmentation and the unsubscribe page that Resend Broadcasts would have provided, and a send
  past a few thousand readers will need a Cloudflare Queue.
- Any send beyond test addresses needs the founder's yes.
