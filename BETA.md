# Praxis: the first beta (read this first)

Written 2026-11-23 at v3.340 (main at fedbc77) from Preston's rulings of that day.
Build order re-ruled 2026-11-25 (main at db457de, v3.341). Order after R1 re-ruled 2026-11-25 (main at f6fe2c4, v3.342): the book page, then Find a book, then LC2. Order after R3 re-ruled 2026-11-26 (main at 93fe836, v3.343): LC2 (the sky), then Find a book. LC2-b ruled 2026-11-26 from the LC2 phone check (main at f6dc239, v3.344): the sky to the top on a phone's Home, then Find a book. Find a book (R2) built 2026-11-26 on f95eb93 (v3.346); next in the order: the remaining rooms (R4, R5).
Ruled 2026-11-27 from Preston's phone walk of R2 (seven faults; the design kit of 27 Nov, "all looks good, good to build out"): B1 Find a book redrawn and fixed, then B2 the Shelf head, then B3 book details and Remove, before the remaining rooms.

This page leads on three things: the first beta's SCOPE, the BUILD ORDER, and the
OPEN BLOCKERS. Where BOARD.md, docs/studio/sequence.md, docs/launch-runway.md,
docs/studio/LAUNCH-STATUS.md or docs/Checklist and Roadmap/BUILD_STATE.md disagree
with it on those three things, this page wins and the other file is corrected in the
same commit. How a build is RUN is unchanged: PROTOCOL.md and docs/FIX-PROTOCOL.md
still govern. Keep this page under 150 lines. Change it only on a Preston ruling,
with the date.

Several chats design Praxis at once. Design happens in parallel; builds enter the repo ONE AT A TIME, from the table below. A feature joins the first launch only by
getting a row here.

## What the first beta is

- Five to ten readers Preston invites by hand, on the web, at praxisreader.com.
  The App Store is the second launch, after real readers have used the beta.
- A reader can: sign in; find and add books (search, barcode, shelf photo); use the
  Shelf; write, speak and find notes; get lenses and deeper readings from Yumi; write
  an artifact; export; delete the account.
- Anyone can open a demo page with no sign-in.

## Out of the first beta (ruled)

- Arcs, sub-theories, values, the commons, reader and walk pages (23 Nov). Their
  routes land on one #next page.
- File import, lane L2 (23 Nov). A photo and a spoken note stay. Capture's Upload a file returns with L2 (3 Dec).
- Galaxy lens colours and the "choose the hand" cards (29 Oct).

## Ready means all four

1. No known way to lose a reader's work: FX-1 complete; fix builds 1b and 2 live.
2. A new reader finishes the audit's seven journeys on an iPhone without help: arrive
   and sign in; add a first book; write and find a note; get lenses; find things
   again; come back the next day, offline and on a second device; settings and leaving.
3. A reader can reach Preston (Tell Preston), and opt-in error counts work.
4. Nothing private is public: the GitHub repo is private and the live site does not
   serve docs/.

Then Preston walks the seven journeys on his phone, and one new reader walks them
cold. Only then is anyone invited.

## Build order

Three lanes: data, rooms, features. The order (ruled 25 Nov 2026, replacing the 23 Nov
"data and room builds alternate"): D1a first; then R1; then the book page (R3), LC2, LC2-b and Find a book (R2), in that order (re-ruled 25 Nov after R1, and 26 Nov after R3: LC2 before Find a book; LC2-b ruled 26 Nov after LC2); then the remaining rooms; then Deeper Yumi; then the data builds D1b, D1c and D2;
the demo page last. Every row finishes before the first invite.

| # | Lane | Build | Size | Status |
|---|---|---|---|---|
| RIG | process | RIG-1, the shared test rig in tools/rig/ | small | pushed fedbc77 |
| P0 | process | This page leads | small | pushed e66c682 |
| PG | gate | Preston's 25-step phone walk of the app as it stands | - | walked 24 Nov: step 5 no (a tap on a text field zooms the page), step 6 no by its screenshot, the rest yes |
| P1 | process | Checks run by a machine on every push: the cscript harnesses and the rig. Then CHECK SPEED 1 (ruled 27 Dec 2026): GitHub's run in four parts side by side, all of which must pass. Then QUICK SET (ruled 31 Dec 2026 and 1 Jan 2027): the quick set before "commit", the full set at the push, a failed suite or harness run once more alone | small | pushed f9c5495; CHECK SPEED 1 on 7f46df7, its state in docs/checkpoints/check-speed-1.md; QUICK SET built 1 Jan on 72fa0a4, its state in docs/checkpoints/quick-set.md |
| D1a | data | Fix build 1b, part one: offline edits kept across a close (BR-03), the mergeBookDuplicates artifact site and its Undo, what is waiting sent at the load, a size meter on each of the six reader documents (warn past 700 KB of the 1 MiB cap) | data | pushed db457de, live as praxis-v3.341, Checks 33 of 33 |
| R1 | rooms | Home and Search (L4b-3d), with the Search matching fix (every word, any order, accents and case ignored; artifacts, lenses and categories included), an "All books" side (built, switched off until R2 gives it a catalogue; ruled 25 Nov), and no text field under 16 px on phones (the walk's step 5) | small | pushed f6fe2c4, live as praxis-v3.342, Checks green, Preston's phone check passed 25 Nov |
| R3 | rooms | Book page and artifact (L4b-3b); Back returns to where the book was opened from | small | pushed 93fe836, live as praxis-v3.343, Checks 36 of 36, Preston's phone check passed 26 Nov |
| LC2 | rooms | The blue sky and sunset burst (r88, r89, r90), its own build after the book page and before Find a book (ruled 26 Nov 2026); js/hand.js unlocked for it only | small | pushed f6dc239, live as praxis-v3.344, Checks 37 of 37; Preston's phone check 26 Nov: Home good, its brown top strip ruled into LC2-b |
| LC2-b | rooms | The sky to the top on a phone's Home: no gap, the sky under a see-through praxis bar, the status strip the sky's blue while the sky is under it (ruled 26 Nov 2026 from the LC2 phone check; sky only, Home only, phones only) | small | built 26 Nov, v3.345 |
| R2 | rooms | Find a book: a search field replaces the Add a book form (NEW, ruled 23 Nov; after the book page, re-ruled 25 Nov; after LC2 and LC2-b, re-ruled 26 Nov); carries R1's residuals R-1, C-1, C-2 | small | built 26 Nov, v3.346 (picker built: 0.6 passed 7 of 7); closes R-1, R-2, C-1, C-2 |
| B1 | rooms | Find a book, redrawn and fixed (ruled 27 Nov 2026 from the R2 phone walk; kit frames 2 to 5): best title match first, one row per book, a translated book under its English title (one more Open Library call), the edition's own title, Google Books held to the same order, no guessed cover by hand, the by-hand form in view, the editions inside the row's card, a sheet on a phone with books on the shelf | small | pushed b7da06b as praxis-v3.347 (built 27 Nov on 0f592b4, fixed 28 Nov: English titles, editions, author first; rulings H1-H3, P14); rig r2 142 of 142; Checks run #11 green |
| B2 | rooms | The Shelf head (ruled 27 Nov 2026, kit frame 1; rulings R1-R6 of 28 Nov): "Shelf" at 34 px, three dots and a gold plus as 44 px round buttons, one search field always open with a "Find <words> in all books" row, the grouping as the phone's own menu; on a phone no app bar over the Shelf and the status strip the Shelf's colour; from 760 the app bar as before | small | pushed 0d4d0de as praxis-v3.348; its Checks run (#12) went red on GitHub's machine, which has reduced motion on (after Done the focus did not reach the plus); fixed by the B2 focus fix as praxis-v3.349 (docs/checkpoints/b2-focus-fix.md) |
| B3 | rooms | Book details and Remove (ruled 27 Nov 2026, kit frames 6 to 8; rulings of 30 Nov): the status a pill by the title, one Details row and its card, Remove asks first; the touch kit's card and small pop-up begun, Find a book's sheet moved onto the card | small | built 30 Nov on b6e53b9 as praxis-v3.350 (docs/checkpoints/b3-book-details.md); rig b3 262 of 262, r2 144, b2 183, r3 32; phone check owed |
| FA | rooms | Fix round A (ruled 2 Dec 2026, v3.351): the book page's head on the page colour (#39), Find a book's sheet closes by a pull down (#31, ruling D11 lifted for it), the Remove ask's six sentences (#38), the kit card and pop-up hold the keyboard (#35), no tap through a card or pop-up on its way out (#36), the Manage sheet's and planet panel's close buttons take the focus with reduced motion on (#27) | small | on main as 3294b31, live as praxis-v3.351 (a ruled one-time hand landing); Checks runs #21 and #22 green |
| FB | rooms | Fix round B (ruled 3 Dec 2026, v3.352): Find a book and the Shelf's search. Small words (and, or, of, the, a) no longer empty the results (#1); a translation of a book on the shelf reads On your shelf (#2, rulings F1, F2); the author boost needs whole words (#3, F3); a book found by its author is not renamed to an English edition title that holds its own (#9, ruled 3 Dec: Live and let die), and translations still show their English titles as before; the Find row only when a tap would search, and it reads the words it sends (#13, #14); a Shelf redraw keeps the field's cursor (#15); the sheet holds Tab and Escape closes it, the focus back to what opened it (#44, F4) | small | built 3 Dec on 2fa61e6 as praxis-v3.352 (docs/checkpoints/fix-b-find-a-book.md); pushed 5af246b, branch run #25 green (46 of 46), live as praxis-v3.352 |
| CC | rooms | The Capture circle (build plan row 24.0; ruled 3 Dec 2026): one sheet, a circle of three ways (Note, Voice, Photo), each in its own colour; it folds to one chip while you type, and at once for Voice and Photo; the kit's top (the grabber, "Catch a thought", Done), its pull down, Tab and Escape; the note kind one chip. Out of Capture: Scan a book and Find a book (both still on the Shelf), Paste/Import with Upload a file (returns with L2), Talk it through | small | built 3 Dec on 5af246b as praxis-v3.353 (docs/checkpoints/capture-circle.md); pushed 8d5be34, branch run #28 green (47 of 47), live as praxis-v3.353 |
| Y1 | features | Yumi's deep read (ruled 23 to 27 Nov and 3 to 4 Dec 2026; placed here 4 Dec, after the capture circle): Y1a, the long-step path, dark: Opus 5.5 only for a deep read from an account in PRAXIS_DEEP_READ_UIDS, each step in a background function, the reply held server-only and deleted when the app confirms it has it (Y1b; at pickup in Y1a) or after 24 hours (Y4b, ruled 25 Dec; 15 minutes before), the hidden #deepread timing page; Y1b, the engine (the gather, three steps and their checks, the test page, replacing the timing page), on its own branch after Y1a's push and Preston's timing numbers | data | Y1a pushed e8869b1 as praxis-v3.354, branch run #32 green (49 of 49); Y1b pushed b8d524c as praxis-v3.355, branch run #34 green, rulings of 4 Dec (docs/checkpoints/y1-deep-read-engine.md) |
| Y2 | features | The deep read's data (ruled 6 Dec 2026 from Preston's deep read of his own shelf, 47 of 144 books thin): Y2a, a description kept on every book: looked up after every add, and a one-time fill started on #deepread (Google Books, then Open Library; only the title, author and ISBN sent; plain text, 600 characters; never over an existing one; no request once the shelf's document is near 650 KB); then Y2b (the reading kept, how a note arrived) | data | Y2a pushed 6c4c3c6 as praxis-v3.356, branch run #36 green (51 of 51), rulings of 6 Dec (docs/checkpoints/y2a-book-descriptions.md); Y2b, the reading kept (the last five, on the reader's lens document), how a note arrived (`how`), the deep read kept awake and catching up, pushed ec449e3 as praxis-v3.357 and live, branch run #38 green (52 of 52), rulings of 15 Dec (docs/checkpoints/y2b-keep-the-reading.md) |
| Y3 | features | Yumi's lens cards and the hand-off to the sky (ruled 24 and 27 Nov, 3, 4, 6 and 23 Dec 2026): step 3 writes Yumi's own explanation of each lens (x); the newest kept reading's lenses arrive one by one in a sky room off the Lenses page, each a card with Keep it, Later and Not this; a kept lens carries her explanation and what it rests on; for a reader with cards the older quick offers and the automatic quick read stop. Then lost-send (ruled 23 Dec 2026), two builds: build 1, a dropped send no longer ends a paid read and an answer code is never shown; build 2, the sign-in merge and the card's looks | data | Y3 pushed 2b2f34b as praxis-v3.361, branch run #57 green (57 of 57); its second-device check open (docs/checkpoints/y3-lens-cards.md); lost-send build 1 pushed 0b4bc34 as praxis-v3.362, branch run #59 green (58 of 58), its phone check half done: no answer code shown PASSED, the paid read with Airplane mode NOT RUN (open); build 2 pushed e3075be as praxis-v3.363, branch run #61 green (65 of 65), phone check of 24 Dec passed on one device, its second device not run (docs/checkpoints/lost-send-recon.md); Y4, the conversation with Yumi (ruled 24 Dec 2026), two builds: Y4a, the door on Lenses, the sheet that says what goes, three questions, one line back each, then the deep read, pushed ea94ce0 as praxis-v3.364, branch run #63 green (70 of 70), its line back unmeasured (Issues #115); Y4b, a read that survives closing the app and begins at Begin, ruled 25 Dec, pushed 31b1632 as praxis-v3.365, branch run #65 green (74 of 74), its server part proven in the rig only (Issues #117; docs/checkpoints/y4b-resume-read.md); Preston's dad reads after both (docs/checkpoints/y4-conversation.md); the lens sky you can return to (Issues #123, ruled 25 Dec): a row on Lenses, and a tap on any Later lens, open the sky on the lenses set aside, pushed 7f46df7 as praxis-v3.366, branch run #68 green (80 of 80), its phone walk passed 26 Dec, with Keep it, Not this and Undo not pressed (docs/checkpoints/lens-sky-return.md); then Y5 (held lenses, a second round) |
| Y5 | features | Yumi's second round and reading again (ruled 31 Dec 2026), two builds. Y5a: the lenses Yumi held back, offered by a card on the Lenses page once the first five are decided; the lens sky's look (one name while a card is open, a full sky at the end, near colours kept apart); small faults on that page. Y5b, not started: reading again and What changed. #96, the one Undo bar and a way to Lenses besides Home go to the fix round | data | Y5a built as praxis-v3.367, its state in docs/checkpoints/y5a-second-round.md |
| LIB-PG | process | The standard test library, then the phone gate (docs/gate-design-note.md; rulings of 15 and 16 Dec 2026), tools only: LIB, one made-up library (150 books, 6 lenses, 30 notes, an empty account) every rig suite can load; PG, the rig suite phone-gate on every build-branch push: a field under 16 px, a new fixed layer, a target under 44 px, sideways scroll, Yumi's flower over a control, a page error, Back losing its place, at phone widths in every mood; today's faults on tools/rig/phone-gate/known.json (a build may remove a line; adding one is Preston's ruling) | small | LIB pushed b9978fd, branch run #42 green (52 of 52); PG pushed 12f9ab4, branch run #44 green (53 of 53) (docs/checkpoints/pg-phone-gate.md) |
| PV | process | The preview address (ruled 24 and 28 Dec 2026), tools and docs only: a build's staged files on https://preview--praxis-reading.netlify.app before "commit", with a stamp page, its own version name and the account that may sign in; deep reads off there (tools/preview.ps1; PROTOCOL.md 9) | small | built 28 Dec on 4e46ca2, its state in docs/checkpoints/preview-address.md |
| LOOK | rooms | The new look (ruled 4 Dec 2026), two builds. LOOK-1a, lettering and shapes: one typeface (DM Sans, a real 700), no italics but Yumi's words and the reader's own emphasis, the phone size ladder through one scale value, tighter corners, Home's Yumi row and "Where you left off", the Shelf's ledges and stand-in covers, the Notebook and You trims (limits ruled 17 Dec; docs/design-spec.md "Lettering and shapes"). LOOK-1b, Evening and the sky band, replaces Night (the title on solid sky, ruled 19 Dec; docs/design-spec.md "Evening and the sky"); a note, What Yumi sees and a category get their sky in their own room builds (ruled 20 Dec). The text-size switch comes after Y4, ruled 19 Dec 2026 | small | LOOK-1a pushed 7038b9c as praxis-v3.358, branch run #46 green (54 of 54); LOOK-1b built 19 Dec on 7038b9c as praxis-v3.359, pushed 68a89c2, branch run #49 green (55 of 55) (docs/checkpoints/look-1b-evening-sky.md); LOOK-1c, Evening's dark brown page under the same sky, the band's edge softened (ruled 21 and 22 Dec), pushed 3badb17 as praxis-v3.360 and live, branch run #51 green (55 of 55) (docs/checkpoints/look-1c-evening-brown.md) |
| R4 | rooms | Notebook and a note (L4b-3c); Undo for a deleted note (BR-13) | small | patch to be cut fresh |
| R5 | rooms | You, Settings, Your data, What Yumi sees, About (L4b-3e, two builds); the lasting not-synced line and the Export words (BR-30) | small | patch to be cut fresh |
| F2 | features | Deeper Yumi, her complexity and character (ruled in 23 Nov; built after the rooms (re-ruled 25 Nov); D2 still lands before any invite) | sized at its pre-flight | in design, its own chat |
| D1b | data | Fix build 1b, part two: the profile and reader-model guards (BR-29) | data | not started |
| D1c | data | Fix build 1b, part three: two devices overwriting each other (BR-04), by a re-read on return to the front and a check of the cloud's copy before each save | data | not started |
| D2 | data | Fix build 2: the Yumi daily limit, docs/ off the live site, updates reaching readers | data | not started |
| F3 | features | ElevenLabs dictation (ruled in 23 Nov; after D2, it adds paid calls per reader) | sized at its pre-flight | in design, its own chat |
| R6 | rooms | Tell Preston | small | not started |
| R7 | rooms | First run, the hide switch for out-of-beta rooms (L5), the sky's motion switch | small | design open |
| F1 | features | The demo page, no sign-in (ruled in 23 Nov; LAST of the builds, after the rooms and Deeper Yumi, so it shows the finished app) | sized at its pre-flight | in design, its own chat |
| G | gate | Preston's walk of the seven journeys; one new reader's walk; invites | - | - |

Rules for the queue:

- A patch is written the day it runs, against that day's main. The 19 Nov room patches
  are reference for look and rulings, not bytes to apply.
- Each room build follows the LOOK-1a ladder (docs/design-spec.md "Lettering and shapes"; 36, 32, 25, 20, 13,
  11 on a phone, through --type-scale) and the named layers. R1's --ts-* scale (34 to 11) stays for what LOOK-1a left.
- A build that touches how the app reads, writes or signs in adds its scenarios to
  tools/rig/scenarios/ and they stay.
- Every push to main is checked by a machine (P1): the Checks workflow on GitHub runs
  tools/checks.ps1. A new harness is added to that script's list; a new rig suite is
  picked up by itself. A red run is fixed before the next build starts.
  From TOOLING (1 Dec 2026) a build goes to GitHub on its own branch, build/<name>, first:
  Checks runs there, and tools/promote.ps1 moves main to that commit only when the run is
  green, so a red run no longer reaches main. Main's own run then sees the commit already
  passed and skips the Windows jobs. While working, `tools/checks.ps1 -Only <names>` runs just the suites touched; before the commit stop the quick set runs, and the full set runs on GitHub at the push (ruled 31 Dec 2026; PROTOCOL.md 9).
  In any run a rig suite or harness that fails is run once more alone, and that run decides (ruled 1 Jan 2027). A failed run's
  failing lines are notes on the run, readable without signing in (PROTOCOL.md 9).
- The rows of the 22 Nov beta-readiness audit ride with the room they belong to. The
  audit report is held locally and is not pushed.

## Build sizes

docs/FIX-PROTOCOL.md section 0 already says: chain the stages to the commit gate and
stop only at a real fork or a failed proof. Section 5 already has the tiers. From
23 Nov the prompts written in the chats follow them and add no stops of their own.

- SMALL: look, wording, one room; no change to what is saved or synced, to the rules,
  to sign-in, deletion or export. Tier A or B. One stop: the commit gate (look only: praxis-reviewer's PASS is the diff read).
- DATA: anything that touches saving, sync, storage, the rules, sign-in, deletion or
  export. Tier C. One recon pass brings every question at once; after the answers it stops at the commit gate and before the push (ruled 23 Dec 2026); Preston may give both words in one line, "commit and push" (ruled 1 Jan 2027; PROTOCOL.md 9).

In doubt, it is DATA. A small build that finds it must touch data stops and says so.

Ruled 2026-11-24: a data build is handed to Claude Code as a short brief (the hole, the proof, the non-goals, the stops). Claude Code finds the code, writes the fix and proves it; the chat reads the diff and the rig output before the commit.

## Open blockers

- FX-1 is not complete (build 1a, v3.340, closed BR-01 and BR-02; D1a, v3.341, closes BR-03 and the merge's artifact site; BR-04 and BR-29 remain, D1c and D1b).
- Ready-means item 4 is not yet true (23 Nov).
- Sign-in is a Google popup only. That is fine on the web and will not work inside the iPhone shell (L7b, after the beta).
- Old links and the rulebook still name praxis-reading.netlify.app, which school networks block. Invites and documents use praxisreader.com only.
- The Google Books lookup has a daily quota; read it in the Google Cloud console.
- The ElevenLabs spending cap is not set yet (Preston's).

## Open calls (Preston's, not yet ruled)

- The first run: how many screens, and whether the click-through guides stay or
  become tips.
- Yumi's speaking voice (text to speech): in or out of the first beta.
- Where F3, R6 and R7 sit in the 25 Nov order (not re-ruled; left in their 23 Nov places).

## After the beta

- Storage round: one cloud document per note and per book.
- Native sign-in plus Sign in with Apple; the iPhone shell (L7b); TestFlight.
- Reading text that follows the phone's text-size setting.
- A shared catalogue so a book is looked up once for all readers.

## Waiting list (design reactions held until the beta)

Nothing yet. A reaction goes here unless it breaks one of the seven journeys.
