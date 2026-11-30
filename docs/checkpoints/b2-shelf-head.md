B2 STARTED 2026-11-28 on main b7da06b (v3.347 -> v3.348)

# B2 — The Shelf head (v3.348)

(Not to be confused with docs/checkpoints/b2.md, the July Builder v3 report: see Choices, 11.)

Built 2026-11-28 by Claude Code (Opus 5.5) on main b7da06b. NOT committed, NOT pushed: commit waits for
Preston's word "commit", push is its own go ("push"). Size: small (rooms). Two stops by Preston's ask of 28 Nov:
Stage 0 and the stop before commit. TWO BUILDS, THEN ONE FIX ROUND: a finding that does not block is logged
below under "For the fix round after B3", not fixed.

## The source
- The design kit `praxis-design-kit-27nov.zip` (10,207 B, in the Downloads folder), unzipped to a scratchpad
  folder outside the repo; never copied in. Built from SPEC.md "B2: the Shelf head" and drawing frame 1 ("1 Shelf").
- SPEC.md's B2 section, quoted at Stage 0 from the file, is word for word the chat's lines a to e.
- Rulings that bind B2 (Preston, 28 Nov): R1 phones only for "one page colour" (the app bar from 760 unchanged);
  R2 the grouping is the phone's own <select>, no custom pop-up; R3 the same menu in the compact bar; R4 brown,
  yellow, white, blue, no new colour tokens, no hex/rgb in B2's block; R5 the flower keeps its corner and its
  three step-asides; R6 the count line is plain text.
- The go (28 Nov): build as planned with the five Stage 0 choices; P9 fails on b7da06b by its plus clause only,
  its head clause shown failing on the build with the hide rule switched off; the hide rule stays under 760, with
  a check at 1360 that the head stays (K10); K9 the shelf search finds the same books; the locked files proven on
  git's stored blobs.

## Stage 0 (recorded in the chat report; summary)
- Protocol files found: CLAUDE.md, PROTOCOL.md v1.2, docs/FIX-PROTOCOL.md v1.3, BETA.md, .claude/agents/ (7).
  Missing: none. ground-truth: HEAD b7da06b, hook ARMED. HEAD == origin/main; no tracked file dirty.
- Locked md5s on git's blobs: lumen-amber 631bc2aa…, marks 772886c0…, hand.js 4000e9cc… (hand.js's working
  copy is CRLF, 591 CR, so its working-file md5 reads 94578cba…; the blob is the locked one).
- Corrected premise: under 760 the app bar is position:relative (it scrolls away), sticky only from 760.
- Measured on b7da06b at 390 x 844 with a 47 px inset: the bar 104 px tall, the title's top 120 px, the sheet's
  top 55 px, every point above the sheet resolves to #fb's dimmed layer; nothing of the head shows above the sheet.
- theme-color vs the Shelf's ground (reported, not changed): Night #1F140C vs rgb(36,24,15.5), 5 / 4 / 3.5 steps
  of 255; Day #FBF8F1 vs rgb(252,249.75,244.5), 1 / 1.75 / 3.5 steps.

## What changed
- js/views.js (renderShelf's head and its helpers only; +2,456 B, 1,540,109 -> 1,542,565):
  - the title row: the Manage button keeps its element, its sheet and popover, its rows and handlers; its "•••"
    text became an inline SVG of three dots and its name "Select and manage books". The Add a book pill became
    the plus: the same element and handler, class still exactly `sh3-add`, name "Add a book", an inline SVG,
    no words.
  - the search field is always built (shelf with books) and always shown; the `.sh3-tools` row (the switch and the
    search button) is gone from the head; the field's X is now "Clear search", shown only while the field holds
    words (`hidden`), and it and Escape call sh3ClearSearch (empty, restore, cursor stays in the field).
  - the Find row (`button#shelf-find-all.sh3-findrow`, under the field; only on a shelf with books and only while
    Find a book is on, so never at ?findbook=old). shelfUpdateSearchEmpty shows it when the words match no book on
    the whole shelf (the search alone, whatever chip is on) and sets "Find <words> in all books" by textContent;
    while it shows, today's "No books match" line does not. A tap: sh3FindAll(uid, words) = r2Open(uid), the words
    into Find a book's field, r2Input(ctx, true) (asked for at once, as if typed there). The R2 block of views.js
    is not edited.
  - the grouping: sh3BuildGroup(inBar) builds one native <select> ("Group the shelf by"; "Grouped by category",
    "Grouped by lens"), shown under the chips in the head and in the compact bar; a change stores through
    setShelfGrouping, redraws, focuses the new head select; from the bar it first goes to the top.
  - hoisted, not copied: shelfBookMatchesSearch(book), the search clause of shelfBookMatchesFilter, unchanged,
    now called by both shelfBookMatchesFilter and the Find row's test (K9 proves the same books are found).
  - REMOVED (dead after B2): sh3BuildSeg (the Lenses | Categories switch), sh3CloseSearch (replaced by
    sh3ClearSearch), the `is-searching` class code in renderShelf and sh3OpenSearch, the `.sh3-tools` row, and
    sh3BuildFindBtn's `inBar` parameter (it is only built in the bar now). sh3OpenSearch now only focuses the field.
    No caller of a removed name is left in js/, tools/, sw.js or index.html (red-team re-derived).
- assets/components.css (+4,061 B, 1,016,697 -> 1,020,758): the B2 block (4,029 B, 40 lines) placed after the
  LC2-b block and immediately before the R2 block, which still ends the file at 18,050 B; and ONE line outside the
  block, `    .shelf.sh3 .sh3-find input,` (32 B), in the R1 16 px rule's :not() list (the field is drawn at
  17 px, --ts-reading). No other byte of the file changed (K8 proves it on the staged blob).
- sw.js: 'praxis-v3.347' -> 'praxis-v3.348' (+0 B). index.html: unchanged.
- tools/rig/scenarios/b2.js (new suite). BETA.md: B2's row.

## Token map used (frame 1; no new colour)
page #FAF7F0 -> the Shelf's ground color-mix(in srgb,var(--page) 75%,var(--page-2)) (the status strip takes the
same mix under 760) · ink #2A1A12 -> --ink (the dots), --on-gold (the plus) · #66564A -> --ink-2 · white ->
--card-1 (the dots' circle, the field) · lines #E0D8CA #E6DFD3 -> --line · #F2B731 -> --gold · #8A4B14 ->
--gold-ink (the menu, its chevron by currentColor, the Find row) · the active chip as today (--ink on --page).
The menu's options in the phone's list: --ink on --page. No colour without a token. Type: --ts-display (34),
--ts-reading (17, the field), --ts-body (15, the menu from 760 and the Find row); under 760 the menu is 16 px by
the R1 field rule.

## The proofs — failing on b7da06b first, passing after
Suite tools/rig/scenarios/b2.js. Layout checks at 320, 360, 390, 430, 760, 1360 px in Night and Day; behaviour at
390 and 1360 Night and 390 Day. Runs 28 Nov 2026 (logs in docs/checkpoints/b2-shots/):
- build (the final bytes, inside the checks run): 177 / 177 passed (checks-rig-b2.txt).
- b7da06b (a `git archive` export outside the repo): 90 / 177, 87 failed, EVERY failure a P line; every K passes
  (rig-b2-b7da06b.txt). Each of P1 to P9 fails there. The P lines that pass on b7da06b are the clauses B2 keeps
  as they were: P4 "the plus opens Find a book" and "Manage, the same rows" (compared with b7da06b), P6 "words a
  chip hides keep today's line", P7 "nothing stored before a choice", P8 "the bar takes no focus before" and "its
  search button", P9 "the tab bar hidden, the sheet's top, the lock".
- P9 is the one P shown the other way (ruled at the go): on b7da06b it fails on its plus clause only, because the
  app bar holds the head below the sheet there. Its head clause is shown failing on the BUILD with B2's hide rule
  switched off (label "build-hide-rule-off"): 175 / 177, the two failures exactly P9 390 Night and Day, "nothing
  of the head seen above the sheet", got [header.sh3-top, div.sh3-trow, h1, ...] (rig-b2-hide-rule-off.txt).
- K10 (ruled at the go): at 1360 with Find a book open the head is still shown.
- K8 (the files) is proven on git's staged blobs outside the rig (k8.txt), since b7da06b has no B2 block to read.
- K6 checks that nothing of the Shelf reaches past the screen. The page's own width is printed beside it: at 760
  the app bar's link list makes the page 861 px wide on b7da06b and on the build alike (F-5 below).
- The rig cannot emulate a safe-area inset (its iframes report 0). P3's "top at or below the inset + 8" reads the
  inset from a probe element; the 47 px case is measured in the dated captures (title top 64.3 px at 390).
- The rig's flower is display:none (no Yumi yes for the rig reader): K4 compares its computed corner and its
  visibility under the three step-asides with b7da06b, not a painted flower.
- One suite fix during the build, before any build run: P9's lock first read window.scrollTo, which moves a page
  set to overflow:hidden too; it now reads the page's computed overflow, as B1's P7 does. No proof was edited to
  pass the build.

## Found by the screenshots and fixed in this build
- The compact bar (390, scrolled): the menu stretched across the bar (flex:1, carried from the switch it
  replaces), so its chevron stood far from its words; and the head's align-self:flex-start lifted it 9 px above
  the bar's centre. Now `flex:0 1 auto; align-self:center; margin-right:auto` (the search button keeps the
  right). Re-captured 2026-11-29 11:07; the checks were re-run on these bytes.

## Pre-existing checks changed
None. tools/r1-test, r2-test, r3-test, lc2-test and the rig suites r2, r3, d1a, fb-1a, fb-1a-extras run
unchanged. The suite b2 is new.

## Pictures (fresh, 2026-11-29 11:01-11:07, this machine)
docs/checkpoints/b2-shots/b2-build-<state>-<width>-<mood>.jpg. Headless Chrome over CDP on a localhost copy
of the working tree (served praxis-v3.348), seeded through the untracked B1 look rig (.claude/rig/captures/b1,
the praxis_user stub, 13 books; nothing reaches Firestore). Phones: dpr 2, mobile + touch, a 47 px top
safe-area inset emulated (measured 47 on every phone shot); 760 and 1360: dpr 1, no inset. One fresh browser
per shot. States at 390 in Night and Day: rest, search ("hooks"), findrow ("lathe of heaven"), menu (the select
focused; the phone's open list cannot be captured), compact, sheet (Find a book), manage. The rest state also at
320, 360, 430, 760, 1360 in both moods. Measured on each: page errors none; the title's top 64.3 px under 760
(inset 47 + 17.3); the page's width equals the screen at every width except 760 (861 px, the app bar: F-5). The
drawing's frame 1 beside the 390 Day head is kept OUTSIDE the repo (kit material).
Preston's mid-run instruction of 29 Nov asked for 390 Day and Night and one at 1280 only. All the shots above
had already been taken when it arrived, so none was skipped; the 1280 shot was added after it
(b2-build-rest-1280-night.jpg, 11:55, the page as wide as the screen, no page errors). Kept, not re-taken.

## Choices SPEC did not settle (Preston's to overrule)
1. The search field is 17 px as frame 1 draws it, named in the 16 px rule's list (Stage 0 choice 1).
2. The signed-out Shelf keeps the app bar on phones: no head exists there (choice 2).
3. The empty shelf: no search field, no menu, no Find row, as today (choice 3).
4. ?findbook=old: no Find row (choice 4).
5. While the Find row shows, today's "No books match" line does not (choice 5).
6. The Find row is a full-width row under the field: a search icon, the words in --gold-ink, a 1 px --line
   ring, 14 px corners, 48 px tall at least (frame 1 does not draw it).
7. The menu sits under the chips, as frame 1 places it; its first option is "Grouped by category".
8. The count line keeps today's words ("12 books"; "· N lenses" when there are lenses), as R6 and H3 say.
9. The plus and the dots: 44 px circles; the dots on --card-1 with a --line ring (frame 1's white circle), the
   plus --gold with an --on-gold stroke of 2.4.
10. The head's gap 14 px and the title row's 10 px, as frame 1; the title's line height 1.1, letter-spacing -0.02em.
11. THIS FILE'S NAME. The prompt named docs/checkpoints/b2.md, but that path already holds a committed record of
    another build called B2 (the Builder v3 report of 8 Jul 2026, commit 988384e). This report is
    docs/checkpoints/b2-shelf-head.md, b2.md is left byte for byte as committed, and the CSS block's begin marker and
    the suite's header name this file. (During the build b2.md was overwritten in the working tree by mistake;
    it was restored from b7da06b's blob before staging, and git shows no change to it.)

## Residuals (named, not absorbed)
- R-1 The rig cannot emulate the safe-area inset; the 47 px case rests on the dated CDP captures.
- R-2 The old CSS for the switch and the opening field (.sh3-seg, .sh3-tools, .sh3-top.is-searching,
  .sh3-bar-seg, in the L4b-3a and L4b-3a.2 blocks) has no markup now; left in place because B2 edits no other
  byte of components.css (red-team finding 3). A cleanup item.
- R-3 The phone's open menu is drawn by the phone; it cannot be captured, and only its colours are set.

## For the fix round after B3
- F-1 (red-team 1) The Find row shows for any words that match no book, 1 or 2 letters included; a tap then
  opens Find a book showing "Type 3 letters or more." (as if typed there). Option: show the row only for words
  Find a book would ask for (r2Askable).
- F-2 (red-team 2) For up to 200 ms while the reader keeps typing, the row's label is the last search's words
  while a tap sends the live words; emptying the field leaves the row up until the pause ends. Option: hide the
  row on input until the search runs.
- F-3 (red-team 4, pre-existing, now more visible) A Shelf redraw while the reader types in the field (a sync
  landing, a cover arriving) rebuilds the field and drops its focus and caret; r2KeepFocus only covers Find a book.
- F-4 (Stage 0) While Find a book is a sheet on a phone the status strip is not dimmed with the rest of the page
  (it is dimmed for Manage). Pre-existing since B1.
- F-5 (found by K6) At 760 px the app bar's link list is 861 px wide on b7da06b as on the build: the page scrolls
  sideways at 760. The bar from 760 is out of B2's reach (R1).
- F-6 (Stage 0) theme-color vs the Shelf's ground: 5 / 4 / 3.5 steps of 255 at Night, 1 / 1.75 / 3.5 in Day.
  Reported, not changed.
- F-7 BETA.md row B1 still reads "not committed" though B1 is pushed (b7da06b); B2 edits only its own row.

## Preston's phone check (after a push; nothing pushed)
Ruled 28 Nov: B2's phone walk runs with B3's, after B3 is live. On the iPhone, hard-refresh until the update
banner gives praxis-v3.348, then on the Shelf, in Night and again in Day:
1. The top: no praxis bar and no Search pill; the Shelf's colour runs under the clock; "Shelf" sits below the
   clock, never under it.
2. The two round buttons: the three dots open Manage (its six rows as before); the gold plus opens Find a book as
   a sheet; nothing of the head shows above the sheet; Done puts you back.
3. Tap the search field once: it takes typing at once with no zoom; type words that match nothing: "Find <your
   words> in all books" shows; tap it: Find a book opens with your words and its results.
4. Type a word for a book the chip you chose hides: no Find row, the "No books match" line instead.
5. The x empties the field and every book comes back.
6. "Grouped by category": the phone's own menu opens; choose "Grouped by lens"; the shelf regroups.
7. Scroll down: the bar at the top holds Shelf, the menu and the search button; the search button takes you back
   up with the cursor in the field.
8. Home: its Search pill is still there and opens Search. From 760 (a computer): the app bar as before.

## The stop before commit (2026-11-29)
- Built and proven on b7da06b; nothing committed. The full staged diff (`git diff --cached`) is in Preston's
  Downloads folder as b2-staged-diff.txt, outside the repo, never staged (Preston's instruction of 29 Nov).
- Timing (rough, from the logs' clocks): Stage 0, about 30 min (28 Nov). Build of views.js, the CSS and sw.js,
  about 15 min. The b2 suite written and run (two runs on b7da06b, one on the build, one hide-rule-off), about 45
  min. The gates, about 3 min (they ran during a checks run). The first checks run was cut off when the session
  ended (28 Nov, after fb-1a). On 29 Nov: checks run 2, about 19 min. Screenshots, about 8 min. Checks run 3 (after
  the compact-bar CSS fix), about 20 min. Hide-rule-off again, about 5 min. Checks run 4 (after the CSS marker's
  pointer moved to this file's name, a comment), about 20 min. The report and staging, about 15 min.
- Slowest three commands: tools/checks.ps1 (about 19-20 min a run; run four times, once cut off); the b2 rig suite
  on its own (about 5.5 min a run, five runs); the 24-shot capture loop (about 6 min).
- No command froze.
- Checks: tools/checks.ps1 alone on the final bytes, CHECKS: 41 of 41 passed, 0 failed (checks.txt); the full log
  of every rig suite from that same run is beside it (checks-rig-<suite>.txt: _template, b2, d1a, fb-1a,
  fb-1a-extras, r2, r3).
- Gates: praxis-reviewer CLEARED TO COMMIT (every gate PASS); fix-red-team no blocks-commit finding (four
  non-blocking items, logged above as F-1, F-2, F-3 and R-2).
- Commit only on Preston's word "commit"; push only on the separate word "push".

## Committed and pushed (2026-11-29)
- Commit 0d4d0de on b7da06b ("commit", Preston); pushed on "push": HEAD == origin/main == 0d4d0de.
- The live origin is unreachable from this machine (curl https://praxis-reading.netlify.app/sw.js -> 000, exit
  56), so the live check is Preston's phone pass above: hard-refresh until praxis-v3.348, then steps 1-8.
- Checks workflow run #12 (id 46293049197) on 0d4d0de: see the result line below.
- RESULT: run #12 FAILED on GitHub's Windows machine: "CHECKS: 39 of 41 passed, 2 failed -- failed: rig b2; rig r2"
  (annotation). The same script on the same commit passed 41 of 41 on this machine. The run's log needs a
  GitHub sign-in to read; the cause is not yet known. Per the rules a red run is fixed before the next build.
- CAUSE AND FIX (29 Nov): GitHub's machine has reduced motion on; the app-wide reduced-motion rule makes the head's
  visibility a 0.01 ms transition, so the plus is still hidden when Done hands it the focus. Fixed in the B2 focus
  fix, praxis-v3.349: docs/checkpoints/b2-focus-fix.md. The phone pass above then checks praxis-v3.349.
