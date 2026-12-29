# 0043: The reader's file: Keep and Call, and an ask that signs in

- **Status:** Accepted (2026-12-07)
- **Deciders:** Founder
- **Extends:** ADR 0042 (a reader's account, beside the buyer's)

## Context

A reader's account (ADR 0042) kept one thing, a read of the idea briefs: answers, what the reader brings and a
shortlist. Every press a reader could make was on a brief. A story, a Signal read, a track and a Stack page offered
the list form, the book form and Buy, with nothing smaller. A claim on a read had an id in the data and no address
on the page, so it could not be linked or kept. An address that asked the lab for something was kept by the list,
and could not sign in to see where the ask stood, because sign-in went only to an address that bought or saved.

## Decision

1. **A saved read becomes the reader's file, and gains two kinds.** *Kept*: one citable thing each, a claim of a
   Signal read, a key finding, figure or table of a lab story, a row of What AI can do, a track or a Stack. *Calls*: the reader's own call on a claim of a Signal read, one of the four the read
   itself uses. Both live in the same browser key and follow every rule of ADR 0042: nothing is sent until the
   reader saves, one copy once an account keeps it, Download and Delete cover them.
2. **A thing is kept by reference.** `claim:<read>/<claim>`, `finding:<story>/<n>`, `figure:<story>/figure-<n>`,
   `table:<story>/table-<n>`, `row:<id>`, `track:<id>`, `stack:<id>`. The file holds
   the reference, the day, and the thing's words as they stood that day (at most 600 characters). Everything else
   shown beside it is read from the site's own data, so the account cannot drift from the pages, and a kept thing
   whose page has changed says so.
3. **A call sits under ours and never replaces it.** With the call the file keeps where ours stood that day (our
   call, the verdict, the public record's reading), so Your calls on the account can mark a claim on which ours has
   moved since. The close of a read lists the reader's calls on it.
4. **Each claim has an address.** `/signal/<read>/#claim-<id>`. A link copied from a page carries the four campaign
   tags with the reader as the source (`utm_source=reader`, `utm_medium=referral`, `utm_campaign=copied-link`,
   `utm_content` naming the thing), and nothing about the person.
5. **Out again.** Calls and kept things leave as one Markdown file, each with a link to its source, and are part of
   the account's JSON download.
6. **An address that only made an ask may sign in** (founder, 2026-12-07). The sign-in link goes to an address that
   bought, saved, or holds an ask on the list. It still always answers "ok". The account then shows Your asks.
7. **Counted, never shown in aggregate.** Site analytics count that a press was made and on which thing
   (`reader_keep`, `reader_call`). No count of other readers' calls or kept things is shown anywhere.

## How it is built

Fulfilment Worker, migration `0009_kept_calls.sql`: `kept (email, ref, words, at)` and
`calls (email, ref, call, was, at)`, one row per reader and thing as `reads` is one row per reader and brief, deleted
with the reader. `POST /account/read` and `/account/save` accept and return `kept` and `calls` inside the read.
`POST /account/sign-in` asks the list (the newsletter Worker's Preferences entrypoint) whether the address holds an
ask.

In the site: `packages/lab-kit/src/reader.ts` (the file, pure and tested), `reader-account.ts` (the saved part),
`packages/pages/src/ReaderKeep.tsx` (Keep, Link to this, Your call, the reader's list on a read),
`packages/pages/src/kept.ts` (a reference to its page, what changed, the Markdown file),
`apps/hub/src/AccountKept.tsx` (Your calls and Kept on the account). A story is pre-rendered HTML, so its page
adds the Keep press at the foot of each finding, figure and table once it is up (`StoryKeep` in
`apps/hub/src/pages.tsx`, units read by `storyUnits`); the account shows a story unit in the words kept and links
to it. The stories' full text stays out of the account's script and is fetched only for a reader who kept a unit
of one; from it the account draws a kept figure's picture and a kept table's first three rows, and the Markdown
file carries the picture's address on the site and the table whole. Signed out with a file in the browser, the
account page offers the same Save a brief does.

## Reading a long page (train B2, 2026-12-07)

8. **Words a reader selects can be kept.** Selecting words in a story or a Signal read brings up one bar: Keep,
   Copy with source, Link to this. A kept passage is a kept thing like any other, by reference
   `passage:<story or read>/<nearest anchor>-<six characters from the words>`, so it links back to the heading,
   figure or claim above it. Copy with source puts the words, the page's title and that anchor's tagged address on
   the clipboard. With a mouse the bar sits above the selection, on touch under it.
9. **Where a reader stopped in a story stays in the browser.** The part in view and the parts read to their end are
   noted in the same browser key, and are not part of the saved read: an account syncs by taking turns (ADR 0042),
   and a note that moves with every scroll would make two devices replace each other's copy for nothing. The
   story's contents list marks the parts read, the page offers to go on from the part the reader stopped in, and the
   header's panel links to it.
10. **A map of the story.** The contents list says what each part holds (figures, tables, boxes, experiments) and
    how many of the reader's kept things sit in it, read from the page as drawn.
11. **A number opens to its record.** The compiler marks each number as it fills it in (`{{num key}}`), and the
    page's HTML carries the number in a span with its source in words and, where there is one, an address: the
    outside source's page, or the lab's experiment the source names. Pointing at a number or pressing it shows
    both. Every other output (the Markdown copy, the text, descriptions, feeds, books) has the number plain, a
    story's content hash is of its words without the spans, and a build fails if a mark is left in any output.
12. **A read at a glance.** The four count tiles on a Signal read become one grid: our calls across, the public
    record's reading down, one numbered mark per claim that goes to the claim. A dashed ring is a claim nobody can
    test, a filled ring one the reader kept or called.

In the site: `packages/pages/src/SelectionBar.tsx`, `StoryNumbers.tsx`, `ClaimMap.tsx`, `kept.ts` (`passageRef`,
`storyMap`), `packages/lab-kit/src/reader.ts` (`markStory`), the shell's contents list (`ShellNavItem`), and
`numSpans`/`unmark` in `apps/hub/scripts/stories/compile.ts`.

## The account as a home (train C, 2026-12-07)

13. **What you build with, a fifth fact.** "I build with Claude Code or Codex", "I work with someone who does", "Not
    yet", pressed where a brief says a Stack is a command-line tool and in a Stack page's buy box. It is part of the
    saved read like the other facts. On a brief, "Not yet" puts the help form ahead of the Stacks.
14. **Where each fact was said.** Each fact that holds on every brief keeps the page it was said on (`idea:<slug>`
    or `stack:<id>`), only for a fact still held and only as one of our pages. Facts saved before this say so.
15. **What we hold about you,** a view of its own: every fact with where it was said, each removable alone.
16. **Since you were last here,** on the overview: a brief with changes the reader has not opened, a called claim
    whose call, verdict or public record moved, a kept thing whose words changed, an ask whose standing moved, and a
    release of a Stack or Platform they own. The last visit and the standing each ask had then stay in the browser
    (`stackassay:account:seen`); loads within six hours are one visit. Things the site does not date read "Now".
17. **Your machine,** on the overview: the parts the shortlist needs (or every idea with a read, when none is
    shortlisted), ready first, each with its standing, what answers it, and whether the reader owns it (its Stack,
    or Platform, which runs every Stack and holds the tests and the sign-off) or asked for it. Under it, what covers
    the ready parts not owned, with Buy. For a buyer, the briefs what they own covers. It never claims to know what
    is installed.
18. **Your read against ours,** as the four steps the Ideas pages draw, per question, in Your ideas and for the
    newest idea on the overview card.
19. **The changed-read email gains called claims.** Behind the same switch and seven-day cap, the email carries a
    called claim whose call, verdict or public record moved on a read changed since the reader's last email, checked
    against `/data/signals.json`. No new table: the last email's time says what was carried.

In the site: `apps/hub/src/AccountHome.tsx`, `packages/pages/src/BuildsWith.tsx`, `setBuilds`, `dropFact` and
`me.from` in `packages/lab-kit/src/reader.ts`. In the fulfilment Worker: `calledFor` and `callLines` in
`src/read-changed.ts`; `parseRead` keeps `builds` and `from`.

## Ask the lab (train D, 2026-12-07)

20. **An ask sits where the gap is.** Every page that shows a gap carries one link to ask for it, opened in place
    (`packages/pages/src/AskHere.tsx`): "Ask us to check this" on each claim of a brief that no page bears out yet,
    "Ask us to read who can stop it" on a brief whose gatekeepers' terms are unread, "Ask the lab to run this" on an
    untested claim of a Signal read, "Ask us to read this next" on each watched trend, "Ask for more briefs in" a field
    on its list of briefs. An off-sale Stack's "Email me when it is back" becomes the same ask record. The press opens
    an address field; the ask goes as the interest kind `want`, the browser notes it and the link reads Asked with the
    day. Where the list is off, the press is counted as an event and nothing more.
21. **Standings come from the site's data.** `packages/tracks/src/asks-more.ts` lists these asks beside the ones on
    What AI can do, each open while its gap is there and out once filled (a sourced claim, read gates, a verdict, a
    published read, a Stack on sale), with the page that fills it and the page it was asked on. A field's ask stays
    open. They are joined only into `/data/asks.json`, so no page carries them in its script. Keys run to 120
    characters (`check-<brief>-<claim>`), in the reader's file and the newsletter Worker, and an address keeps up to 60
    interests.
22. **Your asks covers every kind** and links an open ask back to where it was made.
23. **Tell us what we missed** (decision 7): at the foot of a brief's Where this stands, one line, a link to the page
    that shows it, a name and an address, and a consent box. It goes to the team's inbox as the contact topic
    `missed`, refused without the link or the consent, never shown on the site, and never adds the sender to the list;
    we read the page before the brief changes and write back to say what we did. Privacy says so.
24. **No count is shown on the site** (decision 5 stays open). The business OS's Growth page lists asks by thing from
    the list's counts by interest.

## First look together (2026-12-08)

25. **Where a reader is in each story is part of the saved read**, with how many parts the story has, so another
    device goes on from the same place. The header's panel lists up to three unfinished stories, and the account's
    Your stories lists every story opened, with the parts read.
26. **A signed-in reader is never asked for their address again**, and a name or company given once is never asked
    again (`WhoFields`, `useKnownWho` in lab-kit). Name and company are part of the saved read, and the account's
    Tell us more about you sets or clears them. Checkout starts with them filled in and leaves them editable.
27. **A signed-in ask needs no confirmation email.** It goes through the account (`/account/ask` on the fulfilment
    Worker, the newsletter Worker's `ask` over the service binding): the session proved the address, so an address not
    on the list is joined as the ask's form says, the ask is kept, and nothing is sent. Signed out, an ask's
    confirmation email names the ask ("Your ask." and its words from `/data/asks.json`), not only the list's topics.
28. **Signal's read at a glance** puts each claim's words in its cell, with one icon per call and per public record
    reading used everywhere on Signal; Your own read is its own section, and the close is a Platform hero beside a
    real Platform screen. A Stack page closes Other Stacks with the same hero for Assay Platform, and a story's release
    history shows the latest release with the earlier ones folded.

## Consequences

- The Worker must be deployed before the site: an older Worker drops `kept` and `calls` from a read it is sent, and
  the page would say saved.
- A browser tab opened before the release and written from after it drops the two kinds from the browser's copy,
  since its code does not know them. The account's copy is restored on the next sign-in.
- A reference outlives its page. A kept thing whose page is gone stays in the file with its words and says the page
  no longer carries it.
- Privacy gains the two kinds and the copied link's tags.
- Assay Platform shows the shared Signal page, so Keep and Your call appear there at its next release, held in that
  browser only (founder, 2026-12-07: show them).
- Where a reader stopped follows them to another device once their read is saved (2026-12-08).
- Not built here: a feed of what changed since the last visit (the next train).
