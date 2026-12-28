# B3 — Book details and Remove (and the start of the touch kit)

B3 STARTED 2026-11-30. Base: main at b6e53b9 (praxis-v3.349). Takes praxis-v3.350. Lane FULL (it makes a shared part).
Session model: Opus 5.5 at default effort; gate agents on Sonnet (frontmatter).

## Stage 0 (read only; written here after the go, as the brief says)

### 1. Docs, HEAD, kit files
- Found: CLAUDE.md, PROTOCOL.md, BETA.md, docs/FIX-PROTOCOL.md (v1.3; not at the repo root), docs/studio/lessons.md,
  docs/studio/acceptance-card.md, the seven agent files in .claude/agents. Missing: none.
- Ground truth: hook armed; HEAD = origin/main = b6e53b9; CACHE_VERSION praxis-v3.349; no tracked file dirty;
  117 untracked entries.
- Kit: praxis-design-kit-27nov.zip (two identical copies, md5 85493d78…), unpacked to the scratchpad: SPEC.md 6,493 B,
  drawing/index.html 55,700 B. Pattern page praxis-pattern-page-30nov.html, 73,448 B.
- The gate agents (praxis-reviewer, fix-red-team) are named in the brief, which lifts the session bar for them.

### 2. SPEC.md B3, in full
> ## B3: Book details and Remove (frames 6, 7, 8)
> - Book page: the status is a pill beside the title that opens the three choices. The stacked "Reading status" and
>   "More about this book" rows become one "Details" row.
> - Details is a sheet: Rating, Finished, This moved me; then Category, Edition, ISBN, Values; then Fix this book and
>   Remove from shelf. There is no Tradition picker.
> - Remove from shelf opens a pop-up that names the book and says what goes with it, with "Remove from shelf" and
>   "Keep it". Keep it is the default.
> - The note text and the editions in the drawing are stand-ins, not data.

Disagreements found, with Stage 0's recommendation and Preston's ruling of 30 Nov:

| # | Disagreement | Recommended | Ruled |
|---|---|---|---|
| D1 | Remove's words. The drawing says the notes go with the book; deleteBook (views.js:10104) deletes the artifact and KEEPS the notes (it only takes the book out of each note's bookIds). | Words that match deleteBook | Accepted; singular/plural right; prove 0, 1, 3 notes, with and without an artifact |
| D2 | Frame 8 is a bottom action sheet; the pattern page's askRemove is a centred pop-up, Keep it gold and first. | Pattern page | Accepted |
| D3 | BETA.md puts values out of the first beta; frame 7 and the brief keep a Values row. | Keep the row, the existing register | Accepted |
| D4 | Frame 6's round "Book details" button, top right, is in no item A to E. | Out, logged | Accepted |
| D5 | Pill look: frame 6's dark pill vs the pattern page's .spill with a status dot. | Frame 6 | OVERRULED: the pattern page's pill, in the app's tokens, 44 px hit area |
| D6 | Frame 7's "Set a date", Edition chevron, 36 px stars have no code behind them. | Text only; 44 px stars that wrap | Accepted |
| D7 | Red Remove, green switch. | --danger; the gold toggle | Accepted |
| D8 | Card head: pattern's small uppercase label vs B1's live serif 26 px title, Done, 28 px corners. | B1's look | Accepted |
| D9 | The centred panel from 760 is undrawn. | 520 px, 28 px corners, no grabber, ≤88% high, scrolls inside, scrim | Accepted; logged as undrawn, owed Preston's look on a computer |
| D10 | Seven older sheets exist (capdoor, shelf-manage, yes, stb, lx, af, scan-wk). | The check names them as known, fails on anything new | Accepted |
| D11 | Find a book on the kit vs a pull-down close. | Look, Done, focus hand-back; no pull-down, no new animation | Accepted; pull-down logged for Preston |
| — | SPEC says B3 is v3.349. | Moot: v3.350 | — |

### 3. Anchors (b6e53b9)
- Status row: js/views.js:15512–15559 (#bk4-srow; Undo through lxToast).
- More fold: views.js:15560–15569 (#bk4-mrow) → bk4More 15580–15690 → buildBookEditPanel 14842–15029 (Fix 14847, ISBN 14883,
  Tradition 14921–14947, Category 14949–14989, Remove 14991–15026); rating buildBookRatingStars 14709; value register 15053.
- deleteBook: views.js:10104; its book-page caller views.js:15015 (the in-place confirm row).
- Find a book's sheet: r2BuildPanel views.js:2915 (grab 2917, Done #fb-done 2925); r2SetFirst 2965 (.is-sheet at 2968);
  r2SheetOn 2991; r2Close 3028 → r2Drop 2983 then .sh3-add.focus(); r2Mount 3034.
- Every selector naming .fb.is-sheet: components.css:18498 (the head hide the B2 focus fix depends on), 18626, 18632–18644;
  rig r2.js:694; b2.js:320 (injects a copy of the hide rule). r2/b2 also read #fb, #fb-done, .fb-done, r2Close(true), the
  parent #shelf-editor-host, position:fixed and top 54.

### 4. Size
One build (ruled). Order: the kit and Find a book on it first; r2 and b2 green with every line unchanged before any visible
change is built.

### 5. Hard-moment looks
Out of B3 (ruled): r2 reads Find a book's waiting / no-match / lookup-down wording. Logged for the Notebook build.

### 6. Saving, syncing, sign-in
None touched. Every write is an existing writer, re-housed unchanged (status + finishedAt with its Undo, rating, movedMe,
categoryOverride, ISBN + cover lookup, Fix this book, deleteBook). The Tradition picker's writer leaves the book page.

### 7. Proofs (new suite tools/rig/scenarios/b3.js) — see the build section for the final list.
### 8. Bands (code / comment): views.js +12–22 KB / +4–8 KB; components.css +7–14 KB / +2–4 KB; sw.js +0; checks.ps1 ~+60 B;
tools/kit-test 4–6 KB; b3.js 25–40 KB; r3.js ±0.1 KB. Minutes: kit+FB 60–90; pill/Details/Remove 90–150; suite 90–150;
checks 20–40; gates 20–40; shots 20–30; report 30.

## Preston's go (30 Nov), beyond the table
- A CORRECTION: the status change KEEPS its Undo (lxToast), unchanged in look, place and timing. P1 proves the Undo appears
  and restores the earlier status on the device and in the cloud.
- The open question: KEEP everything the More fold holds that frame 7 does not draw (arc chips, Add to an arc, Send to
  sub-theory, What it grew into, the synopsis, the page count, Find this book), in Details below the drawn rows, in today's
  order, behaviour unchanged, restyled only to sit in the card.
- Proof trimmed: behaviour checks (P1–P6, P8) at 390 and 1360, Night and Day; layout (P7) at six widths, both moods; focus
  checks with reduced motion off and on.
- Stop early: a check still failing after two honest attempts stops the run.

## Build log

### Step 1 — the kit, and Find a book on the card (nothing visible) — 30 Nov 12:31–12:51
- js/views.js: the KIT block (kitCard, kitCardTop, kitPull, kitPop, kitAsk, kitGiveBack, kitKeys, kitRoute) after
  lxOpenSheet; renderRoute calls kitRoute() beside the L4 sheet's close; r2BuildPanel builds its top with
  kitCardTop(..., 'fb') (classes "fb-grab kit-grab", "fb-head kit-head", "fb-h kit-h", "fb-done kit-done", ids
  unchanged); r2SetFirst adds kit-card beside is-sheet; r2Close gives the focus back through kitGiveBack (the plus,
  scrolling as .focus() did).
- assets/components.css: Find a book's sheet shape, ::before, ::after, grabber, title and Done sizes and the page lock
  leave the R2 block for the KIT block at the end of the file (.kit-card under 760). The B2 head hide (.fb.is-sheet)
  and the bars-step-away rule stay, unchanged.
- parse-check js/views.js: PARSE OK, exit 0.
- rig r2: 144 / 144 (exit 0, 213 s); rig b2: 183 / 183 (exit 0, 324 s). Every PASS line identical, character for
  character, to docs/checkpoints/b2-focus-fix-logs/rig-{r2,b2}-after.txt (diff of the check lines: empty), the six
  "with reduced motion on" / "off again" lines included. Logs: b3-book-details-logs/step1-r2.txt, step1-b2.txt.

### Step 2 — the pill, Details and Remove (30 Nov 12:51–13:50, with the suite)
- js/views.js, the B3 section (after bk4Focus, where bk4More was): bk4Pill, bk4StLabel, bk4StatusPop, bk4SetStatus
  (the status row's write and Undo moved unchanged), bk4OpenDetails, bk4dRow, bk4FinText, bk4DetailsFill, bk4dKept
  (the fold's other pieces, its order), bk4RemoveWords, bk4AskRemove. renderBookDetail: the pill after the author; the
  foot is one Details row (#bk4-drow); an open Details card is drawn again at the end of every renderBookDetail of its
  book and closed when its book is gone. bk4More is gone (its pieces live in Details); bk4St keeps only `notes`.
- Hoisted whole out of buildBookEditPanel (the earlier, signed-out page still draws it): bkFixLookup, bkIsbnField,
  bkCategorySelect — one copy each, used by the panel and the card.
- assets/components.css: the B3 block (the pill; the Details rows; the fold's dress re-scoped to the card, moved out of
  the R3 block with the status row's four .bk4-segw rules, which had no other user); the arc chips held to 44 px
  (they were 29 px: found by P7). The KIT and B3 blocks stand before the R2 block, which ends the file (r2-test F1).
- tools/kit-test (new; in checks.ps1): the one-copy check and its self-test. Its first run found an EIGHTH older
  sheet Stage 0 did not count (the sub-theory rail as a phone sheet, .subtheory-rail-mobile-open); it is on the
  known list beside the seven of D10.
- sw.js praxis-v3.349 -> praxis-v3.350 (+0 B).

### The gates (Sonnet; on the frozen tree, 14:06–14:13; then re-run on the delta below)
- praxis-reviewer: HOLD, on two things not yet done when it read (this report, and the full checks run). Every code
  gate PASS: ES3, foundations md5, sw.js one line, EOL, tokens only, the hoisted helpers and bk4SetStatus statement for
  statement, every new function has a caller, the Remove words against deleteBook, existing-check edits only the listed
  ones, docs ride with the diff.
- fix-red-team: two block-commit findings and residuals. Acted on:
  - #3 FIXED: the Details ISBN field carried inputmode="numeric" (added by this build), so an ISBN-10 ending in X could
    not be typed on an iPhone. The line is gone; the field is bkIsbnField's plain text input as before.
  - #4 FIXED: a card on its 480 ms way out still took taps. `.kit-card.kit-going{pointer-events:none}` beside the
    pop-up's same rule.
  - #1 FOR PRESTON (not changed): see "One decision" below.
- Both edits are app code after the gates, so both gates re-ran on the delta. praxis-reviewer: PASS (views.js −44 B,
  the one line; components.css +63 B; nothing else moved). fix-red-team: no block, one residual (R-6 below).

### One decision for Preston (red-team #1)
The ask's words follow ruling D1 as written: the artifact goes, the notes stay, it cannot be undone. deleteBook also
takes the book out of every arc and lens it is in, and deletes it as evidence from any sub-theory. A book that is
evidence in a sub-theory loses that evidence with no word about it. Two ways:
  (a) keep D1's words (arcs, sub-theories and lenses are quietly updated; arcs and sub-theories are out of the beta);
  (b) add a clause when there is something to say, e.g. "It leaves 2 lenses and 1 arc." (new words, Preston's to write).
Recommended: (a) for this build; if (b), its words ruled with the Notebook build's Undo bar. Also: the note count
counts every entry filed to the book, Journal included, while "What you marked" leaves the Journal out. A Journal entry
is not filed to a book when it is written, so the two agree on real data, but they count differently.
**RULED (b) by Preston, 30 Nov, at the first commit stop: see "The words round" at the end.**

### The proofs (rig suite b3, new; logs in b3-book-details-logs/)
On the build as first staged: 255 / 255 (after the words round: 262 / 262, see the end). On b6e53b9 (a git archive,
the same suite as first staged): 36 / 195, 159 failed. Per group, after / failing before:

| group | after | fail on b6e53b9 | what passes on b6e53b9, and why that is right |
|---|---|---|---|
| setup | 3/3 | 0/3 | the fixture |
| P1 the pill, the pop-up, each status saved, Undo restores (device + cloud) | 28/28 | 24/28 | the "Reading" step of each run: the book is already Reading there, so there is nothing to save |
| P2 the pop-up closes by Escape / a tap outside / a choice; focus back on the pill; RM off and on | 16/16 | 8/16 | the 8 "the switch took" lines (the reduced-motion instrument) |
| P3 Details row, no fold; the card's rows in order, no Tradition; the kept pieces in order; star / switch / Category / ISBN saved; Fix this book's own state; both pickers open in the card | 40/40 | 40/40 | — |
| P4 the card closes by Done, a short pull springs back, a pull by the title row, a pull by the body, Escape; focus on the Details row; RM off and on | 36/36 | 28/36 | the 8 "the switch took" lines |
| P5 the words for 0/1/3 notes with and without an artifact; asks first, Keep it first/gold/focused; Keep it keeps; Remove deletes once (device + cloud), notes kept and unfiled, artifact gone, no Undo, the Shelf | 22/22 | 22/22 | — |
| P6 the flower steps aside (pop-up, card, ask) | 8/8 | 8/8 | — |
| P7 layout, 6 widths × 2 moods: nothing past the edge, controls ≥ 44, fields ≥ 16, sheet / centred panel, stars drop only when too narrow, ask and pop-up in view; Night and Day grounds | 85/85 | 25/25 | — (on b6e53b9 the card never opens, so each width stops after its first two lines) |
| P8 Find a book on the kit: opens; computes exactly as on b6e53b9 (box, scrim, ground, grabber, title, Done, lock); built on the kit; Done gives the focus to the plus | 16/16 | 4/16 | the 12 "as before" lines: the contract is that nothing changed |
| E no page errors | 1/1 | 0/1 | none there either |

Behaviour at 390 and 1360 in Night and Day; layout at 320, 360, 390, 430, 760 and 1360 in both moods; focus checks with
reduced motion off and on (b2's switch). Each tap is hit-tested (the control on top at its own centre) and then
clicked, with the focus put on it first, as a click does. "In the cloud" means the rig's fake cloud: persistence
unverified — the rig is signed out of the real Firestore (Preston's live smoke below).

### Existing checks changed (each by a ruling)

| check | before | after | ruling |
|---|---|---|---|
| rig r3 `s` | 's More about this book opens', click #bk4-mrow | 's Details opens', click #bk4-drow | the fold becomes the Details row (A, B) |
| rig r3 `s` | 's "This moved me" turns on', click .bk4 .bk4-more .bk-moved | the same words, click .kit-card.bk4d #bk4d-moved | the same |
| tools/r2-test F1 | the R2 block is B1's 18,050 bytes | B3's 16,858 bytes | Find a book's sheet moves onto the kit card (brief, THE KIT 1) |

No other check changed. r2 144/144 and b2 183/183 read line for line as the B2 focus fix's runs (the six reduced-motion
lines included), both before any visible change (step 1) and on the final CSS.

### Residuals (logged, not fixed)
- R-1 D9: the 520 px panel from 760 is undrawn; owed Preston's look on a computer (shot b3-details-1360-night.jpg).
- R-2 D11: Find a book has no pull-down (Done only, as before); for Preston's ruling.
  Ruled 2 Dec (FIX ROUND A, #31): D11 is lifted for Find a book. Its sheet now closes by the kit's own pull down too (kitPull), only while it is a sheet; Done stays. See docs/checkpoints/fix-a.md.
- R-3 D4: frame 6's round "Book details" button is not built.
- R-4 The hard-moment looks (waiting, nothing here yet, couldn't reach): out of B3, for the Notebook build.
- R-5 Choosing the status that already stands closes the pop-up and saves nothing (the old row re-saved and toasted).
- R-6 (red-team, after #4) On a phone, a second tap during the card's 480 ms slide-out reaches the page (the pop-up has
  always done this). A double tap on Done could land on the category link or the pill.
- R-7 The ISBN field's blur redraws the card, as it redrew the page before; a tap that ends a changed or emptied ISBN
  can be swallowed by the redraw (carried over; wider now that it sits in the card).
- R-8 The Details card is aria-modal but Tab is not trapped; Escape closes the top kit card even with an app picker
  (z 10021) opened from it.
- R-9 The status toast (lxToast, unchanged) sits at the top of the screen; opened within its 10 s, the Details card's
  top runs under it.
- R-10 tools/kit-test guards the kit's own names and the rising-sheet shape; a copy under new names in JS, or a sheet
  that splits its declarations across rules, would pass it.
- R-11 Not built by the rig: a double tap on Remove, a route change with a card open on a second book, Journal entries
  or notes filed to two books in the Remove fixtures.
- R-12 Stage 0 counted seven older sheets; kit-test found an eighth (the sub-theory rail on a phone).

### What was NOT checked
- The real Firestore (the rig's cloud is a fake): Preston's live smoke below.
- The iPhone itself: the keyboard over the card's ISBN field, Safari's toolbars, a real finger's pull. The rig drives
  the pull by pointer and touch events.
- Preston's eye: the pill, the card and the ask are built to the rulings; the felt pass is his.
- The live site (nothing pushed).
- The Builder (docs/studio) was not regenerated, as B1 and B2 did not.

### Live smoke and phone check (Preston, after a push; a test book for Remove, never a real one)
1. Hard-refresh until the update banner gives praxis-v3.350.
2. Open a book. The pill by the title reads its status. Tap it: Reading / Will read / Have read. Choose Have read: the
   pill changes and "Have read." with Undo shows; tap Undo: back as it was. Reopen the app: the status is kept.
3. Tap Details: the card rises. Rating, Finished, This moved me; Category, Edition, ISBN, Values; Fix this book, Remove
   from shelf; then the arcs, the synopsis, the page count, Find this book. Set a star and This moved me; close; reopen
   the app: both kept.
4. Pull the card down by its title: it goes. Open it again and tap Done: it goes.
5. On a test book: Remove from shelf. The pop-up names it and says what goes. Keep it: nothing changes. Remove from
   shelf: the Shelf, the book gone; its notes still in the Notebook (Inbox). Reopen the app: still gone.
6. Find a book from the Shelf's plus: it looks and works as before. Day and Night.
7. On a computer (1360): Details is a centred panel; Escape closes it (D9's look).

### Checks (the final bytes, after both fixes)
`powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1`, 14:12–14:38:
`CHECKS: 43 of 43 passed, 0 failed` (b3-book-details-logs/checks.txt). It includes the parse of every served script,
every cscript harness (kit-test 10/10, r2-test 107/107, r3-test 68/68, r1-test, lc2-test ...) and every rig suite:
b3 255/255, r2 144/144, r3 32/32, b2 183/183, d1a, fb-1a, fb-1a-extras, _template. (The separate rig-*-after logs were
taken before the two fixes; checks.txt is the run on the final bytes. A first checks run was stopped part-way when the
fixes began, all green to that point, and is not counted.)

### Bytes (b6e53b9 blob -> final, LF; the working tree is LF for all three)
| file | b6e53b9 | final | change | Stage 0 band | in band? |
|---|---|---|---|---|---|
| js/views.js | 1,542,565 | 1,560,513 | +17,948 | code +12–22 KB, comment +4–8 KB | code +11,705 (0.3 KB under the code band's floor: the hoist and bk4More's removal took back more than estimated); comment +6,243 (in) |
| assets/components.css | 1,021,372 | 1,032,763 | +11,391 | code +7–14 KB, comment +2–4 KB | code +8,284 (in); comment +3,107 (in) |
| sw.js | 6,894 | 6,894 | +0 | +0 | yes (the version string, same length) |
| tools/checks.ps1 | 13,740 | 13,784 | +44 | ~+60 | yes |
| tools/r2-test | 32,432 | 32,723 | +291 | (not banded) | the size pin and its note |
| tools/rig/scenarios/r3.js | 14,208 | 14,343 | +135 | ±0.1 KB | the two door lines and their notes |
| tools/kit-test | new | 11,915 | | 4–6 KB | over: its self-test plants seven copies |
| tools/rig/scenarios/b3.js | new | 55,270 | | 25–40 KB | over: P5's six fixtures and P8's baseline |
Foundations: lumen-amber.css md5 631bc2aad9f55bbf77b090b30f6807db, marks.js 772886c049d0d6d03d341507e602d88a, unchanged.

### Minutes (estimate at Stage 0 -> actual, 30 Nov)
- Stage 0: not clocked (the turn before the go).
- Step 1, the kit and Find a book on it: 60–90 -> 20 (12:31–12:51), with r2 and b2 runs.
- The pill, Details and Remove: 90–150 -> about 13 (12:51–13:02, and the two fixes at 14:11).
- The b3 suite with before and after logs: 90–150 -> 27 (13:02–13:29).
- kit-test, records, the r2-test pin and the block move (not estimated): 16 (13:29–13:45).
- Screenshots: 20–30 -> 5 (13:45–13:50); the four suites again on the final CSS: 15 (13:50–14:05).
- checks.ps1: 20–40 -> 26 (14:12–14:38; a first run stopped at 14:11 for the fixes).
- Gates: 20–40 -> about 10 (14:06–14:13 and the re-runs on the delta).
- This report: 30 -> about 15.

### Pictures (fresh, 2026-11-30 13:46–13:47, this machine)
docs/checkpoints/b3-book-details-shots/b3-<state>-<width>-<mood>.jpg: pill, details and remove at 390 in Day and Night
(dpr 2, mobile, no safe-area inset emulated), details 1360 Night and remove 1360 Day (dpr 1). Headless Chrome over CDP
on the working tree served on localhost, the untracked capture helpers .claude/rig/captures/b1 and /b3 (the praxis_user
stub, thirteen books, nothing reaches Firestore), transitions settled. Page errors in every shot: 0.

### The commit stop
Staged by explicit path; the full staged diff written to C:\Users\pallen\Downloads\b3-staged-diff.txt (not staged).
Its size and md5 are in the session's commit-stop message (this file is inside that diff, so it cannot carry its own
md5). Nothing committed; commit on Preston's word "commit", push on its own word "push".

## The words round (ruled by Preston at the first commit stop; 30 Nov, 15:25 to the second stop)

### The ruling
The Remove pop-up also says what deleteBook does to arcs, lenses and sub-theories: after the notes clause and before
"This can’t be undone.", real counts for the arcs the book is in, the lenses it is in, and the sub-theories that hold it
as evidence; a part whose count is zero is left out; singular and plural right; a book in none of them shows exactly the
words it showed before. deleteBook, the ask's layout and buttons, and everything else stay as staged. R-1 to R-12 stay
logged.

### What deleteBook does besides deleting the book (js/views.js, deleteBook, 10104–10192, read step by step)
1. Takes the id out of the reader's book list (state.userBooks[uid].bookIds).
2. Deletes the record state.books[id]: with it go the book's own fields (status, rating, finish date, This moved me,
   category, ISBN, cover, and its valueMarks, the values marked on this book with any "why" written for them).
3. Takes it out of every arc's bookIds (state.arcs, every record, {id} entries and bare ids). NAMED now.
4. Deletes every evidence entry of kind 'book' pointing at it from every sub-theory (state.subTheories), and with each
   entry its quote and annotation if the reader wrote any. NAMED now (the sub-theories); the quote and annotation are not.
5. Takes it out of every notebook entry's bookIds: the notes stay, unfiled. NAMED (D1).
6. Takes it out of every lens's bookIds (state.userThemes). NAMED now.
7. Deletes the reader's artifact for it (state.bookArtifacts[artifactKey(uid, id)]) and guards that delete. NAMED (D1).
8. Stops guarding it as a pending add and starts guarding the delete; marks each touched collection dirty; saves.

FOR A RULING (not worded, as the brief says): two things a reader could miss go with steps 2 and 4 and are not in the
words: the values marked on the book (valueMarks, each with an optional "why"), and any quote or annotation written on
the book's evidence in a sub-theory. Arcs, lenses and sub-theories themselves stay; only the book leaves them.

### The words
bk4RemoveWords counts each the way deleteBook walks it (arcs: one per arc holding the id, {id} or bare; sub-theories: one
per sub-theory with a 'book' entry for it, not per entry; lenses: one per lens holding it), then:
- arcs and/or lenses, and sub-theories: "It also leaves 2 arcs and 2 lenses, and 2 sub-theories lose it as evidence."
- arcs and/or lenses only: "It also leaves 1 lens." / "It also leaves 1 arc and 1 lens."
- sub-theories only: "1 sub-theory loses it as evidence." / "2 sub-theories lose it as evidence."
A full example (Remove Linked): "Your artifact goes with it. Its 3 notes stay in your Notebook. It also leaves 2 arcs and 2
lenses, and 2 sub-theories lose it as evidence. This can’t be undone."

### Proof (rig b3, extended)
New fixtures, built through the app's own writers (T.arc, assignBookToTheme, createSubTheory, addEvidence kind "book"):
Remove Linked (2 arcs, 2 lenses, 2 sub-theories, 3 notes, an artifact), Remove Linked One (1 of each), Remove Evidence
Only (evidence in 1 sub-theory, whose arc does not hold it), Remove Lens Only (1 lens, 1 note). New stage P5-linked:
Remove Linked One removed through the ask; on the device its arc, lens and sub-theory hold it no more and the others'
links are untouched; in the cloud its sub-theory's evidence holds it no more.
- On the build as staged (before the words): 258 / 262, the four FAILs exactly the four new word cases
  (rig-b3-words-before.txt). The six existing word cases pass there with their words unchanged, and P5-linked passes
  (it proves deleteBook, which did not change).
- After: 262 / 262 (rig-b3-words-after.txt). The six existing cases keep their exact words, byte for byte.
- Suite lines changed in this round (the suite is this build's own, not yet committed): the setup counts (seven books ->
  eleven; eight notes and three artifacts -> twelve and four) and a new setup line for the linked evidence. My own
  arithmetic first wanted eleven notes; the first before-run read 12 and was re-run with the count corrected before any
  app code changed, so the before-log is clean.

### Gates
- praxis-reviewer on the change: PASS. The counts walk exactly deleteBook's steps 3, 4 and 6; every branch's singular and
  plural read right; the none-case is byte-identical to the staged output; ES3 clean; parse OK. Its one note: "leaves 2
  arcs" does not say the arcs themselves stay. (It found no other loss; the two named FOR A RULING above are mine.)
- fix-red-team not re-run, as the brief says.

### Checks
- First full run (30 Nov 15:48–16:11): `CHECKS: 42 of 43 passed, 1 failed`. The one: rig r2, which STOPPED in its scenario
  1 after 13 checks (its replaced lookup gave no rows for "teach" within its wait; every later line followed from that).
  Nothing in the words change reaches Find a book's search. Kept as checks-words-run1-r2-red.txt.
- r2 alone at once: 144 / 144 (exit 0).
- Second full run (1 Dec 08:02–08:26, the machine idle overnight between them; the same bytes):
  `CHECKS: 43 of 43 passed, 0 failed` (checks.txt): b3 262/262, r2 144/144, r3 32/32, b2 183/183, kit-test 10/10,
  r2-test 107/107, every parse, every harness, every suite. Logged as a one-off r2 timing failure under load, not fixed.

### Bytes in this round
js/views.js: staged 1,560,513 -> 1,562,493 (+1,980: code +1,507, comment +473). Over the build from b6e53b9:
+19,928 (code +13,212, inside the 12–22 KB band now; comment +6,716, inside 4–8 KB). tools/rig/scenarios/b3.js:
55,270 -> 59,372 (+4,102). BETA.md row B3: "rig b3 255 of 255" -> "262 of 262". No other app file changed.

### Minutes in this round
Reading deleteBook and the suite cases, and both before-runs: about 16 (to 15:41). The words: 6 (15:41–15:47). Reviewer:
3 (15:48–15:50, beside the checks). Checks: 23 red, 4 for r2 alone, 24 green. This report and the diffs: about 10.

### The second commit stop
Before restaging, the unstaged change (working tree against the index) was written to
C:\Users\pallen\Downloads\b3-words-delta-diff.txt; then everything restaged by explicit path and
C:\Users\pallen\Downloads\b3-staged-diff.txt rewritten. Sizes and md5s are in the session's message. Nothing committed.

## Push (1 Dec 2026)
- Committed 90c1c28 on Preston's "commit"; pushed on his "push": b6e53b9..90c1c28, HEAD == origin/main == 90c1c28.
- GitHub Checks run #15 (id 46669989070) on 90c1c28: **RED** — "CHECKS: 42 of 43 passed, 1 failed -- failed: rig b3"
  (b3: 254 / 262). The 8 failures are all b3's own instrument line "P2/P4 <width> <mood>, reduced motion off: the switch
  took". GitHub's Windows machine has reduced motion ON at the system level (as the B2 focus fix found), so the rig's
  "off" puts the rules back to the machine's own state, which there is ON; the line expected off. Every behaviour line
  passed there, P2 and P4 included (with reduced motion on in both passes). b2 already reads this correctly (its
  "off again" line expects the machine's own state, rm9.was); b3 did not copy that. A fault in the suite, not the app.
- Proposed fix (not made; awaiting Preston): read the machine's own state once before any switching and expect it for
  the "off" pass, naming that pass "reduced motion as this machine has it". tools/ only: no app code, no sw.js bump.
- The live site: not checked. From this machine https://praxis-reading.netlify.app/sw.js answers 000 (curl exit 56),
  so the deployed CACHE_VERSION is Preston's to confirm on his phone (step 1 of the phone check above: praxis-v3.350).

## The rig fix for Checks run #15 (1 Dec 2026; test only; Preston's GO)
Protocol docs: CLAUDE.md, docs/FIX-PROTOCOL.md and the seven files in .claude/agents found; no FIX-PROTOCOL.md at the root
(it lives in docs/).

### The 8 failing lines, word for word from the run #15 log (job 142722263707)
```
  FAIL  P2 390 night, reduced motion off: the switch took
        got  true
        want false
  FAIL  P4 390 night, reduced motion off: the switch took
        got  true
        want false
  FAIL  P2 1360 night, reduced motion off: the switch took
        got  true
        want false
  FAIL  P4 1360 night, reduced motion off: the switch took
        got  true
        want false
  FAIL  P2 390 day, reduced motion off: the switch took
        got  true
        want false
  FAIL  P4 390 day, reduced motion off: the switch took
        got  true
        want false
  FAIL  P2 1360 day, reduced motion off: the switch took
        got  true
        want false
  FAIL  P4 1360 day, reduced motion off: the switch took
        got  true
        want false
```
The log holds 8 FAIL lines in all, these; no other b3 line and no other suite failed ("b3: 254 / 262 passed, 8 failed";
"CHECKS: 42 of 43 passed, 1 failed -- failed: rig b3").

### The fix (tools/rig/scenarios/b3.js only)
- The machine's own reduced-motion setting is read once in setup, before any switching (RM0 = the switch's first call,
  which changes nothing), and printed: "(this machine: reduced motion off, 47 reduced-motion rules found)".
- P2 and P4 now run reduced motion ON first, then "reduced motion as this machine has it" (the order b2 uses: on, then
  back). The second pass expects every rule back and the motion setting the machine's own: { restored: "47 of 47",
  reduced: <the machine's own> }, as b2's P9 "off again" line expects rm9.was. The ON pass keeps "the switch took".
- b2's helper is a constant inside b2's suite file and cannot be shared without editing b2, so b3 keeps its own copy of
  the same switch (it already had one); nothing in b2, any other suite, any harness, checks.ps1 or the app changed.

### The changed line can fail
With the switch broken on purpose (the "back" call skipping every rule, so the rules stay switched on), b3:
`rmfix-BROKEN-restore: 254 / 262 passed, 8 failed`, the 8 exactly the changed lines, e.g.
`FAIL  P2 390 night, reduced motion as this machine has it: every rule back, the motion setting the machine's own`
`got {"reduced":true,"restored":"0 of 47"}  want {"reduced":false,"restored":"47 of 47"}`.
The break undone (the file compared byte for byte with the fix): `rmfix: 262 / 262 passed, 0 failed`, e.g.
`PASS  P2 390 night, reduced motion as this machine has it: every rule back, the motion setting the machine's own`.

### Which motion setting each pass runs under
- This machine (reduced motion off): P2 and P4's first pass with reduced motion ON (switched by the rig); the second pass
  with it OFF (the machine's own). Every other b3 check runs with it off.
- GitHub's Windows machine (reduced motion on): both passes run with reduced motion ON (the first switched on, which it
  already is; the second the machine's own, also on). Every other b3 check runs with it on there too. So on GitHub the
  focus and close checks are proven with it on only; this machine supplies the "off" proof.

### Runs on this machine
- b3 alone on the fix: `rmfix: 262 / 262 passed, 0 failed`.
- tools/checks.ps1 in full (1 Dec 09:21–09:46): `CHECKS: 43 of 43 passed, 0 failed` (b3 262/262 inside it).
- Logs kept locally, not staged (the GO stages b3.js and this file only): b3-book-details-logs/rig-b3-rmfix-broken.txt,
  rig-b3-rmfix-after.txt, checks-rmfix.txt; the result lines are quoted above.

### Stop before commit
Staged: tools/rig/scenarios/b3.js and this file. The staged diff is C:\Users\pallen\Downloads\b3-rig-fix-staged-diff.txt
(size and md5 in the session's message). Commit on "commit"; push on "push", then the GitHub Checks run.

### Push of the rig fix (1 Dec 2026)
Committed f71c378 on Preston's "commit"; pushed on his "push": 90c1c28..f71c378, HEAD == origin/main == f71c378.
GitHub Checks run #16 (id 46706470439) on f71c378: conclusion success, "CHECKS: 43 of 43 passed, 0 failed"
(b3: 262 / 262). Main is green again. The live site was not checked (unreachable from this machine).
