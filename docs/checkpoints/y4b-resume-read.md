# Y4b a read that survives closing the app (praxis-v3.365): the plan against Y4a as committed

25 Dec 2026. Branch `build/y4b-resume-read`, cut from origin/main `ea94ce0` (confirmed). No app code written. Plan: y4-conversation.md
("Y4b", :215). Its rulings stand. Costs are the estimate for a 220-book shelf (y1-deep-read-engine.md section d), not measured, unless said.

Protocol docs found: CLAUDE.md, PROTOCOL.md (v1.4), docs/FIX-PROTOCOL.md (v1.4), BETA.md, .claude/agents/fix-red-team.md, praxis-reviewer.md.
Missing: none. Drift, not changed: praxis-reviewer.md expects lumen-amber.css at 14,681 bytes; the locked file is 11,953.

## Differences
| # | The plan or the go says | The code, or another ruling, says |
|---|---|---|
| D1 | Steps 1 and 2 start at Begin (ruling 2A) | Three skips give the quick read and no full charge (ruling 7A, the go). Steps 1 and 2 are about $1.40 of about $1.75, and can finish before the third skip |
| D2 | The go speaks of a server function change | The plan names no server file. The server drops a finished reply at 15 minutes (deep-read-core.js DR_STALE_MS), so a longer close loses a paid step; the go says none is paid for twice |
| D3 | Stored steps are dropped after 24 hours | The daily limit resets at midnight UTC, up to 24 h away: a reader back the next evening would find them gone |
| D4 | One fingerprint of EVERY input, the answers too; any change means reading everything again | At Begin there are no answers. And one book or note added while the app was closed would pay for every step again |
| D5 | An open request "is picked up" on return | talk.js: "No read starts without a tap" |
| D6 | The run starts at Begin | deepReadRun takes the answers at its start and goes through step 3 (:1112); talkEnter (:289) shows the read, not the questions, whenever a read is going; talkDoor does the same |
| D7 | The run waits for the answers | deepReadOwn would hold the screen awake, hide the new-version bar and block #deepread for as long as the reader leaves the talk open |
| D8 | (nothing) | The gather is frozen at the run's start. The gap between it and step 3 was minutes; it becomes as long as the talk. A note made private in between would still be sent in step 3 |
| D9 | The door's words are frozen | "Three questions about you. Then I read your whole shelf": she will already be reading. Left as it is |

## Settled without a ruling (none departs from one)
- D4: each stored reply carries the fingerprint of its own request; the answers belong to step 3's only.
- D6: the questions come first in the room and on the door while any is open; the read shows after the last answer. A pause or the daily
  limit met during the questions is told after the last answer; the questions never stop.
- D7: with nothing in flight and answers still open, the run ends and the owner lets go; the last answer starts it again from the stored steps.
- D8: what may be sent is checked again before every request.
- Store first, then confirm. If the device cannot store a reply, it is not confirmed, and the read goes on in memory.
- Stored only for the talk, per account, `praxis_read_<uid>` (the deletion sweep finds it by the uid). Never the note texts.
- Cleared when kept, when stopped by the reader, and after a read with no lens (so #114 is as today). Kept after a failed keep.
- The fresh look at the lens document (C1) runs at Begin and at every resume. The sheet comes before all of it.

## Corrected after fix-red-team on this list (25 Dec 2026, 13 findings; 2, 3 and 7 checked in the code)
- The fresh look and the check for another device's reading run before EVERY start, before step 3 too, not only at Begin and resume.
- D2: the 15 minutes run from when the job is made, not from when it finishes. The figure is Y1a ruling 1 (4 Dec), so changing it is Preston's.
- "Back to Lenses" calls talkStop (talk.js:562): it must not clear the stored steps. Only "Stop the reading" does.
- The last Send joins a read already going (today it is refused, talk.js:432). Three skips end the run and clear the store.
- Each request's whole hold (key, first-sent time, job, which attempt) is on the device BEFORE the send; the one re-ask is not renewed by a reopen.
- A run that is over never writes the store: checked by the run's own flag and the signed-in account, at every write and confirm.
- A failed step during the questions waits, like a pause; the field is never replaced. A paused run lets the owner go while questions are open.
- Two tabs share one store: steps are merged one by one, and the store is read again before any paid question. A residual stays (two tabs at once).
- General yes withdrawn: stored steps are erased at once. A full device: the read goes on in memory, as in Y4a.
- Residual: an app update that changes Yumi's instructions makes stored steps unusable; the reader is asked first.


## Rulings, Preston, 25 Dec 2026
1. What starts at Begin: step 1 only. Step 2 starts at the first sent answer.
2. The server holds an uncollected reply up to 24 hours and erases it as soon as the phone has it. Replaces the 15 minutes of 4 Dec
   (Y1a ruling 1). Condition 1: every line that tells a reader or Preston how long is found first; if a line a reader can see becomes
   untrue, stop and bring it with proposed words. Condition 2: rig checks that fail on origin/main and pass here for (a) erased once
   collected, (b) gone after 24 hours and not before, (c) collected only by the account that asked. Rig proof only (Issues #117).
3. The phone keeps finished steps seven days.
4. Shelf changed partway: carry on with what she began with, additions left out. If something she was given is edited, removed or made
   private, or "reads along" is turned off, nothing more is sent and the reader is asked before a new read.
5. App reopens: it collects a waiting reply; the next step waits for a tap on Continue.
6. Leaving during the questions: no new step is sent; replies on their way are kept; Continue picks it up.
7. The words, one change. Under the read: "You can use the rest of Praxis. If the app closes, I can go on from where I stopped when you
   come back." Shelf changed: "Something I was reading has changed since I began. I would need to read your shelf again from the start."
   with "Read it again" and "Stop the reading". Added to the daily limit line: "What I've read so far is kept on this phone."
   Before "You can use the rest of Praxis" ships, a rig check proves a read goes on while the reader is in another room; if not, stop.
No objection to the four "unless you object" items. The door's words stay (Issues #121). The say-back measurement (#115) holds the commit.
Two limits recorded: two tabs at the same moment can pay twice; an app update that changes Yumi's instructions asks before starting over.

## Condition 1: every line that says how long the server keeps a reply (searched 25 Dec 2026)
A reader can see it, and it becomes untrue:
- js/deep-read.js:1445, on #deepread (no link leads there; any account can type it): "The server keeps a reply for 15 minutes from when
  the step was sent". Proposed: "The server keeps a reply for up to 24 hours from when the step was sent". Awaiting Preston.
A reader will see it once it ships (draft, not in the app):
- The privacy page draft, "Where it goes", Netlify row: "a long reply may wait there briefly until your app picks it up". "Briefly" is
  no longer true, and the reply waits in Google Firebase (Firestore), not at Netlify. Proposed: Netlify "Requests on their way to Yumi";
  Google Firebase, added: "a long reply waits there until your app picks it up, for up to 24 hours". Awaiting Preston; draft untouched.
Told to Preston: BETA.md:72 "or after 15 minutes". Corrected in this build.
Code comments (corrected in this build): js/deep-read.js:253, :399; netlify/functions/deep-read-sweep.mjs:2;
  netlify/functions/lib/deep-read-core.js:9, :11, :23, :146, :171, :184; netlify/functions/lib/deep-read.js:32, :36, :111.
  Suite labels: y1a.js:16, :156, :165; y1b.js:175; y2b.js:18, :376; lost-send.js:119.
Dated records, left as history: lost-send-recon.md, y1-deep-read-engine.md, y2b-keep-the-reading*.md, y4-conversation.md.
Searched, no server time: the consent sheet and the first-run yes (views.js), the talk's sheet (talk.js:171), What Yumi sees and About in the
  app, their design drafts, the terms, the consent copy, the deep reading design, design/praxis-conversation.html.

## The corrected plan
Server (netlify/functions/lib/deep-read-core.js, deep-read.js, deep-read-sweep.mjs)
- Two clocks, both from createdAt. A FINISHED reply (done, error) and the empty marker: 24 hours. An UNFINISHED job (queued, running):
  still 15 minutes, since a background function cannot outlive that; past it, pickup and a repeated start say expired/gone as today.
  Without this a job whose function died would read "still working" for a day.
- The sweep deletes at 24 hours by createdAt. An abandoned unfinished job holds no reply and goes then too. No new index is needed.
- Confirm still empties the reply at once. The owner rule (drOwns) is unchanged. Still never holds the request, notes or answers.
Phone (js/deep-read.js, js/talk.js)
- `praxis_read_<uid>`: { v, uid, t0, what she was given as ids + fingerprints, never note text, one entry per request: its fingerprint, its
  hold (key, first-sent time, job, attempt) and, once in, its reply }. Written before each send; kept seven days from t0.
- Reply in: store it, then confirm. If it cannot be stored, do not confirm; go on in memory as Y4a.
- Begin (after the sheet's yes): step 1. First sent answer: step 2. All answered: step 3, whose request carries the answers.
- Before EVERY send: the yes still stands, "reads along" and each given note and book unchanged, the store re-read, a fresh server look at the
  lens document. A change stops the read with ruling 7's words; nothing is sent.
- Reopen: collect what waits (free), then wait for Continue. A repeated start uses the same key, so it is one count and one call.
- Three skips after Begin: end the run, clear the store, today's quick read. Step 1 already sent is the only cost.
- Clear the store when: kept, "Stop the reading", no lens found (#114 as today), the yes withdrawn, account deleted (open jobs confirmed
  first, so their replies do not wait out the 24 hours). Keep it after: a failed keep, "Back to Lenses", failures, the daily limit.
- With nothing in flight and questions open, the owner lets go (screen lock, update bar, #deepread).
- Every write and confirm checks the run is not over and the signed-in account is the run's.

## fix-red-team on the corrected plan, 25 Dec 2026: BLOCK (3), 7 to fix in the build, 5 residuals. All three blocks checked in the code
STOPPED before code. Open, for Preston:
- R1 (block 1). What counts as "edited" in ruling 4. The gather is rebuilt from today's shelf at every start (deep-read.js:1119), so it
  must be rebuilt from the stored ids; then a rule is needed for reading status, "moved me", a looked-up description, lenses and values.
- R2 (block 3). A part that failed is stored as failed, so Try again would replay the failure for seven days. Correction: drop only that
  part and buy it again on the tap. It pays for that one part a second time.
- R3. Stop, or deleting the account, while a part is still being read: the server refuses a confirm (409), so the reply would wait up to
  24 hours, under a delete screen that says everything goes (views.js, _pfOpenDeletePanel). Correction: a server "discard".
- R4. The two lines of Condition 1. The #deepread proposal is corrected: an unfinished part still expires at 15 minutes.
Settled, block 2: while a question is open, nothing new is sent unless the talk is on screen: step 2, its unsent groups, and re-asks.
Fixed in the build:
- A refused send that made no job (daily limit, 403, 413, consent, sign-in) clears its hold; otherwise the next day reads as a lost part.
- Collecting on reopen is pickup only. A repeated start sends the notes again, so it needs the tap and the checks, on every retry too.
- Stored but unconfirmed replies are confirmed on the next open, and before any clear. Unstorable ones are confirmed when the run ends.
- Clear also when another device has read, and at a new Begin. Expired stores are swept at app start for every account on the phone.
- The replies are dropped from the store before the reading is saved, so the store cannot fill the phone and make that save fail.
- Where the phone could not store, the new promises are not shown; the line approved in Y4a ("Keep the app open until I finish.") stays.
- A reply already made when a note turns private is still used: nothing more is sent.
Residuals: a note made private on another device is not seen by an app left open; an answer edited after step 2 began and then three skips
costs step 1 and step 2; the new-version reload can come while the reader is typing (the draft survives).
A read does go on in another room (views.js:581, talk.js:228): read in the code, still to be proved in the rig.

## Rulings on the stop, Preston, 25 Dec 2026: "All, and fix draft"
R1 A: she asks before starting over only when a title, an author or a note's words change, a book or note is removed, a note is made
private, or "reads along" is turned off. Status, "moved me", category and descriptions do not stop her. Step 3 uses that day's lenses
and values. R2 A: Try again keeps the good parts and buys only the failed part again, on the tap. R3 A: a server "discard", so the reply
of a stopped or deleted read is never kept. R4 A: both lines as proposed; the privacy line goes into the draft as a suggestion.

# AS BUILT (25 Dec 2026, on ea94ce0, praxis-v3.365, nothing committed)

**The server function change is proven in the rig only.** Deep reads are off on previews (Issues #117), so it has not run for real: not on
Netlify, not against the real Firestore. **The say-back from Y4a is still unmeasured (Issues #115).** It held this build's commit until the ruling at the foot of this file. It cannot
be run from this computer; the script is `tools/rig/fixtures/y4/sayback-measure.js`.

## What it does
- Server: a finished reply is held 24 hours and erased when the phone has it; an unfinished job is given up at 15 minutes. New op `discard`:
  same owner rule, never counted, empties a job at once whether finished, running, queued or not there yet. The reply is written only onto a
  job exactly as it was claimed.
- Phone: `praxis_read_<uid>`, seven days: ids, fingerprints, holds and her replies. Reply stored first, confirmed after. No room: memory only,
  not confirmed until the end, and the old line "Keep the app open until I finish." stays.
- Begin sends step 1. The first sent answer lets step 2 go. All three closed lets step 3 go. Three skips: ended, discarded, the quick read.
- Before every send, a second try of the same one too: the yes, the shelf she was given, the draft, the room. Before each step that sends, a
  fresh look at the cloud, which never draws the page again.
- Reopened: pickup only. Everything else waits for Continue.
- "Stop the reading", the yes taken back and an account deletion discard; the deletion waits for it, 5 seconds at most.
- Another device's reading that comes while a question is open is told after the last answer; nothing more is sent.
- #deepread now says: "The server keeps a finished reply for up to 24 hours from when the step was sent, and gives up on an unfinished one
  after 15 minutes" (R4, with the red-team's correction).
- A resumed read whose shelf changed asks first, even when her last reply is already in; a read still running uses a reply already made.
- After a failure on the last step the door says "Yumi’s reading is paused", Continue (words already on the door), no longer "Your answers are ready".

## The daily limit, in calls and dollars (estimates for a 220-book shelf, not measured)
The limit is 300 calls per account per UTC day; pickups, confirms and discards are never counted. A read started at Begin and abandoned
before any answer: 1 call, about $0.30 to $0.36. Abandoned after one answer: about 10 calls, about $1.40 at most (fewer if the reader leaves
sooner). Nothing more is spent after leaving. A whole read: about 11 calls, about $1.75 (measured on 144 books: $0.98 and $1.11).
Coming back within seven days spends only what is left to do.

## Reviews
- fix-red-team on the diff: BLOCK, one block, three to fix. The block, checked in the code: the look before step 2 and step 3 ended in a full
  redraw of whatever page the reader was on, so half-typed words elsewhere were lost. Fixed (`quiet`), and proven by a broken copy that loses them.
  Also fixed: a connection lost behind the questions was told as "I couldn’t finish this reading"; a check that could pass without its break; three
  cases without a check; the server's last write when Firestore does not say when the claim was made. Second look: no BLOCK.
- praxis-reviewer: PASS, four findings, all taken: a discard that could not be sent was forgotten (R3 was kept only with a connection); another
  device's reading moved the reader off an open question; the #deepread sentence was not recorded; two y4-read checks had lost strength. Second look: PASS.

## Residuals
- Two tabs at the same moment can pay twice. An app update that changes Yumi's instructions asks before starting over. (Both ruled 25 Dec.)
- "Stop" with no connection: the discard is remembered on the phone (`praxis_drop_<uid>`, job ids only, a day at most) and told when the
  connection is back or the app is next open. If the app is not opened again within the day, or the yes was taken back with no connection and
  is not given again, the reply waits out the 24 hours.
- If another device's reading comes during the questions and the reader leaves before the last one, that draft has no door back; the reading is there.
- The yes taken back on another device: this phone's copy goes at the next tap; the server's at 24 hours.
- An account deletion discards what THIS phone knows of; another phone's uncollected reply goes at 24 hours.
- A note moved to another book with its words unchanged does not count as a change.
- The fresh look runs once per step, not once per group. The yes and the shelf are checked at every send.
- A note made private on another device is not seen by an app left open.
- An answer edited after step 2 began, then three skips, costs steps 1 and 2.
- The new-version reload can come while the reader is typing an answer (the draft survives).
- A start that never reached the server, then a reopen more than ten minutes later: one extra tap ("Read it again").

## Rig evidence (25 Dec 2026). Each suite run on this build and on origin/main ea94ce0
| Suite | This build | ea94ce0 |
|---|---|---|
| y4-hold (new) | 22 / 22 | 9 / 22 |
| y4-resume (new) | 20 / 20 | 6 / 20 |
| y4-asks (new) | 24 / 24 | 3 / 24 |
| y4-keep (new) | 21 / 21 | 7 / 21 |
| y4-read | 57 / 57 | 45 / 57 |
| y4-talk, y4-consent, y4-sayback | 51 / 51, 22 / 22, 21 / 21 | as recorded in tools/rig/README.md |
| y1a, y1b, y2b, lost-send (labels and times for 24 hours) | 66 / 66, 78 / 78, 73 / 73, 69 / 69 | |
Each new suite has broken copies of the app that its checks catch (hold 5, resume 2, asks 5, keep 4). A check that also passes on ea94ce0 is one of the things that must not change.

## Full checks: two runs, not one
`tools/checks.ps1`, unedited, on the same files both times (one md5 before and after). The first run passed 64 checks, 0 failed, phone-gate 35 / 35, and
was cut off from outside during y2b. The second named the 10 it never reached with -Only (y2b, y3 and the eight y4 suites): all 10 pass. So 74 of 74,
with no single local `CHECKS:` line for all of them; that line is the branch run's, which promote.ps1 waits for. known.json is untouched.

# RULING AT THE COMMIT STOP (Preston, 25 Dec 2026)
The say-back measurement (Issues #115) no longer holds Y4b's commit. **OPEN: it is due before his dad's first read.** Reason: this computer cannot
open the Praxis site, and the say-back is Y4a code that Y4b does not change. This replaces every earlier line here that says it holds the commit.

# PUSH RECORD (25 Dec 2026)
Pushed through tools/promote.ps1: Checks run #65, 74 of 74; main ea94ce0 to 31b1632; Netlify deploy published 25 Dec 17:47 UTC as praxis-v3.365.
Figures from Preston's brief of 25 Dec; the main commit was also read from origin. Written with the next build (docs/checkpoints/lens-sky-return.md).
