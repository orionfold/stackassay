# Stack Assay design

The brand file for the hub, every lab and anything a model generates for Stack Assay. Hand it to a model with the
request. Tokens live in `tokens/lab-kit.tokens.json`; components in `src/`; the tell rules in `tells/`. Light mode
only.

Why it reads the way it does: the design systems track measured that a brand file gets a model onto the brand's fonts
and colours (16 of 16 pages, Experiment 5), but barely moves layout tells: pages with a brand file still averaged 3.9
catalogued tells against 4.8 without (Experiment 6). So this file says what to do **and** what not to ship, and
`pnpm audit:site` checks the second part on every built page (ADR 0020).

## Who we are

An independent lab that measures AI stacks on real tasks. The site should feel like a well-kept lab report: plain
paper, exact numbers, receipts within reach. Not a SaaS landing page, not an editorial magazine, not a neon terminal.

Voice: plain words, short sentences, numbers with units and sources. Say what we measured and what it cost. No hype
words ("revolutionary", "supercharge", "unlock"), no em dashes, no exclamation marks.

## Tells we don't ship

Each is a pattern that reads as machine-made; ids match `tells/rules.mjs`, which cites the sources (Krebs 2026,
Impeccable, Anthropic's frontend-design skill). Blocking tells fail `pnpm audit:site`. An intentional exception carries
`data-tell-ok="T1"` and a comment saying why.

| Id | Don't | Do instead |
| --- | --- | --- |
| T1 | A coloured stripe on one edge of a card (border or inset shadow) | Name the thing: a track marker before the title, or a status word |
| T2 | Violet, purple or indigo, anywhere | Blue `accent` for links and focus; track colours outside 265–320° |
| T3 | Gradient text | Weight and size |
| T4 | Inter, Geist, Space Grotesk, Instrument Serif, Fraunces, system stacks | The faces below |
| T5 | An italic or coloured accent word in a headline | One weight, one colour per headline |
| T6 | A small tracked all-caps label above every heading | The heading alone; context goes in the breadcrumb or the lede |
| T7 | A pill badge above the main headline | A plain line of text under it, if it matters |
| T9 | One big radius on every card | Radius by role: 4 px controls, 6 px panels, none for page-level groups |
| T10 | Cards inside cards | A rule or an inset background inside a panel |
| T11 | Backdrop blur, glows, coloured shadows, unless using Apple liquid glass design | Solid surfaces; one hairline. Liquid glass (below) carries `data-tell-ok="T11"` |
| T12 | Emoji or Unicode glyphs as icons | Words, or Lucide icons (`lucide-react`) |
| T13 | A row of three or more big numbers with small labels | A sentence with the numbers in it, or a table with sources |
| T16 | Cream or beige paper with a serif display face | The neutral paper below |
| T19 | An arrow glyph at the end of button or link text | The verb alone ("Open the lab") |
| T20 | "A · B · C" meta strings (reported, not gated) | A short list, or separate labelled values |

## Type

| Role | Face | Use |
| --- | --- | --- |
| Display | **Source Serif 4** (variable, optical sizes) | Page titles, section titles, a single headline number. Upright only. Never body text, never below 22 px. |
| Text and UI | **Source Sans 3** (variable 400–700) | Everything else: body, labels, buttons, nav. |
| Data | **JetBrains Mono** (variable) | Numbers in tables, ids, model names, file paths, code. Tabular figures. |

All three are OFL and self-hosted from `@fontsource`, so a page makes no third-party font request. Source Serif and
Source Sans are a well-known publishing pair, chosen because no catalogue lists them as a model default.

Scale: page title 40–56 px display; section title 28–34 px display; panel title 18 px sans semibold; body 16–17 px /
1.6; small 15 px (`text-sm`); labels, captions and data 13–14 px sans medium in sentence case (`text-xs` is 13 px).
Nothing in the UI renders under 13 px; `theme.css` raises Tailwind's `text-xs` and `text-sm` to match. Long reads (lab
stories) use 18 px. Hierarchy comes from size and weight, never from uppercase tracking.

## Colour

Neutral paper, one blue accent and three meaning colours. Every text pair passes WCAG AA (4.5:1); the token test
enforces it.

| Token | Hex | Meaning |
| --- | --- | --- |
| `bg` | #f9fafb | Paper and grey bands: the lightest grey that still reads apart from white (cool neutral, not cream) |
| `surface` / `surface-2` | #ffffff / #eceef1 | Panels / insets and hovers |
| `ink` / `ink-2` / `ink-3` | #16181b / #474c54 / #5b616a | Text, three levels |
| `line` | #dadee3 | Rules and borders, never text |
| `accent` | #0b63b6 | Links, focus, the current page |
| `highlight` | #e7eff9 | Selected and current-step tint |
| `you` / `ai` / `warn` | #155e9e / #0c6e56 / #a3370a | The person, the model, failures |

Track colours (in `@stackassay/tracks`) identify a track in a diagram or a chart series and as the small square
marker before a track's name. Never as a stripe, a text colour or a large fill.

## Information architecture and routing

The site is a set of real pages (static multi-page build, ADR 0021), so every result has a URL an email can link to.

| Path | Page | Holds |
| --- | --- | --- |
| `/` | Home | What we do in two sentences, the map of the tracks and the themes that connect them (ADR 0023), the tracks as a list with their headline result, the sign-up |
| `/tracks/<slug>/` | Assay page, one per track | Headline result, the explainer, findings, the recommended stack, sources, a link to the lab |
| `/labs/<slug>/` | Lab | The interactive experiments for one track (one long page; its contents list is local) |
| `/findings/` | Findings | What holds across tracks: combined stack, briefings, capabilities, timeline, claims |
| `/inform-my-stack/` | Inform | Recorded runs on made-up products (ADR 0029); the live feature in the platform variant |
| `/stacks/` | Stacks | What a Stack is, each Stack with its flow, defaults and lab results, the independence rules, questions. Each is free and open source, shown with its install command |
| `/pricing/` | Free and open source | One short page: the research, every Stack and Assay Platform are free and open source under Apache 2.0. Linked from the footer, not the top menu (2026-12-28) |
| `/about/` | About | How we test, independence rules, reading a verdict, terms |
| any other path | Page not found | `404.html`: what to read instead (ADR 0021) |

- Site navigation has at most six items and is the same on every page, labs included. About sits in the footer's
  Site list, not the top menu.
- The items are Signal, Tracks, Stacks, Platform and Stories (Pricing left on 2026-12-28, when selling ended). Read left to right, they
  say what the lab does: the feed claims, the lab measures, the winner ships as code, Platform runs it on your work,
  the story explains it. Findings sits under Tracks and Inform under Platform; both keep their pages.
- Each label is a link to its section. On a large screen a mouse opens its panel on hover (`src/site-menu.tsx`): an
  opening line that says what the section is, one or two groups of links with a one-line outcome each (at most five,
  then "All …"; the ten tracks are the exception), and ONE card on the right. The card is evidence, never decoration:
  a real thing drawn from the same data as the page it opens (the track map, a read's calls, a Stack's diagram, the
  price ladder, a book's cover). Under `lg` the row gives way to one Menu button (`SitePhoneMenu`): the six menus as a
  list that opens in place, a section at a time, each with its opening line as the link to the section and every
  group under it, so nothing a wide screen reaches by hover is missing on a phone. Under `sm` the account link is the
  menu's last row.
- A menu's hook says what the reader gains (owning every Stack together), not what goes wrong.
- The hub and every lab register the same menus (`apps/hub/src/site-menus.tsx`; a lab imports
  `@stackassay/hub/site-menus` in its `main.tsx` and `@stackassay/hub/site-menus.css` in its `index.css`, and a test
  checks every lab does).
- Assay Platform's header uses the same component and data; Your lab stands where the site has Platform.
- A page longer than three screens gets a local contents list (anchors), kept separate from the site navigation.
- Every page has its own `<title>` and description, so links in email and chat preview properly.
- A new track adds `/tracks/<slug>/` and `/labs/<slug>/`; `pnpm --filter @stackassay/hub gen:pages` writes the
  HTML entries and a test fails if one is missing.

## Layout and surfaces

- Max width 72 rem for reading pages, 80 rem for labs; 16–24 px gutters; 64 px between sections. Paragraphs keep a
  48–50 rem measure; lists, tables, grids and figures use the full width rather than leaving half the screen empty.
  Long reads put their contents and downloads in a sticky rail beside the text on wide screens (`AppShell` `rail`).
- Page header: breadcrumb (Home / Tracks / Generative UI), display title, one-paragraph lede. No kicker.
- Lists before cards. A set of items with the same fields is a list or a table; a panel is for one tool or one
  result you interact with. Never nest panels.
- Panels: white surface, 1 px `line` border, 6 px radius, no shadow. The selected one gets the `highlight` tint and
  an `accent` outline, all the way round.
- Floating overlays (the Platform Guide) may take one neutral shadow (`0 4px 16px` of `ink` at 8%) over the panel
  rules, because they float above the page. Never a coloured shadow, a glow or a blur (T11), unless using Apple
  liquid glass design (founder, 2026-12-09): a small surface that floats over the page may be glass, a half-white
  fill with the page blurred and saturated behind it, a lit top edge and one neutral shadow. Today that is the Ask
  and Guide layer's card and pill (`GLASS` in `src/assist.tsx`). Never glass on a surface that holds long text or
  stands beside the page (the open panel stays solid), never tinted, and each one carries `data-tell-ok="T11"`.
- Numbers lead in prose: "Four harnesses solved all 168 runs; cost per solved hard task ran from 0.24¢ to 1.19¢."
  A big standalone number is for one result per section at most, with its unit and source beneath.
- Diagrams use the scene grammar (`@stackassay/scenes`, renderer v2, ADR 0022): one 2:1 dimetric projection; each
  entity a glyph from a few primitives on one footprint with an icon that says what it is; heavy outer silhouette,
  light inner edges; labels upright, in front, never under a glyph; links along the two floor axes; a step's flows
  as dashed lines moving toward the destination with an arrowhead while the rest dims; still under reduced motion.
  The 3D view always shows its navigation dial and never takes over page scrolling.
- Isometric pictures share one floor, the blueprint (`blueprintSvg` and `BLUEPRINT_CSS` in `@stackassay/scenes`; the
  `.lk-blueprint-band` class for a section background): a pale blue plane on the two floor axes, a line on every
  cell edge and a fainter one through each cell's middle, run past the frame and washed by a radial mask. Framed
  pictures (Stacks, case studies: `CaseSnapshot` from `@stackassay/scenes/snapshot`, shared with Assay Platform) use the `fill` wash on a white canvas with a hairline border and
  6 px radius, the grid edge to edge; the interactive explainers' iso view uses `quiet` (lighter, fading to
  nothing, so flows and dimmed parts stay legible and the drawing never reads as a box inside its panel); a
  section background (the home hero) uses the band, fading at every edge. Flat 2D, sequence, charts and 3D views
  stay plain. Parts in a small picture sit two cells apart and zigzag left to right; labels sit below the glyph's
  footprint with padding (a white chip or halo), never across a glyph.

## Components and motion

- Buttons: primary is ink on paper (`bg-ink text-bg`), 4 px radius; secondary is a bordered surface. One primary per
  view. Labels are verbs, no glyphs.
- Secondary actions (Read the assay, Open the lab, Read every run, Markdown, Copy as Markdown, Open in Claude,
  Download PDF) are action pills (`ActionLink`, `ActionButton`, `ActionRow` in `action.tsx`; `.lk-pill` in
  `theme.css` for pre-rendered HTML): rounded-full, a hairline border on the surface, a 15 px Lucide icon (stroke
  1.75) before the verb, the icon turning accent on hover. Round, so they never read as the rectangular CTA buttons.
  A link inside a sentence stays a text link. Icons come only from Lucide (ISC, pinned), never drawn ad hoc.
- Status is a word in a colour (`ai`, `warn`), with a small square marker if it sits in a list. Status pills are for
  filters you can toggle; action pills are the rounded secondary actions above.
- Motion is functional: packets moving along a link, a value counting to its result. 150–300 ms ease-out, and none
  under `prefers-reduced-motion`. No entrance fades, no hover lift.
- Every interactive diagram has a text alternative and keyboard steps (arrow keys, Back / Next).

## Brand mark

Four plates in the site's 2:1 dimetric projection, stacked into a cube, with a white origami star lying on the top
plate, turned 45 degrees so its top arm points along the plate's north-east edge (ADR 0036). The plates run cool to
warm: accent blue, teal, ochre, brick (`brand-plate-1` to `-4`). Those four colours belong to the mark only: never
text, fills, chart series or track markers. The star's facets are paper white to a cool light grey, lit from the front
left like every scene.

- One source: `markSvg()` in `src/brand.ts` (plain paths, no fonts or ids). `AssayMark` renders it; `pnpm --filter
  @stackassay/lab-kit build:brand` writes the favicons, app icons, manifest, press kit (`/brand/`) and social avatars
  and banners from it, and a test fails when the favicons on disk are stale.
- Lockup: the mark beside "Stack Assay" in the display face, the mark about 1.8 times the cap height. On ink, the same
  colours; greyscale versions exist for one-colour uses.
- Freestanding on paper and white; on a rounded ink tile or a full-bleed ink square for avatars and app icons.
- At 16 px it reads as a striped cube; the star needs 32 px or more.
