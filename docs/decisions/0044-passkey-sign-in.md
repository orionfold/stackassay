# 0044: Passkey sign-in beside the emailed link

- **Status:** Accepted (2026-12-08)
- **Deciders:** Founder
- **Extends:** ADR 0042 (a reader's account, beside the buyer's), ADR 0038 (one account for a buyer's licences)

## Context

The account has one way in: a one-time link by email that works for 15 minutes and makes a 7-day session, kept in
the browser. Someone who signs out waits for an email every time they come back, on every device. Remembering the
browser would undo signing out, which people do on shared and borrowed computers.

## Decision

1. **Passkeys are an optional second way in.** Signed in, the account's What we hold offers Add a passkey; the Sign
   in form offers Sign in with a passkey where the browser supports passkeys. A passkey sign-in returns the same
   7-day session the link gives, with no email. The emailed link stays the default and the way back in, so losing a
   passkey never locks anyone out.
2. **What we keep:** each passkey's credential id and public key, the signature counter its authenticator keeps,
   the transports the browser named, the label the browser gave (such as "Chrome on Mac"), when it was added and
   when it was last used (fulfilment migration 0010, table `passkeys`). Nothing that could sign in for the reader,
   and nothing of the fingerprint, face or PIN check, which stays on the device. No rename: the label and the dates
   tell passkeys apart.
3. **Challenges are single-use** and expire in five minutes (`passkey_challenges`). A sign-in challenge carries a
   hash of the client's address so a burst from one address is refused (at most 20 open at once).
4. **The checks are `@simplewebauthn/server`'s**, the fulfilment Worker's first runtime dependency, and the browser
   half is `@simplewebauthn/browser`: challenge, origin, relying party (the page's host), user verification
   required, the signature, and a counter that never goes back. Security code from a well-reviewed library rather
   than our own parser.
5. **Sessions stay stateless.** Removing a passkey stops new sign-ins with it; a session it already made lasts its 7
   days, as a link's does. A session list is its own change.
6. **An agent driving a browser uses the emailed link.** A passkey needs a person at the device, by design.

## Left out

- Offering a passkey right after a link sign-in (decision 3 of the proposal: on the account only, first).
- The email field offering a passkey as you type (conditional autofill): it would make a challenge on every visit
  to the sign-in form. The button covers the same need.

## Consequences

- One new table and four routes on the fulfilment Worker (`/account/passkey/register/options`, `/register`,
  `/signin/options`, `/signin`), plus `/account/passkeys` and `/account/passkey/remove` for the list.
- The Privacy page says what a passkey keeps and that the device's check never reaches us.
- No new call home: the ceremony runs between the reader's browser and our Worker.
