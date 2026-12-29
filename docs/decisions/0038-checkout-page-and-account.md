# 0038: A checkout page and a buyer account

- **Status:** Accepted (2026-11-21)
- **Deciders:** Founder
- **Supersedes:** the checkout dialog and the pricing-page licence panel of ADR 0037 (kept as a fallback)

## Context

ADR 0037 put Stripe's embedded Checkout in a dialog on `/pricing/`. It worked, but the dialog was long (Stripe's
whole hosted form) and the purchase ended in a licence panel on a sales page, shown once. After that a buyer had
only the licence email: nowhere to list licences, replace a lost key or reach billing.

## Decision

1. **`/checkout/?stacks=…`**: one page in our own layout. Left, the order: each Stack, subtotal, a promotion code,
   tax once the address is in, the total, and what happens next. Right, a short form: email, an optional company,
   country and ZIP, Stripe's Payment Element (card, Apple Pay, Link; the dashboard decides which), our terms
   checkbox, Pay. Every Buy button links here.
2. **Stripe Elements mode for Checkout Sessions** (`ui_mode: "elements"`, `stripe.initCheckoutElementsSdk`): the
   same server-side session, prices by lookup key, Stripe Tax, promotion codes, webhooks, claim flow and Customer
   Portal as ADR 0037. With API `2026-11-18.endive` and automatic tax, the address goes to Stripe through
   `updateBillingAddress` (country and postal code are enough for tax), the company through `updateBusinessName`,
   and the return URL through `confirm()` (so the session has none). Stripe's terms and tax ID elements are in
   beta, so the terms are our own required checkbox, and businesses add a tax ID in the Customer Portal.
3. **`/account/`**: after payment the browser lands here, claims the licence (key shown once, `.npmrc`, install,
   `licence.json`) and is signed in. Signed in, it lists every licence on the buyer's email with Download
   `licence.json`, New key (the old key stops working at once) and Billing and invoices (the Customer Portal).
4. **Sign-in by one-time link**, no passwords and no account table: an account is the licences that share an email.
   The Worker emails a link that lasts 15 minutes (one email per address per 15 minutes), and swaps it for a
   session token that lasts 7 days, kept in the browser's local storage. Both are HMACs with `LINK_SECRET` under an
   `account:` prefix. Sign-in always answers "ok", so it never reveals whether an address bought. Opening a link
   shows "Sign in as <email>?" before it saves a session, so a link someone else sends cannot sign a reader in to
   their account unasked.
5. **Fallback:** `VITE_STRIPE_UI=embedded` brings back the dialog; Paddle (the backup) keeps its overlay.
6. Both pages are public but `noindex` and out of the sitemap.

## Consequences

- One more page to keep in our design system, and Stripe's Elements API to track across versions.
- Rotating `LINK_SECRET` signs every buyer out and breaks release opt-out links already sent.
- Sign-in links can be used more than once within their 15 minutes (they are stateless); the window is short and
  the link goes only to the buyer's inbox.
- Phase 2 (founder-only exploration `account-page.md`): release notes for owned Stacks, email preferences,
  support with licence context, one suggested Stack, and the ops dashboard view of the same data.

## Addendum (2026-11-21): phase 2, the account as the customer's home

The account is the page a buyer returns to, so it is organised around what they come back to do, not around licence
records:

- **Your Stacks**, one panel per licence that still works: status and renewal (a status word, not a badge), the
  latest version with a copyable upgrade command and its notes folded, set-up steps for a new machine or CI (the
  `.npmrc` lines, install and each Stack's first commands, the licence file; open by default for a week after
  purchase), a new key behind a confirmation, and a release-email switch for that licence.
- **Billing** (Stripe's portal; renewal off keeps the licence to its end date; the 14-day refund) and **Help** (each
  Stack's `doctor` command first, then a support email whose body already names the account and its licences).
- One **Stack the account does not hold**, none when it holds every Stack or the Platform; **past licences** folded.
- Signed out, the sign-in panel sits beside what the account holds.

The Worker adds `registryUrl` to `POST /account/licences` and `POST /account/licences/<id>/emails {on}` (session
auth, the licence must be the session's and not revoked), the same `release_emails` column the signed opt-out link in
release emails writes. Release notes come from `@stackassay/tracks` (the data behind `/stacks/<id>/releases.json`),
bundled into the page. The account does not yet know which version a buyer runs, so it shows the latest release and
points to `doctor`, not "what changed since your version". Each Stack's first commands live in `STACKS[].start`.

Ways in: the page is called Account (link labels, breadcrumb, title). Every page footer links to it. The header links to it on every page, at the
right beside the six-item nav: "Account" in a browser holding a session (`ACCOUNT_SESSION_KEY` in lab-kit, updated on
sign-in and sign-out), "Sign in" otherwise (a one-time emailed link; there are no passwords). Pricing and Stacks carry an "Already bought? Sign in to your
account" line while checkout is on, and the licence and release emails link to `/account/`.
