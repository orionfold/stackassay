# 0030. A public pricing page, published prices, and Paddle as merchant of record

- **Status:** Accepted; amended by 0037 (Stripe primary checkout, Paddle the backup)
- **Date:** 2026-11-19

## Context

Stacks (ADR 0026) and Assay Platform (ADR 0028) need a page that sells them, and a way to take payment with sales
tax and VAT handled. ADR 0024 kept all pricing in the private strategy repo, which a public pricing page cannot do.
Neither product can be delivered yet: the software factories Stack is a working prototype without licence delivery,
and Platform's runner and dashboard are not built.

## Options considered

1. **Prices in the public repo** — simple, static, reviewable. Prices are public the moment a page shows them.
2. **Prices read from Paddle at runtime** (Paddle.js price preview) — keeps numbers out of git, but the page renders
   empty without JavaScript and the audit cannot check it.
3. **Merchant of record: Paddle, or Lemon Squeezy; or Stripe with Stripe Tax** — Paddle was already set up (sandbox
   and live) and handles tax, invoices and the customer portal as merchant of record.

## Decision

- **Published prices are public.** Prices on sale live in `apps/hub/src/pricing-data.ts`. The reasoning behind them,
  discounts, rivals and margins stay in the strategy repo (ADR 0024 otherwise unchanged).
- **Two plans:** a Stack at $990 a year per Stack per company, and Assay Platform at $4,800 a year per instance with
  every Stack included, sold as the upgrade from Stacks. Enterprise (air-gapped, signed builds, more instances) is
  "contact us", with no published price, until a lawyer has reviewed its terms.
- **Paddle is the merchant of record.** Products and yearly prices exist in sandbox and live; tax category `saas`
  (the only approved one so far; it locks after the first sale).
- **Checkout is a build setting, `VITE_CHECKOUT`:** `off` (the public default: "Join early access"), `sandbox` (the
  default in dev, with `VITE_PADDLE_CLIENT_TOKEN` in the gitignored `apps/hub/.env.development.local`) or `live`.
  The public site stays on `off` until a Stack can be delivered, so nobody pays for software we cannot ship.

## Consequences

- Going live is a repository-variable change (`VITE_CHECKOUT=live`, the live client-side token) plus the live price
  IDs in `pricing-data.ts`, once licence delivery and the licence text exist.
- A sandbox purchase from the page completed on 2026-11-19 (Stack, $990 plus New York tax), so the catalogue,
  token, overlay and tax all work end to end.
- Paddle.js loads from `cdn.paddle.com` only when checkout is on; a content security policy must allow it then.
- Still needed before live: licence delivery and private distribution (ADR 0027 foundations), the source-available
  licence text and terms, a public contact address (`VITE_CONTACT_EMAIL`), and the live domain approved in Paddle.

## Addendum (2026-11-19): the success step

After `checkout.completed`, the page closes Paddle's overlay and claims the new licence from the mode's fulfilment
Worker (`GET /claim?txn=…`, open for an hour after purchase; URLs per mode in `pricing-data.ts`, overridable with
`VITE_FULFILMENT_URL`). It shows the licence key, the two `.npmrc` lines, the install command and a download of the
signed licence file. The same arrive by email (Resend), so a closed tab loses nothing. Delivery design: strategy ADR
0026, decision 8.


## Addendum (2026-11-20): Buy buttons beyond the pricing page

- Checkout lives in `apps/hub/src/checkout.tsx`, shared by the pricing page and `buy.tsx`. A Stack's Buy button opens
  checkout for that Stack where it sits (Paddle.js loads on the first click, not with the page) and shows the licence
  beneath it; with checkout off it links to `/pricing/?stacks=<id>#plan-stack`, which chooses that Stack and opens the
  request form. "Buy a Stack" (home hero, site header) goes to the Stack plan without choosing.
- Placement is kept to the decision points: the home hero, the header (not on Pricing), each Stack's section, the
  tracks that have a Stack, and the end of Inform my stack. The footer has none.
- A plan marked `earlyAccess` (Assay Platform) is never sold, whatever `VITE_CHECKOUT` says, though its prices exist;
  selling it is a deliberate change when it ships, not a side effect of turning live checkout on.
