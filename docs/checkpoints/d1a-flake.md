# D1A-FLAKE — rig suite d1a fails now and then (diagnosis, no fix)

D1A-FLAKE STARTED 2026-12-21 on 7038b9c (worktree zealous-bose-8a1e6a).

Diagnosis only. Nothing fixed, nothing committed. Model: Opus 5.5 (the session that started this one).

## The failure (20 Dec 2026, full checks on build/look-1b 6cc8383, motion on)

d1a 78 / 82. Four lines failed, and they are one fault seen four times:

- `d1 Book D's switch is off on the phone and in the cloud`: got [true,true]. The ON that was turned on
  with no signal reached the cloud.
- The three d3 lines follow from that. `flip()` clicks the switch, which was already ON, so it turns OFF
  ("false"). The cloud then never gets an ON, and the last check reads [false,false].

Between 7038b9c (where this ran) and 6cc8383, the rig, d1a.js, integrations.js and state.js are the same.
Only 14 lines of views.js differ, all of them about the Evening/Day colours (`git diff --stat 7038b9c
build/look-1b -- tools/rig js`).

## The mechanism: a race in the rig, not in the app

1. While offline, the fake SDK (tools/rig/bridge.js:61) keeps a write queued in memory. It tries again
   every 150 ms, and each try posts a `call` message to the driver page.
2. `Device.close()` (core.js:91) removes the iframe. But a `call` the page has already posted is still
   waiting in the driver's message queue. The driver's listener (core.js:116-124) looks the device up by
   port and calls `rig.cloud.handle()`. It never checks whether that window is still the device's page.
3. d1a writes `P.close(); rig.cloud.offline.delete('phone');` in the same task. So a try that was queued
   just before the close is handled after the signal is back, and it **lands**. The app that sent it is
   gone; the README's contract says `d.close()` means "the app closed".
4. In stage d, the first queued write is userArtifacts with Book D ON. Once it lands, the cloud holds ON.
   At the reopen, `d1aStart` turns the phone's ON off (the synced entry says :0). `d1aAfter` then sees
   lf=false, which equals the synced flag, so want = the cloud's value = ON
   (js/integrations.js:622-629). That is the ruled d3 behaviour ("where the cloud DID get the ON, the
   next load takes the cloud's ON back", the d1aStart comment). **The app does what it was ruled to do
   with the data it was given.** Not a DATA-tier finding.

Leftover state from an earlier suite is ruled out by construction. run.ps1 starts every suite in a new
Chrome with a fresh `--user-data-dir` and a new driver page. The only thing an earlier suite leaves
behind is load on the machine, which changes the timing.

## Evidence

The probe is tools/rig/scenarios/d1aprobe.js: a copy of d1a, untracked, to be deleted. It wraps
`rig.cloud.handle`, reads the `message` event being dispatched (`window.event`), and records every write
whose sending window is no longer the device's current frame: closed, or replaced by a reopen.

| run | mode | result | writes from a gone page that landed |
|---|---|---|---|
| force-1 | forced, invalid order (control) | 82 / 82 | 0. The capture listener ran after core.js had already answered the try "offline", so the close came after the write was handled. Same moment, other order: passes. |
| force-2 | forced: the phone closed and the signal given back while a userArtifacts try is queued, then handled | **78 / 82**, the same four lines with the same got/want values as 20 Dec | `[d] phone set userArtifacts/d1a-reader (device closed) LANDED switches ["bk_Book_A=off","bk_Book_D=ON"]` |
| nat-1..8 | natural, motion on | 82 / 82 each | 3 landings in 8 runs, all at other close points, all harmless: `[n] userNotebook (closed)`, `[g] userBooks (reopened)`, `[a] userNotebook (reopened)` |
| rm-1..4 | natural, `-MachineReducedMotion` | 82 / 82 each | 1 in 4 runs: `[f] userBooks (closed)`, harmless |

Every run is on 7038b9c, one rig at a time, on 21 Dec 2026. The logs are in the session scratchpad.

**How often.** A write from a gone page landed 4 times in 12 natural runs, at different close points.
d1a has 13 points where a close is followed by giving the signal back (`grep -c "close(); rig.cloud.offline.delete"`).
Only one of them is visible: stage d, where the cloud must NOT get the ON. Every other point lands what
the reopen would send anyway. So the visible failure needs the landing to hit stage d's artifacts write.
That is an estimated 1 run in a few dozen, and more often on a loaded machine (the full checks). It fits
"failed once in the full run, then passed twice alone, and passed on run #48".

The same `close(); offline.delete` pattern is in fb-1a.js (1), fb-1a-extras.js (2), r2.js (1) and r3.js (1).
They are exposed to the same race wherever a write landing late would change what they check.

## Proposed fix (for Preston's ruling; not built)

**A, recommended: rig core.** In core.js's message listener, ignore a `call` whose `ev.source` is not the
device's current frame's window, and log it as `[dev, 'dropped-late', path]`. Then `d.close()` means
what the README already says it means: the app is closed, and nothing it sent but the cloud had not
taken lands. This is a small tools/ build, not DATA, and no served file changes. It touches core.js, so
by the README it is a change to every suite: the proof is every suite green, plus d1aprobe forced
(82 / 82, with the forced write dropped) and a batch of natural runs with no late landing. d3 and k2,
"landed, its answer lost", are untouched: dropAck runs inside `handle()` for a page that is still open.

**B: d1a only.** After each `P.close()`, `await sleep(50)` before `offline.delete`, so any try already
queued is handled while the phone is still offline. Five lines in one suite, but fb-1a, fb-1a-extras,
r2 and r3 stay exposed, and it relies on timing rather than closing the hole.

The probe is moved out of tools/rig/scenarios/ so checks.ps1 does not pick it up as a suite. A copy is in
the shared notes folder for the fix build.

## Preston's ruling of 21 Dec (build A, with conditions): STOPPED before building, two reasons

Base checked: tools/rig/core.js, bridge.js and fake-firebase.js are the same at 7038b9c and 68a89c2
(`git diff --stat 7038b9c 68a89c2 -- tools/rig/core.js tools/rig/bridge.js tools/rig/fake-firebase.js`
prints nothing). No branch was cut and nothing was edited. This work is on claude/trusting-solomon-376089
(worktree zealous-bose-8a1e6a). build/look-1b and main were not touched.

**Why the d1a failure is a rig fault.** The fake cloud decides "no signal" when the driver HANDLES a message,
not when the phone SENT it: `if (this.offline.has(dev)) { return J({ offline: true }); }` (core.js:48).
core.js:116-124 handles a message from a page that is already gone. The probe's late writes were all
SENT while the phone had no signal, before the close, and handled after `offline.delete`. On a real phone,
a request sent with no signal never reaches Firestore. The app turns on no persistence (`grep -n
"enablePersistence\|enableIndexedDbPersistence\|persistentLocalCache" js/*.js` finds nothing), so the
SDK's queue dies with the tab. The rig lets a closed page do something a real browser cannot: send a
write with no signal and have it land later.

**Reason 1: the app question. Can a late write from a closed or stale device replace newer data for a
real reader in the app as it ships? Yes, from a STALE device, by the known open hole BR-04.** Every reader
document is saved whole with `.set(payload)`: no merge, no check of the cloud's copy first (artifacts:
js/integrations.js:2903-2905, the same shape for the other five). A device behind the cloud that saves
replaces the newer copy. A write sent with signal that lands after a newer one from another device does
the same. BETA.md:81 (D1c, "two devices overwriting each other (BR-04) ... a check of the cloud's copy
before each save", not started) and BETA.md:126 record it as open. This is not what made d1a fail. But the
honest answer is not "no", so the ruling's own condition says stop.

**Reason 2: a fork in the fix as worded.** "Ignore a message only when it was SENT after the page was
closed" ignores nothing: a removed iframe runs no code, so it can send nothing after its close. Every late
write the probe saw was sent before the close, with no signal. So that rule leaves the flake as it is. My
first proposal A (drop anything from a page that is gone) also drops a write sent WITH signal before the
close, which the ruling rejects. Two ways meet the ruling's intent:
- **A1, core.js only:** giving the signal back takes effect in order. `offline.delete` is deferred through a
  message the driver posts to itself, so every message a page posted while it had no signal is answered
  "offline" first (the same task source, so first in, first out). A write sent with signal before a close
  still lands. The count is "messages from a gone page that were answered offline".
- **A2, core.js and bridge.js:** the bridge stamps each call with its send time; the cloud keeps when each
  device lost and regained the signal, and judges each write by the signal at its send time. This is exact,
  but it touches bridge.js, which the ruling's "core.js only" excludes.

## The build: A1 (Preston's ruling of 21 Dec 2026)

Ruled: "build A1 (core.js only). BR-04 stays open as D1c and is not part of this build." Branch
build/d1a-rig-race, cut from main at 68a89c2 (origin/main and build/look-1b at the time). Tools only: no
app file, no bridge.js, no suite's checks loosened or deleted, known.json untouched.

**The fix (tools/rig/core.js).** `rig.cloud.offline` is now a `Signal`, a Set whose `delete(dev)` posts the
driver window a `signal-back` message. The device stays offline until that message is handled. Messages
posted to one window are handled first in, first out, so every message a page posted while it had no
signal is answered "offline" first, whether that page is open, closed or replaced by a reopen. A write
sent with signal before a close still lands. `offline.add(dev)` cancels a give-back still waiting. The
listener counts each message from a gone page (`!dev.frame || ev.source !== dev.frame.contentWindow`) as
answered offline or answered with the signal. `summary()` prints `rig: messages from a gone page: N
answered offline, M answered with the signal` just before the summary line, which stays the second-to-last
line, before RIG-DONE.

**Checked before the build: every place a suite gives the signal back.** There are 19 lines (20 calls):
d1a 13 (line 94 has two), fb-1a 2, fb-1a-extras 2, r2 1, r3 1. No other suite, and nothing in phone-gate/,
helpers.js or fixtures/, uses `offline`. No suite reads `offline.has` or `.size`, or calls `rig.cloud.handle`
directly. Each site stays correct:
- 15 lines are followed by `await reopen(...)` or `await P.open()`: d1a 75, 94-95, 113-114, 135, 154, 181-182,
  213, 295-296, 308-309, 325-326, 340, 351-352; fb-1a-extras 29; r2 190; r3 66. The new page cannot post
  anything before its load, and the give-back was posted first, so it is handled first. They are
  unaffected, and the open phone's own writes after the reopen land as before.
- 4 lines read the cloud synchronously right after: d1a 270-271 (`kmark = rig.cloud.log.length`), fb-1a 82-83
  (S3 "the cloud never saw it"), fb-1a 94-95 (S4) and fb-1a-extras 52-53 (X3). No message is handled
  between two synchronous statements, before or after A1, so they read the same state. A1 can only make
  them stricter: a write sent with no signal can no longer land between the read and the next open.
No suite's meaning changes.

**Proof (21-22 Dec 2026, this machine, one rig at a time; logs in the session scratchpad):**

| run | core.js | result | messages from a gone page |
|---|---|---|---|
| d1aprobe, forced order | before A1 (68a89c2) | **78 / 82**, the four d1a lines, got/want as on 20 Dec | `[d] userArtifacts (device closed) LANDED, Book_D=ON` |
| d1aprobe, forced order | A1 | **82 / 82** | 2 answered offline (the forced write, and a natural one at [n]), 0 with the signal |
| rig-close (new suite) | before A1 | 8 / 11: C2 the no-signal write lands; neither count exists (C1, C2) | none (no count) |
| rig-close | A1 | **11 / 11** | 1 answered offline (C2), 1 with the signal (C1) |
| d1a 1-4, motion on | A1 | 82 / 82 each | answered offline 0, 0, 0, 1; with the signal 0, 0, 0, 0 |
| d1a 5-8, `-MachineReducedMotion` | A1 | 82 / 82 each | answered offline 0, 0, 1, 2; with the signal 0, 0, 0, 0 |
| fb-1a | A1 | 99 / 99 | 0 / 0 |
| fb-1a-extras | A1 | 20 / 20 | 0 / 0 |
| r2 | A1 | 158 / 158 | 0 / 0 |
| r3 | A1 | 33 / 33 | 0 / 0 |

In d1a's 8 runs, 4 retries sent with no signal reached the cloud after their page was gone. All 4 were
answered offline: 0 late landings. Before A1 the same retries landed (3 of 8 runs on 21 Dec, at [n], [g]
and [a]). 0 messages from a gone page were answered with the signal in any suite run, so none of these
suites depends on a write landing after a close. rig-close C1 proves the other half: a write sent WITH
signal just before the close still reaches the cloud.

The ES3 parse check (`tools/parse-check`) rejects core.js before and after A1 alike. Rig code is modern
JS and is not one of the served scripts the parse step checks.

The probe stays out of tools/rig/scenarios/ (a copy is in the shared notes folder). The first d1a batch on
21 Dec stopped in its second run when the session ended. Its two logs were set aside as stale and the
8 runs above were run again from the start on 22 Dec.

**The full checks, once, on the final code (22 Dec 2026, started 17:24, motion on):** `CHECKS: 56 of 56
passed, 0 failed` (55 on 68a89c2, plus rig-close). In that run: d1a 82 / 82, with 1 message from a gone page
answered offline and 0 with the signal; rig-close 11 / 11 (1 offline, 1 with the signal); fb-1a 99 / 99,
r2 158 / 158, r3 33 / 33, phone-gate 35 / 35. Every other suite answered 0 / 0. Two earlier tries were cut
off by the machine, not by a failure: the session ended at 13:05, and the Windows log has a log-off at
15:39 and a restart at 15:43. Every check that finished before each cut-off had passed. Those logs are kept
as stale.

Not staged: nothing in js/, sw.js, bridge.js, fake-firebase.js or phone-gate/known.json. No suite's checks
were loosened or deleted. No served file changes, so there is no CACHE_VERSION bump. BR-04 stays open as D1c.
