# Claim intake: bringing outside advice into Stack Assay

Best-practice articles, papers, vendor benchmarks and talks come in as **claims to test**, not as reading notes.
That is the product's promise applied to advice: assay it before you build on it. The ledger lives in
`packages/tracks/src/claims.ts` and renders in the hub's **Claims** section. Decision: ADR 0009.

## When a source is worth bringing in

- It makes **testable** statements about building agents or AI apps: architecture, cost, latency, safety, quality.
- It bears on a track that exists or is next in line. Note others in the track's research file instead.
- It is primary: the publisher's own article, paper or benchmark, not an aggregator's summary of it.

## Steps

1. **Read the source.** Use the primary text. Record its title, publisher, author, date and URL. Set `vendor: true`
   when the publisher sells what the advice recommends (a model maker recommending its own models or kits counts).
2. **Write a summary** in two to four plain sentences: what it recommends and what its evidence is. Say so when
   the evidence is anecdotal or unnamed.
3. **Extract claims.** Turn each testable statement into one `Claim` in our words, specific enough to measure.
   Put the source's own number or example in `theirEvidence`. Skip slogans and anything that cannot be tested.
4. **Map each claim to tracks** (`tracks: [...]`), using the ids from `TRACKS` or a researched next track.
5. **Give a verdict** from what this project has already recorded:
   - `supported`, `mixed` or `contradicted`: cite our evidence (`ourEvidence`) and where it lives (`experiment`,
     such as an ADR and experiment number). "Mixed" means part holds and part does not; say which part.
   - `untested`: name the experiment that would settle it (`experiment`) and a `priority` for the recommended stack.
   - `not-testable`: we cannot reproduce it from outside (for example, a vendor's internal before/after). Say why,
     and add what we *can* measure.
6. **Feed the track.** Add high-priority untested claims to the relevant track's "Candidate lab experiments" in
   `docs/research/<track>.md`, so they get built with the track.
7. **Close the loop.** When an experiment answers a claim, update its verdict and evidence in the same change that
   records the experiment. Every verdict change is a short, publishable "claim check".

## Trend reads (Signal)

When a trend takes over the feed, it gets a Signal read (`packages/tracks/src/signals.ts`, shown at `/signal/`). A read
follows the steps above with three differences:

- **Sources are the public posts that carry the trend**, one entry each with its link, date and what it says in our
  words. When the primary text is not public, cite the posts that report it and say so on the page. State only what a
  cited post states.
- **Verdicts come from the ledger.** A claim marked supported, mixed or contradicted names the ledger claims
  (`ledger: [...]`) whose runs back it; a test fails otherwise. Add a ledger claim first if a new run is needed.
- **Every claim gets one of four calls**: ignore, watch, test or decide (`SIGNAL_ROUTES`), with a sentence saying
  why. A claim to test or decide names what to run and links a page that exists.

Say who gains if the reader believes the trend (`stake`). Run `/messaging-lens` on the headline, lede and close first,
then `gen:pages` and `og:cards`.

## Rules

- Never upgrade a verdict without a recorded run behind it; a plausible argument is not evidence.
- Evidence about an adjacent point can support a claim only if the scope note says so (see `fold-intermittent`).
- Quote sources sparingly (a phrase, not paragraphs) and link to them.
- `pnpm --filter @stackassay/tracks test` checks the ledger: unique ids, known sources and tracks, and a reason
  behind every verdict.
