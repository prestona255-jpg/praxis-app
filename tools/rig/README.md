# The Praxis rig

One behaviour rig, kept in the repo, run the same way by the build chat and by Claude Code, and added to by
every build that touches how the app reads, writes or signs in. It loads the real app (the tree's own
`index.html` and every file it pulls in, byte for byte) into several "devices" at once, gives them one shared
fake cloud in place of Firebase, and drives them through scenarios: reads that fail, a device that is
behind, the app closed before a write lands. Each scenario ends in `check()` lines that read PASS or FAIL.

Nothing here is served to a reader: `tools/` is not part of the app, and changing it needs no `sw.js` bump.
Rig code is not app code: the app's ES3 rule does not bind it.

## Where it came from

FB-1a (the shelf lock and the notes guard, v3.340) was proved twice. The build chat wrote a rig in Python
(`docs/checkpoints/fb-1a-shots/fb1a_rig.py`). The Windows build machine has no Python, so Claude Code ported
its twenty-five scenarios to a page that drives iframes (`docs/checkpoints/fb-1a-shots/rig/`), and added
eight of its own. The chat then ran that page rig unchanged on Linux with the Python launcher here, and read
exactly what Claude Code read. RIG-1 (23 Nov 2026) gave the page rig this permanent home and split it so a
suite is one file. `docs/checkpoints/fb-1a-shots/` stays as the record of what proved FB-1a; it is not run.

## What is here

| file | what it is |
|---|---|
| `driver.html` | the driver page; it loads `core.js` |
| `core.js` | everything that is not a scenario: the shared cloud, the devices, `check()`, `stage()`, `fail_user_reads()`, the log, the runner |
| `scenarios/<name>.js` | one suite per file (`fb-1a`, `fb-1a-extras`, `_template`) |
| `fixtures/library/library.js` | the standard test library, made up (LIB): see The standard test library below |
| `fixtures/y3/y3-fixtures.js` | a made-up deep reading for that library (Y3): six lenses, put through the app's own check and keep; `__y3.keep()` keeps one, `__y3.double()` puts a book on the shelf twice |
| `fixtures/y3/lens-return.js` | what the lens-return suites share (Issues #123): the row, the taps, the saved document, and the bodies of the -sync and -sky suites |
| `fixtures/y3/second-round.js` | what the y5- suites share (Y5a): a reading of eight with three held (`__y3.three` in y3-fixtures.js), its card and door, and the body of the two -sky suites |
| `fixtures/y3/lens-kit.js`, `fixtures/y3/lens-merge.js` | what the forgotten-lens suites share (lost-send build 2): the fingers, the eyes and the saved document; and the two-device cases, one part a suite, so each ends in about a minute and a half |
| `fixtures/y4/talk-kit.js` | what the `y4-` suites share (Y4a): a device with the real function files, the listing answered, her line back, the fingers, `K.broken()` |
| `fixtures/y4/resume-kit.js` | the app really closed and opened again while the server goes on (Y4b): `R.close()`, what was paid for across pages, what the phone and the server still hold |
| `fixtures/y4/sayback-measure.js` | not a suite: about 20 REAL calls that measure Yumi's line back, run once by hand in a browser Preston has signed in; nothing runs it by itself |
| `phone-gate/page.js`, `phone-gate/known.json` | the phone gate's page side (the notch switch, the console.error catch, the probes) and its old-fault list (PG): see The phone gate below |
| `bridge.js` | put into each device's `index.html`: carries the fake's calls, `ev()` and page errors to the driver |
| `fake-firebase.js` | answers the app's request for Firebase: auth, Firestore reads and writes, all routed to the driver's cloud |
| `helpers.js` | `T.*`, loaded into each device after it opens: the app's own write sites, statement for statement (`T.addBook`, `T.note`, `T.editArc`, `T.latches`, `T.pending`, `T.del`, ...) |
| `helpers-guard.js` | put into each device's `index.html`: records every toast in `window.__toasts` |
| `motion.js` | THE reduced-motion switch, `motion('on' / 'off' / 'machine')`, loaded by the driver page before `core.js` (TOOLING, 1 Dec 2026): see Reduced motion below |
| `serve.ps1`, `run.ps1` | the Windows launcher (PowerShell and the installed Chrome) |
| `run.py` | the launcher for machines with Python 3 and Chrome (Linux, macOS); standard library only |

## How to run it

On Windows (no Python needed), from the repo root:

    powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite fb-1a -Tree . -Label "HEAD" -Out rig-fb-1a.txt

Optional: `-TimeoutSec 900`, `-Chrome <path to chrome.exe>` (else the usual install folders are tried),
`-MachineReducedMotion` (Chrome is started with `--force-prefers-reduced-motion`, so this machine answers as GitHub's
Windows machine does: reduced motion on. For trying a suite against that machine before a push; Checks never passes it).

On Linux or macOS:

    python3 -I tools/rig/run.py --suite fb-1a --tree . --label HEAD --out rig-fb-1a.txt

Optional: `--timeout 900`, `--chrome <path>`, `--rig-dir <folder holding driver.html>`.

`-Tree` / `--tree` is any folder holding the app's `index.html`: the repo root, or a `git archive` copy of an
older commit (`git archive <sha> | tar -x -C <folder>`) to read the same suite against code before a fix.
The log is written as the run goes; its last lines are the summary and `RIG-DONE`. Runs take from seconds
(`_template`) to about three minutes (`fb-1a`). Only one run at a time: every run uses ports 8800 to 8806.

## The contract between a launcher and the page

`run.py`, `run.ps1` and `serve.ps1` are written to this; a third launcher would be too.

- Ports: 8800 serves the driver page; 8801 to 8806 serve the tree, one port per device, so each device is its
  own origin with its own localStorage.
- The page is opened at `http://localhost:8800/__rig/driver.html?suite=<name>&label=<text>`, in headless
  Chrome with a fresh profile.
- Routes, on every port: `/__rig/<path>` answers the file `tools/rig/<path>`; any path holding
  `/vendor/firebase/` answers `fake-firebase.js` when it also holds `firebase-app-compat` and the empty script
  `/* rig */` otherwise; `/` answers `/__rig/driver.html` on 8800 and `/index.html` on the others; every other
  path answers that file of the tree, byte for byte, or 404. The tree's `index.html` alone gets the header
  `Content-Security-Policy: default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:` and, straight after
  `<head>`, the two script tags for `/__rig/bridge.js` and `/__rig/helpers-guard.js`. Every answer carries
  `Cache-Control: no-store`. `POST /__rig/log` appends its body to the log.
- Just before the summary the page prints `rig: messages from a gone page: N answered offline, M answered with the signal`:
  how many of the cloud's answers went to a page already closed or replaced by a reopen (D1A-RIG-RACE, 21 Dec 2026).
- The page's last two lines are the summary, `<label>: N / M passed, F failed` (followed by
  `, then STOPPED in [Sx]` when a scenario threw), and `RIG-DONE`.
- A launcher exits 0 when `RIG-DONE` was printed, the last summary line reads "0 failed" and the run was not
  stopped; 1 when a check failed or the run stopped; 2 when `RIG-DONE` never came within the timeout (900 s
  unless told), or when a rig server already answers on port 8800 before the run starts (another run, or one left
  behind: its log would take this run's lines). The log is read while the server appends to it, so it is read
  with the writer's writes allowed, and Chrome and the server are stopped however the run ends (27 Nov 2026).
- `run.ps1`: `powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite <name> -Tree <folder> -Label <text> -Out <log file>`
- `run.py`: `python3 -I tools/rig/run.py --suite <name> --tree <folder> --label <text> --out <log file>`

When the suite named has no file, the page says so in one line, prints `RIG-DONE`, and the launcher exits 1
(there is no summary line, so the run is not clean). It does not wait for the timeout.

## Reduced motion

GitHub's Windows machine has reduced motion ON; this laptop has it off. Two pushes in a row (B2, B3) went red because
each suite switched it its own way. Now there is one switch, `motion(mode)` in `motion.js`, and every suite uses it:

- `await d.ev(motion('on'))` forces reduced motion on, `motion('off')` forces it off, whatever the machine has;
  `motion('machine')` puts everything back. Each answers `{ mode, machine, rules, own, css, js, real }`: `machine` is
  the machine's own setting, read from the browser before anything was forced.
- It switches the stylesheets (every `@media` condition naming prefers-reduced-motion made always true or always
  false, its own text kept and put back) AND the app's direct reads (`window.matchMedia` answers the forced setting
  for a reduced-motion query; views.js and yumi-ui.js read it that way). `hand.js` reads it once at load, before any
  suite can switch, so the Shelf sky keeps the machine's own setting. Known limit (1 Dec): a `<style>` the page
  adds after it has loaded has its rules rewritten, but Chrome was not seen to restyle its elements after a switch;
  the app's own sheets do switch. The answer comes after two frames, as a promise `d.ev()` waits on.
- A check line compares `motionTook(r)` with `motionWant(mode, r)`: on → css and js true; off → both false; machine
  → every rule's own text, the real matchMedia, and css and js equal to the machine's own setting.
- A focus or close check that depends on motion runs once forced on and once forced off, so every machine proves both.
- No suite keeps a copy: `tools/checks.ps1`'s "guard one-motion-switch" fails when any other file under `tools/rig/`
  writes a media rule's text (`.mediaText =`) or replaces `matchMedia`. The suite `motion-switch` proves the switch
  itself on whatever machine runs it.

## One room at a time

While working, run only the suites you touched, through the checks script so the guard runs too:

    powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1 -Only b2,b3

Its last line reads `CHECKS (only ...)`. Before a commit stop the build's quick set is run in this same way
(PROTOCOL.md 9, ruled 31 Dec 2026); the full `tools/checks.ps1` runs on GitHub at the push. A suite that fails is run
once more alone and that run decides; the run names it on its `AGAIN ALONE:` line (ruled 1 Jan 2027).
## How to add a suite

Adding a suite is adding one file. Nothing else changes: not `core.js`, not either launcher.

1. Copy `scenarios/_template.js` to `scenarios/<build>.js` (letters, digits, `-` and `_` in the name).
2. The file calls `rigSuite(async function () { ... })` once. That function is the suite: it opens devices,
   drives them, and calls `check()`. If it throws, the run stops and the summary says in which `stage()`.
   `core.js` prints the summary line and `RIG-DONE`; the suite does not.
3. Run it: `-Suite <build>` / `--suite <build>`.
4. Commit it with the build. Suites stay: a later build runs the earlier suites too.

What a suite has to work with, all declared by `core.js` and in scope in the suite file:

- `rig.device(name)` gives a device (`phone`, `laptop`, `newphone`, `tablet`, `spare`, `guestphone`, one
  port each). On a device: `await d.open(wait)`, `d.close()` (the app closed, storage kept),
  `await d.sign_in(uid, wait)`, `await d.ev('<js run in the app>')` (returns its value), `await d.waitFor('<js>', ms)`,
  `await d.wait(ms)`, `d.errors` (its page errors).
- `rig.cloud`: the shared cloud. Read it with `books(uid)`, `book(uid, id)`, `notes(uid)`, `arcs(uid)`,
  `sub(uid, id)`, `arts(uid)`, `lens_names(uid)`, `user_docs(uid)`, `sets(dev, col)`, `docs`, `log`.
  Bend it with `rig.cloud.offline.add(dev)` (reads and writes fail; `offline.delete(dev)` gives the signal back IN ORDER:
  every message the device's page sent while it had no signal, even from a page closed since, is answered offline first,
  and a write sent with signal before a close still lands; D1A-RIG-RACE, 21 Dec 2026), `fail_user_reads(rig, dev, on, cols)`
  (reads fail, for every user collection or only `cols`), `rig.cloud.slow[dev] = ms` (a failing read answers
  only after `ms`).
- In a device: `T.*` (`helpers.js`), `__rigSignIn(uid)` (a sign-in event), `__rig.gets` (reads per collection),
  `__rig.reauths`, `__rig.authDeleteFails`, `__rig.authDeleteMs`; `localStorage` `rig_auth_delay` (ms before
  the sign-in event at start-up) and `rig_auth` (the account that event brings).
- `check(name, got, want)` compares deeply (key order ignored; `null` and `undefined` equal). `stage(id, title)`
  starts a scenario. `get`, `sorted`, `allTrue`, `J`, `sleep`, `print` are helpers.
- End a suite as `fb-1a` does, with the page-errors check across every device, so a page error fails the run.

The scenario ids and the check names are the record: a later build that changes one says so. If a suite
needs a helper the others will want, it may keep its own helpers in its file; moving one into `core.js` or
`helpers.js` is a change to every suite and is proved by re-running all of them.

## What a suite must imitate

A rig is kinder than the app unless it is made not to be. Every build that touches how the app reads, writes
or signs in says in its prompt which of these its suite exercises:

  1. A read that fails SLOWLY, seconds after it was asked, with the reader acting meanwhile (the cloud's slow
     setting; fb-1a S15, S23).
  2. A sign-in event that arrives AFTER the app is already up as the cached reader (rig_auth_delay; S20).
  3. The app writing BY ITSELF: the shelf sort's stamp, a cover lookup landing, a lens getting its look (S19;
     fb-1a-extras X7).
  4. A second device that is BEHIND the cloud (S1, S11).
  5. The app CLOSED before a write lands (S3, S4, S13).
  6. A read that fails for ONE collection only (S2, S10, S21).
  7. A retry already in flight, and a second sign-in event for the same account (S12, S18).

## What no rig can show

How long the real Firebase library takes to give up on a read, and that a write queued offline is sent when
the connection returns; the keyboard; Safari's toolbars; the installed app. Those stay with the live check
after a push and with Preston's phone.

## The standard test library

`fixtures/library/library.js` (LIB, 15 Dec 2026; `docs/gate-design-note.md` section D) is one made-up reader's library
that any suite can load: 150 books (17 categories with one of 26, Uncategorized and blank; the five stored statuses; a
120-character title, a title two books share, a book with no author, titles in six other scripts; covers as data:
images at 2:3, 3:4, 1:1, 3:2 and 1:2, 15 with none and 15 that answer 404, no outside host), 6 lenses (40 books; an
85-character name; one book; two books no longer on the shelf; a why line; a say-back), 30 notes (margins on 20 books,
5 on one; two questions, a journal note, the inbox, an overlong note, a private margin; each way a note arrives, and
unmarked) and an empty account (`PraxisLibrary.emptyUid`) that nothing writes. All of it is made up (Preston's ruling of
15 Dec 2026): nothing is copied from Preston's account or any reader's.

It is written through the app's own writers, never by setting state directly, and it is the same every run: fixed book
ids, every date from one constant, and the app's own id makers fed a pinned clock and a fixed random sequence only while
it writes. It hashes what it wrote, the pending sets included (the account's id written as `<uid>`, so every account gives the same hash) and the
suite checks that hash against the one kept in the file. A build that changes what the app's writers write ON PURPOSE
moves the hash: it puts the new one in the file and says so.

    (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());   // PraxisLibrary
    const lib = await P.ev(PraxisLibrary.LOAD);   // P signed in, its load latches open, its shelf empty
    check('the library, by its hash', lib.hash, lib.want);
    check('the library holds what section D lists', lib.counts, lib.wantCounts);

`_template` loads it (and checks the empty account); `r3` reads its book page on it. Every other suite keeps its own
fixtures.

## The phone gate

`scenarios/phone-gate.js` (PG, 16 Dec 2026; `docs/gate-design-note.md` sections A, B, C, E, G) is one suite like the others,
so `tools/checks.ps1` runs it on every build-branch push, and alone with `tools/checks.ps1 -Only phone-gate`. On the
standard test library and its empty account it opens every beta room (Home, Shelf, a category, a book with a short and with
the 120-character title, Search, Notebook, a note, Lenses, a lens, You, What Yumi sees, About, #deepread), with each sheet
open (Yumi's panel, Capture in each of its ways, Find a book, Manage, the Details card, the Remove ask, the lens sheet, and from Y3 the sky room with a lens card at half and at full height), at
390 x 844 and 320 x 568, in every mood the app's Mood row offers (read at each run; each switch proved by html[data-mood]),
and measures seven checks: a field under 16 px, a fixed or sticky layer, a target under 44 px, sideways scroll (also at 360,
430, 760, 900, 1024 and 1360), Yumi's flower over a control the reader cannot scroll out from under, a page error (the
bridge's and every console.error), and Back losing its place (the Shelf, the Notebook, a category and a lens).

- It runs with reduced motion forced on (`motion('on')`, so every sheet is settled when measured, on every machine), with
  the notch switch on (`__pg.notch(true)`: every `env(safe-area-inset-*)` in the app's sheets and inline styles read as
  47 px top, 34 px bottom), and with no outside host (the lookups answer at once with nothing; any other request is
  refused and fails the run). It gives the library's reader the yes to Yumi (the flower and her panel need it).
- Today's faults are in `phone-gate/known.json`, one line per check, room, state and thing (tag and class, never pixels);
  width and mood are not part of a line. A fault on the list passes. A fault not on it fails, one line each:
  `FAIL phone-gate <check> <room> <width> <mood> <element> <measurement>`. A line on the list whose fault no longer
  appears prints as `GONE phone-gate ...` and still passes: the build that fixed it removes the line. **Any build may
  remove a line; adding one needs Preston's ruling, named in its report.** With the list empty the run also prints every
  fault it saw in the list's own form (`SEEN-LIST`), for the baseline only.
- A state, a Capture way or a Back row the gate could not open fails the run (a state not opened proves nothing).
- What it cannot see stays with Preston's phone walk (note section F): the keyboard, Safari's toolbars, the installed
  app, real sync, a dropped connection, a finger, WebKit's drawing. Two rig limits: the headless Chrome draws a 15 px
  scrollbar (at 390 the page is 375 wide), and a console.error the app makes while it loads, before the suite puts its
  catch in, is not caught (uncaught errors at load still are, by the bridge).

## The suites today

| suite | what it proves | reads at RIG-1 (HEAD `aaaa875`, v3.340) |
|---|---|---|
| `fb-1a` | FB-1a: S0 to S24, the build chat's scenarios (S24 runs after S21) | 99 / 99; on `3ce6a7b` (before FB-1a) 22 / 46 then STOPPED in [S11] |
| `fb-1a-extras` | FB-1a: X0 to X7, Claude Code's own (the composers, Undo, the timer steps, the real sort and lens render) | 20 / 20 |
| `d1a` | D1a (v3.341): a to h, the brief's (offline edits kept across a close, the rulings on which edit wins, the switch, the merge's artifact site, the size meter); i, j, k, Preston's additions (an edit before the sign-in event, one collection's read failing, a save sent but never acknowledged); l to o, Preston's ruling at the commit gate (an artifact whose book is gone, and a sub-theory whose arc is gone, stay deleted; a note is kept; D1a's memory cleared on an account switch and a wipe). Imitates behaviours 2, 3, 4, 5 and 6 | 82 / 82; on `0b0a730` (before D1a) 43 / 82 |
| `r3` | R3 (v3.343), the book page and its artifact, driven through the rendered pages: s, the artifact's words edited on its page and "This moved me" turned on, both with no signal, kept across a close and on a second device; r, an Edit that clears every word (or leaves spaces) is refused; a to d, Preston's R-4 rulings of 26 Nov (an artifact with a title and no words offers "Open it", its words go in by Edit and are kept; "Write your artifact" refuses a title and no words; Write with words still saves on the new page, with the switch off and on the earlier page). Imitates behaviour 5. From LIB (15 Dec 2026) on the standard test library: Books S, E and W are three of its books, one check added (the library, by its hash) | 32 / 32; with the R-4 fix taken out 21 / 32; on the library 33 / 33 |
| `motion-switch` | TOOLING (1 Dec 2026): the shared reduced-motion switch, M0 to M6 (on, off, back to the machine's own; the app's own reads; a sheet added later: its rules rewritten) | 12 / 12 here, and 12 / 12 with `-MachineReducedMotion`; with ON, OFF or restore broken on purpose, M1, M2 or M3 and M4 FAIL |
| `_template` | the smallest suite that works; from LIB (15 Dec 2026) on the standard test library: T0 the empty account is empty before its first run, T1 the library by its hash and its counts and in the cloud, T2 a book added beside it, T9 no page errors | 1 / 1; from LIB 7 / 7; copies of the library each missing one writer call (an assignBookToTheme, markBookPending, markBooksDirty) 5, 5 and 6 / 7 |
| `phone-gate` | PG (16 Dec 2026), the phone gate: PG0 the list, the library, the switches, the moods and Capture's ways read from the app; `M <mood>` every room and state at 390 and 320, sideways at six more widths, Back on four rooms; `E` the empty account before its first run; PG9 nothing left the machine, every state opened, the notch switch in force, every check measured something, the library unchanged; PG1 to PG7 no new fault per check. 312 visits, 205 to 294 s here | with `known.json` empty 389 new faults (0 field, 249 layer, 120 target, 16 sideways, 1 flower, 0 error, 3 back); with it written 35 / 35, three runs and one with `-MachineReducedMotion` alike (0 new, 0 gone); seven scratch trees, one planted fault each, each 34 / 35 by one FAIL line of its own check; one known fault fixed: GONE printed, 35 / 35 |
| `look-1a` | LOOK-1a (17 Dec 2026), lettering and shapes, on the standard test library: every beta room the gate opens, and Capture, at 390 and 1360 in every mood; F one typeface (every element drawing words in DM Sans; DM Sans 700 loaded and the greeting in it), I no italic but Yumi's own words (by name) and the reader's own emphasis, E the reader's emphasis italic in a note's body and the writing canvas, G Home's lens names over a full turn of the sky (no name over two lines, the 85-character name cut at two with an ellipsis, a name that fits whole, at 390, 320 and 1360; none meets the greeting at 390 and 320; the lens's own page shows the name in full), S the phone ladder at 390 and today's sizes kept at 1360, R the corners (round things still round), H Home's Yumi row and "Where you left off", L the Shelf's ledges, C the stand-in covers, N the Notebook trims, Y You (a 46-character name in full), K the one scale value at 1.15 and back; it gives back the yes to Yumi and the display name it changes | on `12f9ab4` (before LOOK-1a) 44 / 306; on the build 306 / 306; with the fix round's E and G (17 Dec), on the build as first staged 326 / 355, after the fixes 355 / 355 |
| `look-1b` | LOOK-1b (19 Dec 2026), Evening and the sky, with LOOK-1c's brown page (22 Dec: V reads all 23 of Evening's page values and its dark form controls, that a Day reader's form fields are light before any stylesheet, and the three Evening-only rules, About's diagrams, the placeholders and typed text in a profile field; every name in the light rooms' list computes there what `:root` computes in Day, 34 names in 3 rooms; the first and third rules are put back with the list in V), on the standard test library, at 390 and 1360 in Day and Evening: W the Mood row reads Evening and Day, no reader-facing "Night", theme-color per mood; V Evening's own values (E2), and with exactly those set back to Day's every element in every room computes Day (inheritance, no second set), nothing reads prefers-color-scheme; both passes read back to back once the room has finished drawing (no image still loading, every lazy cover asked for; the same element count over two reads; every sky held at its frame) and matched element to element by key (path by tag, class and place among like siblings), an element in one pass and not the other failing by name (the push of 20 Dec, run #48); B the band on the Shelf, Search, Lenses, the Notebook and About (solid to 12px under the title block within 1px, a 64px fade, no canvas, no new sky, lettering on the solid part 4.5 to 1, nothing without its own ground in the fade, the top bar see-through; none at 1360), the rooms left out each printed with what would sit in the fade; Y You (the sky to the top, the name in full, no dark block, the stats line; at 1360 and with ?sky=brown the name on the page); F the foot (E3) and its rows measured and printed; T the Notebook tabs 12px; R E8, the lens title (W3) and the 120-character book title; C all text in Evening, beside Day; M the band still; K --type-scale 1.15 report | on `7038b9c` 303 / 398; on the build 398 / 398 (20 Dec, after the run #48 fix); on LOOK-1c 405 / 405 (broken copies fail by name only: without the first two rules and the Day script line, 2; without the typed-text rule and with one light-room value altered, 3) |
| `rig-close` | D1A-RIG-RACE (21 Dec 2026, ruled A1): what `d.close()` and the signal mean. C0 a note with signal; C1 a write sent WITH signal, the phone closed before the cloud took it: it lands; C2 a write sent with NO signal, the phone closed and the signal given back before the cloud took it: it does not land (the race that failed d1a d1 and d3 now and then), and it is sent at the next load; C3 the signal cut again at once stays cut, and given back the open phone's write lands. Imitates behaviour 5 | 11 / 11; on the core.js before A1 8 / 11 (C2: the write sent with no signal lands; neither count exists) |
| `y3` | Y3 (23 Dec 2026), Yumi's lens cards and the sky room, on the standard test library with a made-up reading and no model call: S the step texts by hash, X the explanation's checks, A the apostrophe, C readings that draw no cards, D the hand-off and the card, E every decision, Undo, Done, Escape, Back and a reload mid-way against the saved document, F after, M the merge's order on two devices both ways, N the settle's other cases, Q the quick offers and the quick read, L contrast in Day and Evening, 320, computer width and reduced motion, Z nothing else changed. Broken copies are made by changing one part of one function's own text and putting it back. Close the other device before measuring one (stage L says why). Imitates behaviours 1, 3, 4 and 5 | 131 / 131; on `3badb17` (before Y3) 7 / 57 then STOPPED in [E] |
| `lost-send` | lost-send build 1 (23 Dec 2026), the real function files in a device and no paid call: L1 to L3 THE PROOF TABLE (a failed send at step 2, at step 3, a lost reply at each: the read is kept, paid calls and counts both nine), L4 and L5 every answer or send dropped, then Try again, L6 a send that hangs, L7 to L9 the server alone (the background call refused, copies crossing, one landing after the confirm), L10 ten minutes on, L11 the page in the back, L12 to L14 the pauses and their buttons, L15 who may send, L16 what is sent; B1 to B3 the answer codes: the words case by case, a new reading with a slip, a saved one on every surface and in the talk-back, the saved bytes unchanged. Eight broken copies. The sim's `onStart`, `failBg`, `patch` and `held` are described in `fixtures/y1/server-sim.js` | 69 / 69 (Y4a added three, L15b); on 2b2f34b 12 / 66; the three on e3075be 0 / 3 |
| `y4-talk` | Y4a (24 Dec 2026), the conversation, no paid call: D the door, who gets it and what is not drawn under it, R the room (exact text, one nudge, back by a dash, Skip, End), N a redraw while typing, K the draft (a reload, another account), V what is on the screen at 390 and 320 in both moods and above the keyboard. Six broken copies | 51 / 51; on e3075be 2 / 51 |
| `y4-read` | the same build, the read: E one start, kept once, the screen lock, #deepread refused, a waiting reload, F every ending and pause, the count's own 503, X another device's reading, three skips, an account change mid-step, a run ended mid-step, a phone that cannot store, a sheet left open, a deletion. From Y4b also: the read going on in another room, another reading during the questions, a look that fails from Begin. Twelve broken copies | 57 / 57 (Y4b); on ea94ce0 45 / 57 |
| `y4-consent` | the same build: S the sheet word for word with the shelf's own numbers, B the real request bodies against it (planted Journal, Inbox, private, name), W more to send than it said, by id, Y no notes shared; from Y4b, what was added meanwhile is left out. Four broken copies | 22 / 22 (Y4b); on e3075be 4 / 21 |
| `y4-sayback` | the same build: L every shape her line may not have, a failure and silence, T a line too late for its place, C a code in it; the known limit printed. Three broken copies | 21 / 21; on e3075be 3 / 21 |
| `y4-hold` | Y4b (25 Dec 2026), the server, no paid call: A erased once collected, B 24 hours and not before, 15 minutes for an unfinished job, C only the account that asked, D discard before, during and after, and a store that does not say when. Broken copies | 22 / 22; on ea94ce0 9 / 22 |
| `y4-resume` | the same build: the read begun at Begin; the app really closed during each of the three steps and opened again; the daily limit and the next day; nothing sent twice, no paid reply lost. Broken copies | 20 / 20; on ea94ce0 6 / 20 |
| `y4-asks` | the same build: W the reader typing in another room, T a dropped send refused before its second try, C what stops her when something changed and what does not. Broken copies | 24 / 24; on ea94ce0 3 / 24 |
| `y4-keep` | the same build: a part that failed bought alone, what is on the phone, another account, no room, seven days, Stop, the yes taken back, a deletion, a stop with no connection. Broken copies | 21 / 21; on ea94ce0 7 / 21 |
| `lens-return`, `lens-return-more` | the lens sky you can return to (Issues #123, 25 Dec 2026), no model call: D the row, the tap on a Later lens, the order, the end card, Undo, Done, browser Back; W Keep it and Not this against a first arrival's saved document, and Later, Done, Escape, Back and a pull writing nothing; Q the older quick lenses, C no call to a model, N a first arrival as it was, R a decision made elsewhere under an open card. Six broken copies | 30 / 30 and 26 / 26; on 31b1632 3 / 30 and 8 / 26 |
| `lens-return-sync-phone`, `lens-return-sync-laptop` | the same build, two devices with no signal: Not this and a lens let go on the laptop, Later again on the phone, each coming back first; the phone's own decisions beside them; a Later that writes, caught | 5 / 5 each; on 31b1632 2 / 5 each |
| `lens-return-sky-evening`, `lens-return-sky-day` | the same build: 7, 8, 9, 12 and 20 lenses over a full turn of the ring at 390 by 844, 390 by 664 and 320 by 568, none behind the card; the row's contrast; a sky with rows, caught | 22 / 22 each; on 31b1632 1 / 22 each |
| `y5-second` | Y5a (31 Dec 2026), the second round: A the card and its words for three, two and one; B Later, Not this, Undo, Keep it, Done, Escape, a restart; C the ends of both rounds; D the door, a late redraw, a decision made elsewhere; E a held lens without words; F counts past five; G a lost offer made again; H no model call, no new field. Six broken copies | 47 / 47; on 31eec42 8 / 47 |
| `y5-second-sync` | the same build, two devices with no signal, each deciding held lenses, either one back first | 12 / 12; on 31eec42 3 / 12 |
| `y5-sky-evening`, `y5-sky-day` | the same build, the sky with 5, 7 and 9 lenses at 390 by 844, 390 by 664 and 320 by 568 over a full turn, a card open and the end card, first arrival and return visit: one name, the others dimmed, nothing on the flower or under the card, a full sky at the end; near colours; Undo; the card's own background; the place function put back, Home's and You's skies unmoved. Four broken copies | 57 / 57 each; on 31eec42 8 / 57 each |
| `y5-page` | the same build: covers that fail in two places, the page's message over the sky's Undo, the fold's arrow, Yumi's flower and the lens sheet. Two broken copies | 9 / 9; on 31eec42 1 / 9 |
| `card-title` | lost-send build 2 (24 Dec 2026), the card's title: computed sizes in the room and on a card set aside, both moods, 390, 320 and 1360; a 120-character name with her question and two lines in sight; contrast; the end card keeps its title | 21 / 21; on 0b4bc34 7 / 21, measured with the suite as it stood then |
| `forgotten-lens` | the same build, on one device: A forget and back as a card, B every Undo, C an older reading's lens stays gone, D the lenses forgotten before v3.363 and a lost offer, E a refused lens whose books left | 31 / 31; on 0b4bc34 12 / 31 |
| `forgotten-merge-phone`, `forgotten-merge-laptop` | the same build, two devices apart then back, the one named coming back first, and either document last to arrive | 9 / 9 each; on 0b4bc34 5 / 9 each |
| `forgotten-stale` | the same build: S a stale tab over a refusal, X two broken copies (the mark deleted, the old offer left), V the join carries `v`, with a broken copy | 13 / 13; on 0b4bc34 6 / 13 |
| `forgotten-clock-ahead`, `forgotten-clock-behind` | the same build: the laptop's clock a day wrong, both orders of coming back. The rows record what wins, which is not always what a reader expects: the table is in the checkpoint | 7 / 7 each; on 0b4bc34 3 / 7 each |

D1a changed one fb-1a check, as the record: S13 used to record the known limit "the EDIT reverted to the
cloud copy (BR-03, next build)"; from D1a it records the edit kept, on the device and in the cloud. And S22: it recorded the artifact of a
book deleted on another device as kept; from D1a (Preston's ruling of 24 Nov) that artifact stays deleted.

The d1a suite bends the cloud from inside its own file, for its own scenarios only: a write can be
applied while its answer is lost (d3, k2), and a set over 1,048,576 bytes is refused with the service's
message (h). `core.js` is unchanged.
