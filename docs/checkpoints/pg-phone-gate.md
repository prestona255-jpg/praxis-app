# PG, the phone gate: checkpoint

PG STARTED 16 Dec 2026 10:48 CST on origin/main b9978fd (praxis-v3.357), branch build/pg-phone-gate.

The design: `docs/gate-design-note.md` sections A (the seven checks), B (the old-fault list), C (what it visits), E
(when it runs), G (the failure line) and H, build 2, with the rulings the brief carries (one suite in the page rig on
every build-branch push; removing a list line is free, adding one is Preston's; every mood read from the app; the
flower only where the reader cannot scroll out from under; the standard test library and its empty account). Tools
only: no served file, no file under js/, assets/ or netlify/, no sw.js bump; the live app stays praxis-v3.357.
Model: Opus 5.5.

## Stage 0 (read only)

- **origin/main**: `git fetch origin` -> `b9978fd6853f3eb9d1a015135694211385b84282` ("LIB THE STANDARD TEST LIBRARY —
  ..."); `git ls-tree origin/main tools/rig/fixtures/library/` -> `library.js`, blob `f584c37`. The library is on it.
  The branch was cut from it (`git checkout -b build/pg-phone-gate origin/main`, upstream then unset); local main was
  not used or touched. The main folder's uncommitted LIB push record (the end of
  `docs/checkpoints/lib-test-library.md`, +10 lines) came across unchanged and rides this build. The reviewer's note
  under `.claude/agent-memory/` is ignored by `.gitignore:42` (`.claude/*`) and stays unstaged.
- **The governing files, all found**: CLAUDE.md, BETA.md, PROTOCOL.md, docs/FIX-PROTOCOL.md (v1.4),
  docs/studio/lessons.md, and the agent files in .claude/agents/ (fix-implementer, fix-red-team, praxis-recon,
  praxis-reviewer, repo-mapper, studio-mockup, studio-scan). None missing. `sh tools/ground-truth`: HEAD b9978fd, hook
  gate ARMED, FIX-PROTOCOL v1.4, seven agents.
- **The lane and routine**: BETA.md's process lane (RIG, P0, P1 are its rows; the note calls it the process lane),
  sized SMALL; docs/FIX-PROTOCOL.md section 5 path B (novel, non-data-loss): HALT at the commit gate with the final
  pass, then "commit", then the separate "push" through `tools/promote.ps1 -Branch build/pg-phone-gate`.
- **What the rig gives each check** (the page rig: a device is an iframe on its own port; `tools/rig/core.js`,
  `bridge.js`): 1, 2, 3 and 4 are computed style and geometry in the device (`d.ev`); 5 is `elementFromPoint` with the
  flower (`#yumi-bloom`, js/yumi-ui.js:21) hidden a moment; 6 is the bridge's `pageerror` messages
  (`tools/rig/bridge.js:39-46`, kept per device in `d.errors`) plus a console.error catch put in by the suite; 7 is
  the hash router and `history.back()` in the device. The two switches are page-side code, as `tools/rig/motion.js`
  is: no change to core.js, bridge.js or either launcher. No check needs more than the note says, with three limits
  named here and in the report: (a) a console.error the app makes WHILE IT LOADS comes before the suite can put the
  catch in (the device is another origin, so nothing can be put in earlier without editing bridge.js, which every
  suite loads); uncaught errors at load are still carried by the bridge; (b) the rig's headless Chrome draws a 15 px
  scrollbar, so at 390 the page is 375 px wide (the note's own G line reads "page 375"); a phone's scrollbar draws
  over the page; (c) the flower and Yumi's panel need the yes to Yumi, which the library does not give, so the suite
  gives it after the load (through `setProfile`, as capture-circle, y1a, y1b and y2b do); the library and its hash are
  untouched.
- **What it reaches, read from the app**: the router's rooms (`renderRoute`, js/views.js:508; #home, #books,
  #category/<label> via `cpHash` js/views.js:31320, #book/<id>, #search, #notebook, #note/<id>, #lenses, #lens/<id>,
  #profile (the You tab, index.html:103), #yumi-sees, #about, #deepread); the moods from the Mood row
  (`_pfMoodRow` js/views.js:26066, `data-act="mood-..."`; `praxisSetMood` js/views.js:26060 treats any name but day as
  night, so each switch is proved by html[data-mood]); Capture's ways from its own buttons
  (`#capSheet .capdoor-mode[data-mode]`, js/views.js:28550); the states' openers as the earlier suites tap them (b2:
  `.shelf-manage-btn`, `.sh3-add`; b3: `#bk4-drow`, `#bk4d-remove`; capture-circle: the tab bar's Capture tab; the lens
  sheet: `.lx-lrow` on #lenses, js/views.js:30558; Yumi's panel: a tap on the flower, js/yumi-ui.js:1563).
- **Nothing disagrees with the note or a ruling; no app file is needed. No STOP.** One naming note for the BETA.md row:
  BETA.md:60 already has a row with the id PG (Preston's 25-step phone walk; the note's disagreement 4).
- **Files**: `tools/rig/scenarios/phone-gate.js` (new, the suite) · `tools/rig/phone-gate/page.js` (new, the two
  switches and the probes) · `tools/rig/phone-gate/known.json` (new, the old-fault list) · `tools/rig/README.md` (its
  section and its row) · `BETA.md` (one row for LIB and PG) · `docs/checkpoints/pg-phone-gate.md` (this file) ·
  `docs/checkpoints/lib-test-library.md` (the LIB push record, carried unedited). `tools/checks.ps1` picks up every
  suite in tools/rig/scenarios/ by itself (`tools/checks.ps1:263, 305-310`); whether it needs a change for the
  gate's run time is settled by the measured time below.

## What was built

- **`tools/rig/scenarios/phone-gate.js`**, the suite. Setup (PG0): the old-fault list read and checked (every line a
  known check, a room, a state and a thing with no pixel figure, none twice); the library loaded on the `phone` device
  and checked by its hash and counts; the page side loaded; reduced motion forced ON through the shared switch
  (`motion('on')`, so a sheet is settled when measured and GitHub's machine and this one measure alike); the lookups
  stubbed as b2 and b3 stub them, and any request to another host refused and counted; the per-room intro panels passed
  as the earlier suites pass them; the yes to Yumi given (the flower and her panel need it); the notch switch proved (the
  tab bar 24 px taller, the flower 24 px higher). Then, for every mood read from the Mood row (stage `M <mood>`): every
  room and state at 390 x 844 and 320 x 568 (checks 1 to 6), Capture in each way read from its own buttons, Back on the
  Shelf, the Notebook, a category and a lens, and every room at 360, 430, 760, 900, 1024 and 1360 for sideways and
  page errors. Then the empty account on a second device (stage `E`) before its first run, the nine rooms it has, at 390
  and 320, every mood. (Its first run covers the Mood row: the hit-tested tap reads "covered by div#ij-stage", so
  there the row's own button is clicked, its own handler, and the switch must give the html[data-mood] the library's
  tap gave; it does, both moods, every run.) Then the verdict (PG9): new faults fail by section G's line, known ones pass, gone ones are named.
- **`tools/rig/phone-gate/page.js`**, the page side, loaded into each device after it opens: the notch switch
  (`__pg.notch`), the console.error catch (`__pg.catchErrors`), the four probes of checks 1 to 4 (`__pg.probe`), the
  flower probe (`__pg.flower`), a hit-tested tap (`__pg.tap`, `__pg.tapAt`, `__pg.tapLabel`), and a settle wait
  (`__pg.settle`: two frames, then 150 ms with no node, text or class change, at most 2.5 s).
- **`tools/rig/phone-gate/known.json`**, the old-fault list: an `about` line, then one JSON object per line
  (`check`, `room`, `state`, `thing`).
- How each check is measured, as the note's section A has it, with the choices the build made:
  - *field*: visible (a box, not hidden by visibility or a zero opacity up its tree) and on screen; computed font-size < 16.
  - *layer*: every element in the body whose computed position is fixed or sticky and that has a box (on screen or
    not: a closed layer is a layer).
  - *target*: visible and on screen (a thing in a fixed layer must be where the screen is: the closed Capture sheet
    570 px below is not; a thing in the page must be where the page reaches and not cut away by a box that hides its
    overflow); a link drawn inline with words of its own block beside it is excused.
  - *sideways*: `scrollWidth > clientWidth + 1`; the thing named is the element reaching furthest right that no
    scroller and no fixed box clips.
  - *flower*: the flower and all its parts hidden from sight and from hit-testing a moment (a style in the page,
    removed at once); at its centre and four corners the control under it is found; every scroller under that point is
    run to its end and the point read again; only a control still there counts.
  - *error*: the bridge's page errors and every console.error since the last visit, by their first line.
  - *back*: the row 60% of the way down the room's rows (of those drawn across the screen) scrolled to mid-screen and
    tapped where it is drawn; on a lens, its cover first, then its "Open the book"; Back by `history.back()`; a fault
    when the hash or the scroll (more than 50 px) does not come back.
- A thing's name: `tag#id` when it has an id (an id holding a five-digit run is made at run time and is not used),
  else `tag.firstclass`, else the nearest named ancestor, " > ", and the tag.

## The red-team pass (fix-red-team, Sonnet, 16 Dec, read only, on the frozen suite before the proofs)

`RED-TEAM: no BLOCK findings, 9 NOTEs.` It re-derived: no motion-guard pattern in either new file; both the G line
and `check()`'s FAIL line match `tools/checks.ps1`'s Fail-Lines (`^\s*(FAIL\b|STOPPED\b)`), so they reach GitHub's
notes; no app file in the diff; the notch regex misses no `env(safe-area-inset-*)` in assets, js or index.html; run
time against run.ps1's 900 s default (checks.ps1 passes no -TimeoutSec, so 900 s, not `$RigTimeoutSec` 1000, is the
real limit).

Taken into the suite (all four then re-run; the proofs below are on the final bytes):
- NOTE 3 (a check could pass by measuring nothing): PG9 now fails unless the phone visits looked at fields and
  targets, found layers, saw the flower shown, and ran every Back (2 widths x 4 rooms x each mood). Measured: 126
  fields, 3,374 targets, 996 layers, the flower shown on 72 visits, 16 Backs.
- NOTE 4 (a settle wait that runs out is silent): every settle is counted and the ones that ran out at 2.5 s are
  printed. Measured on the final bytes: 808 settles a run, 0 to 7 ran out (steady 0, 0, 1; reduced motion 1; the plants 0 to 7).
- NOTE 8 (that the gate writes nothing was a claim): PG9 compares the cloud's copy of the library at the end with the
  copy after the load. The first run of that check FAILED, and the instrument said why: the app fills a lens's own empty
  fields by itself, its defaults when the lens is opened (origin "yours", empty why, q, lists; 56 fields on the 40-book
  lens) and its look (`look: null` -> a look, two lenses; README behaviour 3, "a lens getting its look"). The check now
  holds books and notes byte for byte and every value a lens held; a lens field empty (absent or null) at the load may
  be filled and is counted (58), never failed. A lens added or removed still fails.
- NOTE 9 (a known line could name a room or state never visited, and sit forever as GONE): PG0 now fails on one.

Carried as residuals (not changed; named in the suite's header and here):
- R-1 (NOTE 1) A GONE line passes, so a fixed fault that comes back before a build removes its line passes too.
  Section B says "printed"; making GONE fail would make every fix build also a list build. Preston's call if wanted.
- R-2 (NOTE 2) The key leaves out width and mood (section B's format): a known thing in a known room and state that
  goes wrong at another width or mood, a worse overflow of the same element, or a second element with the same tag and
  first class is not new.
- R-3 (NOTE 6) A console.error the app makes while it loads, before the suite's catch is in, is not caught; uncaught
  errors at load are (the bridge). Errors are put on the visit that next reads them.
- R-4 (NOTE 7) The outside-host guard covers fetch and XMLHttpRequest, put in after sign-in; an image, script, socket
  or beacon to another host is not refused. None is known: the library's covers are data: and local 404s.
- R-5 (NOTE 5) The settle wait watches nodes, text and a few attributes, not CSS transitions; reduced motion is forced
  on, and the steadiness runs below are the test of it.
- Minor: the notch regex reads one level of brackets inside an `env()` fallback (none deeper exists today); the wait
  for the library's 150 books in the cloud goes on after 30 s, but the new PG0 count check then fails.

## The proofs (all on the final bytes; logs in the session scratchpad, not committed)

Every run: `tools/rig/run.ps1 -Suite phone-gate`, this machine (reduced motion off unless said), 16 Dec 2026.

### The baseline: the list empty, on b9978fd (praxis-v3.357)

With `known.json` holding no line the suite FAILS: 389 new faults, 312 visits. Per check, beside the note's counts on
v3.357 (the note counts THINGS; the list keeps one line per room and state):

| check | note (things) | this gate: things | lines (room-states) |
|---|---|---|---|
| field | 0 | 0 | 0 |
| layer | 16 | 23 | 249 |
| target | 31 | 33 | 120 |
| sideways | 2 | 2 | 16 |
| flower | 0 (at page end) | 1 | 1 |
| error | 0 | 0 | 0 |
| back | 1 (3 rooms not measured) | 3 | 3 |

Its lines are the list: `tools/rig/phone-gate/known.json`, 389 lines, written from that run's `SEEN-LIST` line and
nothing else.

### Lines beyond the note's starting counts (each a ruling for Preston: adding a line is his)

- **layer, 7 things beyond the note's 16** (the note's 16 are all here: status strip, tab bar, flower, Capture's
  scrim, sheet and toast on every room; the Shelf's select bar, head bar, Manage backdrop and sheet; the Notebook's
  three sticky heads; You's panel host; Yumi's panel; Find a book's sheet):
  - the empty account's first run, on all 9 rooms it has (27 lines): `div.intro-journey` fixed 375 x 844 at 0,0;
    `div.ij-actionbar` fixed 375 x 176 at 0,668; `button#ij-back` fixed 38 x 38 at 12,14 (390, night).
  - `div.kit-card` Book / Details and Book / Remove, fixed 390 x 789 at 0,55; `div.kit-layer` Book / Remove, fixed
    390 x 844 (390, night).
  - `div.lx` Lenses / Lens sheet, fixed 375 x 505 at 0,340; `div.lx-scrim` Lenses / Lens sheet, fixed 375 x 844 (390,
    night).
  - The note's 16 things also appear in states the note did not open (Capture voice and photo, Details, Remove, the
    lens sheet, the empty account): 249 lines against the note's 126 room-states.
- **target, 33 things against the note's 31.** The note names its counts by room and not by thing, so the two cannot be
  matched one for one. Things in rooms and states the note's table does not name, each with its measurement (390,
  night): `button#ij-skip` 142.7 x 21 and `button.ij-dot` 6 x 6 (the empty account's first run, 9 rooms each);
  `button#capPhotoCam` 106.5 x 35 and `button#capPhotoLib` 112.2 x 35 (Notebook / Capture photo); `button.sh3-bname`
  145.5 x 27.6 (Shelf, Shelf / Manage, Shelf / Find a book); `button.r1-side-b` 161.5 x 40 (Search; 169 x 40 on the
  empty account); `button.art-may-switch` 48 x 28 (What Yumi sees).
- **flower, 1 beyond the note's 0**: Lenses / Lens sheet, 390, night: `button.pill` under the flower at its centre
  (330,709), the control 339 x 44. The lens sheet's pill sits at the sheet's foot under the flower, inside the sheet,
  where no scroll moves it out.
- **back, 2 beyond the note's 1** (the note could not reach these rooms): Notebook, 390, night: `Notebook > note > Back`,
  left at 721, back at 0 (320: 937 -> 101); Lens, 390, night: `Lens > book > Back`, left at 720, back at 603 (320:
  858 -> 754). The Shelf's (Issue #66), now measured on a row scrolled mid-screen: left at 748, back at 421 (320:
  944 -> 630). The category holds (452 -> 452; 320: 548 -> 548).
- field, sideways, error: nothing beyond the note. Sideways is the note's two: `ul.app-nav-list` at 760 (861 px, page
  745) and 900 on all 14 rooms (Issue #67), and `textarea#deepread-a1` on #deepread (399 px, page 375; the full and
  the empty account).

### The list written: it passes

`known.json` 389 lines -> 35 / 35 passed, 389 seen, 389 on the list, 0 new, 0 gone.

### Seven planted faults, one per check (scratch trees from `git archive HEAD`, one line changed each, not committed)

| check | the plant (one line, in the scratch tree only) | the run | its one fault line |
|---|---|---|---|
| field | `#yumi-input{font-size:14px !important}` in components.css | 34 / 35, PG1 failed | `FAIL phone-gate  field    Home / Yumi  390  night input#yumi-input  14 px (needs 16)` |
| layer | `.note-back{position:sticky !important;top:0 !important}` | 34 / 35, PG2 failed | `FAIL phone-gate  layer    Note  390  night a.note-back  sticky 157 x 15 at 20,137` |
| target | `#fb-done{min-height:0 !important;height:30px !important}` | 34 / 35, PG3 failed | `FAIL phone-gate  target   Shelf / Find a book  390  night button#fb-done  58.5 x 30 (needs 44)` |
| sideways | `.note-back{display:inline-block !important;min-width:560px !important}` | 34 / 35, PG4 failed | `FAIL phone-gate  sideways Note  390  night a.note-back  580 px (page 390)` |
| flower | `@media (min-width:380px) and (max-width:759px) { body:has(.note-back) #yumi-bloom{bottom:0 !important} }` | 34 / 35, PG5 failed | `FAIL phone-gate  flower   Note  390  night a.tabbar-tab  under the flower at its top left (325,803), the control 60 x 50` |
| error | `console.error("PG planted fault");` first in `openLensSheet` (views.js) | 34 / 35, PG6 failed | `FAIL phone-gate  error    Lenses / Lens sheet  390  night PG planted fault  console.error` |
| back | `window.setTimeout(function () { window.scrollTo(0, 0); }, 200);` first in `renderCategoryPage` | 34 / 35, PG7 failed | `FAIL phone-gate  back     Category  390  night Category > lens > Back  left at 452, back at 0` |

Each fails by its own line and its own check's FAIL, and by no other line (columns shortened here; the log pads them).
Two first plants were wider than one fault, and the gate read them rightly; they were narrowed and run again: the
flower moved at every phone width covered the You tab at 390 and the Capture tab at 320 (two lines, two different
controls); a console.error in `renderNoteSurface` fired on the Note room and on Back from the Notebook, which taps a
note (two lines, two visits).

### One known fault fixed: printed as gone, and the run passes

Scratch tree with `.art-may-switch{min-height:44px !important;min-width:44px !important}`: 35 / 35, 388 seen, 0 new,
1 gone: `GONE phone-gate  target   What Yumi sees  button.art-may-switch  on the list, not seen this run: the build
that fixed it removes this line`.

### Steady

Three runs here and one with `-MachineReducedMotion` (as GitHub's machine): each 35 / 35, 389 seen, 389 on the list, 0
new, 0 gone. Their fault sets are therefore identical, each equal to the list. Across all 12 final runs (these four, the
seven plants, the fixed copy) the only differences in fault lines are the planted and the fixed ones. No line came
and went.

One reading did come and go, in the setup and not in a fault line: the tab bar's height read AT ONCE after the notch
switch rewrote its 45 rules was the old 66 px in 1 of 17 runs before the change below, and 4 of 12 after (steady1,
steady2, field, target). Instrumented: at that moment the page's own token already reads
`--tabbar-h: calc(56px + max(10px, 34px))`; after two frames the bar reads 90 in 12 of 12. The tab bar carries no
transition (`assets/components.css:17764-17769`), so the cause is not known; it was not reproduced in 20 fresh pages
by a scratch suite (20 of 20 took at once). What was done, without widening anything: PG0 reads after two frames and
prints the immediate miss with the page's state (`NOTCH read at once ...`), and every phone measurement now checks the
switch is in force (PG9, `--tabbar-h` naming 34px): 0 misses in all 12 runs. The flower's lines (which depend on the
bar's height) were identical in all of them.

### Time

The gate here: 205, 206, 225 s (steady), 226 s (reduced motion on), plants 206 to 294 s (the slowest had 7 settle waits
run out at 2.5 s; 0 to 7 of 808 in a run). run.ps1's 900 s limit is 3 times the slowest.

### The full checks, once, at the end

`powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1` on this branch's working tree, 13:37:06 to
14:15:36 (38.5 minutes): **`CHECKS: 53 of 53 passed, 0 failed`** (52 before this build, and `rig phone-gate`, 223.1 s,
35 / 35). Every other suite and harness with its files unedited (`git diff --stat` holds no file under
tools/rig/scenarios/ but the new one, and no fixture). The summed check times: 38.45 minutes with the gate, 34.7 without
it (the brief's 34.7 reproduced). **The gate adds 3.7 minutes here** (223 s). On GitHub's machine it is not measured
until the branch's own Checks run (the note's estimate was 10 to 14 minutes there).

### BETA.md

One row added after Y2 (the brief's; taken at the chat's recommendation, Preston may overturn it at the commit gate),
and lines 4 and 5 (two history sentences) joined into one line so the page stays at 150 lines. No word removed. The id
`LIB-PG`, because `PG` is already the id of BETA.md:60's row, Preston's 25-step phone walk (the note's disagreement 4).

### The gate agents

- fix-red-team (Sonnet): no BLOCK, 9 NOTEs (above).
- praxis-reviewer (Sonnet), read only, before the CHECKS line: **PASS**, conditional on the CHECKS line (now 53 of 53).
  It re-derived the scope (no file in js/, assets/, netlify/, sw.js or the library), known.json equal line for line
  to the baseline run's SEEN-LIST, no pixel figure in a thing, no mood name in the code, the logs for every claim here.
  Two of its findings corrected in this file: the settle figures (now 808 and 0 to 7) and the empty account's covered
  Mood row (now said in What was built).

PG BUILT 16 Dec 2026 14:20 CST, about 3 hours 30 minutes from the start (10:48). Not committed: awaiting "commit".

## The push (16 Dec 2026) — recorded after the commit; rides the next build
- "commit" (Preston): 12f9ab4 on build/pg-phone-gate, 7 files, +1429 / -2, subject em-dash intact, committed blobs CR=0.
- "push" (Preston) ran `tools/promote.ps1 -Branch build/pg-phone-gate`, unedited: branch run **#44**
  (id 49896853595) green, `CHECKS: 53 of 53 passed, 0 failed` (commit 12f9ab4, praxis-v3.357, sw.js LF); main moved
  b9978fd -> 12f9ab4, never forced: `PROMOTE: DONE -- main is 12f9ab4… (run #44 green)`. One GitHub read answered 504
  and the script retried inside its limit. `git ls-remote`: main = build/pg-phone-gate = 12f9ab4.
- The gate on GitHub's machine: the job's "Run every check" step took 35 min 35 s (20:26:48 -> 21:02:23 UTC), against
  32 min 15 s on run #42 (LIB, the run before, without the gate): about 3 min 20 s added there (the note estimated 10
  to 14). The per-suite time on GitHub is in the job's step summary, which needs a signed-in account; not read.
- The gate passed on GitHub's machine (reduced motion on there): its 389-line list held, 0 new, as here.
- No served file changed, so there is nothing to check live: the site stays praxis-v3.357.
