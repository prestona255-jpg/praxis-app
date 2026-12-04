# THE CAPTURE CIRCLE — build report (3 Dec 2026, praxis-v3.353)

Branch `build/capture-circle`, cut from 5af246b (main, live praxis-v3.352). Lane: **LIGHT, finished LIGHT** (no byte of
the kit and nothing on the saving path changed). Model: Opus 5.5. Rulings: Preston, 3 Dec 2026 (the brief), and the go
of the same day with three amendments (Voice/Photo fold at once; no pull while a keyboard lift is on; Undo-by-Tab
accepted as Issues #51). Not committed: waiting for "commit".

## What changed (one visible change: the Capture sheet)

- **The circle.** Three ways on one ring: Note at the top, Voice lower right, Photo lower left
  (`capDialHtml`, `capWedge` in js/views.js). Each third is a `button.capdoor-mode[data-mode]` (class and attribute
  kept) whose only tappable part is its drawn SVG path. The ring is 264 px (outer radius 130, inner 60, 3° between
  thirds, a 104 px disc), and each label (a 24 px line icon over the name) sits at radius 95. The idle third is
  `--card-2` (Stage 0 call 6). The chosen third, the centre disc, the folded chip and the field's ring take `--way`,
  with ink `--on-gold`. **On a short phone (568 px high) the circle draws at 208 px; everywhere else at 264 px.**
- **Tokens** (assets/theme.css, :root, the only new hexes): `--way-note: var(--gold)`, `--way-voice: #EE7A5E`,
  `--way-photo: #6FA8EE`.
- **The fold.** When the field takes the focus, the circle is replaced by one 44 px chip (the way's colour, icon, name
  and ▾). A tap on the chip blurs the field and shows the circle, with the focus on the chosen third. Choosing Voice or
  Photo folds the sheet at once, with the focus on the chip and not the field (amendment 1). Choosing Note keeps the
  circle open. There is no animation either way.
- **Openers.**
  - The tab bar's Capture tab, the nav entry and the plus open on the circle, with the focus on the Note third.
  - `openCaptureDoor` (Add a note ×2, the Notebook's opener), Cmd+N and the Android share open straight into typing:
    folded to the Note chip, the cursor in the field in the same step.
  - A saved draft with words opens folded with them, whatever opened the sheet.
- **The kit's way, called with zero kit bytes changed.**
  - `kitCardTop('Catch a thought', …, 'capdoor')` gives the grabber, the serif title and Done (the X is gone). The look
    is drawn by Capture's own CSS under `capdoor-*` names: the kit's CSS draws only `.kit-card` and `.kit-float`.
  - The pull down is `kitPull` with `can()` = open and no `--cap-kb` on the sheet (amendment 2).
  - Tab, Shift+Tab and Escape run through Capture's own entry in `kitCards` (`capKitOn`). Its `escape` step closes the
    note-kind list, then the file-to list, then a split review's list, one per press, then the sheet. Capture's own
    Escape branch is gone, so one key press closes one thing.
  - Every close gives the focus back to the opener (`kitGiveBack`).
  - A route change keeps the sheet open, as before: the entry only takes the new route.
- **The note kind** is one chip (dot + name) with a small upward list of three buttons, in the file-to list's idiom.
  A choice calls `capSetRegister`, closes the list and focuses the field. `capSetRegister` now paints the chip; its
  `capRegister` write is unchanged.
- **Words.** The Note field's placeholder is "Write it as you'd say it." Voice and Photo keep "Write a note…".
- **Sheet height.** On phones, with the circle shown or Voice/Photo folded, the sheet may stand the screen's height
  less a 16 px gap; `--cap-room` still caps it. Folded to Note, it keeps today's 56vh. On a computer, with the circle
  shown, the cap is min(700 px, 100vh − 110).
- **Out of Capture, deleted.**
  - The Scan a book and Find a book chips, with `r2CapChip`, `r2FromCapture` and their call in `capOpen`, the scan
    branch of `capSetMode` and the scan seat card.
  - Paste/Import: its chip, the Upload a file row, the hidden file input and its reader.
  - Talk it through: the button, its tip and its handler.
  - The old handle drag, the X and their CSS.
  - Scan and Find a book are untouched and still reached from the Shelf. Pasting into the field works as before (C8).
  - BETA.md records that Upload a file returns with L2.
- **Docs.** BETA.md gets row CC and the Upload a file note, and the FB row is corrected to pushed 5af246b; the page
  stays at 150 lines by rejoining one hard-wrapped sentence. BOARD.md: THE DOOR row's cell notes the circle.
  `docs/checkpoints/fix-b-find-a-book.md` carries fix round B's uncommitted push record, unchanged.
- **Rig.** New suite `tools/rig/scenarios/capture-circle.js` (C1 to C12). r2 stage c and stage 8's two Capture-chip
  checks are retired, since the chip is gone; the rest of stage 8 is kept. b2 and fb-1a-extras are unchanged.

## Proof totals

| check | on 5af246b (before) | on the build |
|---|---|---|
| capture-circle (new) | 6 / 10 passed, 4 failed, then STOPPED in [C2] (no circle, no hub) | **259 / 259 passed, 0 failed** |
| r2 | (retired 4 Capture-chip checks) | 158 / 158 passed |
| b2 | — | 231 / 231 passed |
| b3 | — | 270 / 270 passed |
| tools/kit-test | — | 10 / 10 passed, exit 0 |
| parse (every served script) | — | 21 of 21 parse checks pass (exit 0) |

`CHECKS (only capture-circle, r2, b2, b3, kit-test, parse)`: **27 of 27 passed, 0 failed** (the guard, kit-test, 21 parse checks, the rig suites b2, b3, capture-circle, r2). The full `tools/checks.ps1` runs on GitHub when
the branch is pushed (the brief: this machine runs only what the build touches).

The before-run of capture-circle stopped at C2 as expected on 5af246b. Its four failures were C11 (all five removed
names present), C1 (six ways, the field focused, no circle), the C1 title and Done check, and the three tokens absent.

**Shell proofs:**
- KIT blocks: views.js md5 `fece53ce…` and components.css md5 `dd2c8825…`, identical on HEAD and the tree. The suite's
  C10 checks the served bytes too: js `13711:3c0af378`, css `7640:445a4bee`.
- Dead names: `r2CapChip`, `r2FromCapture`, `capTalkSeat`, `capTalkTip`, `capUploadBtn`, `capFileInput`,
  `capdoor-uploadrow`, `capdoor-seat`, `for-scan`, `cap-mode-scan`, `cap-mode-paste`, `capdoor-close`,
  `capdoor-handle`, `capdoor-eyebrow` and `Paste/Import` all count 0 in js/, assets/ and index.html. They remain only
  as names inside the suite's C11 absence check.
- ES3: 0 hits in added js lines.
- Foundations: lumen-amber md5 `631bc2aa…`, marks `772886c0…`, both unchanged.

## Diff

| file | bytes (LF) | lines |
|---|---|---|
| js/views.js | 1,574,427 → 1,579,126 (+4,699; floor +3,000) | +219 / −133 |
| assets/components.css | 1,033,048 → 1,036,174 (+3,126; floor +3,000) | +92 / −60 |
| assets/theme.css | 42,746 → 42,991 (+245) | +5 / −0 |
| sw.js | 6,894 → 6,894 (+0: `praxis-v3.352` → `praxis-v3.353`) | +1 / −1 |
| BETA.md | 14,025 → 14,714 (+689) | +4 / −4 |
| BOARD.md | 101,608 → 102,040 (+432) | +1 / −1 |
| tools/rig/scenarios/r2.js | 206,471 → 205,467 (−1,004) | +9 / −18 |
| tools/rig/scenarios/capture-circle.js | new, 37,294 | +307 |
| docs/checkpoints/fix-b-find-a-book.md | +1,187 (fix round B's push record, as found) | +14 / −1 |
| docs/checkpoints/capture-circle.md | this report | new |

Totals: 10 files, +805 / -218 lines (`git diff --cached --stat`). Staged diff: `C:\Users\pallen\Downloads\capture-circle-staged-diff.txt` (not staged).

## Gate

`praxis-reviewer` (Sonnet) returned HOLD on one gate only: this report was still a stub. Every code gate was PASS:
- ES3, foundations, EOL and sw.js.
- The KIT blocks identical.
- 30 non-goal functions byte-identical.
- No new hex outside theme.css, parse and kit-test exit 0, the dead names gone.
- Every capClose and capOpen caller traced to its entry point.
- No reader-breakers found.

Re-check of this finished report against the staged tree: **CLEARED TO COMMIT**. All the byte, line and total figures match the index blobs, and the staged set is exactly the 10 files. The rig totals were taken as reported: the logs live outside the repo.

## What was not fixed, or not checked

- **Undo by Tab (Issues #51, accepted):** while the sheet is open, Tab stays inside it, and the Undo toast sits
  outside it. Undo is reached by a tap only.
- **The page at 760 scrolls sideways before Capture opens.** The app bar's link list is 861 px wide in a 760 viewport
  (measured, the sheet closed). This is pre-existing and not this build. C9 checks that the sheet adds none.
- **Dead but untouchable:** `capCommit`'s `if (capMode === 'scan') return;` can no longer fire (capCommit is a
  non-goal). `r2Want` in Find a book's code is never set true now (Find a book's panel is a non-goal). Both are left.
- **The approved drawing** (14 Nov Style Study) is not in the repo. The circle is built from the brief's numbers, and
  the three icons are drawn here (a pencil, today's mic, a camera) for Preston's eyes.
- **The pull's spring-back** is a jump, not an ease, the same as Find a book's sheet. The kit's spring is only on
  `.kit-rise` cards.
- **NOT provable here, for Preston's phone:** the folded sheet whole above the real iPhone keyboard (the rig simulates
  300 px through `--cap-kb` / `--cap-room`), and the circle whole on screen with the keyboard down (the rig's 390 by
  844 and 320 by 568 are viewports, not Safari's moving toolbar). Also the pull down by a real finger, and Reduce
  Motion on a device.
- **Persistence:** unverified against the real cloud. The rig is a fake cloud, and C6 reads the register back from
  it. The save path itself is byte-unchanged.
- **Felt pass owed (VISUAL GATE):** before is a row of pills with an X; after is the circle with the serif title and
  Done, at 1360 and at 390.

## Screenshots (not committed)

Four PNGs, taken fresh on 3 Dec 2026, 14:46 to 14:47 local, from the working tree (served on localhost:8760), with headless Chrome at dpr 2 and transitions force-settled. They were taken signed out, which the sheet allows. Files in `C:\Users\pallen\Downloads\` (not staged):

- `capture-circle-phone-day.png`: 390 by 844, Day, the circle with Note chosen.
- `capture-circle-phone-night.png`: 390 by 844, Night, the same.
- `capture-circle-computer-night.png`: 1360 by 900, Night, the corner card with the circle.
- `capture-circle-phone-folded-night.png`: 390 by 844, Night, opened straight into typing (`type:true`), folded to the Note chip.

The script is `cc-shots.ps1` in the session scratchpad (untracked).

## Minutes

| stage | from | to | minutes |
|---|---|---|---|
| Stage 0 (recon, report) | — | — | about 35 (not clocked) |
| branch, report file | 14:09 | 14:09 | 1 |
| suite, app code, before-run on 5af246b | 14:09 | 14:19 | 10 |
| build iterations (C6 read, C12, the mic at 568, C9) | 14:19 | 14:27 | 8 |
| touched checks, reviewer, report | 14:27 | 14:50 | 23 |

## Push record (3 Dec 2026)

- "push" (Preston) ran `tools/promote.ps1 -Branch build/capture-circle`, the script as committed, unedited. It pushed
  the branch at e38e602 at 14:54. Branch run **#27** (id 47200932747) ended **RED** at 15:23: `CHECKS: 46 of 47 passed,
  1 failed -- failed: harness r2-test`. promote.ps1 printed `REFUSED -- run #27 is RED` and `main untouched`, and
  origin/main stayed at 5af246b.
- **The cause:** one stale check. `tools/r2-test:104`, "the Capture chip says Find a book", counted the line in
  views.js that drew Capture's Find a book chip, and this build removed that chip as ruled. (The "self-check (expected
  to FAIL)" line the run also printed is the harness proving it can fail, which is meant to happen.) Stage 0 (f)
  searched only the rig suites for readers of Capture's chips, not the cscript harnesses in `tools/`, so this one was
  missed; the touched-check run did not include r2-test.
- **The fix** (Preston's go, 3 Dec): the check is turned around, not deleted. It becomes "Capture has no Find a book
  chip" and wants 0; nothing else in the file changed. Every file under `tools/` was searched for the removed names.
  This was the only check that would fail. The other hits are Find a book's own Scan rows (`r2-test:84`,
  `rig/scenarios/r2.js:140`, still present and passing), kit-test's allowance list naming `capdoor-handle` and
  `capdoor-sheet` (it passes), and the new suite's absence checks.
- **After the fix**, this machine ran every harness, the self checks and the parse check: `CHECKS (only ...): 36 of 36
  passed, 0 failed`, with r2-test at 116 of 116. No app file changed, so there is no version step: the build stays
  praxis-v3.353.

## Push record, second push (3 Dec 2026; uncommitted, rides with the next build)

- "push" (Preston) ran `tools/promote.ps1 -Branch build/capture-circle`, unedited. It pushed 8d5be34 (the test fix on
  e38e602) at 16:10. Branch run **#28** (id 47214619610) completed success with `CHECKS: 47 of 47 passed, 0 failed`
  (commit 8d5be34, praxis-v3.353, sw.js LF). Main then moved 5af246b -> 8d5be34, a fast-forward, never forced:
  `PROMOTE: DONE -- main is 8d5be34... (run #28 green)`. `git ls-remote` shows main = build/capture-circle = 8d5be34.
- **The live site** is not readable from this machine: `curl https://praxis-reading.netlify.app/sw.js` gives http 000,
  exit 56. Preston's phone check discharges it:
  1. Open praxisreader.com, hard-refresh, and accept "new version ready - Reload" if it shows. The service worker
     reads **praxis-v3.353**.
  2. Tap the Capture tab. The circle shows with Note lit and no keyboard. Note is at the top, Voice lower right, Photo
     lower left, and the title "Catch a thought" and Done are on top. The whole circle is on screen with the keyboard
     down.
  3. Tap Voice. The sheet folds to the Voice chip, no keyboard comes up, and the mic is whole on screen. Tap the
     chip, then tap Photo: Take a photo and Add an image are whole on screen.
  4. Tap the chip, tap Note, then tap the field. The circle folds to the Note chip, the keyboard comes up, and the
     field and File it sit above the keyboard. Tap the chip: the keyboard drops and the circle comes back.
  5. With the keyboard down, pull the sheet down by the grabber: it closes. With the keyboard up, the pull does
     nothing, and Done closes it.
  6. On a book, tap Add a note. It opens straight into typing, with the file-to chip naming the book.
  7. Tap Marginalia, choose Question, write a line and tap File it. The note is in the Notebook as a question.
  8. Turn on Reduce Motion in iPhone Settings and repeat steps 2 and 4. There is no animation and the focus behaves
     the same.
  9. **Pass:** every step as written. The felt pass on the circle's look (390 and 1360) is Preston's.
- `docs/checkpoints/fix-b-find-a-book.md`'s push record rode in e38e602, as ruled.
