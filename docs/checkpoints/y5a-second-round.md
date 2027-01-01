# Y5a: the second round, and the Lenses page and its sky (praxis-v3.367)

Y5a STARTED, 31 Dec 2026. Branch `build/y5-second-round`, cut from origin/main `31eec42`. Lane: features, tier DATA (it decides lenses that were never decided
before, and changes the settle). Protocol docs found: CLAUDE.md, PROTOCOL.md (v1.6), docs/FIX-PROTOCOL.md (v1.4), BETA.md, docs/gate-design-note.md, and
`.claude/agents`: fix-implementer, fix-red-team, praxis-recon, praxis-reviewer, repo-mapper, studio-mockup, studio-scan. Missing: none.
The recon is Preston's file `y5-recon.txt` (31 Dec); its question numbers are the ruling numbers here.

## Rulings (Preston, 31 Dec 2026)
1. Two builds; Y5b (reading again, What changed) is not in this one.
4. In the second round Done leaves undecided lenses held, and the card stays on the Lenses page.
5. The card shows only once the first five are decided, in the place of "Nothing new from me. ...", until every held lens is decided. Words as written:
   "I found three more." (two more, one more) / "I held them back so your first choice stayed quick. See them whenever you like." (one: "I held it back so your
   first choice stayed quick. See it whenever you like.") / "See the second round". In the sky "Second round, lens 1 of 3". On the first round's end card, under
   its title, "I found three more. They wait on your Lenses page." (one: "I found one more. It waits on your Lenses page."). The second round's end: "One more
   lens is yours." / "Two more lenses are yours." / "Three more lenses are yours." / "Nothing kept this time.", and, if some were left, "The rest wait in the
   second round."
6. In the sky, while a card is open, only the lens being decided is named, always shown, the others dimmed. Accepted limit: on a short phone with nine lenses
   its name still crosses the flower for part of the turn.
7. On the end card the sky grows to fill the screen, with narrower names. At 320 wide the end card shows no names.
8. The sky's cards get their own background, var(--page), in both moods.
9. Near colours are kept apart for NEW lenses. Saved colours stay.
10, 11. One Undo bar, and a way to Lenses besides Home: not in this build.
Also in: the checks that stop at five; #89, #111, #97, #68; broken covers (#8, #77, #92); the drawing; the lens sky's push record; a BETA.md row.

## What the code does now (31eec42)
- A held lens is a lens of the newest reading with `shown: false`; it has its own x, q, books, tie. At most eight lenses, the first five shown (deep-read.js).
- js/state.js:3239 `lensDeepCards` makes cards of shown lenses only; 3277 `lensDeepWaiting` counts them; 3295 `lensDeepDecide` and 3308 `lensDeepDrawn` know no
  other; 3377 the settle skips the rest. js/views.js:32205 `dcNext`, 32309 `dcDone`, 32345 `dcEnd` walk the same list.
- The merge (js/integrations.js:2718) keeps the cloud's copy of a reading and folds in only the marks `lens.d`, by place, held lenses too.

## The plan
No new field on a reading, no model call, no server change. "Held and undecided" is the whole state of the second round.

**js/state.js**
- `lensDeepHasX(l)`: hoisted from 3201. The shape check keeps its rule (a SHOWN lens without x fails the reading); a HELD one without x is skipped, nothing more.
- `lensDeepCards` returns `{ reading, cards, held }`. `cards` is byte for byte today's list. `held`: lenses not shown, with x, with two books on the shelf, at most
  three. Null still means "no first-round card can be drawn", so every caller that hides the quick read keeps the same truth.
- `lensDeepCardAt(D, i)` finds a card in either list; `lensDeepDecide`, `lensDeepDrawn` and views' `dcCardOf` use it.
- `lensDeepWaiting(uid, two)`: two = the held ones. The one-argument call is unchanged, so Home, You and the talk say nothing of held lenses.
- `lensDeepSettle`: a held lens with x is settled like a shown one. Unmarked and with nothing standing for it, it is untouched.
- #89: a lost offer is remade with the card's cleaned books; if fewer than two of its books are on the shelf, with the reading's list as today, so a set-aside
  lens is never lost.
- `lensMakeLook`: a small table puts the 17 garden colours in eight families (measured: hues within about 20 degrees, plus the third blue). The families already in
  the sky are passed to `makeLook` as taken; when all eight are in use, today's call. hand.js untouched. Every caller makes a NEW look, so saved looks stay.

**js/views.js**
- The Lenses page: `lensDeepWaiting(uid) ? dcReadyCard() : held ? dcHeldCard(uid, held) : "Nothing new from me..."`. The number is the held lenses still undecided.
  The row "See your Later lenses in the sky" stays beside the second-round card: that round may never be finished, and the row is the way back to Later.
- The door: `dcWant = { uid, two: true }`, memory only. `renderSkyRoom` starts the second round only from it, only when no first-round lens waits. A reload or a
  typed `#lenses/sky` follows today's rules (first round, else Later, else the Lenses page): ruled earlier, the second round is only offered by a card.
  From the door the order is: first round if one of its lenses waits, else the second round if a held lens is undecided, else `#lenses`. It never becomes a return visit.
- `R.two`: `dcNext`, `dcOpen`, `dcEnd` walk `D.held`; `dcDone` writes nothing; the foot says "Second round, lens n of N", N the held lenses that can be drawn.
  Keep it, Later, Not this and Undo are today's own code and writers.
- `dcEnd`: first round, today's title, and the line about the ones held when some are undecided. Second round: how many of the held lenses are kept. Words up to eight
  for a return visit too (today figures past five).
- "The rest wait in the second round." is the page's message after Done, as in the drawing (its `done.onclick`): an end card comes only when no held lens is undecided.
- The sky: an end card (`R.ended`) sets class `dc-over` on the room, set and taken off in `dcSky`, so Undo from the end card takes it off. `dcRing(R)` wraps the ROOM'S OWN
  `S.place`, once, when the room opens; `dcLeave` puts it back. The wrap goes by the field's height and `R.ended`, never by the card, which comes later:
  - end card: the ring's height is the field's own (hand.js caps it at 94 to 136), the second ring's too;
  - a field under 150 px (320 by 568): the ring stands still with the lens being decided at the flower's side, so neither it nor its name is on the flower or under the card;
  - rows: hand.js gives the field its own height; the room slides it up until the lens being decided stands above the card, and on the end card spreads the rows over the sky.
- **Two rulings meet, and both hold.** 25 Dec, ruling 5: "The ring layout on return visits only"; a first arrival keeps rows from seven lenses. Ruling 6 of 31 Dec: the lens
  being decided is ALWAYS shown. MEASURED on 31eec42, a first arrival of seven: in rows it is wholly behind its card at 48 of 48 points at 390 by 664 and 320 by 568 (0 of 48
  at 390 by 844). So the rows stay and slide (above). The ring at every visit would be less code; that is Preston's to choose later.
- #111: `lxToastOff()`, hoisted from the toast's own Undo, called when the room opens.
- Covers: `lxFace(btn, b)` for `lxCovers` and `olCovers`: the cover, or its title and author when there is none or it fails to load.

**assets/components.css** (tokens only; every sky rule under `.dc-room`, every card rule under `.dc-in-sky`)
- Card open: others `.45`, no name; the one being decided full, named, above the others, 112 px wide at most.
- End card, phone: the field reaches the end card; names 112 px at most; none under 360 px. The field's height takes no transition (with Reduce Motion a height read in
  the same breath is the old one).
- The Undo bar covers the top 54 px, where names stood (#93). A tall phone (740 px and up) starts the field under it (not under 360 px wide), so nothing jumps when it goes; the end card
  does so at every height. On a shorter phone with a card open there is no room: measured, reported.
- `.dc-in-sky{background-color:var(--page)}` (#112). A taller end card when it carries the line about the ones held.
- #97 the fold's arrow beside its words. #68 `body:has(.lx-page):has(.lx-sheet) #yumi-bloom` hidden (the sheet is taken out of the page as it closes).

**Also**: sw.js v3.367; design/praxis-second-round.html (its own docs commit, first); known.json loses the Lens-sheet flower line; BETA.md row Y5; docs/design-spec.md;
docs/checkpoints/lens-sky-return.md push record; tools/rig README and checks-seconds.txt.

Order: state.js, then views.js, then the CSS; sw.js last. No file is touched by a concurrent lane.
Bytes (LF), code as a hard ceiling plus comments as an allowance: state.js 245,784, code +2,400, comments +1,300. views.js 1,609,979, code +4,200, comments +2,000.
components.css 1,066,768, code +3,000, comments +1,800. known.json 32,684, minus 86. sw.js 7,119, 0.

## Saved data and two devices
- A decision on a held lens is the mark, offer or kept lens a first-round decision writes, by the same writers, with the same fixed ids. Kept beats all, a mark beats none, newer wins.
- An app still on v3.366 beside it: it draws a held lens set aside as an ordinary Later lens (its offer) and can decide it there. It does not remake a lost offer of a held
  lens; this build does when it next loads. It never shows a held lens as a card.
- The risk looked at: `lensDeepTheme` knows a kept lens an older app stripped by its name. For a held lens the same rule now runs in the settle: it can only add `deep` to
  a lens Yumi named, with the same name, kept after that reading. A lens a reader named has `origin: 'yours'` and is never touched.
- An earlier fix this touches: C7 (a refusal without `v` and without an offer reopens). A held lens could not be refused before, so none exists.

## What the reader sees, before and after
| | 390 phone | 1360 computer |
|---|---|---|
| Lenses page, first five decided, some held | "Nothing new from me..." becomes "I found three more." and "See the second round" | the same |
| The sky, a card open | every name, all at one strength, a name over the flower, becomes one name, one bright lens | one name, one bright lens; nothing moves |
| The end card | lenses in the top half over an empty half; now they fill the sky | only the words change |
| A lens sheet open | the flower shows round it; now it steps aside | the same; the fold's arrow stands beside its words at both widths |

## Suites (each fails on 31eec42, each with broken copies)
A reading of eight, three held, by the app's own check and writer (`__y3.three`, added to the fixtures).
- `y5-second`: the card, its words for three, two, one; the count; Done, Escape, Back; Later, Not this, Undo; the ends; a held lens without x; six kept; a lost offer remade; #89;
  two devices, both orders; no model call; no new field on the reading.
- `y5-sky-evening`, `y5-sky-day`: five, seven and nine lenses at three sizes over 48 points of a turn, card open and end card; near colours; the place function put back;
  Home's and You's skies the same before and after a visit. Two files so they run side by side.
- `y5-page`: covers that fail in both places, the message over Undo, the arrow, the flower and the sheet.
Run untouched, to show Home and You are the same: look-1b, look-1a, phone-gate (Home, You), lc2-test, r3, d1a.
Expected to change on purpose: see "Existing checks changed on purpose" below.

## fix-red-team on this plan (31 Dec): three BLOCKs, all corrected above
- B1 the second round's door fell into a return visit when nothing was left for it: the order is now written, and tested both ways. FIXED IN THE PLAN.
- B2 a level ring put the lens being decided on the flower at 320 by 568: the ring stands still there with it at the side. FIXED IN THE PLAN, tested with one lens and Reduce Motion.
- B3 the ring on a first arrival would have reversed the ruling of 25 Dec: withdrawn; the rows stay and slide. No ruling needed.
- R1 the remade offer's floor is two books: taken. R4 `dc-over` off again on Undo: taken. Notes taken: `looks` copied, the card has its own class `dc-held`, `dcOpen`'s loop bounded.
- R2, stands: with none of the first five drawable (each under two books on the shelf) there is no deep card at all, today's rule, and the held ones are not offered.
- R3, stands: a lens Yumi named by the quick read with a held lens's exact name, kept after the reading, counts as that lens. The reading drops twins, so it is rare.
- #96 and #108 are out by Preston's brief.

## Live smoke, by Preston (signed in; persistence on the real cloud is unverified here, the rig is a stand-in)
Lenses, decide the first five, read the end card, "Go to your lenses", "See the second round", Keep one, Done; the card says two more; close and reopen the app; on a second device
the kept one is there and the card says two more. Then finish the round: "Nothing new from me."


---

# As built (31 Dec 2026)

Drawing 50b5939 (docs only). The rest is uncommitted. hand.js, lumen-amber.css, marks.js, js/talk.js, js/deep-read.js, js/integrations.js, netlify/ and tools/promote.ps1 are untouched.

| Ruling | Where |
|---|---|
| 4 Done leaves them held | js/views.js `dcDone`, first line; the message "The rest wait in the second round." |
| 5 the card, its place and words | js/views.js `renderLensesPage` (deep cards branch), `dcHeldCard`, `dcFound`, `dcYours`, `dcFoot`, `dcEnd`; js/state.js `lensDeepCards().held`, `lensDeepWaiting(uid, true)` |
| 6 one name, others dimmed, always in sight | assets/components.css Y5a block; js/views.js `dcRing` |
| 7 a full sky at the end, no names at 320 | the same two |
| 8 the page's colour | assets/components.css `.dc-card.dc-in-sky{background-color:var(--page)}` |
| 9 near colours apart, new lenses only | js/state.js `LENS_HUES`, `lensMakeLook` |

Two things the measuring changed after the plan: hand.js leaves a name on the flower's side of its lens once it has flipped there, so the room asks for the outer side afresh on every
frame; and on a sky under 150 px the lens being decided is drawn at 48 px, or it and a two-line name do not fit.

## fix-red-team on the finished build (31 Dec): one BLOCK, corrected; no data fault found
- BLOCK, a check that could not fail: "Home's and You's skies before and after" compared two heights and dropped every lens. FIXED: it compares every lens's place, strength and name
  settings, asks that each page has a sky with lenses, and a planted rule that reaches every sky is caught.
- Residual, 360 by 640 (a field of about 150 to 210 px): the ring was so flat that the lens crossed the flower. FIXED: the ring stands still whenever hand.js's own would be flatter
  than the flower's middle, measured at 360 by 640 and 375 by 600.
- Residual, 11 or more lenses at the end of a first arrival on a short phone: names lay on the next row's lenses (measured, 13 lenses at 390 by 664). FIXED: there no name is shown
  (`dc-tight`); on a tall phone every name is. An addition to ruling 7, which named 320 px only.
- Notes: a broken copy renamed for what it shows; the allowance of 16 sightings for nine lenses taken away (it is 0). The flower also steps aside for a sheet over Search, the book page
  or a lens's page: only while the sheet is up, left so.

## Measured (rig, over 48 points of a turn; alike in Evening and Day)
Each cell is 31eec42 → the build. Each number after the first counts sightings over the 48 points.

**A card open.** The points where the lens being decided shows its name, then: names on the flower, names of the other lenses, that name under its card.

| Lenses | Screen | First arrival | Return visit |
|---|---|---|---|
| 5 | 390 by 844 | 48/48, 85, 192, 0 → 48/48, 0, 0, 0 | 48/48, 87, 192, 0 → 48/48, 0, 0, 0 |
| 5 | 390 by 664 | 48/48, 4, 96, 0 → 48/48, 0, 0, 0 | 0/48, 4, 144, 0 → 48/48, 0, 0, 0 |
| 5 | 320 by 568 | 0/48, 0, 96, 0 → 48/48, 0, 0, 0 | 0/48, 0, 0, 6 → 48/48, 0, 0, 0 |
| 7 | 390 by 844 | 48/48, 0, 288, 0 → 48/48, 0, 0, 0 | 48/48, 62, 144, 0 → 48/48, 0, 0, 0 |
| 7 | 390 by 664 | 48/48, 0, 288, 48 → 48/48, 0, 0, 0 | 0/48, 0, 48, 0 → 48/48, 0, 0, 0 |
| 7 | 320 by 568 | 48/48, 0, 288, 48 → 48/48, 0, 0, 0 | 0/48, 0, 48, 0 → 48/48, 0, 0, 0 |
| 9 | 390 by 844 | 48/48, 0, 384, 0 → 48/48, 0, 0, 0 | 0/48, 2, 96, 0 → 48/48, 0, 0, 0 |
| 9 | 390 by 664 | 48/48, 0, 384, 48 → 48/48, 0, 0, 0 | 0/48, 4, 96, 0 → 48/48, 0, 0, 0 |
| 9 | 320 by 568 | 48/48, 0, 384, 48 → 48/48, 0, 0, 0 | 0/48, 4, 48, 0 → 48/48, 0, 0, 0 |

The other lenses are dimmed at every point on the build. The limit accepted under question 6 (nine lenses on a short phone) no longer happens.

**The end card.** The empty space between the lowest lens or name and the card, then: names on the flower, names shown.

| Lenses | Screen | First arrival | Return visit |
|---|---|---|---|
| 5 | 390 by 844 | 296 px, 81, 240 → 22 px, 0, 240 | 296 px, 81, 240 → 22 px, 0, 240 |
| 5 | 390 by 664 | 266 px, 4, 144 → 22 px, 0, 240 | 266 px, 4, 144 → 22 px, 0, 240 |
| 5 | 320 by 568 | 236 px, 0, 48 → 51 px, 0, 0 | 236 px, 0, 48 → 52 px, 0, 0 |
| 7 | 390 by 844 | 309 px, 0, 336 → 57 px, 0, 336 | 282 px, 60, 192 → 26 px, 0, 192 |
| 7 | 390 by 664 | 129 px, 0, 336 → 24 px, 0, 336 | 271 px, 0, 48 → 26 px, 0, 144 |
| 7 | 320 by 568 | 38 px, 0, 336 → 18 px, 0, 0 | 241 px, 0, 48 → 56 px, 0, 0 |
| 9 | 390 by 844 | 337 px, 0, 432 → 62 px, 0, 432 | 263 px, 2, 96 → 5 px, 0, 144 |
| 9 | 390 by 664 | 157 px, 0, 432 → 28 px, 0, 432 | 250 px, 4, 96 → 5 px, 0, 144 |
| 9 | 320 by 568 | 61 px, 0, 432 → 19 px, 0, 0 | 249 px, 3, 48 → 35 px, 0, 0 |

## Suites
| Suite | The build | 31eec42 |
|---|---|---|
| y5-second | 47 / 47 | 8 / 47 |
| y5-second-sync | 12 / 12 | 3 / 12 |
| y5-page | 9 / 9 | 1 / 9 |
| y5-sky-evening | 57 / 57 | 8 / 57 |
| y5-sky-day | 57 / 57 | 8 / 57 |

Home and You: look-1a, look-1b, phone-gate, r3, d1a and lc2-test, not edited (phone-gate's list lost one line).

## Existing checks changed on purpose
- `lens-return`, PROOF D: "Nothing new from me." is no longer above the Later row when a lens is held; the row is measured against the second round's card in its place.
- `forgotten-lens`, A before: the same card stands there, named "I found one more."
- `forgotten-lens`, PROOF B: it pressed the page's old Undo lying over the room's Undo, which is #111 itself. That message is now gone in the room; the check says so. The old Undo's own
  harmlessness is still proved by the next two rows, which call it directly.
- `phone-gate/known.json`: two lines removed, the flower over the Lens sheet's button (#68) and the flower as a small target on the Lens sheet. None added.
- y3 did not need the change the plan expected: 131 / 131 as it was.

## At 1360 by 768
Five lenses, a turn of 48 points: the lens being decided is named at 48 of 48 and the other four are dimmed and unnamed (31eec42: all named). Every lens stands where it stood on 31eec42 (to within 6 px, for one whose hidden name stood on its left),
and names keep their 200 px, card open and end card alike. The narrower names and the full sky are the phone's only.

## fix-red-team again, on those corrections: no BLOCK
- Residual: standing still, the ring was drawn quite flat, so two of the dimmed lenses stood exactly on each other. FIXED: it keeps a spread of a fifth of the sky's height. The most one lens
  covers of another, with five or seven: 12 % at 360 by 640, 17 % at 375 by 600, 35 % at 320 by 568 (100 % before); with nine on a return visit, up to 67 %. At 320 by 568 the topmost dimmed lens is cut up to 12 px by the edge of the screen.
- Notes taken: the 1360 row compares every place with hand.js's own; the row for 13 lenses on a short phone claims only what it measures. Left: names once hidden on a crowded end card stay
  hidden if the sky grows while the card is up; on that card the lenses themselves may touch.

## praxis-reviewer on the finished build (31 Dec): HOLD on documents, no code or data fault; all taken; then PASS
- BOARD.md had no entry: written.
- "1360: only the words change" was not true and not measured: the phone's narrower names reached a computer too. The rule is now held under 760 px, and both sky suites measure 1360.
- y5-second's count on 31eec42 was from before three row names changed: run again, 8 / 43.
- design-spec gave half the stand-still rule, and this file said a tall phone always starts under Undo (not under 360 px wide): corrected.
- Two reds while suites ran six at a time, both green when run again: y4-keep 20 / 21 (then 21 / 21, and 21 / 21 on 31eec42), y3 130 / 131 twice (a card one pixel or one second late; then 131 / 131).
  The plain full run is the count that stands.
- phone-gate printed GONE for a second old line, `target / Lenses / Lens sheet / button#yumi-bloom`. This build fixed it, so it is removed too: the line is still seen on 31eec42 and on this build
  without the rule that hides the flower under a lens sheet, and gone only on the build with that rule. The gate alone after it: 35 / 35, 386 seen, 386 on the list, 0 new, 0 gone.
- views.js's comments are about 280 bytes over their allowance of 2,000, part of it from the correction below; the code is well inside (about 2,900 of 4,200).

## The first full run (31 Dec, 17:11): 87 of 88. A real fault, not a slow check: FIXED
- y5-second-sync failed: the sky threw in hand.js ("Cannot read properties of null (reading 'c')") and no card came up.
- Cause: the settle remakes a lost offer of a lens set aside. The account's documents can arrive after deep-read.js and before hand.js has loaded; the offer was then made, and saved to the
  cloud, with `look: null`, and the sky cannot draw a lens without a look. The settle waited for deep-read.js only.
- The fault is older than this build: with hand.js slowed by 2.5 s in a scratch copy of the rig, 31eec42 saves the same empty looks. This build makes it matter more: the second round
  always opens the sky with the set-aside ones of the first five in it, and it remakes held lenses' offers too.
- Fix, two lines: `lensDeepSettle` waits for hand.js as well (js/state.js), and `dcSky` gives a set-aside lens saved without a look one, in memory (js/views.js): it
  is not marked for saving, so it reaches the cloud only with the next save of the offers; until then a lens saved bare is given a look again at each start, perhaps in another colour.
- Proof: y5-second G, two rows and two broken copies; and the slowed copy again: every look is there, the sky draws, no error.
- fix-red-team on this: no BLOCK. Taken: the check now runs the waiting settle by its own listener, not by hand. Left: with hand.js never loaded the settle does not run in that session (nothing
  is written wrongly, and it runs at the next good start; so it was already for deep-read.js); a lens saved bare shows a blank mark on the Lenses page until the sky has drawn it (as on 31eec42).
- praxis-reviewer on this: no fault in the code; HOLD on two sentences of this file (the look "saved", the comment bytes), both corrected.

## The full run that stands (31 Dec, on the corrected bytes)
Plain `tools/checks.ps1`, no FAIL line, y5-second 47/47 and y5-second-sync 12/12 among them:

`CHECKS: 88 of 88 passed, 0 failed`

Phone look on the preview (praxis-v3.367-47a3047f) passed 1 Jan 2027, as the test account; not pressed: Undo, Later in the second round, Read more.

## Run #76 and the y2b check (1 Jan 2027; tests and docs only, on top of a75b52c)
Checks run #76 on a75b52c: `CHECKS: 87 of 88 passed, 1 failed`, the one rig y2b, both rows of K8 "two step-2 replies gone". Main was not moved (31eec42). js/deep-read.js, y2b and its fake
server are the same bytes on 31eec42 and a75b52c: the fault is the test's, older than this build.

**The cause.** The test brought the page to the front as soon as the fake server had finished step 1. While a start is on its way the page does not listen for its return; it listens once the start is
answered (or has failed and waits to be sent again). Answer not yet in: nothing woke it, it asked at its next turn 20 s later, the test's own two waits of 10 s ran out at about the same moment, and
the test deleted replies before step 2 had begun.

**Reproduced**, step 1's answer 30 to 300 ms late, every step printed: 3 of 5 rounds failed on 31eec42, 3 of 6 on a75b52c. Ten more late rounds without the prints (the answer 200 ms to 1.5 s late, or
the request 1 s late in arriving) all passed: the prints may have shifted the timing themselves.
**Inferred, not reproduced:** GitHub's exact result: no pause at all, 7 step-2 requests, step 3 reached, 8 model calls after the deletion point (here, in the late rounds that failed: a pause offering "Run step 1
again", no step-2 request, and 9 calls after it). It fits the late ask landing a moment earlier: when that test deleted, only step 1 had been paid for.

**The fix**, six waits in tools/rig/scenarios/y2b.js, no other file: each also waits until the page is listening (`deepReadAway.waiters`), and the failing block's first one until step 1 has reached the model.

**The proof**, in scratch copies: the page's next own ask 90 s away, so it cannot rescue the test; each round on a page just loaded; the waits shortened alike for old and new, and one count of kept
readings not checked in either. Rounds failed / run:

| Round | Old test, 31eec42 | Old test, a75b52c | Fixed, 31eec42 | Fixed, a75b52c |
|---|---|---|---|---|
| Step 1's answer 1.5 s late | 5 / 5 | 5 / 5 | 0 / 5 | 0 / 5 |
| Step 2's three answers 1.5 s late | 3 / 3 (*) | 3 / 3 (*) | 0 / 5 | 0 / 5 |
| The three neighbours with a 20 s ask (shown again; reply gone; reply expired), 1.5 s late | 2 / 2 | 2 / 2 | 0 / 3 | 0 / 3 |
| Nothing late | not run | 3 / 3 | 0 / 2 | 0 / 2 |

(*) With the other five lines fixed and only the sixth left out. The wholly old test was run once more per version in this round; it failed at step 1 already, so it says nothing about the sixth.
The last row: on a75b52c, with the next ask 90 s away and a page just loaded, the old test loses with no delay added. The block "seven minutes in the back" asks every 30 ms: its line is changed
alike, and was not shown failing, so the proof covers five of the six lines. Plain y2b, not slowed, with the fix on a75b52c: 73 / 73. The full local set was not run again (Preston's ruling): it
runs on GitHub at the push.

**The app has the same gap, not fixed here (the fix round, ruled 1 Jan 2027).** A page brought to the front while a start is on its way is not woken (js/deep-read.js:169, :342, :445). By reading only: it
asks 4 s after the answer comes; with no answer, it gives the start up at 30 s and on a first try sends it again 2 s later under the same key. A short delay, no lost reply. With this fix no check brings the page
to the front at that moment any more; the old test did so by accident. The fix round should add one that does it on purpose.

fix-red-team: no BLOCK; its notes on wording and on the lost accidental check are taken above. praxis-reviewer: the change and every count right; HOLD on two sentences of this section, corrected.

## Bytes (LF)
| File | Before | After |
|---|---|---|
| js/state.js | 245784 | 247680 |
| js/views.js | 1609979 | 1615162 |
| assets/components.css | 1066768 | 1068767 |
| tools/rig/phone-gate/known.json | 32684 | 32512 |
| sw.js | 7119 | 7119 |
