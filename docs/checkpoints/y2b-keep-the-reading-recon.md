Y2B STARTED 2026-12-15

# Y2b, keep the reading — Stage 0 (read only)

Model: Opus 5.5. Branch `build/y2b-keep-the-reading`, cut from origin/main **6c4c3c6** after `git fetch origin`
(as expected). Version to be: praxis-v3.357 (sw.js reads `praxis-v3.356` today, sw.js:12). Lane: full. Nothing
in the app is edited. The only change in the tree is this file and, carried from before, the uncommitted Y2a
push record in docs/checkpoints/y2a-book-descriptions.md (+10 lines), which rides this build's commit.

## 1. The protocol docs

Found: CLAUDE.md (732 lines), BETA.md (150), PROTOCOL.md (163, v1.3), docs/FIX-PROTOCOL.md (423, v1.4),
docs/studio/lessons.md (249), and the agent files in .claude/agents/: fix-implementer (model inherit),
fix-red-team, praxis-recon, praxis-reviewer, repo-mapper, studio-mockup, studio-scan (all sonnet).
Missing: none. `sh tools/ground-truth`: HEAD 6c4c3c6, hook gate ARMED (core.hooksPath = hooks), FIX-PROTOCOL v1.4.

## 2. origin/main and branches not merged into it

origin/main = 6c4c3c6a63428aa841f00be59adeaa8d2653521e (Y2a). Branches with commits not in origin/main, all old
and none part of the beta queue: audit-hold-22nov (1 commit, 22 Nov, the held audit), seven `claude/*` mockup
branches from 18–27 Jun, mockup/arc-standard (22 Jul), rshelf-mockup (21 Jul). On origin: claude/naughty-bell-cab163
and mockup/arc-standard. Local `main` is stale by design and was not used or touched.

## 3. Where the reading would live, its size, and the rules

**Recommended home: the reader's lens-offers document, `/userLensOffers/{uid}`, as a new field `readings`**
(a list, newest last). It is saved by the app's existing path: `markLensOffersDirty()` (state.js:1318) →
`saveState()` → `saveLensOffersToFirestore` (integrations.js:2801, behind the lensOffersLoaded latch), built by
`buildUserLensOffersDoc` (integrations.js:2789) and merged at sign-in by `applyLensOffersLoad`
(integrations.js:2708). On the device it rides `state.userLensOffers[uid]` (state.js:287, `lensOffersDoc`
state.js:2861), which `saveState` already writes to localStorage whole.

**The Firestore rules need no change.** firestore.rules already reads, for `/userLensOffers/{uid}`: read, create,
update only when the reader is on the list AND `request.auth.uid == uid`; delete only by that uid. No other
reader and no signed-out visitor can read it. Account deletion already deletes this document (integrations.js:2170),
and "Your data" export already carries it (integrations.js:4647).

It does not touch the shelf's document, so the 650 KB room guard (Y2a) and D1a's meter on the six documents are
unaffected. The lens-offers document is not one of D1a's six; I propose a guard of its own (section 9, D3).

**Size, measured** (a synthetic 144-book reading at the lengths the instruction texts allow: 7 groups of 24,
3 movement sentences, 2 open questions, 8 lenses at the 160/110-character caps with 14 books and 4 ideas each,
answers of 500 + 400 + 900 characters; JSON bytes, UTF-8, measured by PowerShell):

| What is kept | Bytes |
|---|---|
| map 2,838 · answers 2,145 · lenses 6,412 · each book's id and known/thin 4,897 · counts ~300 | **16,581** |
| the same plus each book's title and author as they were that day (fork F3) | **25,221** |
| the same plus step 2's close readings (fork F7; not recommended) | 71,147 |

So one reading is about 17 to 25 KB for 144 books; five readings about 125 KB. Answers are kept byte for byte, so
a long answer adds its own length.

## 4. Every way a note is saved today (by file and function)

| # | Way | Where | Proposed stamp |
|---|---|---|---|
| 1 | Capture sheet, Note way (typed) | views.js:29024 `capCommit` → :29051 `captureNote(..., true)` | `typed` |
| 2 | Capture sheet, Voice way (a transcript lands in the field) | mic `onResult` views.js:29687 fills the field; commit as #1 | `spoken` |
| 3 | Capture sheet, Photo way (photos attached) | `capCommit` image path → :29081 `captureNote(..., clean, true)` | `photo` |
| 4 | Text shared from another app (share target) | views.js:29731 `capHandleShareTarget` fills the field; commit as #1 | `shared` |
| 5 | Split a note into several (children) | views.js:29329 `capAcceptSplit` → :29340 `captureNote` | the parent's own way |
| 6 | Undo a split (the note filed again) | views.js:29370 `capUndoSplit` → :29376 `captureNote` | the parent's own way |
| 7 | Book page, Add marginalia (new note) | views.js:21500 `openMarginaliaEditor` → :21551 | `typed` |
| 8 | First-run note | intros.js:342 `captureNote(realReg, body, activeKey, [])` | `typed` |
| 9 | Journal editor | views.js:5613 `openJournalEditor` → :5636 (no caller today, views.js:28961 calls it dead) | `typed` |

Not new notes, so not stamped: the edit (`updateNotebookEntryBody` state.js:3430, which writes only body and
updatedAt, so a new field survives it); the sign-in merge (integrations.js:1320, copies the cloud's entry whole);
the cloud save (`buildUserNotebookDoc` integrations.js:2445, copies each entry whole, so the field survives a sync
round trip); the public seed entries (state.js:4543/4564, `__praxis_seed__`, not a reader's note). No path today
reads a note's text out of a photo: the Photo way attaches photos to typed words, so `photo` means "came through
the Photo way". Old notes get no field and nothing guesses one.

**Field: `how`** on the note, values `typed` | `spoken` | `photo` | `shared` (the deep read already names an
answer's way `how: 'typed'`, deep-read.js:833). Within one Capture note: `photo` if photos are attached, else
`shared` or `spoken` if that text landed in the field since it was last empty, else `typed`.

**THE STOP THE BRIEF ASKS FOR: the field cannot be set correctly without editing the Capture sheet's own code.**
Ways 2, 4, 5 and 6 are known only inside the sheet: the transcript and the shared text are written straight into
the field, the reader may switch ways after dictating (`capSetMode` views.js:28677 keeps the field's text), the
split and its undo re-file later from the sheet's own saved state (`capSplitState.snap`, views.js:29199), and a
draft restored after a reload (`nbDraftSave` views.js:4022 keeps only body and register) has lost how it began.
See fork F4.

## 5. How the page waits for a reply today

`deepReadSendStep` (deep-read.js:179) posts the start, then `deepReadWaitFor` (deep-read.js:229) asks for the reply
with `setTimeout(ask, 4000)` (:277) and, after each "still running", `later()` (:232) checks the 6-minute limit
against the wall clock from the step's start (`t0`, :194) and sets the next timer. Nothing listens for the page
going to the back or returning: while the phone is locked the timer is frozen, and it fires on its own schedule
after unlock (Preston's 13.5 and 12-minute silences). The server keeps a reply 15 minutes from the step's start
(`DR_STALE_MS`, netlify/functions/lib/deep-read-core.js:23); after that a pickup answers 410
`deep_read_expired` (:141) or, once swept, 404 `deep_read_no_job` (:140). Today either one ends the whole run as an
error, and the run had already paid for the step.

All of the stall fix is page-side, in js/deep-read.js. No server file changes.

**Keeping the screen on, on an iPhone** (the Screen Wake Lock API, `navigator.wakeLock.request('screen')`):
- Safari, in the browser: supported since iOS 16.4.
- Installed on the Home Screen: broken from 16.4 until iOS 18.4, whose Safari release notes list
  "Fixed Wake Lock API for Home Screen Web Apps" (WebKit bug 254545). Some bug-thread comments say Home Screen apps
  in the EU lost it in 17.4; that is unverified.
- What it does: it stops the phone dimming and locking by itself. It does not stop the side button, and the
  browser lets go of the lock whenever the page goes to the back, so the page asks again each time it returns
  during a read. The catch-up (asking at once on return) is therefore the real fix for a lock by hand, which is
  exactly Preston's click-path. The report will say whether the screen was kept on: yes, not offered by this
  browser, or refused.

## 6. Forks, each with my recommendation

**F1 — Where the reading lives.** A (recommended): a `readings` field on `/userLensOffers/{uid}`, as in section 3:
no rules change, existing save, load, delete and export paths. Its cost: an older copy of the app on another
device (still on v3.356 until it takes the update) saves this whole document without the field, which would take
the readings out of the cloud until the device that kept them loads again; the merge I propose re-sends any reading
the cloud lacks, so it heals, but for that window a third device would not see it. B: a new document
`/userDeepReads/{uid}`: no older client ever writes it, but the rules must change and you would publish them in the
Firebase console before the push (no rig can prove the live rules), and it needs its own loader, latch, merge, save,
deletion and export entries, about twice the diff.

**F2 — How many readings are kept before the oldest goes.** Recommended: **5** (about 125 KB at 144 books; Y5 needs
at least the one before). Alternatives: 3, or 10 (about 250 KB, in the cloud document and in the phone's storage
beside the whole app state). The merge keeps the newest 5 by date, so two devices settle on the same five.

**F3 — A kept reading when one of its books is removed.** Recommended: the reading stays as it was that day. Each
book is kept by its id with its title and author as they were (the 25 KB row), and #deepread marks a book that is
no longer on the shelf ("no longer on your shelf"). Y3 decides what lens cards do with it. Alternatives: ids only
(17 KB; a removed book shows only as "a book no longer on your shelf"), or take the book out of the reading when it
is removed (changes a record of what Yumi read, and touches the Remove path).

**F4 — The note field and the Capture sheet (the brief's stop).** B (recommended): a small edit to the Capture
sheet's code that changes nothing it looks like or does: `captureNote` gains a sixth argument `how`; the sheet keeps
one variable for the field's way, set when a transcript or shared text lands and cleared when the field empties;
the split's saved state and its children carry the parent's way; the sheet's draft keeps it across a reload. The
capture-circle, fb-1a, b2 and b3 suites must pass unchanged as the proof the sheet behaves the same. A (no edit to
the sheet): `captureNote` reads the sheet's current way at the moment of saving. Known wrong under A: dictated then
switched to Note saves as `typed`; shared text saves as `typed`; split children and their undo take whatever way is
showing then; a restored draft takes the way showing after the reload.

**F5 — "Your data" export.** Recommended: yes, the readings ride the export. Under F1-A this is automatic
(`buildUserLensOffersDoc` is what the export writes); leaving them out would take extra code.

**F6 — What "stopped" means.** There is no Stop button for the deep read today. Recommended: no general Stop in
Y2b (a model call already running on the server cannot be called back; it is paid either way). A read counts as
stopped, and keeps nothing, when the reader taps "End the read" on the reply-deleted message (F8), reloads or closes
the page mid-read, or signs out or changes account before it finishes (the keep checks the signed-in uid equals the
run's). Alternative: add a Stop button that lets the requests in flight finish and keeps nothing.

**F7 — What of Yumi's map is kept.** Recommended: step 1's map (groups with their names and what they ask, the books
standing alone, the movement, the weight, the open questions) and each book's known or thin; step 2's close readings
are not kept (+46 KB a reading), except the step-2 ideas each lens already carries. Alternative: keep step 2 too.

**F8 — A reply the server already deleted.** Recommended: the read pauses at that step, keeping what it has: the
page says, in plain words, that Yumi's reply for step N (its label) was deleted by the server before the page could
pick it up, that the server keeps a reply for 15 minutes, and that nothing has been sent again; it names the error
`deep_read_reply_gone` and offers "Run step N again" (one tap re-sends every lost request of that step, the same
request byte for byte) and "End the read" (keeps nothing). Nothing is re-sent without that tap. Alternative: end the
whole read and offer to start it again from step 1 (simpler, pays for steps already done).

## 7. Decisions I will carry without asking (logged in the build report)

- D1 Hidden time: the page counts time spent in the back (visibilitychange) and leaves it out of the 6-minute limit
  while a reply may be waiting; on return it cancels the pending timer and asks at once. I do NOT add a
  "late timer" guard: y1b Z8 proves the limit by moving the clock while the page is in front, which a late-timer
  guard would read as time away. Residual: a browser that froze the page without telling it would still count that
  time; on return the page still asks at once and takes a finished reply regardless.
- D2 The keep happens on the page's OK path (the Run tap's success), not inside `deepReadRun`, which keeps its
  promise to save nothing (y1b Z9 still proves that). The keep checks the signed-in uid is the run's, then writes
  through `markLensOffersDirty` + `saveState`.
- D3 A guard: if the lens-offers document, measured with D1a's own byte count, would pass 700 KB with the new
  reading, nothing is kept and the page says so.
- D4 The page's sub line "The deep read saves nothing: no lens is offered, nothing is written." stops being true;
  it becomes "A finished read is kept on your account (the last five); no lens is offered and nothing else is
  written." (copy is a contract).
- D5 #deepread shows "Last kept reading", its date and time, and how many are kept, as a read-only text box in the
  page's existing classes; it shows after a reload. No new design.
- D6 Lens note ids (n1, n2 …) are kept as the notes' own entry ids, so they still point at the right note later;
  the reader's thought ids (a1.2 …) are kept, and their words come from the answers kept byte for byte (the
  splitter is deterministic).
- D7 The deep read's gather never reads the new note field, so what is sent to the model stays byte for byte the
  same (proved in the rig against origin/main's bodies).

## 8. The proof plan (rig suite y2b, new, tools/rig/scenarios/y2b.js)

Model and server simulated with the existing tools/rig/fixtures/y1/server-sim.js and y1b-fixtures.js. Each check
named in the brief, run on origin/main first (must fail) and on this build (must pass), plus broken copies: the keep
removed; the answers stored trimmed; the cap removed; the hidden-time subtraction removed; the at-once ask removed;
the reply-gone pause replaced by a re-send without a tap; the wake lock never released on failure; a Capture way
stamped wrong. y1a, y1b and y2a re-run; the capture-circle, fb-1a, b2 and b3 suites re-run for F4-B. What the rig
cannot show: the live Firestore rules (the fake cloud does not enforce them; I will check the rules text is
unchanged and that the app's own read path gives a second reader and a signed-out visitor nothing), and a real
iPhone's lock (the rig drives visibilitychange; the phone is Preston's click-path).

## 9. Estimated diff

js/deep-read.js +10 to 13 KB (keep, last-reading display, hidden time, at-once ask, reply-gone pause, wake lock);
js/integrations.js +1.5 KB (doc builder, merge); js/state.js +0.2 KB (`readings` in `lensOffersDoc`);
js/views.js +1.5 to 2 KB (the `how` stamps, F4-B); js/intros.js +~10 B; sw.js +0 B (v3.356 → v3.357);
tools/rig/scenarios/y2b.js new, about 45 to 60 KB; BETA.md (the Y2 row), the checkpoint files. App code about
+14 to 17 KB in all. js/yumi-brain.js, the instruction texts and netlify/functions untouched.

## 10. Gate agents

This session carries no bar on agents. After your go I will run fix-red-team on this recon (FIX-PROTOCOL §1#8)
before writing a line, and again on the frozen diff before the commit gate (§9).

Sources for section 5: https://bugs.webkit.org/show_bug.cgi?id=254545 ·
https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes ·
https://caniuse.com/wake-lock

HALT — Stage 0 complete; awaiting Preston's go and rulings on F1–F8.

## 11. Preston's rulings (15 Dec 2026) and the recon gate

Rulings F1–F8 as recommended, with F4 limited to stamping (every changed Capture-sheet line listed in the report)
and the note field defined as the way the note's words FIRST arrived (dictated then switched to Note = spoken; a later
typed edit does not change it; a split and its undo keep the original's way; a restored draft keeps its way).

fix-red-team on this recon (FIX-PROTOCOL §1#8): no BLOCK. Anchors all resolve (one nit: `setTimeout(ask, pollMs)` is
deep-read.js:278). Note-save list complete; nothing rebuilds an entry or the lens-offers doc field by field except
`buildUserLensOffersDoc`; nothing sends the bucket or an entry wholesale; Z8 claim holds. Notes taken into the build:
1 Firestore refuses nested arrays and undefined: every reading is objects and flat lists; `readings` defaults to [] in
`lensOffersDoc` and `buildUserLensOffersDoc`; y2b checks no array sits in an array and no value is undefined.
2 `capUndo` refills the field (views.js:29123): `capLastFiled` carries the way; every field writer (28720, 28995, 29037,
29123, 29691, 29758, the account reset ~29550) sets or clears it.
3 Mixed field: settled by the ruling: the way is set only when the field was empty.
4 The photo path files after IndexedDB: the way is taken at `capCommit` time.
5 The merge adds a reading union with its own dirty push on found and absent.
6 F8 pause lives inside `deepReadAsk` (the request's promise waits for the tap), so the pool holds without change; a
sibling's failure ends a paused request. 404 wording does not claim the 15-minute story.
7 D3 measures with `d1aUtf8` on the payload; the keep reports a failed device save (`saveState` false).
8 y2b forces `document.visibilityState`; the broken copy without the subtraction must fail.
9 F1 heal is the stated residual, carried to D1c.
