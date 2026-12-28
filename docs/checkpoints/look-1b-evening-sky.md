LOOK-1b STARTED 2026-12-19 16:41 (Stage 0 15:55–16:30)

# LOOK-1b — the new look, part 2: Evening and the sky (report)

Base origin/main 7038b9c (praxis-v3.358), after `git fetch origin`. Branch build/look-1b. Version **praxis-v3.359**.
Lane LIGHT: nothing saved, synced or exported changed; the library's hash held. Rulings: Preston 4 Dec 2026 (E1–E9), his
19 Dec go (ruling 1, E4 amended: the title sits on solid sky; ruling 2, the first mood), and items 3–9 taken at the chat's
recommendation (his to overturn here). The target picture was not in Downloads. Staged diff:
`C:\Users\pallen\Downloads\look-1b-staged-diff.txt`.

## PUSH OF 20 DEC, RUN #48 — the suite's fault, fixed in the suite (tests only)

The push of 6cc8383 was refused: Checks run #48 (id 50693432211) went red on GitHub's machine, `CHECKS: 54 of 55 passed,
1 failed -- failed: rig look-1b`, on one line: `FAIL V Shelf 390: Evening with E2's list set to Day's values computes
exactly Day (no second set)`, got `element count 1195 vs 1197`, then `span.sh3-face #2 day rgb(239, 233, 220) /
evening-as-day rgb(143, 169, 138)` and four more pairs. origin/main stayed 7038b9c. The app is not at fault, and no app
file changes here: nothing under assets/ or js/, and not index.html, manifest.json or sw.js. The version stays praxis-v3.359.

**Reproduced?** No. Five runs of look-1b with `-MachineReducedMotion` on this machine (as GitHub's runs), all 395 / 395
(122 to 143 s each, wall clock with the launcher). The cause was found from GitHub's lines and a scratch probe suite (deleted, never staged).

**The cause.** V compared the Shelf's elements one by one in page order, and its Day pass was the room visit's own read,
taken the moment `__pg.settle` had gone quiet for 150 ms. The Shelf's covers are `loading="lazy"` (js/views.js:7596), and
the library has 15 covers that answer 404 from the rig's own server (tools/rig/serve.ps1). At 390 x 844 two of them sit
just below the fold (`book_lib_110`, `book_lib_106`, top 1336 px): at the read both were still deferred, `complete`
false for the 4 s the probe watched. When the browser does fetch one and it fails, `buildSelfHealingCover`
(js/views.js:9879) swaps the `img.sh3-img` for the stand-in title `span.sh3-tt > b + small`: one element becomes three.
**The two extra elements are that stand-in's `b` (the title) and `small` (the author)**, in place of the cover's
`img.sh3-img`, inside one `span.sh3-face` on the Shelf's ledge, below the fold. On GitHub the **Evening-as-Day pass had
them** (1197): one of those two covers had failed into its stand-in there and not yet in the Day pass (1195). Every
element after it was compared with its neighbour. That gives exactly GitHub's pairs, and the probe reproduced them in
the same order by comparing two Day passes with no mood change at all. rgb(143, 169, 138) is a stand-in's earth tone,
rgb(239, 233, 220) is Day's --page-3. Timing, not Day against Evening: with the wait below, four Day reads in a row
each settle at 1199 elements, 0 images loading, 8 stand-ins (6 coverless books and both 404s), in about 350 ms.

**The fix** (tools/rig/scenarios/look-1b.js, check V, every room it covers, at 390 and 1360):
- V reads its own Day pass, back to back with the Evening-as-Day pass: the Day mood is set from the Mood row, then every
  room is read; then Evening, then every room with E2's list put back. The room visit's Evening read stays, for the
  report line only.
- **The wait** (`drawn`, `__lb.drawStep`): before each read, every lazy image in the page is asked for (its `loading`
  set to eager, rig-side, in the page); the room counts as drawn when no image is still loading and the element count
  is the same over two reads, one `__pg.settle` apart. It is not a fixed sleep. After 20 s it gives up and V fails on
  that line ("did not finish drawing").
- **Matched by key** (`__lb.snap`, `vCompare`): each element's key is its path from body by tag, class and place among
  like siblings. Ids are left out because the sky's gradients take a new id each time a room draws. An element in one
  pass and not the other fails and is named (`only in Day: …` / `only in Evening-as-Day: …`); so does any colour that
  differs on an element in both, named with its property. Canvases' own colours are skipped, as before.
- **Two things the keyed match brought out, each fixed in the suite:**
  1. At 1360 the capture door's wedge (`path.capdoor-wedge`) covers the Mood row's Evening button. V's own new check
     caught it: the tap missed and the mood stayed Day, so the Evening-as-Day pass would have run in Day and passed
     trivially. V now taps the Mood row at 390 x 844, as the mood loop always did. Each switch is a check: 2 new checks.
  2. On a machine that does not reduce motion, js/hand.js turns every sky each frame (`S.tick` → `S.place`), which
     re-orders its marks. Home 390 failed with 139 marks only in one pass or the other, and 44 drawing differently.
     Index matching had hidden that. For V's reads the suite holds every sky where it is (`__lb.stillSkies`): the two
     that exist (Home's and You's, kept between visits by `lxSkyHost`) and any sky born during V. Each one's `tick`
     does nothing while held, which is what hand.js's own reduced motion does (line 530). Afterwards each sky gets its
     own `tick` back. Every mark is still compared, by key. 1 new check: the sky engine is in the page and its skies are held.
  So the suite has 3 new checks, 395 → 398. None was deleted or loosened. known.json, hand.js and every locked file are untouched.

**Totals** (this machine, 20 Dec, on the final suite):
- look-1b with `-MachineReducedMotion`, 5 runs in a row: 398 / 398, 398 / 398, 398 / 398, 398 / 398, 398 / 398 (154–157 s each, wall clock with the launcher).
- look-1b without it: 398 / 398 (it says "the machine does not reduce motion; skies held … 2 at the start, 2 at the end").
- On origin/main (7038b9c, a `git archive` copy as `-Tree`, reduced motion): 303 / 398, 95 failed, 30 of them
  the per-room V checks. It still fails there.
- The plant: `--ink:#C00000` added to Evening, in the suite only, outside E2's list: 368 / 398. All 30 per-room V checks
  failed and named their elements, e.g. `div#statusbar-scrim (body>div:1) color day rgb(43, 27, 16) / evening-as-day
  rgb(192, 0, 0)`. Then removed: the suite's md5 is 318861fc17b51c50e966aa5756c205e3 before and after. The missing-element
  path failed by name on a real run, before the skies were held (`only in Day: g.tn (g:1>g:1>g:1>g.tn:1)` …).
- The full checks once, on the final bytes (md5 318861fc…), 20 Dec: `CHECKS: 54 of 55 passed, 1 failed`, `FAILED: rig d1a`. look-1b in it: 398 / 398 (150.4 s), with motion on. d1a, which this change does not touch, went 78 / 82: `d1 Book D's switch is off on the phone and in the cloud` got [true,true], and three d3 lines on the switch turning on. Run alone right after, twice, d1a went 82 / 82 and 82 / 82; it passed on GitHub's run #48 and in LOOK-1b's own full run (55 of 55). It is an intermittent d1a fault, not fixed here: its own task. The full run was not repeated.
- tools/checks.ps1 has no `-MachineReducedMotion` switch: it takes only `-Only`, and its rig runs use the machine's own
  setting, which is motion on here and reduced on GitHub. So the full run here is the run without reduced motion, and
  the five look-1b runs above are the reduced-motion proof.

**Gates.** fix-red-team: no BLOCK. Its notes: the held-skies check (`heldAtStart >= 1`) proves the skies were wrapped,
not that they stayed still; the proof that they stayed still is behavioural (Home 390 failed without the hold, on the
second run without reduced motion, and passed with it). Because the key carries the class string, a state class that
toggled between the two passes would fail as "only in …". That is stricter than before, and could flake; it did not
appear in 9 runs. praxis-reviewer: PASS. Its nits were the run times (the logs' own clock is shorter than the wall
clock quoted above) and that the passing run without reduced motion came before the final five. No byte changed
between them, but they were not hashed; the full checks below run on the final bytes with motion on.

Files: tools/rig/scenarios/look-1b.js, tools/rig/README.md (the look-1b row: V's wait and key, the totals; its old
totals, 266 / 350, were stale already), this section. Staged diff: `C:\Users\pallen\Downloads\look-1b-suite-fix-staged-diff.txt`.

## THE FIX ROUND (20 Dec 2026, Preston's rulings 1 and 4–6, the chat's 2, 3, 7–9) — read this first

**OPEN for Preston: the Book page (ruling 4) is held out of the band.** The ruling's premise is that the title stays in
ink on the page. It does not for most titles: the title is centred beside the cover (`.bk4-tx`), so it rises as it gets
longer. Measured at 390 with titles lent in memory (never written), with the band solid to 12 px under the back row
(107 + 12 = 119) and fading to 183. The figure is the worst ratio in its ink over its box:

| title | lines | its top | Day | Evening |
|---|---|---|---|---|
| "Salt" (4 characters) | 1 | 175 (in the fade's last 8 px) | 12.89 | 10.08 |
| 22 characters | 2 | 147 (in the fade) | 6.02 | **2.57** |
| 44, 62, 91 characters, and the library's 120 | 4–7 | 115 (on the solid sky) | **2.42** | **1.00** |

Nothing may move (non-goal), so the Book page keeps today's top. Its CSS for this round was written, measured, and
taken back out; none of it is staged. The open lens's top bar did join (below).

**E3 — CLOSED.** Day's foot now fades over its last 56 px; the sky is solid above it. Each row's worst ratio over its
box, at 390, with an offer lent in memory so the door row shows:

| row | Day | Evening |
|---|---|---|
| Home, the counts, 62–78 px above the foot | 5.27 | 6.15 |
| Home, the hint, 84–102 px | 5.27 | 7.65 |
| Home, the door row ("Yumi has an offer for you · Lenses"), 12–56 px, on its own ground | 5.16 | 12.67 |
| You, the hint, 74–109 px | 5.27 | 6.97 |

At 320, 360, 390 and 430, in both moods, the counts sit 62 px above the foot, the hint 84 px and You's hint 74 px: all
clear the 56 px fade. The door row's ground is `--sky-door`, the sky's colour mixed 80% with black at 85% strength
(`color-mix` on `var(--sky-blue)`). It is drawn at every width, so the door on the computer-width Home has it too. Its
box is [46, 530, 283, 44] on origin/main and on the branch.

**E4 — as it stands.** The band is on the Shelf, Search, Lenses, the Notebook and About. Under the amended fade rule
(item 3: lettering with no ground of its own may sit in the fade if, in its own colour, it reads 4.5 to 1 or better over
its whole box in both moods), the rooms that wait were re-measured. None passes in both moods, so none was added:

| room | title block ends | fade | in the fade | Day ink | Evening ink | both moods? |
|---|---|---|---|---|---|---|
| Book page | 107 | 119–183 | the title (see above) | 12.89 one line / 2.42 long | 10.08 / 1.00 | no (held, above) |
| Category | 204 | 216–280 | "Books" h3, 236–259 | 4.79 | 1.75 | no |
| Note | 137 | 149–213 | the note's words, 151–205 | 2.59 | 1.00 | no |
| Open lens | 364 | 376–440 | "She hasn't read this one…", 420–440 | 4.00 | 2.48 | no |
| What Yumi sees | 163 | 175–239 | "Nothing else. You can change…", 195–213 | 4.72 | 1.71 | no |
| #deepread | 135 | 147–211 | its first paragraph, 156–282 | 1.39 | 1.06 | no |

A note (R4), What Yumi sees (R5) and a category get their sky in their own room builds (ruling 6; design-spec and BETA.md
say so). #deepread stays out. **The open lens** (ruling 5): on a phone its top bar and status strip take the sky's colour
and the bar's words the sky's white (wordmark and Search 6.26 Day, 16.28 Evening), so bar and head read as one. The head
is [0, 57, 375, 333] (the 85-character name: [0, 57, 375, 391]) and the first line under it is [20, 420, 335, 20]
([20, 478, 335, 20]), identical to origin/main. No fade was added.

**Item 7:** index.html's `color-scheme` meta now reads "light". No doc or suite asked for "light dark".
**Item 8:** LOOK-1a's push record names "the build plan's Issues tab, #72".

### This round, by file (lines added / removed against the staged round 1)

| file | +/- | what |
|---|---|---|
| assets/theme.css | +5 / -2 | Day's `--sky-ground` over its last 56 px (was 140); `--sky-door` (the door row's ground, from `--sky-blue`); comment |
| assets/components.css | +21 / -8 | the door row's ground (a row with content only); the open lens's top bar and status strip in the sky's colour on a phone; the block's header comment (the amended fade rule, the Book page held, three rooms waiting); the LC2 comment's 56 px |
| index.html | +1 / -1 | `color-scheme` "light" |
| tools/rig/scenarios/look-1b.js | +104 / -29 | E3 and E4 checks rewritten to the amended rules; the door row (ground, ratio, box against origin/main), F2 at four widths, the lens's top bar and head box, color-scheme, the empty door row; the Book page's title-length measure (report only) |
| docs/design-spec.md, BETA.md, docs/checkpoints/look-1a-lettering.md | +13/-7, +1/-1, +2/-2 | E3 and E4 as amended, the Book page held, three rooms waiting; "the build plan's Issues tab, #72" |


## Round 1 (19 Dec), by file (lines added / removed against origin/main)

| file | +/- | what |
|---|---|---|
| assets/theme.css | +59 / -110 | `:root` takes Day's 34 values in place of Night's (33 tokens + `color-scheme`); the Day block and the dead `auto` copy (it read `prefers-color-scheme`) replaced by Evening's override (`html:not([data-mood="day"])`: the page trio, `--sky-blue` #0A1730, the rose foot, the band's fade) and the Arcs' page trio; Day's foot (to the page over 140 px), `--band-fade`, `--band-streak`, `--band`; comments |
| assets/components.css | +89 / -4 | the LOOK-1b block (before R2): the band on five rooms, the see-through top bar and the sky-coloured status strip there, white lettering on the solid part; You's sky to the top and `.pf-hero` without `--br-deep`; W1's dotted links; W2 at the rule that wins (`.notebook.lum-amber-deep .nb-tab` → `--r-chip`); the `prefers-color-scheme` rule (old 18189) removed; LC2 comment |
| js/views.js | +8 / -6 | "Night" → "Evening" on the Mood button; theme-color Day #1D5AA6 / Evening #0A1730; comments |
| index.html | +4 / -4 | theme-color #0A1730 (Evening, the first mood), Day #1D5AA6 before first paint; comment |
| manifest.json | +2 / -2 | theme_color #0A1730, background_color #FAEEE8 |
| sw.js | +1 / -1 | praxis-v3.358 → **praxis-v3.359** |
| tools/rig/scenarios/look-1b.js | new | the proof suite |
| tools/rig/scenarios/b2.js, b3.js, tools/lc2-test | small | records changed on purpose, each named in-file (below) |
| docs/design-spec.md, CLAUDE.md, CRAFT.md, BETA.md, BOARD.md, tools/rig/README.md | +53/-2, +5, +3, +1/-1, +2, +1 | E1–E9, W1–W3, the L6 correction, E8 beside L3; BETA.md 149 lines |
| docs/checkpoints/look-1a-lettering.md | +18 | LOOK-1a's push record (from git and GitHub) |

Bytes main → build after both rounds (LF, measured 20 Dec): components.css 1,042,772 → 1,051,241; theme.css 44,762 → 44,754;
views.js 1,582,828 → 1,583,112; index.html 12,214 → 12,300; manifest.json 584 → 584; sw.js 7,033 → 7,033.
Locks: lumen-amber.css 11,953 B, MD5 631bc2aa… unchanged; hand.js LF content 4000e9cc unchanged; marks.js, library.js,
netlify/functions, firestore.rules, yumi-brain.js: no diff.

## Proof, before and after

- **look-1b** (after the fix round): 300 / 395 on origin/main (7038b9c); **395 / 395** on the branch. 390 and 1360, Day and Evening, 15 rooms, F2 at 320, 360, 390 and 430. (Round 1: 274 / 358 and 358 / 358.)
- **look-1a**: 355 / 355 on the final code. **phone gate**: 35 / 35, 0 new, 0 gone.
- **b2** 231 / 231, **b3** 270 / 270, capture-circle 259 / 259, fix-a 51 / 51, r3 33 / 33; lc2-test 77 / 77.
- **Full checks, once, on the final code of the fix round**: (20 Dec 16:02â16:48) `CHECKS: 55 of 55 passed, 0 failed`. In it: look-1b 395 / 395, look-1a 355 / 355, phone-gate 35 / 35, b2 231 / 231, b3 270 / 270, capture-circle 259 / 259, fix-a 51 / 51, r3 33 / 33, lc2-test 77 / 77.
- Round 1's full checks (19 Dec 18:11–18:51, not the final code now): `CHECKS: 55 of 55 passed, 0 failed` (54 before, + look-1b). In it: look-1b 358 / 358, look-1a 355 / 355, phone-gate 35 / 35, b2 231 / 231, b3 270 / 270, capture-circle 259 / 259, fix-a 51 / 51, r3 33 / 33, lc2-test 77 / 77. Two earlier full runs were stopped part-way when the review found the You defects; neither is counted.
- Library hash `sha256:9f5896b7792ed0b588da597006e48cf6` held in every suite that loads it (as docs/checkpoints/lib-test-library.md records).

## The rulings

| | | |
|---|---|---|
| E1 | met | Day's values unchanged but the foot; Day's records in b3 unchanged |
| E2 | met | Evening = Day + its list; with that list set back to Day's, every element in every room computes Day (look-1b V, 15 rooms × 2 widths); no second set; `prefers-color-scheme` read nowhere |
| E3 | met (amended 20 Dec) | Day's foot over its last 56 px; every foot row 4.5 or better in both moods, the door row on its own ground (above); clear at four widths |
| E4 | **partly met** | five rooms (Shelf, Search, Lenses, Notebook, About); the open lens's top bar takes the sky; the Book page **held out, OPEN** (its title rises with its length, above); a note, What Yumi sees and a category wait for their room builds (ruled); #deepread out. Solid to 12 px under the title block within 1 px, 64 px fade, no canvas, no new sky, still, see-through top bar, none at 1360 |
| E5 | met | on a phone the first ground at the top of You is the sky's colour, the name row on it, the sky still 481 px; at 760+ and with ?sky=brown the name is on the page in ink (15.63 Day / 14.57 Evening); the value chips on the page, 16.57 / 16.11 |
| E6 | met in the band rooms | every piece of lettering and every control on the solid part ≥ 4.5 (worst 5.34 Day on a streak, 13.6 Evening) |
| E7 | met | the Mood row reads Evening · Day; stored value still `night`; theme-color per mood; switch manual |
| E8 | met, no code | "Her reading" (`.ol-passage`) upright, Yumi's question (`.ol-q em`) italic |
| E9 | met | design-spec "Evening and the sky (LOOK-1b)", CLAUDE.md, CRAFT.md, BETA.md (text size after Y4, ruled 19 Dec 2026) |
| W1 | met | stats line on the page, 15.63 (Day) / 14.57 (Evening); no dark block behind it or the name row |
| W2 | met | every Notebook tab 12 px in both moods; the switch, the gold plus still round |
| W3 | left, written | `.ol-band h2` 26 px / 500, a named exception to L4 (85-character name: 4 lines); 6.26 / 16.28 to 1 |
| W4 | left, written | L6 corrected in design-spec; no change to the sky's `.door` row |

## Night-only rules found, and what happened

No room-scoped Night rule exists: the Night column lived in theme.css only. 34 Night values in `:root` (paper 7, gold 3,
sky 10, light and grain 4, the flower 7, shadow and scrim 2, `color-scheme`): replaced by Day's. The dead `auto` copy (34
lines under `prefers-color-scheme`): removed. components.css: the `auto` rule removed; the Day-only Home rule (18188) kept,
shown right (L6's later rule wins it in both moods). Four Night literals (views.js, index.html, manifest.json ×2): now the
sky colours and Evening's page.

## Older suites updated, and why

- **b2 P2** (8 checks): the status strip was "the Shelf's ground" (B2); E4 makes it the sky's colour. Record changed, named.
- **b3 P8** (two records, "390 night", "1360 night"): Night became Evening, which inherits Day; each now equals its Day
  record but for the page colour (#FAEEE8). Day's records unchanged.
- **lc2-test f**: theme.css colour counts (Night's #1C120A and #0F2F5E gone, the `auto` copy gone, Evening's #0A1730 added).
Fix round (20 Dec): no older suite's record changed (b2 231 / 231, b3 270 / 270, capture-circle 259 / 259, fix-a 51 / 51,
r3 33 / 33, look-1a 355 / 355, lc2-test 77 / 77 on the fix round's code). No check was deleted or loosened.

## The phone gate

0 new, 0 gone; known.json unchanged (386 faults). This build moves, covers or resizes none of the listed things; it
re-colours two (the wordmark, a listed target; the status strip, a listed layer). Their boxes at 390 with the notch on,
on origin/main and on the branch, in Day and Evening, on Search, Lenses, Notebook, About, Shelf and You: identical (12 of
12; e.g. wordmark [16,65,61,21], status strip [0,0,375,47]).
Fix round: 35 / 35, 0 new, 0 gone; known.json unchanged. The door row is not on the list (its one "door" line is the note
page's `a.note-prov-door`). The open lens's top bar and status strip change colour only; the head and the line under it
keep their boxes (above).

## The review (praxis-reviewer, one, as the leaner routine asks for a look build)

First pass HOLD, two findings, both fixed and re-checked by the same reviewer: (1) You's name, tagline and byline were set
white at every width while the sky sits behind them only on a phone, so at 760+ and with ?sky=brown they were near-white on
the page; now --ink / --ink-2 by default and white only on a phone with the blue sky (look-1b gained the name at 1360 and
with brown). (2) theme.css's byte figure, corrected. Its re-check found a third on the same root cause: the value chips
and the strip's overflow fade still assumed the dark block; now on the page (look-1b gained the chips, two values lent in
memory). Final verdict: cleared to commit, once the components.css byte figure matched the file (it does: 1,049,897).
Its note on EOL: every blob is LF; working copies are mixed as before (theme.css, manifest.json CRLF).

Fix round (20 Dec), the reviewer on this round's diff only: HOLD on two items, a stale "140px" in the LC2 comment (fixed)
and this report still in its round-1 words (this rewrite). Every ruling it checked passed: the 56 px token, the door's
ground from `--sky-blue` (it notes the ground is drawn at every width, so the computer-width Home has it too), the fade
rule, the Book page held with no `.bk4` band CSS left, the lens rule inside the phone block, the three rooms in the docs,
"light", "#72", the suite (nothing loosened), no `!important`, no new hex, the R2 block last. After its read, the pictures
showed one more: You's empty door row (laid out but empty, as before) painted as a dark bar. The ground now needs a row
with content (`:not([hidden]):not(:empty)`), and look-1b checks the empty row paints nothing.

## Decisions taken in the build (Preston's to overrule)

- The band is a `border-image` with outsets on each room's lowest title element (its `::before`, z-index -1), so it ends
  12 px under that element wherever a notch puts it: the inset is handled by measuring from the room's own element, never
  a fixed height. It paints without widening the page.
- About counts as a room whose title is far down (the Book rule): sky behind the top bar only.
- "White" on the sky is the sky's own lettering colour `--on-night` (#FBF4E6), as on Home.
- The Shelf's three-dots button keeps its ink: it has its own white disc.
- **A felt change at 1360 (your desktop):** You loses its dark block there too (W1: "in either mood", no width named). With no sky behind it at 760+ (the desktop sky is LOOK-2), the name row is on the page: the name in --ink, the tagline and byline in --ink-2 at full strength. The value chips (Care, Patience…) and the strip's overflow fade were drawn for that dark block too: the chips are now --ink on --page-2 (16.57 Day / 16.11 Evening, every width), the fade ends in the page colour. The reviewer caught the first version, which left the name white on the page at 760+; fixed and now measured.
- The streaks are still, faint (5% white), soft, horizontal, in the solid part only, thinning toward its edge.
- Fix round: the door row's ground is the sky mixed 80% with black at 85% (the plain sky at 85% gave 4.09 in Day); it
  is drawn wherever the row has content, every width. The Book page is held, not shipped half: its CSS was taken out.

## Preview

None: Netlify builds main only, and sign-in works only on the listed hosts. Pictures (not in the commit), taken on the
fix round's code on 20 Dec 16:01 (rig at 1x; the old ones replaced), in `C:\Users\pallen\Downloads\look-1b-shots`:
`day-390-Home.png` and `evening-390-Home.png` (each with an offer lent in memory, so the door row shows),
`evening-390-Shelf.png`, `day-390-You.png`, `day-1360-You.png` (the name row and the stats line on the page; the
library has no values, so no chips show), `evening-390-Book.png` (today's top: held), `day-390-Lens.png`,
`contact-sheet-day.png`, `contact-sheet-evening.png` (13 rooms each at 390).

## Not checked

A real phone (the notch is the rig's 47 px switch); real covers; Find a book in-page on an empty shelf; #next, #artifact
and the other out-of-beta rooms (not opened by the suite); VoiceOver.

## Its own tasks, named (not done here)

- The two lanes and the leaner routine (one reviewer, four screenshots, the one-page report with minutes, the stop after
  two honest attempts) are written in no protocol doc.
- The stale `praxis-sky-perf` worktree holds uncommitted hand.js and views.js edits of 17 Nov.

## Minutes per stage

- Stage 0, 15:55–16:30: 35 min (about 15 went on a loop bug in my own scratch probe).
- Branch, LOOK-1a push record, Evening in theme.css, 16:41–16:47: 6 min.
- Room geometry, the LOOK-1b block, the word, the colours, the bump, 16:45–16:57: 12 min.
- The look-1b suite to green, 16:57–17:09: 12 min (four runs; each fault was the suite's own, or a real CSS fix: the Shelf's three dots, Lenses' anchor).
- Older suites and the gate, records for b2, b3, lc2-test, 17:09–17:46: 37 min (mostly rig time).
- Docs, 17:00–17:30: overlapped the runs.
- Screenshots, contact sheets, the gate's before and after, softer streaks, 17:35–17:56: 21 min.
- The review and its two rounds of fixes (You at 760+, the chips), 17:58–18:11: 13 min.
- The full checks, 18:11–18:51: 40 min. Report and staged diff, 18:51–18:56.

Fix round, 20 Dec 2026 (CST):
- Confirm the staged round, work out the door row's ground, 15:17–15:21: 4 min.
- theme.css, components.css, index.html, the docs, 15:19–15:30 (overlapping): 11 min.
- look-1b rewritten; origin/main's boxes read; the Book page measured and held, its CSS taken out, 15:21–15:30: 9 min.
- look-1b on both trees, the older suites and the gate, the reviewer alongside, 15:30–15:55: 25 min (rig time).
- Pictures, the empty door row found and fixed, look-1b again on both trees, the pictures again, 15:55–16:02: 7 min.
- The full checks, 16:02â16:48: 46 min (one stop of my own wait loop part-way; the run itself went on and finished). Report and staged diff, 16:48â16:52.

LOOK-1b fix round DONE 20 Dec 2026 16:52 CST. Not committed: staged by name, awaiting "commit".
