# LIB, the standard test library: checkpoint

LIB STARTED 15 Dec 2026 on origin/main fb62a20 (praxis-v3.357), branch build/lib-test-library.

The design: `docs/gate-design-note.md` section D (the library) and section H, build 1. Tools only: no served file, no
file under js/, assets/ or netlify/, no sw.js bump; the live app stays praxis-v3.357. Model: Opus 5.5.

## The ruling this build carries (Preston, 15 Dec 2026)

The library is MADE UP and lives in the repo. Nothing in it is copied from Preston's account or any reader's account:
no real shelf, no real note, no real lens. **For the rig, this replaces ruling 83's "the main account is the test
library"** (`docs/checkpoints/p2-seventeenth-sitting-rulings.md:7`; `docs/studio/sequence.md:224-225`). Ruling 83's
order of lanes is untouched, and Preston's own account stays where L11 puts it: the felt pass (the design note's
choice 3). The account prestona255 was not read for this build.

## Stage 0 (read only)

- **origin/main**: `git fetch origin` -> `fb62a2022ddb5346d889d453253d6b91d2a204ce`, "docs: the phone gate and the
  standard test library — design note (builds nothing)"; `git ls-tree origin/main docs/gate-design-note.md` -> blob
  `0b00729`. The note is on it. The branch was cut from it; local main was not used or touched.
- **The governing files, all found**: CLAUDE.md, BETA.md, PROTOCOL.md, docs/FIX-PROTOCOL.md, docs/studio/lessons.md,
  and the agent files in .claude/agents/ (fix-implementer, fix-red-team, praxis-recon, praxis-reviewer, repo-mapper,
  studio-mockup, studio-scan). None missing.
- **The lane and routine**: BETA.md's process lane (RIG, P0, P1 are its rows), sized SMALL ("one stop: the commit
  gate"); docs/FIX-PROTOCOL.md section 5 path B (novel, non-data-loss: HALT with the final pass, then "commit", then the
  separate "push" through tools/promote.ps1). The brief's own stops: the commit gate and the push.
- **The writers the note names**, each found with the signature needed:
  `ensureBookFields(book)` js/state.js:390 · `markBookPending(uid, bookId)` js/state.js:1030 ·
  `captureNote(register, body, activeKey, images, noNav, how)` js/views.js:5272 · `createUserTheme(name)`
  js/state.js:2746 · `assignBookToTheme(themeId, bookId)` js/state.js:2770 · `setProfile(uid, fields)` js/state.js:1703.
  Also used, for parts of section D the note's list does not name: `lensSetWhy(themeId, text)` js/state.js:3218 (the
  why line), `lensKeepExchange(kind, uid, id, rounds, newName)` js/state.js:3231 (the say-back),
  `setRegisterDefault(register, isPrivate)` js/views.js:23184 (the private margin: the per-note switch was removed in
  N1, js/views.js:23060), `ensureUser`, `markBooksDirty`, `saveState`.
- **A finding the build had to meet**: `createUserTheme` and `captureNote` make their own ids and dates from the clock
  and the random source (`genThemeId` js/state.js:2735, `genEntryId` js/state.js:1403). So the library feeds them a
  pinned clock and a fixed random sequence while it writes (below). Nothing disagrees with the note; no writer is
  missing; no app file is needed. No STOP.
- **The suite converted**: `r3` (the book page and its artifact). Its checks depend only on the three books it works
  with, so they become three library books and no earlier check changes; the other suites' checks count their own
  fixtures (b2: twelve books in four categories; y2b: a send byte for byte against v3.356), and converting them would
  change their checks.
- **Files**: `tools/rig/fixtures/library/library.js` (new) · `tools/rig/scenarios/_template.js` · `tools/rig/scenarios/r3.js`
  (setup only) · `tools/rig/README.md` · `docs/checkpoints/lib-test-library.md` (this file) ·
  `docs/checkpoints/y2b-keep-the-reading.md` (the Y2b push record, carried from the main folder, unedited).

## What was built

`tools/rig/fixtures/library/library.js`, loaded into a device by fetch and eval, as y1a, y1b and y2b load their
fixtures. `PraxisLibrary.LOAD` writes the library into the signed-in account (refused when no one is signed in, the
load latches are not open, or the account already holds a book, a lens or a note) and answers its hash and counts.

- **Books (150)**, each as the scan confirm site writes one (js/views.js:10204: the record, `ensureBookFields`, the
  shelf's bookIds, `markBookPending`, `markBooksDirty`, `saveState`), with fixed ids `book_lib_001` to `book_lib_150`,
  an hour apart from T0. The category is written in the record (the app fills it by its classifier; the record field
  is the same).
- **Profile**: `setProfile` with a display name and the first run seen.
- **Lenses (6)** by `createUserTheme` and `assignBookToTheme`; the why line by `lensSetWhy`; the say-back by
  `lensKeepExchange` on a lens of the reader's own.
- **Notes (30)** by `captureNote` (noNav, so nothing renders), `how` cycling typed, spoken, photo, shared and none.
- **The same every run**: T0 = 1767225600000 (1 Jan 2026, 00:00 UTC) is the one constant every date comes from. The
  file reads no clock and no random source; while it writes, the device's `Date.now` answers the time the file gives
  each write and `Math.random` a fixed sequence restarted at each write, both put back when the writing ends, even on a
  throw. The app's id makers then give the same ids every run.
- **The hash**: SHA-256 (first 16 bytes) of every book on the shelf in its order, every lens and note of the account,
  the profile, the note defaults and the pending sets (what waits to be sent: books, lenses, notes), keys sorted, the
  account's id written as `<uid>` (so any account gives the same hash). Kept in the file as `L.HASH`; each suite
  checks it. The pending sets were added after the red-team (below).

How section D was read, where it leaves a choice (none of these is a fork in the note's design; each is the reading
that keeps the record shapes the app itself writes):

1. "17 categories, Uncategorized and blank, one of 26": every one of the 17 holds books, Literary Fiction 26 and the
   other 16 seven each; Uncategorized 6; blank 6.
2. "every status": the five stored values the app reads (reading 60, will-read 30, read 40, and the older want 10 and
   finished 10); shown, they are Reading 60, Will read 40, Have read 50.
3. "a repeated title": two books called "Collected Poems", two authors. Not one book twice: the app's duplicate merge
   would fold that.
4. "books gone": a lens holding three shelf books and two ids that are not on the shelf. `deleteBook` takes a removed
   book out of every lens (js/views.js:10227), so this shape comes only from another device; `assignBookToTheme`
   writes it.
5. "a three-line name": an 85-character lens name. Whether it wraps to three lines at 390 is not measured here; the
   phone gate (PG) measures rooms.
6. "a 404": a same-origin path never served (`/lib-missing-cover/<id>.jpg`), so no outside host.
7. "private": a margin written while the margin default is private, the default then put back (journal notes are
   private by default too, so two notes are private).

## The proof

### The counts (printed by every load; checked against `L.WANT`)

| what | count |
|---|---|
| books / distinct ids / records | 150 / 150 / 150 |
| status (stored) | reading 60 · will-read 30 · read 40 · want 10 · finished 10 |
| status (shown) | Reading 60 · Will read 40 · Have read 50 |
| categories | 17 named, the largest Literary Fiction 26 · Uncategorized 6 · blank 6 |
| covers | 2:3 72 · 3:4 18 · 1:1 12 · 3:2 10 · 1:2 8 · none 15 · a 404 15 |
| titles | 120 characters 1 · a title two books share 1 · no author 1 · Cyrillic, Greek, Arabic, Hebrew, Devanagari, CJK 1 each |
| lenses | 6, holding 40, 4, 1, 5, 5, 6 books · ids not on the shelf 2 · why line 1 · said-back lines 1 · longest name 85 |
| notes | 30: margin 27 · question 2 · journal 1 · margins on 20 books, 5 on one · inbox 3 · private 2 · overlong 1 |
| how | typed 6 · spoken 6 · photo 6 · shared 6 · unmarked 6 |
| profile | first run seen · display name "Lib Reader" |
| waiting to be sent when the load answers | books 150 · lenses 6 · notes 30 |
| in the cloud after the load | 150 books · 6 lenses · 30 notes |

### The hash, run after run (15 Dec 2026, this machine; the final bytes)

| run | account | hash |
|---|---|---|
| `_template` a (hash unset in the file: 6 / 7, the hash line failing as it should) | lib-reader | `sha256:9f5896b7792ed0b588da597006e48cf6` (174,468 characters hashed) |
| `_template` b (unset) | lib-reader | `sha256:9f5896b7792ed0b588da597006e48cf6` |
| `_template` c (hash in the file: 7 / 7) | lib-reader | `sha256:9f5896b7792ed0b588da597006e48cf6` |
| `_template` d, `-MachineReducedMotion` (as GitHub's machine): 7 / 7 | lib-reader | `sha256:9f5896b7792ed0b588da597006e48cf6` |
| `r3`: 33 / 33 | r3-reader | `sha256:9f5896b7792ed0b588da597006e48cf6` |
| a scratch probe suite (not committed) | probe-reader | `sha256:9f5896b7792ed0b588da597006e48cf6` |

The probe also read what is hashed for any trace of the real clock: none (the real time's first five digits, 17973,
absent; no date text); all 297 thirteen-digit numbers lie from 1767225600000 to 1767963660000 (1 to 9 Jan 2026).
Before the red-team change the same proofs ran on the first bytes with `sha256:b17310e524d6b4b9465674cfa96adf31`:
four `_template` runs (one with reduced motion), r3 and the probe, all alike.

### A copy with one writer call removed

Three scratch copies of tools/rig, each with ONE line taken out of library.js (the diff of each kept as
`rig-broken-<name>.diff` beside its log), each run by its own run.ps1 on this tree. Each fails by the library's own lines:

| line taken out | run | fails |
|---|---|---|
| `put(l3, bookId(70));` (the one-book lens's `assignBookToTheme`) | 5 / 7, exit 1 | `T1 the library, by its hash` (got `sha256:7f3e9340c828602936bd0614e9de4ad8`); `T1 the library holds what section D lists` (lensBooks `[40,4,0,5,5,6]`, wanted `[40,4,1,5,5,6]`) |
| `markBookPending(uid, s.id);` | 5 / 7, exit 1 | `T1 the library, by its hash` (got `sha256:84219b8c97a2766f54f52fddf6dd29ec`); `T1 the library holds what section D lists` (pending books 0, wanted 150) |
| `markBooksDirty();` | 6 / 7, exit 1 | `T1 the cloud holds its 150 books, 6 lenses and 30 notes` (got `[0,6,30]`, wanted `[150,6,30]`); the hash is unchanged, since the flag is what sends, not what is written |

What no check can catch: taking out a call whose whole effect another call in the same file repeats. `ensureUser(uid)`
in the book loop (the load has already called it) and the loop's `saveState()` (every later write saves the whole
state again) are such calls; the outcome is the same without them, so no check could tell.

### The empty account

`_template` T0: before any device signs in, the cloud holds no document for `lib-empty`; signed in, its load latches
open, it has no book, no lens, no note, and the first run not seen. PASS both.

### The suites

- `_template` on the library: 7 / 7 (until LIB: 1 / 1).
- `r3` on the library: 33 / 33 (until LIB: 32 / 32; one check added, the library by its hash; no earlier check changed).
- `tools/checks.ps1 -Only _template,r3`, on the first bytes: `CHECKS (only _template, r3; not the full run): 3 of 3 passed, 0 failed`. On the final bytes they ran in the full run below.
- Every other suite, its files unedited: in the full run below.

### The full checks (once, at the end)

`powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1`, on the final bytes, 16 Dec 2026, 34.7 minutes:
`CHECKS: 52 of 52 passed, 0 failed`. Every suite passes, every other suite with its files unedited: b2 231 / 231,
b3 270 / 270, capture-circle 259 / 259, d1a 82 / 82, fb-1a 99 / 99, fb-1a-extras 20 / 20, fix-a 51 / 51,
motion-switch 12 / 12, r2 158 / 158, y1a 66 / 66, y1b 78 / 78, y2a 61 / 61, y2b 72 / 72; and `_template` 7 / 7 and
r3 33 / 33 on the library. `_template` ran on 16 Dec against the hash measured on 15 Dec: the hash held on another
day. (A second full run, on these bytes on 15 Dec, was cut off by the session's end at 50 PASS and no FAIL, before
y2a and y2b; it is not counted.)

## The gates

- **praxis-reviewer** (Sonnet), on the first bytes: PASS, cleared to commit once the full checks line is filled in.
  Its note for Preston: the books are written by the scan confirm site's statements, not one writer function (the app
  has none); disclosed above.
- **fix-red-team** (Sonnet), on the first bytes: no block-commit finding. Its finding 1 was taken up: a copy without
  `markBookPending` passed, because the pending sets were neither hashed nor counted. They are now both (the hash moved
  from `b17310e5…` to `9f5896b7…`), and the two further broken copies above prove it. Its other notes: the first
  broken copy's diff was not kept (now kept, for all three); determinism is proven on this machine and day only, and
  the first GitHub run is the real test; `L.WANT` is typed from section D, not from the generator (as intended);
  r3's three books now carry library statuses, covers and categories (r3 33 / 33).
- A first full checks run, started before the red-team change, was stopped by this session at 38 PASS and no FAIL;
  it ran on bytes that no longer exist and counts for nothing.

## What this build does not do

- None of the phone gate (PG): its seven checks, the old-fault list, the notch switch.
- No suite but `_template` and `r3` loads the library; every other keeps its own fixtures.
- The library carries no artifact, no kept reading, no book description and no ISBN: section D does not list them. A
  suite that needs one adds it after the load, as r3 adds its artifacts.
- BETA.md has no row for LIB or PG (the design note's disagreement 4) and stands at 150 lines, its stated limit; a row
  needs Preston's ruling on where, so this build leaves BETA.md untouched.

## The push (16 Dec 2026) — recorded after the commit; rides the next build
- "commit" (Preston): b9978fd on build/lib-test-library, 6 files, +554 / -10, subject em-dash intact, committed blobs CR=0.
- "push" (Preston) ran `tools/promote.ps1 -Branch build/lib-test-library`, unedited: branch run **#42**
  (id 49834168368) green, `CHECKS: 52 of 52 passed, 0 failed` (commit b9978fd, praxis-v3.357, sw.js LF); main moved
  fb62a20 -> b9978fd, never forced: `PROMOTE: DONE -- main is b9978fd… (run #42 green)`.
  `git ls-remote`: main = build/lib-test-library = b9978fd.
- The library's hash held on GitHub's machine: `_template` and r3 check it against the file's, and both are among the 52
  passed. This answers the red-team's open note (determinism proven on this machine only until the first GitHub run).
- No served file changed, so there is nothing to check live: the site stays praxis-v3.357.
