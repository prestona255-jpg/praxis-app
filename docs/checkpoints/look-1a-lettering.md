LOOK-1a STARTED 2026-12-17 07:55

# LOOK-1a — the new look, part 1: lettering and shapes (report)

Base origin/main 12f9ab4 (praxis-v3.357), after `git fetch origin`. Branch build/look-1a. Version **praxis-v3.358**.
Lane LIGHT: nothing saved, synced or exported changed, and the library's hash held. Rulings: Preston 4 Dec 2026 (L1 to
L12), and his Stage 0 go with limits on 17 Dec: Yumi's words stay italic, lumen-amber.css stays locked, round things stay
round, computer-width sizes are kept, both book-title sizes are 25px on a phone. The target picture was not in Downloads,
so L1 to L12 are the spec (ruled 17 Dec). Staged diff: `C:\Users\pallen\Downloads\look-1a-staged-diff.txt`.

## What changed, by file (lines added / removed; bytes main -> build)

| file | +/- | bytes | what |
|---|---|---|---|
| assets/components.css | +274 / -238 | 1,036,174 -> 1,041,132 | 228 italic declarations removed or set upright at their source (13 of Yumi's kept); the sky's and the sheets' corners to the tokens in their own rules; the LOOK-1a block after B3 (L3 to L10, L5's 12px on 29 selectors) |
| assets/theme.css | +34 / -8 | 42,991 -> 45,723 (CRLF working copy) | the DM Sans 700 `@font-face`; the three roles and `--font-script` to DM Sans; `--type-scale` and the eight `--lk-*`; the corners and `--r-chip`; `--earth-1..5`; the body's base size; one comment |
| assets/fonts/dm-sans-latin-700-normal.woff2 | new | 14,348 | @fontsource/dm-sans@5, OFL; the 400 from the same URL is byte for byte the shipped 400 |
| sw.js | +2 / -1 | 6,983 -> 7,033 | the 700 in the precache list; praxis-v3.357 -> **praxis-v3.358** |
| index.html | +3 / -3 | 12,154 -> 12,214 | the two Fraunces preloads swapped for DM Sans 400 and 700 |
| js/arc-constellation.js | +22 / -22 | 95,048 -> 94,854 | 7 Cormorant/Georgia stacks to DM Sans, 12 SVG italic attributes removed (arcs are out of the beta; parse OK) |
| assets/praxis-kit.css | +1 / -1 | 14,934 -> 14,938 | one comment (TY-1 named Cormorant and DM Mono) |
| tools/rig/scenarios/look-1a.js | +311 (new) | 31675 | the proof suite |
| tools/rig/scenarios/b2.js, b3.js, capture-circle.js | small | | records changed on purpose and named in each file: the Shelf title is 32px/700 under 760 and 34px/700 from 760 (was 34/600, b2 P3); the Find a book title and the Capture title are in DM Sans (b3 P8, capture-circle C1); the kit card's corners are 18px (was 28px, b3 P7/P8) |
| docs/design-spec.md, CLAUDE.md, CRAFT.md, BETA.md, tools/rig/README.md | +69/-16, +7/-6, +3/-2, +4/-5, +1 | | L11; BETA.md now has 149 lines; the PG push record rides along in docs/checkpoints/pg-phone-gate.md |

Locks: lumen-amber.css MD5 631bc2aa… unchanged. hand.js unchanged: its LF content is 4000e9cc, and the CRLF working copy
is the only difference. library.js is unchanged (08a7f4b1…), and the library's hash `sha256:9f5896b7792ed0b588da597006e48cf6`
held in every suite that reads it.

## Proof, before and after

- **look-1a**: 44 / 306 on origin/main, failing in every group (F 62, I 44, S 108, H 10, R 10, L 4, C 8, N 4, Y 8, K 4).
  306 / 306 on the branch: 390 and 1360, night and day, 14 rooms plus Capture.
- **phone gate** alone: 35 / 35. 0 new, 0 gone; 389 seen, 389 on the list.
- **b3** 270 / 270 and **capture-circle** 259 / 259, after their record changes.
- **full checks**, once on the final served code (09:32–10:13): `CHECKS: 52 of 54 passed, 2 failed`. Both failures were in tools/ only:
  capture-circle C10 still held the kit block's 5af246b hash. That record is now 7670:3e009d86, named in the file; the kit
  block differs from main by exactly the two corner rules (4 diff lines). look-1a had one timing miss: the Lenses label
  was not drawn yet on a busy machine, so the suite now waits up to 6 s for each probed element. Both suites were re-run
  green: capture-circle 259 / 259 and look-1a 306 / 306. Not re-run in full a third time; GitHub's Checks run on the push
  is the full gate. Also in that run: phone gate 35 / 35 (0 new, 0 gone), b2 231 / 231, b3 270 / 270, r2-test
  116 / 116, kit-test 10 / 10, the library hash held in every suite.
- **fix-red-team** (quick): 2 NOTE, no BLOCK. The two em/i elements it named, plus 5 more I found sweeping for the same
  gap, are now upright (the last rule of the LOOK-1a block).
- **praxis-reviewer**: HOLD, the code clean. Every gate passed: ES3, the locks, no new hex outside theme.css :root,
  sw.js, `git diff --check`, BETA.md at 149 lines, the covenant. Its two holds:
  - **theme.css CRLF.** Not this build's flip: the working copy had 935 CRs before my first edit (measured 07:58), and
    its blob is LF on both sides, so what commits is LF (`git ls-files --eol`).
  - **The report was a skeleton when it read it.** It is filled now.

  It also judged three things:
  - The kit card's 28px to 18px is within L5, listed as a decision below.
  - The b3 and capture-circle record changes are honest.
  - Five kept italics are not ones Preston named, so they are listed in L3 for him to strike any.
- **The first full run** (09:17) failed:
  - r2-test: the R2 block must end components.css, and the LOOK-1a block had been appended after it. The block now sits
    before R2.
  - kit-test: a sheet's shape may be drawn only in its own rule, and my corner overrides broke that. They moved into
    the sheets' own rules.
  - b2 P3: the Shelf title's old record. It is updated and named.

  That run was stopped once the tree changed, and the full run below is the one on the final code.

## L1 to L12

- **L1 met.** Every role is DM Sans. F found 0 elements drawing words in any other face, in every room, both moods and both widths.
- **L2 met.** The 700 is loaded and the greeting uses it (`document.fonts`). The `b, strong, h1–h6` default stays 600.
- **L3 met as widened.** 228 removed or set upright, 13 kept, plus the inline arc-voice fallback (Yumi's own first-person
  line), and 0 found by I outside Yumi's words. Kept: `.home-ydock-text em`, `.lum-yumi p` (locked file, untouched), the arc
  whisper and its `b`, `.yumi-msg-yumi` (her replies), `.ij-yumi-line` and `.ij-dock-words` ("I'm Yumi…", her first-run
  lines), `.home-yumi-text` and its `b` (Home lines in her voice), `.lx-yq em` and `.ol-q em` (her question), `.lx-clause
  p` and `.ol-spoken .ol-c` (her clause for a book), `.lx-ystate p` (the Lenses band, mostly first person: my judgment, the
  widest call). Not kept: "still reaching Yumi", her panel's subtitle, "She'll never tell you…", the sky's honest lines, the
  reader's own words.
- **L4 met** at 390 for every probe (S). At 1360 the weights changed and every size is today's. Page titles also cover
  Search and a category's name (my reading of "page titles").
- **L5 partly met.** The four tokens, and `--r-chip` on 29 selectors (see the next section). The sky's lower corners
  (Home on a phone, You, a lens band, and the band's all-round corner from 1000) and the sheets take the tokens in their
  own rules, because their literals would have hidden L5. kit-test requires a sheet's shape to be drawn only in its own
  rule, so there is no override for them. The sheets are the kit card (B3's 28px is now 18px), its floating panel from
  760 (28px), Capture (it was `--radius-lg`, which now gives 12px), the lens sheet (24px) and the older Manage sheet
  (`--radius-lg`).
- **L6 met.** Both moods, with the yes withheld for the one look (the Yumi row is only drawn before the yes).
- **L7 met.** Every ledge is 3px, with no shadow, in its earth tone by shelf order. There is no shelf colour in the app,
  so "that shelf's colour" is its earth tone.
- **L8 met.** Shelf, Home, Search, category, lens and book page. A real cover's face is not an earth tone.
- **L9 met.** Hidden by CSS. "Structurally private" is not in the page text.
- **L10 met.** A 46-character name shows on 3 lines at 390, unclipped. The stats line is --ink 14px, its numbers included.
- **L11 met.** docs/design-spec.md "Lettering and shapes (LOOK-1a)" leads Parts A to C. The A.1 table, the radius row and
  10 italic lines are updated, as are CLAUDE.md's fonts line, CRAFT.md's type line and BETA.md.
- **L12 met.** At 1.15 every L4 size and the base are ×1.15, and at 1 they are back to the figures. Nothing sets it. Fields stay ≥16px (gate: 0 field faults).

**Corners, ruling 3.** The 12px went on 29 selectors: the search pill, Capture's two chips and File it, the Shelf's chips,
its "Ask Yumi" button and search field, Back, the book's status pill, Add a note and its category button, See all and
Open the book, Search's side buttons, chips and field, Find a book's field, the Notebook tabs, Edit this note, the
lenses' ghost buttons, the You sky's mode buttons and its Categories/Lenses switch, About's Praxis/Pedagogy switch and
Retake the walk, and the deep read's two buttons.

These stay round: the switches (`.nb-toggle`, `.rm-toggle`, `.art-may-switch`) and their knobs, the dots (`.home-ydock-seed`),
the avatars, Yumi's flower, the round icon buttons (the three dots, the gold plus, `.lx-back`, `.ol-more`, the sky's
`.core`), the progress tracks, and the note kind tag `.notebook-entry-tag` (a label, not a button).

Not swept: pill buttons inside the sheets (Find a book's results, the Details card, the Remove ask, the lens sheet, Yumi's
panel) and in rooms out of the beta.

## The phone gate

0 new, 0 gone, so no line was removed from known.json and none was added. Every listed target and sideways thing this build
resized, before -> after (the same in night and day, in every room and state where it is listed):

| thing | before | after |
|---|---|---|
| sideways `ul.app-nav-list` | 861 px at 760, 945 px at 900 | 881–883 and 965–967 (worse, by 20–22 px) |
| `button.sh3-bname` (shelf name) | 145.5 × 27.6 | 119.3 × 23 (worse, 4.6 px shorter); at 320 its full Shelf now trips the same listed key |
| `a.app-nav-wordmark` | 64.8 × 21 | 61.1 × 21 |
| `a.note-back` | 156.8 × 15 | 135.3 × 15 |
| `a.note-prov-door` | 98.5 × 14 | 90.9 × 14 |
| `button.yumi-panel-sight` | 97.3 × 38 | 94.7 × 38 |
| `a.notebook-entry-add-to-arc` | 46.1 × 25 | 47.8 × 25 |
| `span.cx` (You's counts) | 67.5 × 17 | 65.6 × 19 |
| `input#yumi-input` | 230 × 38 | 230 × 39 |
| `g.stn` (About, 320) | 19.7 × 15.5 | 20.4 × 15.5 |

Read off a scratch copy of the gate that prints every measurement, run on origin/main and on the branch: 544 readings,
324 the same, 220 changed, all of them listed above.

## Font sizes, for the text-size build

There are **1,655** font-size settings in the served code: `font-size` declarations, `font:` shorthands that carry a size,
inline style strings and SVG `font-size` attributes, in every served sheet and script; origin/main had 1,646.

- **8 go through the scale value**: the 7 phone-ladder rules in the LOOK-1a block (they cover about 40 selectors) and the body base.
- **1,647 do not.** That includes every computer-width size and the You stats line's 14px.

## Fraunces and DM Mono after this build

No live rule uses either face. Their files and `@font-face` lines stay, unused. What still names them: comments (4 in
js/views.js, the locked lumen-amber.css's own comments, index.html's note), and one fallback in
docs/studio/universal-depth.css (`var(--mono,'DM Mono',monospace)` on `.u-btn-gild`, a class no page uses).

## What was NOT checked

- A real phone (WebKit, the notch, the keyboard).
- Real covers (the library's are data images).
- Rooms out of the beta (arcs, sub-theories, the portrait).
- The first-run journey.
- The sheets' inner pills by measurement.
- Live persistence (nothing writes).

The rig was signed in to a fake cloud.

The screenshots and contact sheets in Downloads\look-1a-shots were taken at 09:15 on 17 Dec at 1x scale, before the sheet
   corners moved into their own rules; the rooms shown draw no sheet, so their pixels are unchanged.

**One felt change for your eyes.** At 390 the sky's top lens name, now 13px/600, wraps to three lines and reaches the
greeting's second line. On origin/main it sat below it. At 1360 both versions touch. It is not a gate fault.

## Minutes per stage

- Stage 0 (16 Dec): not clocked.
- Fonts and the italic pass, 07:55–08:05: 10 min.
- The LOOK-1a block and the suite to 300/300, 08:05–08:14: 9 min.
- The gate and the measurements, 08:14–08:25: 11 min.
- Docs, 08:18–08:25: overlapped the measurements.
- The red-team, the corner routing and the b3/capture-circle records, 08:25–08:51: 26 min.
- Screenshots, 08:55–09:17: 22 min. 15 of those went on a debug: the rig only sends printed lines at a flush.
- Red-team, review, two full runs, the fixes they asked for and the report, 09:17–10:20: 63 min.

## Decisions taken in the build (each Preston's to overrule)

1. **The kit card goes from 28px to 18px.** Every sheet now takes `--r-sheet`; B3's kit card had 28px. The kit card
   includes Find a book's sheet, Details and the Remove ask, and their corners change at the computer width too.
2. **Which italics are Yumi's.** `.lx-ystate p` is kept as hers.
3. **"Page titles"** includes Search and a category's name.
4. **The shelf colour** is the shelf's earth tone.
5. **The reader's own *emphasis*** in notes and the writing canvas (`<em>`) is now upright, so it no longer shows. One way
   to show it is a weight; that is your call.
6. **L9 and L10 are hidden by CSS.** The markup stays.
7. **The 46-character name test** sets and restores a display name.

LOOK-1a BUILT 17 Dec 2026 10:22 CST. Not committed: staged by name, awaiting "commit".

## Fix round (ruled 17 Dec): three fixes, then the commit gate again

Preston held the commit for three fixes, then ruled (17 Dec) that a lens name on Home's sky is cut at two lines,
ending in an ellipsis.

**1. The lens names on the sky (assets/components.css).** The name's box was 140px, not 150: the lens's own 140px box
held it, so raising `max-width` alone did nothing.
- `html .sky .orb:not(.lft):not(.rgt) .l{width:max-content;max-width:200px}`: a name takes the width its words need, to
  200px, centred on its lens; the side names keep hand.js's 104px.
- `html .sky .orb .l{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;clip-path:inset(-9px -9px 0 -9px)}`:
  cut at two lines with an ellipsis, at every width and mood. The five rules that show a name (many, tight, nonames,
  orbnames, fixed) give `-webkit-box` where they gave `block` (5 lines edited in place); every rule that hides a name is
  more particular, so hidden names stay hidden. The clip is at the box's foot only, not `overflow:hidden`: tried and
  screenshot, `overflow:hidden` cut the sky's 9px dark edge round every name, and `overflow:clip` with a 9px margin let the
  third line show; the bottom-only clip keeps the edge above and beside. The words stay in the page; the lens's button is
  named in full; the lens's own page shows the whole name (its `h2`, 4 lines at 390).
- hand.js and every locked file untouched. The lenses do not move. Every name that fits in two lines keeps its box to
  0.1 px (74 of 74 boxes, 8 angles x 3 widths, before and after the cut); only the 85-character name's changed (45 to
  30 px tall, same place and width).
- The sky turns, so the suite sweeps it through 48 angles (`PraxisHand.skies`, `S.th`, `S.place(true)`), both moods:

| | staged | after |
|---|---|---|
| "Rivers and the People Who Wait by Them", 390 and 320 | 3 lines, meets the greeting at 8 of 48 angles (by up to 12 px) | 2 lines, whole, clear at every angle (3 px at the closest) |
| the 85-character name, 390 and 320 (shown at 12 to 14 of 48 angles; hand.js hides it at the rest, as on main) | 5 lines, meets the greeting (by up to 17 px) | 2 lines ending in an ellipsis, clear (28 px at the closest) |
| 1360 (the greeting not checked there, ruled "report") | Rivers 2 lines meets it at 4 angles (3 px); the 85-character name 5 lines meets it (18 px) | Rivers unchanged, 4 angles (3 px); the 85-character name 2 lines, clear (27 px) |

**2. The reader's own emphasis (assets/components.css, 2 lines back to main).** Restored: `.wc-input em` (the writing
canvas) and `.notebook.lum-amber-deep .notebook-entry-body em, i` (the Notebook's list). The note page's `.note-body em`
was never set upright. The Capture field is a plain text box: it draws no emphasis. design-spec L3, CLAUDE.md, CRAFT.md
and BETA.md's LOOK row widened to "or the reader's own emphasis in their own writing" (BETA.md stays 149 lines).

**3. The shelf name's tap height (assets/components.css).** `min-width:44px`, 11px padding above and below, given back by
an 11px negative margin. Name boxes 45 to 183 px tall (were 23 to 161); at 390, 320 and 1360, 25 of 25 positions (each
name's words, its mark, its "open" link, its covers, its band) unchanged to 0.1 px. The phone gate printed 3 GONE lines,
removed from tools/rig/phone-gate/known.json (389 to 386): `target Shelf / full`, `target Shelf / Find a book`,
`target Shelf / Manage`, each `button.sh3-bname`.

**components.css in this round:** 1,041,132 to 1,042,772 bytes (+1,640), 15 lines added (3 rules, 12 comment) and 7
changed (2 italics back to main, 5 display values); git numstat 22 / 7.

**look-1a** (+E the reader's emphasis, +G the lens names; the italic probe allows the reader's emphasis): on an exact copy
of the staged index 326 / 355, 29 failed (all E, G and LK9); on the final tree 355 / 355.
**Phone gate** alone on the final tree: 35 / 35, 0 new, 0 gone (the 3 lines already out).
**Screenshots** re-taken on the final code: `day-390-Home.png`, `night-390-Home.png` (plus `-long-name` of each, the sky
turned to where the 85-character name shows) in Downloads\look-1a-shots.
**Full checks** once on the final code, 13:11 to 13:55 (logs `%TEMP%\praxis-checks-20261217-131156-0a5b11`):
`CHECKS: 54 of 54 passed, 0 failed` (look-1a 355 / 355, phone-gate 35 / 35, b2 231 / 231, b3 270 / 270,
capture-circle 259 / 259, r2-test 116 / 116, kit-test 10 / 10; the library hash held in every suite).

Not checked in this round: a real phone; VoiceOver reading the cut name aloud (the words are in the button, measured,
not heard); the sky's other hosts (You, a lens band) beyond the K and phone-gate passes they already have.

LOOK-1a fix round DONE 17 Dec 2026 13:56 CST. Not committed: staged by name, awaiting "commit".

## The push (17 and 18 Dec 2026) — recorded after the commit; rides LOOK-1b
Figures from git and GitHub's public API (read 19 Dec), and the push session's own printed lines.
- "commit" (Preston): 7038b9c on build/look-1a, 17 Dec 14:00:40 CST, 19 files, +1089 / -322, subject em-dash intact.
- First "push", 17 Dec: `tools/promote.ps1 -Branch build/look-1a`, unedited, pushed the branch (branch run **#46**, id
  50146030718, started 20:06:38 UTC). The script then stopped on one unreadable GitHub reply: `PROMOTE: REFUSED -- run
  id  no longer reads as a push run of 7038b9c` (the run id read back blank), `PROMOTE: main untouched.` Main stayed
  12f9ab4. Run #46 went on and finished green: its checks job ran 20:06:46 -> 20:43:59 UTC (37 min 13 s),
  `CHECKS: 54 of 54 passed, 0 failed` (notice: commit 7038b9c, praxis-v3.358, sw.js LF).
- Second "push", 18 Dec, the same command unedited: `PROMOTE: run #46 (id 50146030718, build/look-1a, push) completed,
  conclusion success`, `PROMOTE: green -- run #46 ran every check and passed`, main moved 12f9ab4 -> 7038b9c, never
  forced: `PROMOTE: DONE -- main is 7038b9cc5d1eadc76ea139b5a1a7baff60f8b7ab (run #46 green)`.
- Main's own run **#47** (id 50326319544, 18 Dec 15:25:45 UTC): its already-green job found run #46 and the 25-minute
  checks job was skipped, as PROTOCOL.md 9 says.
- The build plan's Issues tab, #72 (Preston's build plan sheet, not a GitHub issue; corrected 20 Dec, the first wording
  looked it up on GitHub).
- Live: the site serves praxis-v3.358 from main; not checked from this machine (curl answers 000 here). Preston walked
  it on his phone on 19 Dec (the walk that gave LOOK-1b's W1 to W4).
