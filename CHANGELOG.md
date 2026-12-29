# Changelog

Code-complete features and fixes in this repo, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/): **Added**, **Changed**, **Fixed**, **Security**, **Removed**.
There are no version numbers yet, so entries are grouped by the date they reached `main` (merging into `main` deploys
the public site). **Unreleased** is work that is committed on a branch but not yet merged.

Add a line in the same commit that finishes a feature or fix. Write for someone using the site or the labs, link the
ADR where there is one, and keep founder-only material out (ADR 0024).

## Unreleased

### Removed

- **Stack Assay no longer sells anything (2026-12-28).** The research, every Stack and Assay Platform are free and
  open source under the Apache 2.0 licence, published by Orionfold LLC. Gone from the site: checkout and the Stripe
  and Paddle code, every price and Buy button, the Pricing menu, proposals, Terms of sale and Refunds, and the
  licences, keys and billing in the account. `/pricing/` is now a short "Free and open source" page, and the old
  checkout, proposal, terms and refunds addresses redirect to it. Stack and Platform pages show the install command
  from the public npm registry and a link to the source. The account keeps a reader's saved read, calls, kept items,
  asks, stories, passkeys and email choices. Privacy no longer describes payments.

### Changed

- **Home**: Assay Platform now sits right under the opening, as one isometric picture beside its pitch (2026-12-29). The picture shows every track on one deck, wired to your projects, with the tracks that have a released Stack tagged. The layout is the opening's the other way round, picture left and text right. It replaces the 3D model of one lab result and the Platform band lower on the page; the 3D model stays in its story.
- Every page loads a third less script: 572 KB compressed in place of 871 KB. The stories' full text was in the script
  of every page and now stays in each story's own page, and the account, checkout and email pages load their code only
  when opened. `check:site` fails when a page's scripts pass 620 KB.
- **After buying**: the licence page lists every command from the install to the first check, and says whether the
  Stack needs Docker. It stopped at the install before, and told Model migration buyers to start Docker, which that
  Stack does not use. A checkout that does not load now has a button to try again. The steps say what a missing licence
  key looks like in npm, and that the first image build can take several minutes.
- Agent simulation 0.5.3, Model migration 0.4.1 and Assay Platform 0.9.4 released. On a Stack's station the Guide's journey asks for the outcome the work serves as its second step, each setting carries one short line under its label, and the fields over the idea briefs stay on one line at any width, as they do on the Ideas listing.
- Agent simulation 0.5.2 and Assay Platform 0.9.3 released. Agent simulation takes a run by its bare name in `sim triage --run` and `sim fidelity --run`, and estimates a run from what the same domain cost here before, where it has run. Platform offers Agent simulation at set-up and under Choose your Stacks again.
- **Home and Pricing**: the second of the two ways in now speaks to a company that uses AI in its own business and whose team builds on Claude Code or Codex. The home hero gains a line for such a company with a link to the proposal page, and the pricing copy says a proposal is how to buy by invoice or purchase order.

### Added

- **Proposal** (`/proposal/`): one itemized request a company can carry into an approval. Stacks and Assay Platform are priced by the year from the pricing page's prices; a block of 10, 15 or 20 hours with the founder (advisory, training or set-up help) and discovery for a custom build are lines with no price, each priced after a first meeting. The page shows the estimate beside the choices and the same request as a document to print or save as a PDF. Sending stores the request on the licences Worker with a number and emails a copy; a request is never an order. Linked from the pricing page, each Stack's page, the Platform page and the footer. Terms of sale and Privacy say what a request is and what it stores. Time with the founder is the first section, ahead of the products.
- **Roles** (`/roles/`, `/roles/<slug>/`): 22 role profiles, each a short list of jobs traced across eras in the words of the people who do the work and the companies hiring for it. Every line carries a quote found word for word in the page it cites, with publisher, date and link. Each role lists the idea briefs its jobs answer, each brief lists the roles whose jobs answer it, and Roles is in the Ideas menu. The people pictured are AI-generated models. Data in `packages/tracks/src/roles.ts`; a role's full record loads only on its own page. On 11 role pages, a job that Manav Sehgal's published works show says how many, and links to those works on his page.
- **The founder's page** (`/manav-sehgal/`): Manav Sehgal's published work read line by line, with a grid of findings, a timeline of 203 works, panels that scroll beside each work's card and a numbered index. It is linked as Founder from every page's footer. The site audit can now mark a decided accessibility exception on an element (`data-a11y-ok`), as it already could for a design tell. Under the summary, one link to request time with him through the proposal page. A grid sets the jobs of 11 roles against the works: one square a job under New, Changed, Unchanged or Fading, the number of works that show it, and the works listed beside the grid when a square is selected.
- **Footer**: every role profile is listed in two columns where the description of the lab stood; the word mark and that description now run across the top, and the Site list is in two columns, with Roles in it.
- The agent simulation Stack is back on sale, at 99 US dollars a month or 990 a year per instance. Off sale since
  2026-11-30 until it ran a buyer's own agent and could fail a release; the idea briefs that need it now list it as
  ready today.
- Agent simulation 0.5.1 and Assay Platform 0.9.2 released: a baseline carries the known-worse arm and the worked
  example leads with its gate; a station played as a recording in Platform lists the idea briefs on Set up.
- The agent simulation story's Parts 6 and 7 are rewritten against the released Stack: your own agent behind its own
  address, the baseline and the gate, and the station screen by screen on a real run of the worked example, with
  seven shots. The Stack's entry on the Stacks page says what version 0.5.0 does. The story's book is rebuilt.
- The station recordings on the site open Set up on the idea briefs too: both recorded stations list the researched
  briefs by field with their first reads and the brief in view, each linking to its brief. A recording writes
  nothing, so the tile says what one press does on your machine.
- Stations start from an idea brief. Set up on a station opens with the idea briefs as the home page draws them
  (field, the briefs with their three first reads, the brief in view), one press starts the repo's outcome from a
  brief, and the station's title names it on every screen. Each brief's outcome file (`/ideas/<slug>.outcome.json`)
  now carries its listing, `card`: who pays, why now, the risk, its fields, its reads and the person shown with it.
- Station Settings in short lines: a label and its control per row, with what a setting means in the Guide beside
  the form. The Guide's sections fold, and a Guide card that opened by itself fades after a few seconds.
- Design rules: backdrop blur is allowed on small floating surfaces that follow Apple's liquid glass (the Guide's
  card and pill), each marked as an exception to T11.
- Ask on a station: the no-go answer says so when the pass rate fell, the next step matches the verdict's button,
  and the answer on simulated users leads with the ones whose scores count.
- A station reads at a glance. Its header is one row. The two switches are dropdowns on the journey's row that name
  where they stand and open on each stop with a line on what it allows, and a copy without a licence is a word in the
  header that opens on what it means. The verdict stage opens on one row, the verdict with its count and its next
  step beside quality, time and cost, with the reasons one click under it. The choices after a verdict are cards,
  each with what trying it costs. The model run today and the one it is set against carry one mark each on every
  part of the stage.
- A station's Settings can start the outcome from an idea brief: a searchable list of the outcome files the Stack's
  release carries, on a buyer's machine. The site's recording does not show it.

- An outcome file for each researched idea brief, at `/ideas/<slug>.outcome.json`. It carries the brief's outcome,
  the check it names and what the work sells for today with the pages that price rests on, in the form a Stack
  reads to set a run's result against a bar. A slot no page stands behind is empty and says why. Each brief links
  to its file under What they pay, on the page and in its Markdown copy.

- The Model migration station lists a new command, From an outcome to an answer. It takes the steps a repo still
  owes in order, with one spend stop, and its estimate spends nothing.
- The Agent simulation station's recording carries each agent as quality, time and cost, the agent's own without
  the simulated customer, and the outcome and its bar in Settings.
- The Agent simulation station's verdict stage draws each agent's quality, time and cost as a row of one table,
  with the trade between agents in a sentence under it (`CornersTable` in `packages/station/src/triangle.tsx`, for
  any Stack that compares more than two set-ups). Its trust table gains a column for the known-worse arm when a
  repo ran it, and the page and Ask say which simulated users are trusted on it.
- Every station can show a result as quality, time and cost (`packages/station/src/triangle.tsx`) and carries the
  outcome and its bar in Settings (`src/outcome.tsx`), the repo's shared outcome file as a form where every value
  says what it rests on. Model migration's verdict stage draws the three tiles under the verdict, and its Set up
  opens on what the switch is for. The site's recording shows both with no bar on file.
- Model migration lab, Experiment 9, How few calls settle a switch? Plans that make fewer calls, replayed on the
  4,400 stored answers and set against all four trials: a no-go ended at 127 of a candidate's 400 calls on average
  with the same verdict, a go needed every call, and one trial of every case never named the wrong model as better
  (`pnpm --filter migration-lab build:run-plan`, free and offline).
- The Model migration station reads a switch by job. The verdict stage gives one sentence on where the candidate
  gains and loses under the verdict's own words, and a table by job (cases, before and now, lost, fixed, steadied,
  unsteady now, cost a call) where a count opens its calls; a job under twenty cases is given in cases, never as a
  percentage. The run stage adds a row a job, "What needs you" lists what the model you run cannot do yet with the
  candidates that pass each call, set up names a second way in (a new model arrived), and Ask has a prepared question
  on each. The go or no-go and the six steps are unchanged, and a state document from an earlier Stack draws as before.
- The agent simulation Stack's station (branch `sim-station`, not yet on the site): the lab's grid of three agents
  under five simulated users as a recording in six steps (set up, the tasks, the run, the verdict, the fix, the gate),
  failed conversations in their own words with the cause the Stack's rules name, prepared questions in Ask, and the
  same screens on a buyer's own files. The Stacks menu lists a station only while its Stack is on sale.
- A Stack's station on your own machine states an estimate before a typed question is asked, keeps Ask's thread and a
  finished plan across a reload (each kept answer is checked against its records again), and moves a plan's spend line
  while a paid step runs. The cases panel says when its proof is worked out live and not yet on file. The site, its menu,
  the audit and the station's host build now take every registered station from one list, ready for a second one.
- Signed in, you are not asked again (ADR 0043). Forms on the site take your account's address instead of asking for
  it, and a name or company you gave once is not asked again. The account's Tell us more about you keeps your name
  and company, and checkout starts with them filled in. An ask made while signed in counts in one press, with no email
  to confirm; signed out, the confirmation email says what you asked for.
- Your stories (ADR 0043). Where you are in each lab story is kept with your saved read, so another device goes on
  from the same place. The header's panel lists up to three stories you are in the middle of, and the account lists
  every story you opened, with the parts you read.
- Signal's read at a glance shows each claim's words in its cell, with one icon per call and per public record
  reading across Signal. Your own read is its own section, and the read closes on Assay Platform beside a real
  Platform screen. A Stack page closes Other Stacks with the same Platform section, and a story's release history
  folds the earlier releases under the latest.
- Ask the lab (ADR 0043, train D). Where a page shows a gap, one link asks for it in place: a claim on an idea brief that
  no page bears out yet, who can stop a brief, an untested claim of a Signal read, a watched trend, more briefs in a
  field, and a Stack that is not on sale. Each ask's standing comes from the site's own data in `/data/asks.json`, and
  the account's Your asks lists every kind with a link back to where you asked. An idea brief also takes "Tell us what
  we missed": one line, a link to a page that shows it and your consent, read by us before the brief changes and never
  shown on the site. Privacy covers both. On phones, Signal's watched trends and its data examples no longer run off
  the screen.
- The account as a home (ADR 0043). The overview opens on what changed on what you hold since you were last here:
  a brief you saved, a claim you called, a part you asked for, a Stack you own. Your machine draws the parts your
  shortlisted ideas need, where each stands, which you own or asked for, and what covers the ready ones. What we hold
  about you lists every fact you gave with where you gave it, each one removable. Your ideas draws your read against
  ours per question. A brief and a Stack page ask what you build with; on a brief, "Not yet" brings the help form
  first. The email for changes to your saved read now covers claims you called too.
- Reading a long page (ADR 0043). Select words in a story or a Signal read and one bar offers Keep, Copy with source
  and Link to this. A story's contents list marks the parts you read and says what each part holds and how many
  things you kept in it, and the page offers to go on from where you stopped. Every number in a story's prose opens
  to its record: point at it or press it for the experiment or the source it came from, with a link. A Signal read
  opens with the read at a glance, one grid of our calls against the public record with a mark per claim.
- Keep and Your call (ADR 0043). Each claim on a Signal read has its own address, a Keep press, a link to copy and
  Your call under ours: Decide, Test, Watch or Ignore for your own business. The close of a read lists your calls
  beside ours. Keep is also on each key finding, figure and table of a lab story, on a track, a Stack and each row of What AI can do. Calls and kept things live in your
  browser until you save, then with your account, which gains Your calls (marked when our call, verdict or the
  public record has moved since) and Kept (in the words it had that day), a Markdown file of both with every source,
  and a place in the JSON download. An address that only made an ask can now sign in and see Your asks.

- **Roles for agents and answer engines**: every role profile has a Markdown copy (`/roles/<slug>.md`, and `/roles.md`
  for the list) with each job, every line, its quote and its source; `llms.txt` lists all 22, `llms-full.txt` carries
  them, and each role page names its copy in its head.

### Changed

- **Deploys**: a push to main is live in about half the time. The browser audit (accessibility and design tells) runs beside the deploy on the same built site, and `pnpm preflight` runs the whole chain locally first: a pre-push hook refuses main without its green stamp for that exact tree (ADR 0016, amended).
- The site audit (`pnpm audit:site`) opens four pages at a time, each in its own tab with the same checks, and prints
  and records them in the same order as before; `--jobs <n>` or `AUDIT_JOBS` sets how many. On 167 pages it took about
  2 minutes where one at a time took nearly 8.

### Fixed
- stackassay.pages.dev now redirects to the same page on stackassay.com, and a confirmation no longer shows an error
  under You are subscribed when your email settings cannot load.
- A Signal read whose headline ends with a period no longer reads "arithmetic.: AI agents" where apps list the
  site's content; the headline and title read as two sentences. Assay Platform 0.8.2 carries it, with Keep and Your
  call, Signal's grid and the reading aids on stories, and new product shots of the release.
- Signed in, Account opens on hover too: it and your read's button beside it open one panel, your read on the left
  (ideas, what you bring, shortlist, stories, calls and kept) and the account's other sections on the right, with
  nothing listed twice. With little in your read
  the panel is one narrow column, and it shows no zero counts.
- Signed out with a read in this browser, the account page asks for your email once: the sign-in link also saves the
  read to your account, with the weekly email as its own unticked choice. It used to show a second Save form.
- A menu row with no line under its label sits centred on its icon; in the account panel's Also in your account the
  labels sat above their icons.
- Sign in with a passkey (ADR 0044). Signed in, What we hold on the account adds a passkey, kept by your browser or
  password manager behind your fingerprint, face or device PIN, and lists each one with Remove. The Sign in form puts
  both ways in side by side, a passkey on the left and the emailed link on the right, which stays the default. The
  Privacy page says what a passkey keeps.
## 2026-12-07

### Added
- Twenty-two more idea briefs say how many of their buyers a register counts, under Who pays: the Bureau of Labor
  Statistics' 2025 counts by industry, the Census Bureau's count of businesses with no paid employees, and registers
  read on their own pages (the Environmental Protection Agency's water systems, the National Center for Education
  Statistics' public colleges and students served under the disabilities education act, the Internal Revenue
  Service's current PTIN holders, California's nonresident pharmacy licences). Each note says how the register
  differs from the brief's buyer, and each change is in `/ideas/changes.json`.
- What you ask the lab for is kept and shown back. The ask form on `/what-ai-can-do/` sends the ask with your address
  as a record of its own, its chip reads Asked once you have asked, and a part the lab has not packaged carries "Tell
  us you want it" on every idea brief that needs it. A signed-in account has Your asks: each ask with the day and
  where it stands (asked, the part's own standing once the lab takes it up, or out with what answers it). No count of
  who else asked is shown. The list of what can be asked and where each stands is `/data/asks.json`, written from the
  rows and parts themselves. Privacy says what is kept.
- Who can stop it, on three briefs: the takedowns brief adds Meta's terms on who may report a trademark and what
  Etsy's policy says about bad-faith reports; the seller reinstatement brief states what Amazon's agreement with
  sellers says about a third party the seller has authorized; the dental eligibility brief states what MetLife's
  legal notices say and do not say. A brief names the first and the last day its terms were read.
- The dissertation formatting brief shows what its buyer count rests on: the two agency pages behind it open from
  the Buyers chip, with what they count and what they leave out.
- The Ideas page says what sets the order of the briefs (`/ideas/#order`, under How we read an idea): which answers
  are scored from the pages we read by a model that did not write the brief, the limit on an answer with no page read,
  why the number of sources does not rank a brief, and when a source is due a re-check.
- Assay Platform 0.8.1: Signal can give a claim the call to decide on the public record of a lab read it cites, when
  that record reads one way from two or more publishers of data, studies or first-hand reports. The claim keeps the
  verdict untested and says what it was decided on.
- Two more lines under Who can stop it, each settled by a third reader of the same pages where two had differed: Uber
  Eats on the restaurant disputes brief (its terms bar a shared sign-in) and Etsy on the seller appeals brief (its
  pages are silent on who prepares an appeal). Each line says what the terms do not name.
- A Signal read on AI agents that prepare tax returns (`/signal/agentic-tax-preparation/`): six claims from this
  season's launches by Intuit, Byron, Wolters Kluwer, Marble and Thomson Reuters, each with a call and the public
  record for and against, from ten public sources. It is the first read whose claims are about a field other than
  security or software, so "Where this read meets a business" lists the five idea briefs in tax. The Signal demo is
  recorded for it on the three businesses. A claim may now carry Decide on the public record alone, and the words
  under Decide on every read say so: "Recorded runs or the public record already say enough to set a default."
- A Signal read says where it meets a business by what its claims say. A claim may name the fields of work and the
  model capabilities its own sentence is about (`bears`, on ten claims across the four reads; only what two readers
  each picked from the sentence). "Where this read meets a business" lists each such field with its claims and its
  idea briefs, and quotes a brief's own task where it is of the kind a claim is about. A shared capability without
  the field lists nothing. The briefs that share a part the read checked stay listed below. The rule and each
  claim's `bears` are in `/data/signals.json`.

- Assay Platform 0.8.0 release notes on `/platform/` and Account: the idea briefs inside Platform, Start from your
  read, Home on the brief a business starts from, Inform on your own version of a brief, and Signal's line on where a
  read meets your business. The Platform page's screenshots are retaken on 0.8.0, with their alt text.
- The demo on `/signal/` is recorded again for the three older reads on their fuller sources, so all four reads
  replay with the sources their pages cite; "How a read works" tells the new recording of the letter read (17
  sources, 47 references, eight claims, two problems caught on the first reply).
- A brief's page says what the sources on its rows found: up to five lines under "Can today's AI do this work?" on
  63 briefs, each written by an AI model from the sources behind the brief's rows, checked by a program against the
  source it cites and read by a second AI model, with a link to every source on the row. The lines are in each
  brief's Markdown copy too (`packages/tracks/src/idea-words.gen.json`, never edited by hand).
- The content manifest (`/data/manifest.json`) lists every idea brief with a content hash, so an app that carries
  the briefs can tell when one changed.
- The read a reader downloads from their account ("Download my read") can start an Assay Platform instance: the
  shared profile holds the brief a business starts from and what the reader brings, and a parser reads the file
  without keeping the account's address.

### Fixed
- The help form on an idea brief is filed as a help request for that brief (it went out with no topic and arrived as
  an enterprise inquiry).
- The account's views, a field picked on the Ideas page, Match switched on or off, and an ask picked or pressed now
  count as steps in site analytics, by name only, as the other steps do.

## 2026-12-06 (afternoon)

### Added

- Every Signal read now shows the public record beside the lab's verdict on a claim: the read's sources for and
  against, each marked as agency data, a study, a first-hand report, a company's own claim or an opinion, and a
  reading (for, against, split or thin) computed from them. Only data, studies and first-hand reports count toward
  a side. The four reads on file carry it, with 41 sources added and each confirmed on its own page; the Markdown
  copies and `/data/signals.json` carry it too.
- A fourth Signal read, "First principles start with who pays" (`/signal/ai-company-first-principles/`): an
  investor's post on building an AI company from first principles, eight claims with a call each, read against
  nineteen public sources for and against (the Census Bureau, a Federal Reserve note, working papers, BCG, Epoch AI,
  Meta, NIST, and named companies' own figures marked as such). Claims to test link to the idea briefs, and the
  read lists the briefs that need what it checked. A source's date may now be a month when the source gives no
  day. The recorded demo on `/signal/` has the read for its three businesses.

### Changed

- **Email forms.** The list form on each Signal read now spans the page's width, like the one at the foot of a page.
  A book's page keeps its own form and no longer shows the list form under it.

## 2026-12-06 (morning)

### Added

- **Ideas: what fits you.** Once you say which field is yours, a press beside the Ideas listing's title opens
  your field, puts its briefs first and says on each row what its work still asks of you: nothing more, a licence or a registration
  the rules ask for, a signature from the buyer or a named professional, or that we have not read its rules yet. It
  sorts by facts and gives no score, and it runs in your browser from your own answers. The same line shows on
  your ideas in the account, and the rule is in `/data/ideas.json`.
- **Idea briefs: who signs.** On a brief whose result the buyer or a named professional signs, you can say whether
  you can sign it, work with someone who can, or neither.

### Changed

- **Ideas: the fields stay on one line.** The listing shows as many fields as fit beside All fields, and the rest
  are under More fields.
- **Idea briefs: "Did this work before" and "Know people who buy it" are kept by field.** Said on one brief, they
  used to be said back on every brief. They now hold for that brief's field only. An answer saved before this
  change is read as said for the fields you called your own.

## 2026-12-06

### Changed

- **What AI can do, four more sources** (`/what-ai-can-do/`). Document intake, a part 47 idea briefs need, is now tied
  to the Vision row by two public document-parsing benchmarks, with how specialised parsers compare with general
  models on the same pages. METR's Q4 2026 update is read in full, and the Anthropic Economic Index's 2026 reports and
  task tables replace figures that had passed a year old. 128 citations from 8 sources; 20 of 60 cells stand on two or
  more publishers, up from 10. A page read twice is listed once.

### Fixed

- **Why now, a date that had passed**: the trend "Models are retired on a schedule" on the home page and in
  `/data/trends.json` gave Claude Sonnet 4.5's retirement date, November 30, 2026, as still to come. The line now
  reads it as a date that was set, beside Claude Opus 4.5's, January 22, 2027.

## 2026-12-05 (evening)

### Added

- **Who can stop it, on seven idea briefs.** Where a business depends on a company that can close the door on it (a delivery app, an insurer's portal, a marketplace, Google), the brief's "What could sink it" tile now says what that company's own published terms say about an outside service doing the work: they bar it, allow it with conditions, or are silent. Each line links the page we read and carries the day we read it. Two readers gave each standing from the same page, and a line shows only where they agreed. It is a fact beside the risk, never a score, and it is not counted in a brief's sourced claims. Also in each brief's Markdown copy, its sources file and the ideas dataset.

- **What AI can do, row by row** (`/what-ai-can-do/`). The page behind the claim every idea brief makes, that
  today's AI can do its core task: twelve things a model does by itself, each with five claims (the work needs it,
  how well models do it, where they stop, what answers that, how much it helped), every cell with its sources and an
  empty cell left empty. A heatmap of all rows shaded by how well each cell is sourced, with a side panel to pick a
  brief and light its rows; an explainer of the whole in eight steps; the parts teams build around a model with the
  briefs that need each; what each field asks of a model; the sources. No figure describing a date more than a year
  back is kept. Markdown copy and `/data/capabilities.json`.
- **On each idea brief**, a tile "Can today's AI do this work?" before the parts: the same heatmap with the brief's
  rows lit, and the brief's own words quoted where two readers matched it by its task. Each part now says what the
  lab publishes to decide with and ships to deliver with. The "AI can do it" claim links to the tile, and on six
  briefs it now reads "Sourced in part".
- **Home**: "Can today's AI do the work?", the map with matched ideas to pick. **Signal reads** list the businesses
  that need a part the read checked, and those parts list the read. **Stack pages** count the briefs that need the
  Stack beside its buyer explainer.
- **A fifth kind of recorded change on a brief**: a part added to what the idea needs, after its list was read
  against the brief's own words. Two briefs gained a part this way.
- **Ask for what the lab has not built.** On `/what-ai-can-do/`, a row with nothing published to decide with or
  nothing shipped to deliver with, and a part the lab has not packaged, now carry "Tell us you want it". The link
  opens a form on the page with that ask picked; an address joins the list and the ask is counted.

### Changed

- **The dental eligibility brief no longer asks for "Fills in the web forms".** Three insurers' own terms bar automated access to their sites without written permission, so the part came off the brief's list and its risk line names them. The change is in the brief's change record.
- **A "platform" in a brief names its kind.** Where a brief said "platforms" for marketplaces, booking sites or Google, it now says which, so the word is not read as Assay Platform. Wording only on nine briefs; no score or claim moved.
- **Ideas page.** "What these ideas ask of the machine" moved to the new page; one line and a link remain. Home
  sections alternate backgrounds, and "A thousand idea briefs" states what is on file from the data.
- **What AI can do: Row by row is one viewer.** A tab per row in place of a long list of cards; a claim opens to
  its first citations and the rest on asking. Links to a row from the map, a brief or the home page pick its tab.
  A row that cites a lab track's finding now lists the Stack built on that track to deliver with. The explainer
  draws each line's label once, on the step where the line is active.
- **Footer tagline.** It now speaks to both jobs: idea briefs that show their sources to decide what to build, and
  Stacks and Platform to deliver it.
- **Footer.** "Ideas by Fields": every field of the published briefs, in two columns, each opening the briefs in
  that field.
- **Ideas page.** The briefs-by-email form runs the full width of the page, and the footer's sign-up form is left
  off there, since the page asks once already.
- **Two ways in.** On the home page, "Start from the stack" now opens the Stacks page. The Stacks and Platform
  pages no longer carry the section.
- **Every idea brief matched to the rows it needs.** Each of the 66 briefs is matched to the capabilities its own
  words name, by two readers, and counts a row only where both picked it. On 63 briefs "Today's AI can do the
  work" now reads sourced in part, with the pages behind it; on 3 the readers shared no row and the claim stays
  our judgment. Every brief's parts list was read against its words: 19 parts added on 18 more briefs (a person
  signs off, on most), each recorded in `/ideas/changes.json`, and places in the list moved with them.
- **A part can come off a brief.** Where a brief's own words rule out the work a part does, the part leaves its
  list and the change is recorded in `/ideas/changes.json`, worded "We took ... off the parts this idea needs".
  The first: "Fills in the web forms" on the delivery-platform disputes brief, whose outcome has the restaurant
  file itself and whose risk line says the platforms bar a third party in their portals.
- **Ideas browser.** One button, "Get started now", which opens the brief from its top.
- **Footer.** The count of tracks and primary sources moved from every page's footer to the Tracks page, where it
  says what cites them. The footer's last section is one row: legal links, the Orionfold credit, the copyright.

## 2026-12-05

Everything that reached `main` from 2026-12-03 to 2026-12-05.

### Added

- **Ideas: how much of each brief is sourced.** The Ideas page has a Sourced column (how many of a brief's eight
  claims rest on a source we read; press it to put the most sourced briefs first) and a section that counts the
  claims sourced across every brief, the different pages listed, the prices replaced after reading, and each claim
  across the briefs by where it stands. Each brief's Where this stands tile leads with its own count, the pages it
  lists and the day it last changed. Every figure is counted from the brief data
  (`pnpm --filter @stackassay/tracks sync:idea-research`; a test fails when it is stale).
- **What licence or standing an idea's work needs, sourced on 48 briefs**: under Who could build this, a brief now says what the rules we read ask of someone selling the work (a licence or stated qualification, a registration or bond, a condition on how the work is done or paid, a signature that stays with the buyer or a named professional, or no credential), and opens to the rule in a few sentences with the pages we read. You are asked whether you hold it only where the rules ask for a licence or a registration. Seven more briefs read "Searched, nothing found". The Markdown copies and `/data` carry the same.
- **Buyer counts from registers on five briefs**: the buyer claim opens to a count read on a register's own page (the Bureau of Labor Statistics, California's charity registry, a distributor's and a trade body's own figures) and says how the counted population differs from the brief's buyer. Each stands as sourced in part.

### Changed
- **Two idea briefs corrected against the rules we read**: the delivery platform disputes brief now says the service prepares each dispute and the restaurant files it, since DoorDash bars third-party filing and Uber Eats takes disputes only from the restaurant's own admin and manager users. The Medicaid home care billing brief drops the share-of-collections price, which 42 CFR 447.10 bars where the service receives the payment; its price claim now reads sourced in part, with the rule's page listed. Scores and order are unchanged.
- **Idea briefs, ranked on what the sources say**: three answers a source can settle are now scored from the pages we read, by a scorer who is not the brief's writer: whether people already pay for it, whether the field is open with no leader (a new, twelfth question on every brief), and the price against doing it by hand where published prices replaced our estimate. An answer with no page read behind it is capped. The briefs are listed in the new order, and what moved on each brief is in the record a saved read reports.
- **What our emails say about tracking**: links from the weekly email to this site now carry campaign tags that say which email they came from, the same for every reader, with no redirect. Emails and the email settings page say "No tracking pixels", and Privacy says what the tags are.

### Added
- **Your account says what changed on an idea you saved**: when a brief in your saved read changes, its row under Your ideas says what changed, in the brief's own words, until you open the brief. The overview card counts the changes.
- **An email when your saved read changes, if you ask for it**: a switch under Email in your account, off until you turn it on. At most one email in seven days, grouped by brief, with a link that turns it off. Privacy and the Terms say what is kept for it. The switch appears once the account service that sends it is live.
- **Each recorded change carries its words**: `/ideas/changes.json` now gives every entry the brief's name and the change as the brief words it, so the account and the email write the same line.
- **A record of what changes on an idea brief**: when a published brief changes, the change is written down with its date and served as one file, `/ideas/changes.json`. Four kinds count: where a claim stands, the stated price, our answer on one of the questions, and a part the idea needs becoming ready. The record starts empty and is never filled in after the fact.
- **Keep your read lights up when you are sent to it**: Save in the header's panel or under a brief's questions moves the page to Keep your read; the tile now shows in the selected colours for a moment and the email field takes the cursor, so the next step is where your eyes land. Still under reduced motion.
- **A saved read stays with its own address**: a read sent with Save moves into an account only through the sign-in link emailed for that read, so a read posted for someone else's address never reaches their account or their email choices. A read one address keeps leaves the browser when a different address signs in there.
- **The account opens on an overview**: signed in, the account page shows one card for your Stacks (each licence, its state and its latest version) and one for your ideas (the newest few, what you bring), with email, billing and help beside them. Each card is one step from its detail, a list at the side names the views (a row above on a phone), and the address carries the view (`/account/#stacks`), so Back works and a view can be linked. A new purchase still lands on its Stack's set-up.
- **Keep your read with a free account** (ADR 0042, which changes ADR 0038): on an idea brief, Save under Keep your read takes an email and sends a sign-in link, and your answers, what you bring and your shortlist are kept with an account that costs nothing. Nothing is sent until you press Save, and the weekly email is its own unticked choice beside it. Signed in, a change on a brief is saved as you make it and is there on any device; the header says where your read is kept. The account page gains Your ideas (each idea you answered on or shortlisted with your own read on its three questions), Download my read and Delete my read, and its sign-in now works for an address that saved a read as well as one that bought. Privacy and Terms say what is kept and why.
- **Your own read on every idea brief**: beside our answer on each of a brief's questions you can give yours (yes, mostly, partly, no, or don't know), and each of the three questions shows your read under ours. Under Who could build this, "Is this you?" on a field and what you bring (alone with AI agents or with a small team, done the work before, know buyers) change what the brief says back. Where this stands shows all eight claims at a glance (a source read, our model's judgment, or no source yet) and lists what is left to find out in your fourteen days, with the questions you marked don't know. Keep your read holds your counts, a shortlist and a way to clear it. Everything stays in your browser and nothing is sent to us; the Privacy page says so. Saving to a free account comes next.
- **Your read in the site header**: once you answer or say what you bring, a count sits beside Sign in ("3 answers on 1 idea") and opens a panel with your ideas, what you bring and your shortlist. On Ideas, a brief you answered on carries your count and a "Your ideas" filter lists them.
- **Sources on every idea brief**: the buyer, why they buy now, the price, each of the three questions' answers and what could sink it now say where they stand (sourced, sourced in part, found in a search and not read yet, searched with nothing found, our model's judgment, or not checked yet). A sourced claim opens to the pages we read, up to four, each linked. The Markdown copy of a brief and `/data` carry the same.
- Idea pages: the people are sharp where they are shown large. Each face has a larger file for the brief portrait and the home cast; thumbnails keep the small one.
- **Ready to buy today, on every idea brief**: beside the fourteen-day test, the Stacks on sale behind that brief's ready parts and Platform, each with its price and a Buy button, a plain line on who a Stack suits, and the refund. Under it, "Do you need help building this?" opens a short form for readers who want a builder or an agency; it promises no match or date, does not add the reader to the list, and the Privacy page says their details are not passed on without asking.

### Changed
- The pages read for an idea brief's claims load from a file per brief (`/ideas/<slug>.sources.json`) when a claim is opened, so no page carries every brief's sources. A brief's Markdown copy and `/data/ideas.json` also say where two more claims stand (whether today's AI can do the work, and the licence it needs).
- Seventeen idea briefs state published prices in place of our first estimate, which published prices contradicted. The first estimate stays on the page in a line beneath, with how the published prices sit against it. Three of them, where a free product does the same job, say so under What could sink it. A price that holds reads "in line with published prices"; one we could not find a published price for stays an estimate.
- Idea briefs are read against eleven plain questions, down from fifteen. Money within 90 days, reaching the buyer and starting without a licence left the score. Whether today's AI can do the core work is now a floor that every published brief clears. The team question now reads "alone with AI agents, or with a small team". Each brief's three reads are recounted, and every brief keeps its address and its place in the list.
- Idea pages: the label over a person's line names the work ("A week as a payroll accountant") instead of saying the person says it.
- Idea brief on a phone: each part of the machine is a stacked block (name, where it comes from, standing) instead of three narrow columns.
- The note that the people on idea pages are AI-generated models moved from the pages to Terms of sale (People on this site).
- **Two ways in on every product page**: Stacks, Pricing and Platform now carry the home page's two ways in (start from an outcome, start from the stack), each with the next step that page offers, and the Stacks page no longer speaks only to teams building with coding agents.
- **One main button for an idea**: the idea browser on the home page and on Ideas now says "Get started now" and opens the brief at its fourteen-day test, as the briefs do. It replaces "I would build this".
- **A brief's ready parts show what they cost**: beside a part that is ready today, the brief names the Stack's or Platform's price, or says free for the open research.
- **Pricing, what you are paying for**: one lab result for each Stack on sale, where it named Software factories alone.
- **"Every Stack in one licence"** replaces a count in the Platform menu card, which read as a contradiction beside the number of Stacks on sale.

### Fixed
- **Delete my read left an empty account behind**: on the account page, Delete my read removed the read, and the page then sent its now empty copy up a moment later, which made the account again with nothing in it. The page now stops following the account before it clears the read, and the Worker makes no account from an empty read, so after a delete nothing of the reader remains ([ADR 0042](docs/decisions/0042-reader-account.md)).
- **The account for a reader with no licence**: what you bring starts with a capital, and Help no longer says the email names your licences when you hold none.
- **An ended sign-in says so**: a sign-in lasts 7 days, and after that the header kept saying "Account" until the account page showed the sign-in form with no reason given. The header now says "Sign in" once the sign-in has ended, and the account page says it ended and asks for a new link (ADR 0038).
- **Inform reads without JavaScript**: `/inform-my-stack/` is written into its built HTML like the other pages, so a crawler or an answer engine finds its heading and text.
- **Search titles and descriptions that fit**: an idea brief's title is 60 characters or fewer (seventeen long names have a shorter title; the page's heading keeps the full name, and a test holds the limit), and the first story's description is under 160.
- **Ideas table note**: the line under the table no longer says scores run 0 to 100, since the table reads strong, good or early.

### Added
- **Idea briefs start with a way in**: each brief's main button is "Get started now", leading to a fourteen-day test with the parts that are ready, and a panel shows how fast the shared parts ship (releases per day over the last 30 days, from the release notes).

### Changed
- **The first read of an idea is in plain words**: three questions a first-time founder asks (will someone pay, can it grow into a real business, can you start it yourself), each answered strong, good, mixed or thin, with fifteen plain questions underneath. The numeric scores are gone from the pages and the Markdown copies; the read is labelled a starting point to check with the test.

### Added
- **Idea briefs for agents and from the parts they need**: every brief has a Markdown copy (`/ideas/<slug>.md`, index at `/ideas.md`), listed in `llms.txt` and `llms-full.txt`. Each Stack page and track page lists the businesses that need that part, with a link to the briefs.

## 2026-12-02 (evening)

### Added
- **Ideas, who is asking**: "I would build this" now offers one field for an address, and the ideas pages' forms send the brief and the field a reader picked with it, so the weekly email can carry briefs from their field. The privacy page says what is kept. New dataset `/data/ideas.json` (the published briefs: who pays, the price, why now, fields and parts), listed with the others.
- **Ideas**: a new first menu and section. `/ideas/` lists the idea briefs published so far by field of work (66 of a planned 1,000), each with its own page: who pays, what they pay, why now, three questions scored on a written rubric, the parts of the machine it takes with where each stands in the lab, and a first experiment. A model scored the briefs and prices are estimates; the pages say so. The people shown are AI-generated models, and the pages say that too.

### Changed
- **Home** opens outcome first: a person says what they do and the business in it appears as a brief, then a working slice of the idea browser, who the briefs are for, and how the machine gets built, with the map of the tracks and the Buy and findings buttons the old opening carried. The trends, tracks, findings, Stacks and stories follow as before. The Stacks menu gains “Building for clients”.

## 2026-12-02

- **The trends behind the home page's Why now section are a data file**, `/data/trends.json`, listed in `llms.txt`. Each product's `releases.json` also says what the product is in two lines, and `/data/books.json` names each book's story, so the weekly email can introduce a release to a first-time reader and link a story's book.
- **The weekly email carries each new Signal read**, so the sign-up on a read now offers the next read by email.
- **Every Signal read asks for the list once its claims are read**: a sign-up under the claims and their calls, beside the one at the foot of the page.
- **Sign-up and book forms say where they were** (the form's placement and the page's path, no more), so list growth can be read per placement. The privacy page's list of what is collected covers it.
- **`llms.txt` lists the lab books**, each with its page, so an assistant asked about a story can point a reader to the book.
- **Ask for a lab book where you are reading**: each story's book offer and the story block on a Stack's and a track's page now carry the book's email form, so the book no longer needs a second page. A Stack's page also links the book from its opening.
- **On a phone, a Stack's page shows Buy and the price straight after the headline**, on the first screen, and the line naming its track no longer breaks word by word.
- **Released: the model migration Stack 0.3.2 and Assay Platform 0.7.3**, with the station changes below; release notes are on each product's page.
- **The station shows another candidate's run**: with more than one candidate judged, the verdict step's list of other candidates has Show this candidate. On a buyer's machine only; it ships with the Stack's next release.
- **The spend line names only the providers the month's spend went to** (with nothing spent yet, the providers with a key), a provider with an amount no longer reads "Nothing counted this month", and the header's Models and spend link stays on one line. Shared by the station and Assay Platform.
- **A Stack's page and its track's page link the Track to Stack story and its lab book in the body**, under the lab's evidence and the recommended stack.
- **The model migration Stack is on sale**, version 0.3.1, with its station: $99 a month or $990 a year per instance. Released the same day: Assay Platform 0.7.2, agent harnesses 0.5.0 and software factories 0.6.0, with their release notes on the site.
- **Fixed: the station's Switch and watch step warned against a move to a candidate that got a go** when another candidate, listed first, was a no-go. The warning now reads the verdict of the model chosen and names it.
- **A Track to Stack story for Model migration**, with its lab book: [Your model has a retirement date](/stories/model-migration-to-stack/) covers the trend, the players, the research, seven experiments and the Stack, with twelve screens of the Stack's station on a real switch run for a made-up business. The book has a landing page at `/books/model-migration/`.
- **Stories can place a Stack's station screens** with `:::station <id>` (`apps/hub/src/station-shots.ts`), and the model migration lab's results are available to stories as numbers and seven tables.
- **The model migration Stack's page lists its first commands** (`init`, `validate`, `doctor`), all free.
- **Platform's product shots retaken on the next release**: all fourteen screens on the Platform page and in the Lab to Platform story come from the next Platform build on the demo business, with the one spend line in the header and the shared Ask and Guide panel. Two shots changed shape, so their sizes, alt text and one story caption say what they now show.
- **Release notes for the next Stack releases** (Agent harnesses 0.5.0, Software factories 0.6.0, Model migration 0.3.0) are in the site's data and feeds, ahead of their live release.
- **A Stack's page can show what its owner has**: where the site shows a price, an app that already owns the Stack (Assay Platform) can draw its own box, saying whether the Stack is set up and what to do next. Privacy now says that pressing Set up or Update for a Stack inside Platform is an install like any other: npm sends your licence key and the package name to our registry.
- **One Ask and Guide panel for every product**: the floating layer a Stack's station and Assay Platform both draw is now one component in lab-kit (a pill split into Ask and the Guide, a card with the next step, a panel with two tabs). In a station, Ask names the screen it is asked about and offers that screen's questions, and the Guide shows your journey, what blocks the next step, the step to take now and work that is out of date, read from your repo's files.
- **The station wears the site's header and footer**: on your own machine a station opens with the Stack Assay brand, a line on what the station is for, the folder it works in by name, when its files were read, and a note when the copy has no licence file.
- **Settings in plain words**: each setting has a plain name with the file's key one click away, grouped under headings with an index. A number with a natural range is a slider with the default marked and what low, default and high do. A model is picked from a searchable list with list prices, a folder from your repo, and Reset to defaults shows its change before anything is saved.
- **One spend cap for the month, in one line**: a station's header now reads "Spent this month $X of $20.00 on" the providers it went to, with the model Ask answers on and one link, Models and spend, that opens the cap's own field. It replaces a cap for each provider. Platform's header draws the same line from the same component.
- **Fixed**: the link under the station's spend box did nothing; an emptied number in Settings was marked as an error; provider names were shown in lower case and some prices lost their last zero.
- **Each model's price, with where it is from**: the station's Models and keys now shows what a call to each model is priced at and the source of that price: your own price for its role, or the list price with the day it was read. A role's empty price field shows the list price, which is used until you type your own (`packages/station/src/models.tsx`, `state.ts`).
- **A spend cap for each provider, shown in the station's header**: on your own machine the station now shows this month's spend against each provider's cap beside the switches, for every provider a model is called on. The cap is 20 US dollars a calendar month until you change it under Models and keys, where every provider is listed with what the month has taken and its cap as a field. A paid command or a question to Ask does not start past the cap, and it starts again when the month turns. Ask's own monthly stop is gone, since Ask's spend now counts toward its provider's cap. A Claude Code or Codex sign-in is not counted (`packages/station/src/spend.tsx`, `models.tsx`, `settings.tsx`, `switches.tsx`, `state.ts`).
- **Ask on a Claude Code or Codex sign-in, follow-up questions, and a plan that outlives the page**: on your own machine the station's Ask can answer on the Claude Code or Codex sign-in you already have, with no model key. Name `claude-code` or `codex` as Ask's model in Settings, which says where the question goes and that the monthly stop cannot count a plan's use. A typed question now carries the last six questions and answers in the panel, so a follow-up may refer to them, and every number is still held to the records the new answer cites. A plan found running when the page loads is taken up in Ask's panel with its steps, its stop and what it has spent, and Ask's pill says a plan is running while the panel is shut. The site's recording says the same in its shut box (`packages/station/src/station.tsx`, `ask.tsx`, `host.tsx`, `settings.tsx`, `models.tsx`, `state.ts`).
- **Ask takes your own question, runs a plan, and the station has its switches**: on your own machine the station's Ask now takes a question you type. The Stack's own command (`swap ask`) answers it on a model you name and your own key, from the repo's records in words, and the page shows the answer only when every number in it is in a record it cites. An answer may carry a plan of commands, which runs in order on one yes inside a spend stop you set and ends at the first command that does not end in a yes. Two switches in the header say what the station may do (show only, propose, run with my yes) and how far Ask goes (answer, fill in, run), and the station's host enforces both. The commands screen lists what has been done, with how each command ended and whether it was run from the terminal, CI, Claude Code, Codex or the station. Settings has a part for Ask, with the model it answers on and its monthly stop, and a part for models and keys that lists every model the Stack would call with the host its key goes to and whether that key's variable is set, with the repo's shared models file as a form. A key is never shown, stored or typed there. The site's station shows the same screens on the lab's recording, with the typed box shut. A long line in a command's output no longer makes the commands screen scroll sideways on a phone.
- **Ask opens and shuts as it does on Platform**: on the station, Ask is now a pill at the foot of the window and, opened, a panel that floats over the right of the page, with a close button and Esc, and the choice is remembered in the browser. It no longer takes a column of the page or a button in the journey bar. On the station on your own machine, Ask now answers prepared questions from the files in your repo (what to do next, how far the run has got, why a no-go, which lost calls share a cause, what a rewrite wins back and breaks, why several trials, whether the checks catch a wrong answer), held to the same check: a number that is in no cited record keeps the answer back. It calls no model there.
- **The six stages on your own machine**: the station `swap station` serves now plays the same six stages as the site (set up, your calls, the run, the verdict, what needs you, switch and watch), drawn from the files in your own repo. Each stage draws every point a repo passes through: nothing named, cases and no baseline, a baseline and no candidate, a run part of the way, a verdict, fixes. The station opens on the stage the next step belongs to and marks it, and the commands screen marks the command `swap status` names as next. A request the endpoint rejected is one of your own cases with its rule's replay, the candidates are the ones you named, and a move of a name is drawn up on the switch and saved in settings. Nothing on that page is the lab's, and the lab's stage bodies are not in the Stack's package. On the site the stages are unchanged. On a phone the journey's Commands and Settings buttons now sit under the stages.
### Added

- **The station on your own machine**: the station's screens now take a host. Where the Model migration Stack's own command serves the page (`swap station`), every command has Run, an estimate that spends nothing and Stop, with what the command prints and its exit code shown as it goes, and Settings has Save, which writes the change to the config file. The site has no host, so the same screens still say they are a recording. A first page for that machine shows where the repo stands, from the Stack's own state document. The page is built for the Stack's package with `pnpm --filter @stackassay/station build:host` (`packages/station/host`, `vite.host.config.ts`).
- **Ask on the station**: a rail beside every stage of the Model migration station takes that stage's questions (why a no-go when the pass rate went up, which lost calls share a cause, what a rewritten prompt wins back and breaks, which candidate is worth a run) and answers them from the recording, with the calls it names as buttons that open them. An answer names the records it read and every number in it is checked against them before it is shown; a question the records cannot answer is said to be not covered, with no number. A Stack supplies its records and its questions in its station spec (`ask`), and the rail, the check (`unbacked`) and the layout are the shell's. A grid and its opened unit now sit side by side by the room the stage has, so they stay beside each other with the rail open.
- **Every command and the settings, on the station**: two screens beside the journey, each at its own address (`#commands`, `#settings`). Every command of the Stack is an action drawn from the Stack's own `help --json`: what it does, each flag as a control filled from the config, the calls and cost before it spends, the exact line to copy and the stage its result is read on. Settings is the Stack's config file as a form, held to the bounds the command enforces, with a change shown as lines removed and added in the file and the whole list of what leaves your machine. Ask can fill a command in from a goal, and cannot name a verb or a flag the command does not have. The page is a recording and says so where Run and Save would be.
- **The station draws the Stack's own state document**: the Model migration station now reads the document the Stack's command prints (`swap station --state --json`) on the lab's files, where it read a sample cut by hand. A test holds that document to the lab's recording call by call, so the page and a buyer's machine draw the same thing. The parts every Stack's station shares (stage addresses, a unit opened beside its grid, the replay, the closing) moved into the shell, and a Stack now fills in one typed spec.
- **The Model migration Stack 0.2.0, on sale**: its page now covers what 0.2 adds. `swap adapt` answers a request the new model rejects with one of three rules and accepts a rule only when its replay passes every trial; `swap port` rewrites the system prompt the lost cases share and accepts the rewrite only when every case is replayed to a go; `swap serve` is one local endpoint that answers your product by name while the model behind it changes; `swap status` names the next step. Models run on OpenRouter, a vendor's own API or your own gateway. The page gains two defaults and two measured rows from the lab's Experiments 4 and 7, three case studies with their sources, release notes, and a link to its station, which the Stacks menu and the Stacks page carry too.
- **The Model migration station** at `/stacks/model-migration/station/` (on a branch, not linked yet): the Stack's screen played on the lab's recorded run of a retiring model and its named successor. Six stages, each at its own address: set up, your calls, the run replayed, the verdict with every call and why it moved, what needs you (a rejected request answered by a rule and accepted on replay; a rewritten prompt that won back every lost call, broke another and was not accepted) and the switch (which model answers each name, what those calls would get, and what stays true after the retirement date). Everything shown is read from the recording; nothing calls a model or writes a file. New package `@stackassay/station`.
- **Model migration lab, Experiment 7: the request rules replayed, and sampling settings on two vendors' own APIs**: the Model migration Stack's three request rules (no prefilled answer, a forced tool as an instruction, a raised reply limit) were replayed on every request break they answer, and all 8 passed on every trial. Six sampling settings that one gateway accepted on every call were sent to Anthropic's API and to Vertex AI: Claude Haiku 5.5 and Sonnet 5.5 rejected `temperature`, `top_p` and a stop sequence of two line breaks, and the two Gemini models rejected the penalties. Two new tables in the lab, one new finding on the track, records under `labs/migration-lab/requests/rules` and `requests/direct`.
- **Model migration lab, Experiments 7 and 8 (Does the request still run? What does switching vendor cost?)**: one case every model passed, sent again with one request feature added (20 features, eleven models), shows which requests a new model rejects or cuts off, and the reply limit again with the request adapted. Every current model is then sorted against the other vendors’ current models on the same 100 calls, from stored answers. The track has both findings. Reproduce with `pnpm --filter migration-lab build:switch` (ADR 0041).
- **Model migration lab, Experiment 4 (Does a prompt port fix it?)**: the three no-go pairs replayed on a system prompt rewritten for the successor, once by a rewriter that saw no lost cases and once by one that saw them. The section shows lost cases won back, cases newly lost, each pair’s verdict after, every case that moved and each prompt before and after; the track has the finding. Reproduce the grading with `pnpm --filter migration-lab build:port` (ADR 0041).
- **Agent harnesses 0.4.0 and software factories 0.5.0**: `status` says where your repo is with the Stack (adopt, prove, fix or watch), what waits on you and the one next command, from files alone. `report --html` writes the Stack's page as one file that opens with no server, showing what runs in your repo beside what is proven. A verdict now records what it was proven on, so a yes on the worked examples is not read as a yes on your work. A model can be a role in `.stackassay/models.json`, on a provider of your own. Release notes on each Stack's page.
- The model migration lab reads the Stack's run records in either form it has written (its first field names, or the run record every Stack now shares), so a new recording imports without a change to the lab.
- **Agent harnesses 0.3.0, agent simulation 0.3.0 and software factories 0.4.0**: every Stack keeps its files in one `.stackassay/<stack>/` folder in your repo, with one licence file and one spend ledger shared in `.stackassay/`; a repo set up earlier keeps working and `init` prints the commands that move it. Each Stack ships a `stack.json` manifest and a free `report` command; software factories gains `help` with every command and `version`; harnesses and simulation run two trials by default and exit 1 on a failed result. The licence step at checkout and on Account names `.stackassay/licence.json`.
- CI hands the built site to the deploy job through a run-keyed cache in place of a stored artifact, so a full artifact store can no longer stop a deploy. The track playbook asks a track whose subject is a test to name the production layers beside it.
- **Software factories Stack 0.3.5**: `factory run` stops starting stages once a run has cost its budget, and names any stage it skipped in the pull request and at the gate. Release notes on the Stack's page.
- **The agent simulation Stack is off sale**, and the three Stack pages say only what the code does today. Agent simulation's page states that it screens the models behind an agent on your policy and on mocks of your tools, that it does not run your own agent's code yet, and offers an email when it is back in place of Buy; its releases and notes stay up, and Platform still includes it. Agent harnesses names its four harnesses in place of "any headless harness" and says the assay is started by hand. Software factories says the whole-repo reviewer is one you turn on. "`make assay`" on the pricing page is each Stack's `assay` command. A Stack can now be marked off sale in its data (`offSale`), which removes it from the menus, pricing, checkout, structured data and suggestions in one place.
- **The Model migration Stack has its page** at `/stacks/model-migration/`, as a working prototype that is not on sale yet: what it does on one migration, the defaults the lab set, and what it measured. The track's lab gains Experiment 6, the Stack as an arm. Because the Stack made and graded the lab's records, the lab grades all 4,400 stored answers a second time with its own grader, written separately; the two agree on every answer and on all six verdicts.
- **Track 11, Model migration, and its lab** ([ADR 0041](docs/decisions/0041-model-migration-recommended-stack.md)): what breaks when the model under a product is replaced. Six models with retirement dates between 30 November 2026 and 14 January 2027 and the successors their vendors name answered the same 100 calls four times each. Three successors got a go and three a no-go; one pair passed the same share of trials before and after and still lost 8 cases on every trial. The lab at `/labs/migration/` shows each pair's verdict, every raw answer case by case, what one run of each model would have shown, and how the answer's shape, cost and speed moved. The track page has the Players table, the research and an eight-step explainer. On the home page's track map it joins "Check the checker" and a ninth theme, "A result holds for the model it was measured on", with the System One and agents labs whose task sets it replayed.
- **The top menu on a phone, and in every lab.** Under a laptop's width the header has one Menu button. It opens the six menus as a list, a section at a time, each with its opening line as the link to the section and every group under it, so Findings and Inform are two taps away on a phone (they were in the footer only). The labs' headers now carry the same menus as the rest of the site: the stories by name, a picture on every card, and Pricing with each product's price. On the Findings page the claims filter wraps on a phone instead of pushing the page sideways.
- **Assay Platform 0.6.5**: its header takes the site's menus, which open on hover, with Your lab (Home, Assays, Runs, Inform) where the site has Platform. The Platform page's screenshots are retaken on the new header, and its release notes list the version.
- **The top menu explains the site.** Six menus, Signal, Tracks, Stacks, Platform, Stories and Pricing, open on hover. Each opens with a line that says what the section is, lists its pages with a one-line outcome, and shows one real thing from the lab on the right: the newest read with its calls, the track map with the track you point at lit, a Stack's diagram, the map with every Stack's track lit, a book's cover, and the price ladder. Findings now sits under Tracks and Inform under Platform, with their pages and addresses unchanged; Platform has its own place in the menu and the footer. The Pricing menu lists each Stack and Platform with its price and goes straight to that product's checkout. On a phone or tablet the menu is a row of links.
- Trends and Signal are one thing at two depths. The home page's "Why now" leads with the trends the lab has read claim by claim, each with how its claims split across the four calls, then the trends it is watching. The Signal page gains a Watching list, the trends a next read will come from. A watched trend moves to the read list when its read is published.
- The home page's opening is shorter, and the lab's counts sit in a slim row of five linked figures (tracks, experiments, sources, claims checked, trend reads) with the date they were counted. Counts now include only experiments that have been built and claims with a verdict from a recorded run; sources include the posts the trend reads cite; every page's footer shows the newest date across tracks and reads. Track tiles and cards count built experiments.
- A prose pass across the whole site: sentences that used a colon to set up a reveal, dashes between clauses and "not X, it's Y" turns are rewritten as plain sentences in the tracks, findings, stories, Stack pages, Inform, pricing and the legal pages. No number, source, quotation or heading changed. Colons stay where they introduce a quotation or label a heading or chart.
- **The free Signal plugin** for Claude Code and Codex has a section on `/signal/`: what it does, the install lines for each tool, a link to its code (Apache-2.0, `orionfold/stackassay-plugins`) and where Assay Platform goes further. Installing needs no email. Privacy lists the plugin's two requests for our public data files and says it sends nothing else.
- The leaderboard and coding agent reads now open on their own finding on the Signal desk, so the three reads no longer start with the same sentence.
- Signal gains explainers and explorables. **How a read works** steps through one recorded read in five views, including the reply the check refused. **Make the call** asks up to three questions about a claim of your own and gives its call. **One point, or noise?**, on the leaderboard read, lets you pick two of our recorded trials of the same agent and see how far apart identical runs land. Each read also shows the stepped explainer of the track its evidence comes from.
- **Signal demo** on `/signal/`: three trends, each read for three made-up businesses by the engine inside Assay Platform, recorded and shown whole. Pick a trend and a business to see what went in, each step and how long it took, what the check refused when a read needed a second try, and every claim with its call and the recorded runs it cites. A table beside it shows the same trend getting different calls for a different business. Nothing on the page calls a model.
- Two more Signal reads. **One point on a leaderboard is not a reason to switch** reads the Gemini 4 Neon lead on a coding agent index (59 against 58) beside our repeat trials, where 11 to 16 of 40 tasks flipped between identical runs. **Your coding agent reads what an attacker writes** reads this year's injection exploits against coding agents beside our planted-instruction runs and approval gates in code. Each cites primary sources (announcements, papers, an incident report, a system card), so a read now names sources as well as posts on X. The claims ledger gains two entries behind them.
- Signal's four outcomes are now named **calls**: every claim gets a call, ignore, watch, test or decide. The desk, the read, the Platform page, the Platform story, the Markdown copies and `/data/signals.json` (its `calls` list) use the word; Assay Platform 0.6.3 does too.
- Assay Platform 0.6.2: the module kit. One command writes a working module, another checks it before it is installed, and a skill for Claude Code and Codex builds a page of your own records from a sentence. The Platform page and the Platform story say so, with the Modules menu retaken to show a second business module.
- Signal leads the top menu, before Tracks, and its pages sit under Home instead of Findings. Inform my stack is now called **Inform** in the menu, on its page, on pricing and in the stories; its address is unchanged.
- The Platform page's tour gains Signal (a read of a post in four piles) and tripwires, each with a screenshot, and every screenshot is retaken with the new menu. The Signal read's close links to it. The Platform story shows both screens.
- Assay Platform 0.6.0: Signal as a module. Give it any post or page and your own model sorts its claims into ignore, watch, test or decide; code checks the reply before it is shown, and a verdict may only cite recorded runs (the lab's ledger and numbers, your re-runs, your suites). Tripwires on a suite's pass rate or cost per pass show on Home when crossed; a claim to decide becomes a proposal in your Decisions folder; the lab's own reads open inside Platform. Release notes on `/platform/`; two new product screenshots.
- **Signal** (`/signal/`): a trend the feed is arguing about, read the way the claims ledger reads an article. Each read cites the public posts that carry the trend, states the claims a team can act on, gives each a verdict from the lab's recorded runs, and sorts it into one of four piles: ignore, watch, test or decide. The first read is the investor letter that spread across X from 27 November. Each read has a Markdown copy, a share card and a place in `/data/signals.json` and the content manifest; Findings links to it. A test fails when a verdict has no recorded run in the ledger behind it.
- Assay Platform 0.5.8: the installed Platform's Stacks page, stories and buttons match the site again (Platform in its own section, the product under each story title, the monthly price in the Platform story). The Platform page's story screenshot is retaken to show it.
- Each lab story shows the product it ends in under its title: one line on what it does, a link to its page and the price, on the first screen of a phone. Story pages also report how far a reader got (`story_read` at 10, 25, 50, 75 and 100 percent) and a click on that link.
- Monthly billing: each Stack at $99 a month and Assay Platform at $499 a month per instance, beside the yearly prices ($990 and $4,800, unchanged). The pricing page and the checkout page have a Monthly or Yearly choice, one period per checkout; prices across the site lead with the monthly price, and the Terms and Refunds pages cover both periods.
- A Stack is licensed per instance (one codebase it runs in, with its CI), and one checkout can buy up to ten instances of each Stack, on the pricing page and the checkout page; a checkout link names them as `?stacks=<id>:<n>`.
- Every Buy button on the site is the dark one; See details beside it is outlined. Assay Platform's picture on the Stacks page stands on the same blueprint grid as the Stacks' pictures.
- The Stacks page gives Assay Platform its own section, The Platform, laid out like a Stack's: the lab's isometric map as its picture, the price on one line, See details and Buy Assay Platform, and the current version.
- The account page's billing portal now lets a buyer change how many instances they pay for and move between monthly and yearly; the licence follows the change (more instances once the difference is paid, fewer at once).
- The account page names the instances of each product on a licence ("3 instances of the Agent harnesses Stack") when the licence carries a count per product, and the one number otherwise.
- Search and share data (JSON-LD) carries a monthly and a yearly offer for each Stack and for Assay Platform, and the Assay Platform story states both prices where it stated the yearly one.
- Agent simulation lab, Experiment 5: a table reading a model switch from τ²-bench's published runs, one trial against four. Comparing one trial of each model shows 2 to 10 of 40 tasks lost; with four trials on each side, 0 to 2 failed every time after passing every time before.
- Agent simulation lab, Experiment 5: the lab's own repeat trials on current models (Claude Haiku 5.5, DeepSeek V4.1 Flash, GLM-5.3 Flash; four trials each on the 40 retail tasks). Between trials 11 to 16 of 40 tasks flipped with nothing changed. Across the six switches between these models, one trial of each shows 0 to 7 tasks lost; none failed on all four trials after passing all four before.
- Simulation recorder: `record:grid --plan trials` records repeat trials apart from the grid; it now refuses to start when the OpenRouter key's limit does not cover the estimate, and a stopped multi-trial cell keeps its complete trials so only the missing ones are redone (`--keep` recovers them from a stopped run). The track's budget is $20.20 (ADR 0032).

### Changed

- On a phone the menu sits on its own row under the brand, so every section can be reached. It used to clip after the second item.
- The home page, the tracks list, every track page, findings, books, about and the legal pages are written into their
  HTML when the site is built, as the Stack, Platform and Pricing pages already were. A search engine or a reader
  without scripts now gets each page's text and its links to every track.
- The software factories Stack page opens on the buyer's job ("Put AI agents on your tickets without merging wrong code"), with the lab's green-tests finding and a link to it, like the other two Stacks; its title, description and share card follow. Stack cards on the home page and `/stacks/` show each Stack's job line under its name, and a Stack page shows the product name above the headline, so a click on a Stack's name lands on a line already read.
- The agent simulation Stack, agent harnesses Stack and Assay Platform pages open with the job they do for a team, then the price, the buy button and a link to the lab evidence, all on a phone's first screen.
- The Stack, Stacks, Platform and Pricing pages are written into their HTML when the site is built, so they read before the script loads and without it.
- Each lab story's book offer also links the Stack or Platform the story ends in, so both next steps are on the first screen.
- The agent simulation Stack, agent harnesses Stack and Assay Platform pages now carry their opening line as the page title, search description and share card, so a search result or a shared link reads the way the page opens. Breadcrumbs keep the product name.
- Assay Platform 0.5.4 release notes: the software factories Stack's job opening and the job line on Stack cards reach an installed Platform.
- Assay Platform 0.5.3 release notes: the new Stack page openings and the story book links reach an installed Platform.

### Changed

- Newsletter sign-ups now send the visit's remembered campaign tags and referring site to the newsletter service, as
  lab book requests already do, so list growth can be counted per campaign. The privacy page says so.

### Fixed

- **A story no longer flashes when it opens.** A story's page arrived as its bare article and the page was drawn around it a moment later, so opening one from the menu showed the article unstyled by the page first. The built page now carries the whole page around the article, like every other page, so the first paint is the finished one. (The earlier font fix was real but was not this.)
- Pages no longer flash in a fallback typeface before the site's own fonts arrive. The two faces every page opens with are loaded with the page instead of after its stylesheet, which showed most on the long lab stories when arriving from a menu.
- Analytics events sent while a page loads are no longer dropped: `track()` holds an event sent before the Google Analytics loader has run and sends it once the loader is configured. The pricing page's `view_item_list` event never arrived before this.
- Short product paths such as `/platform/regressions`, `/platform/evaluation`, `/stacks/agent-sandbox` and
  `/stacks/chatbot-testing` now redirect to the page that covers them instead of showing the 404 page.

### Changed

- Lab book pages (the list and each book's page) are now shared page bodies in `@stackassay/pages` (ADR 0039), so
  Assay Platform shows the same covers, contents and key findings as the site, with its own way to get the book.

### Added

- Release notes for agent harnesses 0.2.3, agent simulation 0.2.4 and software factories 0.3.3 on each Stack's page
  and `releases.json`: the egress gateway that holds the buyer's OpenRouter key now stops when the run that started it
  ends, and the licence names its governing law.

- Assay Platform 0.5.1 and 0.5.2 release notes on `/platform/`: Lab books in Platform look as they do on the site, covers
  included.

- Assay Platform 0.5.0 release notes on `/platform/` and `/platform/releases.json`: a Lab books page inside Platform
  downloads each book in EPUB and PDF with the instance's licence.

- Email settings on the site: every newsletter email's "Change topics or unsubscribe" opens `/email/` in the site's
  own pages, and confirming a subscription lands there too (a book confirmation lands on the book's page with its
  downloads). Buyers change the same settings in a new Email section of their Account page. Subscribing again from an
  email link asks for a fresh confirmation.

- Lab books: every Track to Stack story, and the Assay Platform story, as an EPUB (Apple Books, Kobo, Send to Kindle)
  and a PDF, with every figure and table and, as appendices, the Stack's spec and the track's research. Each book has
  a page at `/books/<slug>/` with a 3D cover, its contents and key findings, and a form that emails the download links
  after the newsletter's confirmation. Story pages offer the book under the header. Assay Platform downloads the
  books with its licence, no form. ADR 0040.

### Removed

- The public story PDFs (`print:stories`): the PDF now comes with the book. ADR 0040.

### Changed

- The home page says why a leaderboard is not enough: most leaderboards rank models, but teams ship a stack (the model
  plus the harness, tools and settings around it), and on the lab's tasks one model cost 4.9× as much per solved task
  in one harness as in another (read from the lab data). The Platform lede, the home description and `llms.txt` carry
  the same line.
- The home page's opening now reads "Don't trust the leaderboard. Assay your stack.": the lede names who it is for
  (teams building with Claude Code or Codex), what the lab publishes (what wins and what it costs per solved task, with
  the traces) and the second half, a Stack you own that is updated as the lab measures what comes next. The Stacks
  band is now "Stacks: build on what won, and keep up". The page title, description and share card follow.
- Assay Platform's lede ("A benchmark is a photograph of someone else's stack…") and its three values now say what
  changes for the owner: Know by morning what got worse; Start from the stack that won, not a blank page; Ask the lab,
  and get a checked answer. Same on Home, `/platform/`, its tour and Pricing.
- The same message across the site: Stacks, Pricing and About open on it (the research is free; a Stack is the stack
  that won in a track, as code you own, updated when the lab measures something better; About explains the name: the
  gold-rush assay office that tested ore with no claim in the ground). Page descriptions, the Stack licence promises
  and `llms.txt` follow, with fresh share cards.
- The four lab stories carry the same message (new versions): each Track to Stack story says how its Stack keeps up
  (a release changes the defaults and cites the result, so you pull an update instead of starting over) and closes on
  "assay it on your own" tasks, tickets or agent; the Lab to Platform story describes Platform by the same three
  changes as the Platform page. No measured number changed.
- The Lab to Platform story opens its Platform part on the question the Stack stories leave open, not on a claim about readers.

### Fixed

- The 404 page's "The tracks" link and About's "page of results" link now go to `/tracks/`, not Home.

### Fixed

- Buying Assay Platform now opens the site's own checkout page (`/checkout/?platform=<instances>`), like a Stack, instead of the older pop-up checkout; the Platform page's Buy button goes straight there (ADR 0038).

### Added

- An Assay Platform band on the home page, right under the hero: its two values (control your evals and benchmarks;
  build AI-native on state-of-the-art Stacks) and Ask, its flagship, beside a real screenshot of Ask answering, with
  See Assay Platform and Watch Ask answer.
- `/platform/` leads with the same two values and Ask, and its tour is new: Ask the lab on your own model, Ask about
  your own runs, the lab's research inside your instance, the Your lab and Modules menus, all retaken from the demo
  instance (now Tallowbrook, a made-up veterinary software business). Pricing lists Ask first for Platform and in the
  Platform or a Stack table.
- The Lab to Platform story's week with Platform follows the new screens and leads with Ask (version 2).
- `@stackassay/pages` carries the pre-rendered stories (`@stackassay/pages/stories`, written by the data build) and its
  cross-track synthesis (`@stackassay/pages/shared`), so Assay Platform shows Stories offline and Ask can answer from
  Findings.
- Assay Platform 0.3.0 release notes on `/platform/`, Account and `/platform/releases.json`: modules you install, and
  Today, Decisions, Stack ideas, Health and Reference included with Platform.
- Assay Platform is on sale: Buy on `/platform/` and the pricing page (per instance), its own install and licence steps
  after checkout and on Account, and the 0.2.0 release notes on `/platform/` and `/platform/releases.json`.
- A fourth lab story, "A benchmark is a photograph of someone else's stack" (`/stories/lab-to-platform/`): why results
  measured once go stale, what three tracks found about results that move, and Assay Platform, with every screen of its
  tour and the same facts as `/platform/`. Stories can now show Platform screenshots and Platform's own tables and boxes.
- `/platform/` rebuilt to the Stack page standard: why you need it, what you are buying and why now beside measuring
  your stack yourself, a tour of a working instance in real screenshots (a demo instance with a made-up business and
  sample data), and what Platform sends us, matching Privacy.
- Assay Platform's release notes reach the site with its first live release: a Release notes section on `/platform/`,
  the latest version and upgrade command on Account for Platform licences, and `/platform/releases.json` in the same
  shape as each Stack's.
- Privacy, What our software sends us: Assay Platform's new public content feed, on by default with a one-click off,
  which fetches the public `/data/manifest.json` at most every six hours and sends nothing but the request.
- The content manifest (`/data/manifest.json`) lists the home page's trends too, and `gen:pages` writes the same file
  into `@stackassay/pages` (`CONTENT_BUNDLE`) so each Assay Platform release carries the content it was built with.
- The home page's trends are shared research data: `TRENDS` in `@stackassay/tracks` (each with its cited source; a
  hub test keeps the copy equal to the stories' citations) and the `Clipping` card in `@stackassay/pages`, with a slot
  for an app's own lines, so Assay Platform can rank the same clippings for its owner.
- Their regressions in the shared profile: an app can record which Stacks' last assay regressed; `personalize()` ranks
  that track higher and names the Stack in the reason (ADR 0039).
- Their findings in the shared profile: an app can record which lab experiments its reader re-ran and whether their
  result agreed with ours; `personalize()` ranks a track higher when it differed, and says so in the reason (ADR 0039).
- `LAB_RESULTS` in `@stackassay/tracks`: the lab's per-harness pass rate and cost per solved task on the hard tasks,
  generated from the recorded traces (`sync:lab-results`); a test fails when it drifts from them, so an app can set its
  own results beside ours (ADR 0039).
- DESIGN.md: floating overlays may take one neutral shadow; never a coloured shadow, glow or blur (tell T11).
- `personalize()` in the shared pages package: orders the tracks and Stacks for one reader from what they told us
  (priorities), what their projects use and the Stacks they run, with a one-sentence reason for every move. It is a
  pure, tested function with no model in it, and an empty profile keeps the public order (ADR 0039).
- `/data/manifest.json`: every track, experiment, finding, claim, Stack, release and story with a content hash and a
  date, so an app can tell what is new or changed since it last looked (ADR 0039). Each experiment in
  `/data/tracks.json` now says how it can run outside our lab: replay only, again on your own models, or also on
  your own tasks, and what it needs.

### Changed

- The Stacks catalogue, each Stack's page and the home page's flywheel move into the shared pages package too,
  with prices and the Buy button filled in by the site, so Assay Platform shows the same Stack pages. Every page renders
  exactly as before (ADR 0039).
- The pages for tracks, findings and stories, the home page's map and the step-through explainers move into a
  shared package, `@stackassay/pages`, so Assay Platform shows the same pages (ADR 0039). No change on the site.
- The home page's map of tracks moves into `@stackassay/scenes/track-map`, with each track's place on it in
  `@stackassay/tracks`, so Assay Platform's Home draws the same map. No change on the site.
- Terms cover Assay Platform (one licence per instance, every Stack included) and name California law. Privacy has a
  new section, What our software sends us, listing each call our software makes, what it sends and when: installs,
  update checks, licence refresh and Stack requests from Assay Platform.
- The Stack drawing (`CaseSnapshot`) moves from the hub into `@stackassay/scenes/snapshot`, so Assay Platform's Stacks
  page draws each Stack the same way as the site. No change on the site.
- Inform my stack's scanner reads Python, Go and Rust dependency files (requirements, pyproject, go.mod, Cargo.toml)
  and recognises about 40 more technologies: agent frameworks, model gateways, vector stores, queues, LLM tracing and
  evals in repos; CDNs, content systems, analytics, consent, experiments and monitoring on websites (ADR 0011).
- Assay Platform's code moves out of this repo before it goes public (ADR 0028, accepted): the platform dev variant,
  its Models page and the platform server are gone from here. The Inform my stack demo is unchanged; its checks and
  progress steps now come from `@stackassay/inform`.
- Email from Stack Assay is at most one a week: Stack release notes, lab stories and findings go out together in a
  weekly digest instead of one email each. Buyers see their own Stacks' releases first with the upgrade command;
  subscribers get the topics they chose; someone who is both gets one email. Release notes still appear on each
  Stack's page and in the release feed the day they ship.

### Added

- Home tells the lab's story in alternating bands after the hero: why now (six trends as news clippings, each a
  headline from the source with a link, and why it matters to a team building with AI), the three tracks those trends
  feed, five findings from them, the newest Stacks, Inform my stack as Assay Platform's flagship, and the latest
  stories. The tracks list moved to its own page, `/tracks/`, with an opening like the stories list; the top menu
  reads Tracks, Findings, Stacks, Inform my stack, Stories, Pricing, and the footer links Home.
- Every isometric picture shares one blueprint floor: a pale blue isometric grid. Stack pictures and case-study
  drawings stand on it on a white rounded canvas, larger and edge to edge, with labels clear of the glyphs; the
  explainers' isometric view, story figures and the home tracks' pictures carry a quieter version to every edge (story
  and track pictures at 16:10); the home hero sits on a blueprint band. The Stacks catalog gives picture and text equal
  room.
- Home: the "Across tracks" caption sits under the track map; the tracks are full-width bands, white and grey
  alternating, each with its explainer as the picture beside its headline result.
- Secondary actions site-wide (Read the assay, Open the lab, Markdown, Copy as Markdown, Open in Claude, Download PDF,
  Read every run) are rounded pills with a Lucide icon, distinct from the rectangular buttons; every Buy button has a
  cart, Pay a card, the header's Account and Sign in an icon, and in-page menus and the explainer's view tabs an icon
  beside each label.
- Stories list: the same alternating bands as the home page, each story's picture shown whole.
- Inform my stack: ten worked examples across all ten tracks (six new: supplier price checks, claims triage, a coding
  agent for a monorepo, a sales meeting scheduler, admin screens on a design system, physics lessons), with the list
  and an about panel (summary, what to expect, its tracks and Stacks) on the right and the picked example on the left.
- Track pages: the Markdown and assistant links sit under the opening text.
- Each Stack page describes the Stack to search engines as a Product, with its price as an Offer while it is on sale
  (ADR 0035). /pricing/ links each plan to its own page: the Stacks catalog and Assay Platform's page.
- Lab story 2, a long-form Track to Stack read on software factories (/stories/factory-lab-to-stack/): the trend with
  named adopters and cited research, the players, all eight factory lab experiments, and the software factories Stack
  measured as an arm in its own lab, with figures across five explainer views and a PDF and Markdown copy. ADR 0025,
  0034
- Lab story 3, "Simulated customers disagree on the best agent" (/stories/simulated-customers-to-stack/): a long-form
  Track to Stack read on agent simulation, from the trend, players and published research through the simulation
  lab's six experiments to the agent simulation Stack, with every explainer step in five views (ADR 0031, 0034).
- /stacks/ is now a catalog: one row per Stack with its drawing, what it does, its key lab result, price and the way in,
  Assay Platform as the bundle, a side-by-side comparison, recent releases across Stacks, terms and questions. Each
  Stack has its own product page at /stacks/<id>/ (sticky buy box with refund and renewal terms, the track explainer
  as a five-view gallery, why you need it, teams already doing it, the lab's evidence, what you get, release notes,
  questions and the other Stacks), with a Markdown copy at /stacks/<id>.md, and Assay Platform has one at /platform/.
  Old /stacks/#<id> links still land on that Stack's catalog row; release notes, the account page and the agent copies
  now link the product pages.
- Teams already doing this, on each Stack section of /stacks/: named companies that built the pattern a Stack packages
  (Nubank, DoorDash, Zoom and Bland Labs for agent simulation; Spotify, Rakuten and Cisco for agent harnesses; Stripe,
  Ramp, Airbnb and the .NET team for software factories), each with what it built, its published result, what the
  Stack gives a team that wants the same, a source link and a drawing in the explainers' style. Vendor-published
  figures say so; none of these companies are Stack Assay customers. Data in `packages/tracks/src/case-studies.ts`,
  also in `/stacks.md`.

### Removed

- Founder-only pages and their hooks are gone from this repo: they are now a separate private app (ADR 0024
  addendum). `pnpm dev` shows the public site, and the `strategy` dev variant and `dev:hub:strategy` are removed.

### Added

- The agent simulation Stack, on sale from 2026-11-23 (release 0.1.1 on /stacks/): simulated customers on a team's own
  tools, several simulated users, the known-better check and a verdict only above the noise. Agent simulation lab
  Experiment 6 runs it as an arm on the same 40 retail tasks (within 5 points of the lab's own cells, no winner
  between two tied agents), and the track discloses it beside its Players table (ADR 0026, ADR 0031). Checkout can
  list a Stack as sandbox-only (`liveReady: false`), so live checkout leaves it out until it has a live price.
- The lab's research for agents and answer engines: a Markdown copy of every track, the findings and the Stacks page
  (`/tracks/<id>.md`, `/findings.md`, `/stacks.md`), the same research as JSON under `/data/` (tracks, claims ledger,
  Stacks, explainers; CC BY 4.0), everything in one file at `/llms-full.txt`, and `llms.txt` pointing to all of it.
  Track, findings and Stacks pages link their Markdown copy, with Copy as Markdown and Open in Claude or ChatGPT;
  stories add Open in Claude or ChatGPT. The findings page describes the datasets for search engines.

### Fixed

- Pricing: the Enterprise enquiry form opens when asked for (its button, or a link to `#enterprise`) instead of
  being open on every visit; focus moves to its first field.
- The claims ledger's verdicts used Unicode glyphs as icons; they are Lucide icons now.
- A story's sidebar labelled its Claude and ChatGPT links "Download Claude" and "Download ChatGPT".
- Inform my stack shows each recorded run's own date (re-recording one example no longer re-dates the others).
- Track and Stack share cards show the whole explainer drawing instead of cropping its left edge; the cards were
  redrawn under a new version so link previews fetch them again.
- Lab story numbers from benchmark tables: a product named in two tables of one track (Devin, Cursor and Copilot in
  software factories) no longer has one value overwrite the other; each row has a key with its table's number.
- Explainer diagrams keep each badge beside its own part: a badge that had to move off a crowded spot could land
  nearer a neighbour and read as that part's (the agent harnesses recap put Ori Code's note on the egress gateway).
- Explainer text now meets the site's 13 px floor in every view, including the 3D view: badges, flow and link labels,
  sequence notes, chart axes and values were 10–12 px. Chart values that do not fit their column wrap onto a second
  line instead of being cut ("63.6 vs 77" now reads "63.6 vs 77.8"). Story figures and share cards are redrawn, and the
  agent harnesses story's recap uses the iso view again.
- Test and comp orders stay out of Google Analytics: a $0 purchase is tagged internal, and `?internal=1` on any page
  marks a browser as internal (its events and purchases are left out; `?internal=0` undoes it).
- The checkout page's Google Analytics `purchase` reports what was paid before tax, so a fully discounted order counts
  as $0 instead of the list price (matching the server-side purchase).
- Buying through the checkout dialog no longer sends a list-price `purchase` to Google Analytics from the browser:
  the dialog cannot see what was paid, so the server-side purchase (paid before tax, same transaction) is the only one.

### Added

- The first lab story is now a long read: why the harness became a product layer, the players, the research, all five
  harness lab experiments with their tables, and a full part on the agent harnesses Stack (how it works, its defaults
  and their evidence, its own lab results, setup and release history), with figures from every explainer view, 3D
  included. ADR 0034
- Lab stories can place a Stack's data, lab experiments and more track tables, are split into parts with a contents
  list, and print each part on a new page; the story contents sidebar now follows the reader through long sections.
- A `checkout_closed` analytics event when someone closes the checkout dialog or Paddle's overlay without paying
  (sent once, with what was in the cart; nothing personal).
- The hub's dev server can load dev-only routes from the private strategy repo when it is checked out beside this one
  (never in a build), and has a founder-only page entry for operations. ADR 0024

- Purchases are attributed: the site remembers a visit's campaign tags and outside referrer for 30 days, and checkout
  passes them, the button that opened checkout and the Google Analytics ids with the order, so sales split by entry
  point and campaign; the purchase also reaches Google Analytics from the server when an ad blocker stops the
  browser's. The privacy page says so. ADR 0038

- A checkout page: every Buy button opens one short page in the site's own layout (order and total beside a card form,
  promotion codes, tax from country and ZIP) instead of Stripe's long form in a dialog. ADR 0038.
- Your account: after paying you land on `/account/` with your licence, signed in. Sign in later with a one-time link
  to the email you bought with; list your licences, download a licence file, replace a key, open billing. ADR 0038.
- A way back to your account: a Sign in link in every page's header (Account once you are signed in), an Account link
  in every footer, an "Already bought?" line on Pricing and Stacks, and links in the licence and release emails. ADR 0038.
- Your account is organised around the Stacks you hold: each shows its status and renewal, the latest version with
  the upgrade command and what changed, set-up steps for a new machine or CI (open for a week after you buy), the
  licence file and a new key. Release emails can be turned off and on per licence. Billing, help (a support email
  that already names your licences), one Stack you do not hold and past licences follow; signed out, the page says
  what the account holds. ADR 0038.
- A 100%-off code checks out without a card: the checkout page hides the card form and says why. ADR 0038.

### Changed

- The grey of pages and bands is lighter (#f9fafb), the lightest grey that still reads apart from white.
- The favicon fills its square (cropped to the mark), so it no longer looks smaller than other tabs' icons; a tight
  lockup (`/brand/stack-assay-lockup-stripe.png`) makes the logo readable in Stripe's billing pages and receipts.
- After a purchase the pricing page goes straight from checkout to your licence, without Stripe's thank-you screen
  flashing first, and the enterprise inquiry form no longer sits under the licence.
- Checkout is live: the Stacks can be bought by card on the pricing page (Stripe), with the licence shown at once
  and emailed. ADR 0037.
- The licence service and the newsletter now answer on stackassay.com hosts: `licences.stackassay.com` (checkout,
  licences and the Stack registry at `/npm/`) and `newsletter.stackassay.com`. Older links keep working. ADR 0037.

### Added

- Card checkout on the page itself: Stripe's embedded checkout opens in a dialog on the pricing page and from every
  Buy button, with cards, Link and wallets, your company name and tax ID on the invoice, and the licence key shown as
  soon as payment clears (and emailed). Stack Assay is sold by Orionfold LLC; Stripe processes payments. Billing,
  invoices and cancelling are self-service from the link in your licence email. Paddle remains a backup. ADR 0037.

- Software factories Stack 0.2.1 release notes on the Stacks page, in `/stacks/software-factories/releases.json` and
  in the `/stacks/releases.xml` feed.

- Buy buttons where people decide: "Buy a Stack" leads the home page and sits in every page's header (except Pricing),
  each Stack on the Stacks page has its own, the two tracks with a Stack offer it, and Inform my stack ends with a next
  step. With card checkout on, a Stack's button opens checkout for that Stack and shows the licence beside it; until
  then it opens the pricing page with that Stack chosen and the request form ready (ADR 0030).

- Release notes for every Stack: each Stack's section on the Stacks page shows its version beside the Buy button and
  its release notes at the end (earlier releases folded), with an Atom feed at `/stacks/releases.xml` and each Stack's
  notes as `/stacks/<id>/releases.json` for the release emails. Copied from each Stack's changelog by
  `pnpm --filter @stackassay/tracks sync:releases`.
- "How do updates and renewals work?" on the Stacks page, and Terms of sale now say every release while a licence is
  active is included, major versions too, with release notes by email that buyers can turn off.

### Fixed

- The Stacks page called both Stacks working prototypes not on sale, while the pricing page sells them.
- Assay Platform stays early access when card checkout goes live, instead of showing a Buy button beside its
  early-access note.

### Changed

- Terms of sale, Privacy and Refunds now name Orionfold LLC as the seller and Stripe as the payment processor, and
  the Terms gain a section on prices and tax. ADR 0037.

### Removed

- The dev-only Public / Platform badge in the header.

## 2026-11-20 (launch)

### Added

- A new Stack Assay mark: four plates stacked into a cube with an origami star on top, in the site's own colours
  (ADR 0036). It is in the header and footer, as the favicon on every page and lab, as app icons, and in a press kit at
  `/brand/` with lockups, greyscale versions and social avatars and banners.
- Share cards show the new mark; each track's card shows its explainer, and the Stacks and Pricing cards list what is
  on sale.
- A link to Stack Assay on X in every page's footer.
- Every public page now previews properly when shared and carries search metadata: a canonical URL, Open Graph and
  Twitter card tags, JSON-LD, and its own 1200×630 share card. The sitemap gives each page's last change date, and
  after each deploy the changed pages are sent to IndexNow. A new `check:seo` gate in CI fails the build when any of
  this regresses (ADR 0035).
- Terms of sale, Privacy and Refunds pages (`/terms/`, `/privacy/`, `/refunds/`), linked from every page's footer:
  Paddle is the merchant of record, a Stack is a yearly licence for self-serve software, and a full refund is
  available within 14 days of buying or renewing.
- An enterprise inquiry form on the pricing page, sent to the team through the newsletter Worker (ADR 0033), with a
  `mailto` fallback when the Worker is not configured.
- Google Analytics 4 (`VITE_GA_ID`) beside Cloudflare Web Analytics, with the purchase funnel as GA4 events: pricing
  viewed, Stack selected, checkout opened, purchase, newsletter sign-up and enterprise inquiry.

### Changed

- The home page headline reads "Measure your AI Stack before you build on it.", and its intro ends "Vendor agnostic."
  in three lines on desktop.
- Until card checkout opens, the Stack plan on the pricing page keeps its Stack picker and takes requests: choose
  Stacks, then send name, work email and company; the team replies by email with how to pay.

### Fixed

- The labs' favicons were a violet placeholder; they now show the Stack Assay mark.
- Shared links on X and LinkedIn now pick up a redrawn share card: each card's address carries a version taken
  from what it shows, so a changed card is fetched again (ADR 0035).
- After checkout, the pricing page names the folder each Stack reads its licence file from (`.stack/` for the agent
  harnesses Stack, `.factory/` for software factories) instead of always `.factory/`.

### Changed

- The site's canonical address is https://stackassay.com: story pages, feeds, `llms.txt`, the sitemap and share
  cards use it.
- Stacks read as on sale: the pricing page's buttons, its status lines and "Can I buy today?" follow the build's
  checkout mode, the Stacks page links straight to buying, and launch-soon wording is gone. Assay Platform stays in
  early access. The sign-up no longer says "no tracking", since the site runs analytics; the emails still carry no
  tracking pixels.
- Larger, easier-to-read text across the site and every lab: nothing renders under 13 px (labels, captions, table
  data and chart axes were 10–12 px), and small and body text each went up a step. Lab stories read at 18 px with a
  sticky contents rail and downloads beside the text on wide screens, figures and tables span the full column, and the
  stories list uses the page width with larger featured images. Lists, tables and grids widen to the 72 rem reading
  width instead of stopping at about two-thirds of the page.

### Added

- Lab stories at `/stories/` (ADR 0034): long-form write-ups of one AI trend at a time: why it matters, adoption,
  the players, cited outside research and what our lab measured. The first is agent harnesses, from the trend to the
  agent harnesses Stack. Lab numbers are computed from the recorded data and outside figures come from a citations
  list when the page is built; figures and featured images come from the explainers. Each story has a PDF and a
  Markdown copy, Open Graph image, `TechArticle` and Google Scholar metadata, and the site gains
  Atom and JSON feeds, `/llms.txt`, a sitemap and `robots.txt`. Stories is in the site navigation. Text under CC BY 4.0.
- The email sign-up now posts on the same page to our own newsletter service (ADR 0033, replacing the Buttondown
  embed of ADR 0019, which never went live): double opt-in, topics for lab stories and Stack releases, one email per
  story, no tracking. It stays hidden until a build sets `VITE_NEWSLETTER_URL`.

- The agent harnesses Stack, in early access: the second Stack, built from the harness lab's sandbox, gateway, grader
  and meter (ADR 0006). It runs as an arm in the harness lab: "Our Stack" in Experiments 1 and 2 on the harder
  tasks, solving 18 of 18 at 0.34¢ per solved task with 94% of prompt tokens from cache, beside the four harnesses.
  The Players table discloses it, `/stacks/` describes it, and `/pricing/` sells it in sandbox checkout until a live
  price exists. The Stacks page now lists any number of Stacks, and the pricing page offers only Stacks priced in the
  current checkout mode. Each Stack on `/stacks/` now opens with a table that sets it beside the kind of system its
  track covers: what it is, what it does, why you need it, what you are buying, why now, and who it is for.
- Run budget guardrails for every experiment that calls a paid model ([run-budget.md](docs/patterns/run-budget.md),
  ADR 0032): free evidence first (published research, public datasets and runs), the cheapest model by measured
  price after caching, and a dry-run estimate, budget check against a spend ledger, pilot and watchdog in every
  recorder.
- The model bridge can serve text-only roles (simulated users, judges) to harnesses in the Docker sandbox through
  an OpenAI-compatible route, so they run on the Claude Code plan instead of a metered key. Tools are refused and
  only the sandbox gateway can call it.
- Agent simulation track (track 10): Sierra's τ²-bench 2.0.0 in the Docker sandbox, five simulated users against
  three agents on 40 retail tasks (920 conversations, $5.85), with τ²-bench's own published four-trial runs imported
  for free. Every agent wins under some simulator, by about the size of trial-to-trial noise; 3 of 5 simulators fail
  a known-better check. Lab at `/labs/simulation/`, explainer, findings and the proposed stack (ADR 0031).
- Home page map: Agent simulation sits beside Software factories, joined by a new cross-track theme ("Check the
  checker"), with its own glyph; it is listed in the site footer. The judge icon in explainers is redrawn so its tick
  no longer reads as a right angle on the isometric view.
- Home hero: the cross-track themes panel moves under the text, so the map takes a full column (about 40% larger)
  while the hero still fits above the fold on a 1280 × 800 laptop.
- Inform my stack: the TO-BE stack opens with a stepped diagram (what the scan found, then what each business stage
  adds), built in code from the checked picks so it shows nothing the cards do not. Explainers and the diagram share
  one scene viewer. It holds for any stack: a test draws 300 random results (one area to all of them, up to 30 picks
  and 12 stages, long names) and checks each is valid, loses no pick and has no badge covering anything.
- Explainers: no text covers a part or other text in the isometric and flat views. Part names slide sideways or down
  (with a leader) off neighbouring parts; link labels, flow labels and a step's badges each take the nearest free
  spot along their line or beside their part, and stay inside the view. A test holds every explainer to this. The sequence view keeps its text at full size (narrower lanes, part names on two rows, notes
  sharing rows, step titles wrapped) and takes the height it needs instead of shrinking to fit the frame.

## 2026-11-19 (evening)

### Added

- Software factories Lane A (Experiments 7 and 8): memory across a sequence of tickets on two task repos with
  opposite house rules (ledger and parcels), with fresh, memory, poisoned, poisoned-guarded and no-docs arms
  (ADR 0025).
- Stacks page (`/stacks/`) and a Stacks item in the site menu.
- Pricing page (`/pricing/`) that sells Stacks and Assay Platform through Paddle, with live prices for the software
  factories Stack and Assay Platform (ADR 0030). Buyers choose which Stacks to buy, and after checkout the page shows
  their licence and how to install it.

### Changed

- About moved from the top menu to the footer.
- Dev links stay on the hub a tab started from, so side-by-side hubs (`dev:hub:public` :5190, `dev:hub:strategy`
  :5191) don't jump between variants.

### Fixed

- The OpenRouter cost lookup retries dropped connections, and Lane A retries stages that stall in the sandbox.

### Security

- Claiming a licence after checkout needs proof that it is the same browser that paid.

## 2026-11-19

### Added

- Inform my stack plans from scratch when nothing is built yet.
- Software factories Experiment 6: our own Stack runs as an arm, with a disclosure that we sell in this category.

### Changed

- Ask the lab is folded into Inform my stack, and routes are named by feature (`/inform-my-stack/`) (ADR 0029).

### Fixed

- Website text extraction runs in one bounded pass and no longer rescans the page for every block (about 30 s a page
  down to milliseconds).

### Security

- The hidden-check nonce in the factory grader can no longer be forged, and the grader waits longer for cost records.

## 2026-11-18

### Added

- CI and Cloudflare Pages deploy, with Buttondown sign-ups and Cloudflare Web Analytics wired in (ADR 0016–0019).
- AI design tells gate in `audit:site`, a restyled lab kit, and a hub split into pages (ADR 0020, 0021).
- Explainer renderer v2 with glyphs and flowing dashes, a 3D view with a navigation dial, and a screenshot tell judge
  (ADR 0022).
- Isometric hero map of the tracks and their themes (ADR 0023).
- Not-found page for unknown paths.
- Track 9, software factories, placed on the hero map and brought into the claims ledger (ADR 0025).
- Players section on every track page: the top five players in each track compared.
- Sticky site menu, a site footer with track links, and a dev badge naming the running variant.
- Inform my stack scanner reads folders, GitHub repos and websites.
- Assay Platform variant (`pnpm dev:platform`): a server with BYOK and BYOS model access, a Models page and a
  customer-facing Inform my stack (ADR 0028).
- Inform my stack streams its progress, can be stopped, and prefills the business form from the project.

### Changed

- Track pages lead with a steady, full-width explainer.
- About moved to the end of the site menu.
- TO-BE picks this repo has applied are marked, and the repo is rescanned.

### Fixed

- Stale facts found during the player research.
- The site audit no longer times out on the design-systems lab.
- Deploy job installs Wrangler with npm and skips checkout.

### Security

- Founder-only material moved to a private repo; public builds fail if it reaches `site/dist` (ADR 0024).
- Folder scans use a hardened git that ignores config planted in the scanned repo.

### Removed

- The empty `.env.example`.

## 2026-11-17

### Added

- Agent harnesses track complete: hard task set, Experiments 3–5 recorded, recommended stack (ADR 0006).
- Full-duplex voice track: track data, lab, Experiments 1–4 with recorders, a simulator and a live loop; turn-end
  arena on 538 English recordings; recommended stack (ADR 0007).
- Agents and bots track: lab Experiments 1–5 with recorded traces and a recommended stack (ADR 0010).
- Claims ledger for outside advice (ADR 0009).
- Inform my stack: repo scanner and gap engine (ADR 0011).
- Design systems track (ADR 0012).
- Explorables track, the first public site, explainers and the brand (ADR 0013–0015).

### Changed

- Package scope renamed from `@idea` to `@stackassay`, and the Stack Assay name shown across the hub and labs
  (ADR 0008).
- Hub's combined stack table transposed.

### Fixed

- The harness memory check, re-recorded for Experiment 5.

## 2026-11-16

### Added

- Repo scaffold for Claude Code development, with a tightened Bash allowlist.
- Research workspace: shared lab kit, genUI kitchen sink and the hub (ADR 0002–0004).
- Browser use lab and the project vocabulary.
- Research notes for the System One, voice and agents tracks.
- Model bridge picks the model and effort per request, and calls allowlisted OpenRouter models.
- System One models track and lab, Experiments 1–5 including decision models and the UI loop (ADR 0005).
- Harness lab with a locked-down Docker sandbox behind an OpenRouter-only egress gateway; Ori Code, Claude Code and
  mini-swe-agent installed in it; starter and hard task sets, an offline grader, a recorder, and the Same model,
  Cost, Injection, Control and Memory sections.

### Security

- Harness sandbox: locally built images are never pulled from a registry, seeding never follows symlinks, and the
  canary scan checks every file inside an offline container and fails closed.
