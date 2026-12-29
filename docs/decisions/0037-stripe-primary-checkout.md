# 0037. Stripe as the primary checkout, Paddle as the backup

- **Status:** Accepted
- **Date:** 2026-11-21
- **Amends:** 0030 (pricing page and Paddle). Prices, plans, `VITE_CHECKOUT` and the early-access rule for Platform
  stand; who sells and how checkout runs change.

## Context

ADR 0030 made Paddle the merchant of record. Paddle's domain review has not approved stackassay.com (an appeal is
open), so the site cannot take payment through it. Stripe can, with the site's own branding, and Orionfold LLC
already sells through Stripe for its other products. With Stripe, Orionfold LLC is the seller: it is responsible for
sales tax, VAT and receipts, where a merchant of record would be.

## Options considered

1. **Stripe Checkout, embedded on our pricing page, plus Stripe Tax** — buyers never leave stackassay.com; our
   brand, statement descriptor and receipts; cards, Link and wallets; tax calculated where we are registered. We
   own tax registration and filing.
2. **Stripe Managed Payments** (Stripe as merchant of record) — no tax work, but checkout and receipts are branded
   as Link, there is no custom domain, and it goes through its own eligibility review.
3. **Wait for Paddle** — no change, no sales until the appeal is decided.
4. **Stripe hosted Checkout on a custom domain** (`pay.stackassay.com`) — same as 1, but a redirect away from the
   page and a monthly fee for the domain.

## Decision

- **Stripe is the primary checkout (option 1).** A separate Stack Assay Stripe account under Orionfold LLC, inside
  an organization with Orionfold's account, with its own branding, statement descriptor (`STACKASSAY.COM`), products,
  keys and webhooks. Live and sandbox both exist.
- **Embedded Checkout in a dialog on our page** (`ui_mode: 'embedded_page'`, Stripe.js `createEmbeddedCheckoutPage`),
  opened by every Buy button and the pricing page. Yearly subscriptions; business name and tax ID collected;
  billing address required; terms of sale accepted at checkout; promotion codes allowed; payment methods left to
  Stripe (dynamic). No custom domain is needed for checkout.
- **The page never holds a Stripe price id.** It sends offer ids (`software-factories`, `agent-harnesses`,
  `platform`); the fulfilment Worker finds the price by lookup key (`stack_software_factories_yearly`,
  `stack_agent_harnesses_yearly`, `assay_platform_yearly`, the same in sandbox and live) and creates the session. The
  Worker refuses offers not on sale (Platform), not only the page.
- **The claim flow stays.** The page makes a one-time claim value; the Worker gives Stripe only its hash (session
  metadata), and `/claim` reveals the key, for an hour, only to the browser holding the value. A bank redirect
  brings the buyer back to `/pricing/?session_id=…`, and the value waits in that tab's session storage.
- **Fulfilment** (`stackassay-fulfilment`, `src/stripe-fulfil.ts`): `checkout.session.completed` and
  `checkout.session.async_payment_succeeded` issue (once paid); `invoice.paid` renews; `customer.subscription.deleted`
  cancels at the period end; a full `charge.refunded` or `charge.dispute.created` revokes. Each payment intent is
  recorded against its licence, since refunds and disputes name only the payment. Every step is idempotent. The
  Worker pins Stripe API version `2026-11-18.endive` and calls Stripe over fetch (no SDK).
- **Billing self-service:** Stripe's Customer Portal (invoices, card, tax ID, cancel at period end), reached from the
  no-code login link in each licence email, or from a licence key (`POST /stripe/portal`).
- **Paddle is the backup.** `VITE_PAYMENTS=paddle` switches the site to the Paddle overlay; the Worker keeps its
  Paddle webhook. Before Paddle goes live, the Terms, Privacy and Refunds pages must name Paddle as the seller again.
- **Settings:** `VITE_PAYMENTS` (`stripe`, the default, or `paddle`), `VITE_STRIPE_PUBLISHABLE_KEY` (`pk_test_` for
  sandbox, `pk_live_` for live: a mismatch turns checkout off). Worker secrets `STRIPE_SECRET_KEY` (a restricted key)
  and `STRIPE_WEBHOOK_SECRET`; var `STRIPE_PORTAL_LOGIN_URL`.
- **Hosts:** the fulfilment Worker answers at `licences.stackassay.com` (sandbox `licences-sandbox.stackassay.com`);
  the Stripe webhook is `/stripe/webhook` and the Stack registry `/npm/` on that host (Workers Custom Domains, added
  2026-11-21). The account's workers.dev URLs keep working for licences issued before then.

## Consequences

- Orionfold LLC collects and remits tax itself. Stripe Tax watches registration thresholds; tax is only charged
  where a registration exists, so registrations have to be added as thresholds are crossed.
- The legal pages change from "Paddle is our merchant of record" to "Orionfold LLC sells; Stripe processes" (they
  need the founder's approval before the public build switches to live checkout).
- Funnel events gain the steps inside checkout (`add_payment_info`, `checkout_error`, `promo_code_applied`) from
  Stripe's embedded analytics events, alongside `begin_checkout` and `purchase`.
- A content security policy, when one is added, must allow `js.stripe.com` and Stripe's checkout frames, and
  `cdn.paddle.com` only when Paddle is on.
