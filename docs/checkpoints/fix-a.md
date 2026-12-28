# FIX ROUND A (v3.351) — report (2 Dec 2026)

Model: Opus 5.5, default effort; gates praxis-reviewer and fix-red-team on Sonnet (lifted by the brief). Branch
`build/fix-a` from 413442a. Stage 0: `docs/checkpoints/fix-a-recon.md`. Preston's GO with rulings, 2 Dec.

## The six fixes (all in js/views.js and assets/components.css; one CACHE_VERSION bump, praxis-v3.350 -> v3.351)
1. #39 the book page head: `.bk4-head` loses its `--card-2` block and rounded corners, and the Day and auto gold mixes
   go; the head stands on the page colour in both moods, as the Stage 0 "after" pictures showed. The app bar stays.
2. #31 Find a book: its sheet closes by the kit's own pull down. `kitPull` gained an optional guard (`can`), and
   `r2BuildPanel` calls it with `r2SheetOn`, so the pull works only while the panel is a sheet: never inline on a first
   shelf, never from 760. Done stays. The kit's `touch-action:none` on the grabber and title row now covers every
   `.kit-card` (it was only on cards that rise). Ruling D11 lifted for Find a book; the kit comment and the B3 record
   (b3-book-details.md, R-2) say so. No wording or search change.
3. #38 the Remove words: `bk4RemoveWords` says the six sentences as ruled, each only when true, in this order:
   "Your artifact goes with it." / "Its N note(s) stay(s) in your Notebook." / "The values you marked on it go too."
   / "It comes out of N arc(s) and N lens(es)." (arcs only, lenses only, or both) / "N sub-theory/sub-theories
   lose(s) it as evidence, with anything you wrote on it there." / "This can’t be undone." deleteBook is unchanged.
   RULED (Preston, 2 Dec): no sentence for what the book's own record carries and loses with it: its rating
   (`rating`), finished date (`dateRead`), "This moved me" (`movedMe`), reading status (`status`) and pinned category
   (`categoryOverride`). The values do have a sentence, counted as the Shelf counts them (`shelfBookValues`: a mark
   with no value is no value; the red-team's note, fixed before the commit).
4. #35 the keyboard: `kitKeys` keeps Tab and Shift+Tab going round inside the top layer (the pop-up, else the top
   card) and Escape closes only the top layer. The kit card has a new option, `onEscape` (with `api.escape()`); the
   Details card's `bk4dEscape` closes an arc or sub-theory picker open inside it, by the picker's own Done, and gives
   the focus back to its button; with no picker open, Escape closes the card. No new kit piece: the kit block still
   holds 12 functions (tools/kit-test 10/10; a first try added a 13th and kit-test refused it, so the tab list lives
   inside kitKeys).
5. #36 no tap through a part on its way out: `.kit-card.kit-going` and `.kit-layer.kit-going` used to take no tap
   (`pointer-events:none`), so a second tap during the card's 480 ms slide or the pop-up's 200 ms fade went to the
   page. Now only what is inside them takes no tap; the card (its ::before covers the screen) and the layer catch the
   tap and do nothing with it until they are gone. Both the card and the small pop-up, as ruled.
6. #27 the two places, not the app-wide rule (ruled): `focusOnceShown(el)` focuses a control once it is shown, at
   once if it already is, else over the next frames (at most ~0.5 s). Used by the Manage sheet's open (its close
   button) and the You page planet panel's open (its close button). With reduced motion on, the app-wide L1.2b rule
   turns visibility changes into 0.01 ms transitions, so the old same-instant focus was refused. If the reader moves
   the focus while it waits, theirs wins (the red-team's note, fixed before the commit).

## Proof: the suite `fix-a` (tools/rig/scenarios/fix-a.js, new; 51 checks)
| tree | result |
|---|---|
| main, 413442a (a git archive copy plus this suite file) | 25 / 51 passed, 26 failed |
| this branch | 51 / 51 passed |

(Earlier passes of the same suite while building: 48 checks, main 22 / 48, branch 48 / 48, before and after the
kitKeys rework. The gates' two notes then added two checks, a book with only blank value marks and a reader who moves
the focus while the Manage sheet opens, plus the "holds on both" label on F7.)

Every check meant to fail on main failed there: F1 (4: 390 and 1360, Night and Day), F2 (the short pull springs back;
the long pull closes and gives the focus to the plus), F3 (all-plurals, singulars, arcs only, a lens only, values
only, and through the ask), F4 (card Tab, both pickers' Escape, pop-up Tab; reduced motion forced on and off), F5
(the card and the pop-up; on and off), F6 (Manage and planet panel with reduced motion on). The 22 that pass on both
are named "(holds on both)" (and on main every one of them passed, and no check without the label passed apart
from the three setup lines): F1's shown-and-readable lines, F2's Done, inline-at-1360 and first-shelf lines, F3's
no-sentences book, blank-values book and Keep it, F4's switch and next-Escape lines, F6 with reduced motion off (main
already focused there; only reduced motion on lost the focus), F6's moved-focus lines, and no page errors. Reduced motion is forced through
tools/rig/motion.js for F4, F5 and F6.

## Checks renamed, added, removed
- Added: the 51 checks of the new suite `fix-a`.
- Changed want, same name (b3, 4 checks): "P5 the words for 3 notes, an artifact, in 2 arcs, 2 lenses and 2
  sub-theories (Remove Linked)", "... 0 notes, no artifact, in 1 arc, 1 lens and 1 sub-theory (Remove Linked One)",
  "... 0 notes, no artifact, evidence in 1 sub-theory only (Remove Evidence Only)", "... 1 note, no artifact, in 1
  lens only (Remove Lens Only)": they want the ruled sentences ("It comes out of ...", "... with anything you wrote on
  it there."). b3 stays 270 checks.
- Changed, tools/r3-test (1 check, made stricter): "the mood prefix is used exactly twice (the Day field: day, and
  auto in light)" = 2 became "the mood prefix is not used (FIX ROUND A #39: no Day field any more; was exactly twice)"
  = 0, and the line that let a mood-prefixed rule pass "every rule starts .lx.ol.bk4" is gone, so any mood rule in the
  book page's block now fails both. Found by the first full run (45 of 46: r3-test 67/68); on this branch 68/68, on
  main's CSS 66/68 (both lines fail there).
- Renamed: none. Removed: none.

## One-room checks while working
`checks.ps1 -Only parse,kit-test,r2-test,fix-a,b3,b2,r2`: 27 of 28, kit-test 9/10 (the 13th function, above); after
the rework `-Only kit-test,fix-a`: 3 of 3. b2 187/187, b3 270/270, r2 145/145, r2-test 107/107.

## Bytes (blobs, LF)
js/views.js 1,562,493 -> 1,567,758 (+5,265); assets/components.css 1,032,763 -> 1,032,919 (+156); sw.js 6,894 ->
6,894 (the version string, same length); tools/rig/scenarios/b3.js 59,114 -> 59,462 (+348); fix-a.js new, 27,205.
Nothing else under js/, assets/, index.html or sw.js.

## Also in this commit (brief)
- docs/checkpoints/tooling.md: the push record for runs #19 and #20.
- docs/FIX-PROTOCOL.md, Stage 2 push step: if tools/promote.ps1 fails or behaves unexpectedly, stop and report with
  main untouched; never edit it and carry on; never move main with an uncommitted copy.
- BETA.md: row FA. b3-book-details.md: D11 lifted for Find a book.

## Full checks (2 Dec, on the final bytes, praxis-v3.351)
`CHECKS: 46 of 46 passed, 0 failed` (10:12-10:37): fix-a 51/51, b3 270/270, b2 187/187, r2 145/145, r3 32/32,
motion-switch 12/12, d1a 82/82, fb-1a 99/99, fb-1a-extras 20/20, kit-test 10/10, r2-test 107/107, r3-test 68/68,
every parse, the guard and the self checks. Two earlier full runs do not count: one stopped when the gates' fixes
changed the code, and one ran 45 of 46, r3-test 67/68 (the change listed above).

## Gates
- fix-red-team (Sonnet): no BLOCK. CONCERN 1, the values sentence counted blank marks: fixed (shelfBookValues), with a
  check. CONCERN 2, focusOnceShown could pull the focus back from a reader who moved on: fixed (it gives up when the
  focus has moved), with a check. NIT, bk4dEscape clears its host after the picker's Done: kept (both hosts hold only
  pickers). Checked OK: nothing leaves a going part behind (the timers always drop it), the pull never starts inline,
  the Tab trap only acts while a kit layer is open, no ES3 break.
- praxis-reviewer (Sonnet): PASS WITH NOTES. Bytes, sw.js, ES3, no hex, EOL, kit-test 10/10, the six sentences, the
  four b3 wants and every doc confirmed. Notes: the rig numbers were not its to re-run; Find a book's sheet is not a
  kit card, so #35 does not reach it (it keeps its own Escape); BETA row FA's status to be set at the commit.
- Both read the code before the two fixes above and before the r3-test change; those came after, and the full run
  below is on the final bytes.

## Not checked
- On a real phone: the pull down on Find a book (rig pointer events only), and how the page colour head looks on
  Preston's device (the four Stage 0 pictures are the rig's). A felt pass is his.
- A real keyboard and a screen reader (the rig sends key events).
- The live site (this machine cannot reach it).
- Noted for the next block, not built: none beyond the ruled six.

## Push (2 Dec 2026): main moved by hand, a one-time exception
- Committed 3294b31 on `build/fix-a` on Preston's "commit". On "push", the committed `tools/promote.ps1 -Branch
  build/fix-a` ran unedited: it pushed the branch (`* [new branch] 3294b31 -> build/fix-a`, 10:51:55), then stopped with
  "PROMOTE: could not finish: The operation has timed out." and "main untouched." Per docs/FIX-PROTOCOL.md (Stage 2) the
  session stopped and reported; the script was neither re-run nor edited.
- Checks run #21 (id 46929335544) on `build/fix-a`, 3294b31, push: completed, success, `CHECKS: 46 of 46 passed, 0
  failed`; its Windows job ran every check.
- WHY BY HAND: GitHub did not list run #21 by its commit. The list promote.ps1 reads (the Checks workflow's runs,
  filtered by head_sha) returned total_count 0 for 3294b31 an hour after the push (by file name and by workflow id,
  and the general runs list by head_sha as well), while the same filter returned 2 runs each for 413442a and e064dd7,
  and the workflow's unfiltered list showed #21 at the top. A re-run of the script would have waited 10 minutes and
  refused ("no Checks run appeared").
- RULED by Preston (2 Dec 2026), a ONE-TIME EXCEPTION, NOT A PRECEDENT: land main by hand, without editing
  tools/promote.ps1, only after re-confirming read-only that run #21 on 3294b31 concluded success with 46 of 46 and
  that origin main was still 413442a. Both confirmed at 12:04; then `git push origin 3294b31...:refs/heads/main` (no
  force): `413442a..3294b31 -> main`. `git ls-remote`: main == build/fix-a == 3294b31. Every later push goes through
  the committed promote.ps1 as before; when it fails, the rule in FIX-PROTOCOL.md (stop, report, main untouched) holds,
  and only a new ruling from Preston can allow another hand move.
- The script weaknesses this showed (one slow API call ends the run; it trusts only the commit-filtered list, which
  can miss a run) are for their own tools build, committed first and pushed through the committed script.
- Main's own run: Checks run #22 (id 46935541949), main, 3294b31: success, `CHECKS: 46 of 46 passed, 0 failed`. Its
  `already-green` job found no earlier green run (the same commit filter returned nothing), so it did not skip: the
  Windows job ran every check again (12:05-12:30). That is the fail-safe working; the cost is a second full run.
- Netlify builds main from 3294b31 (praxis-v3.351). The live site was not checked (this machine cannot reach it).
