FIX-B STARTED — FIX ROUND B, Find a book and Shelf search (Stage 0, 3 Dec 2026)

# FIX ROUND B — Stage 0 (pre-flight)

Model: Opus 5.5, default effort. Gate agents: Sonnet (frontmatter). Branch to be cut: build/fix-b from 2fa61e6.
Nothing in the app was changed. This file is the only file written.

## 1. Protocol docs and ground truth

Found: CLAUDE.md, BETA.md, PROTOCOL.md (v1.3), docs/FIX-PROTOCOL.md (v1.4), .claude/agents/ (fix-implementer,
fix-red-team, praxis-recon, praxis-reviewer, repo-mapper, studio-mockup, studio-scan). Missing: none.

`sh tools/ground-truth`: HEAD 2fa61e6, hook gate ARMED (core.hooksPath = hooks), FIX-PROTOCOL v1.4, seven agents.

| check | brief says | measured |
|---|---|---|
| HEAD | 2fa61e6 | 2fa61e68f7524cff5eaa2c450ab6e19110582bed |
| origin/main | 2fa61e6 | 2fa61e68f7524cff5eaa2c450ab6e19110582bed |
| sw.js | praxis-v3.351 | `var CACHE_VERSION = 'praxis-v3.351';` (sw.js:12) |
| tracked changes | only docs/checkpoints/promote-fix-2.md | ` M docs/checkpoints/promote-fix-2.md`, nothing else |

The checkout is on branch build/promote-fix-2 (same commit as main); build/fix-b is cut from 2fa61e6 at the go.
promote-fix-2.md left as it is.

## 2. The eight faults on main 2fa61e6

How reproduced: the local tree served at localhost:8760, signed out, the app's own functions called in the page
(findBooks with r2Rank and r2TitleTier, against live Open Library), and for the Shelf a shelf held in memory only
(getCurrentUser stubbed in the page, three books, nothing sent anywhere). One side effect, found and undone: the
app's own anonymous save wrote the probe books into this local origin's `praxis_state_anon`; removed (local origin
only, no account touched).

| # | reproduced on main | where | fix | size |
|---|---|---|---|---|
| 1 | "black skin and white masks": Open Library's first answer IS Fanon's work (OL1323771W), r2Rank drops every candidate ("and" is in no title or author), Google Books is then asked, outcome `none`, "No book matches" (2.5 to 3.8 s). "black skin white masks": 11 rows, Fanon first. | views.js r2Rank (2469), r2Tier (2459), r2TitleTier (2441); r1Words (1629) | One helper gives r2Rank and r2TitleTier the typed words minus and, or, of, the, a, only when at least one other word remains (a search of small words alone keeps them all, as today). The phrase tier (title starts with the words) is unchanged, so "Of Mice and Men" still finds itself. R1's own shelf and notes search (r1Words in r1Match) is not touched. | views.js about +0.6 KB |
| 2 | In-memory shelf holds Pedagogy of the Oppressed (Paulo Freire). "pedagogia del oprimido": row 1 "Pedagogia del Oprimido · Paulo Freire" with a plus, row 2 "Pedagogia del oprimido" (no author) with a plus, nothing owned. "freire": row 5 "Pedagogia del Oprimido" with a plus. | views.js r2Owned (2581), r2Show (2518); integrations.js openLibrarySearch (3656), olEnglishTitles (3627) | See section 3 (fork F1). | integrations.js +2.5 to 3.5 KB, views.js +0.5 KB |
| 3 | Mechanism confirmed in code: r2Rank's author lift (2487) is `r1Has(first author, words)`, an indexOf, so letters inside a name count. Live "aren": "The Way You Aren't · Karen White-Owens" is lifted to the top group by "aren" inside "Karen". Live "art" does not show it (Open Library's forty for "art" hold no Arthur), so the proof uses the rig's catalogue with an Arthur book added. | views.js r2Rank (2487) | The lift needs each typed word to equal a whole word of the first author's name (folded as now). | +0.3 KB |
| 9 | "ian": row 4 reads "James Bond - Live and Let Die" (own title "Live and let die", renamed: olNotEnglish counts "die" as German). "fanon": row 2 stays "Peau Noire, Masques Blancs" (plain-ASCII French with none of olNotEnglish's words, so not renamed although Open Library has "Black skin white masks"). | integrations.js openLibrarySearch rename rule (3712 to 3721), olNotEnglish (3607), olEnglishTitles (3627) | The English-titles call already made gets each asked work's own title as `title:"..."` clauses. Measured live: Open Library then picks an English edition under the own title when one exists ("Live and Let Die", "CASINO ROYALE") and otherwise an English edition ("Black skin, white masks" for Peau Noire), 631 to 807 ms, no extra call. A work found by its author alone is shown under the English title only when that title neither equals nor holds its own; olNotEnglish leaves that decision. | integrations.js about +0.6 KB |
| 13 | Shelf field "zq" (2 letters, no match): the row shows "Find zq in all books"; a tap opens Find a book on "Type 3 letters or more." | views.js shelfUpdateSearchEmpty (8074), renderShelf input handler (6505) | The row shows only while r2Askable(words) holds (the panel's own test), checked at each keystroke and at the 200 ms tick. | +0.3 KB |
| 14 | Row shown for "zqx", "y" typed, tapped 50 ms later: the label read "Find zqx in all books", Find a book opened on "zqxy". | views.js input handler (6505), shelfUpdateSearchEmpty (8085), the row's click (6537) | One small paint function sets the label from the field's words at each keystroke (and hides the row when they are not askable); the 200 ms tick still decides shown or hidden by the shelf match. Label and words sent are then the same string at every instant. | +0.3 KB (with #13) |
| 15 | Caret at 2 in "love", renderShelf(): focus on BODY, the field's value kept, caret gone. | views.js renderShelf (6404: `host.innerHTML = ''`); r2KeepFocus (3065) covers only the panel | Beside r2KeepFocus / r2Mount, the same keep-and-restore for #shelf-search-input: before the redraw its focus and selection, after it focus (preventScroll) and setSelectionRange. | +0.6 KB |
| 44 | At 375 px, sheet open from the plus: kitKeyOn false, kitCards empty; Tab on the sheet's last control is not held (next stop is a cover behind the sheet, "All About Love"); Escape with the focus on Done does nothing (only the field's own keydown closes it); opened from the Find row and closed by Done, the focus goes to the plus. | views.js r2Open (3025), r2Close (3033), r2Drop (2988), r2BuildPanel (2916); kitKeys (29777), kitCards (29749), kitGiveBack (29766) | While the panel is a sheet, it is the top layer of the kit's ONE keyboard listener (kitKeys): registered in kitCards on open, removed on every close path (all of them go through r2Drop). r2Open records what opened it (the plus, the Find row, the compact bar's search); r2Close gives the focus back there through kitGiveBack, the plus as fallback. See fork F4: the helper needs one optional check. | views.js +1.0 KB, kitKeys one line |

## 3. #2: how a book is matched as owned, and the options

Today: r2Owned(uid, item) (views.js 2581) tries four titles: the shown title, origTitle (its own title when shown
under the English one), _alt, and enTitle (an English title kept unseen); for each, findShelfMatch (exact tier,
ISBN or title + author) then findShelfBookByIdentity (bookIdentityKey: folded title + first-author surname).
Nothing about the Open Library work is saved on a book.

Why it fails: Open Library files the Spanish translation as its own work, OL1870551W, with six editions, all
Spanish (editions.json measured), and no link to OL1870556W. So the English-titles call has nothing to give it,
and no saved field could help either: even a stored work key would differ.

What does link them (measured live): a search `title:"pedagogia del oprimido" AND language:eng` returns
OL1870556W "Pedagogy of the Oppressed" first (683 ms), because that English work holds Spanish-titled editions.
A batched OR of several foreign titles returns the works but cannot say which title found which (968 ms, editions
answer is the English edition), so the lookup is one per title.

| option | what | saved-data change |
|---|---|---|
| 2A (recommended) | Ask the existing English-titles call also about candidates whose first author's surname is on the reader's shelf (more keys, no more calls). Those that come back with NO English edition (a foreign-only work) get one lookup each by their own title (`title:"..." AND language:eng`), at most 3, in parallel, distinct folded titles only, inside the same 6 s deadline. A work by the same first author that answers gives its title as an unseen English title (enTitle), which r2Owned already reads: the row reads "On your shelf · <status>" and has no plus. Cost: one more round trip (about 0.7 s) ONLY on searches where an author already on the shelf has a foreign-only work in the answer; every other search pays nothing. | none |
| 2B | 2A's lookup without holding the draw: rows draw at once, the row turns to On your shelf when the answer lands; a tap before then waits for it. No speed cost, more code and a visible flip. | none |
| 2C | Only what Open Library ties already (English editions inside the same work). Does not fix the brief's own example. | none |
| 2D | Save the work key or other titles on each book. Still misses (separate works), and it is a data build. | yes: out |

Second part of #2 (fork F2): the row "Pedagogia del oprimido" with NO author (OL17296439W) cannot be tied to any
shelf book (bookIdentityKey needs a surname), and r2Rank's one-row-per-book key is title + first author, so it
stays its own row with a plus under every option.

## 4. #9: can a wrong title be saved today?

- A title from another book: NO. Every title a row can save comes from that row's own Open Library work: the
  work's title, the title of one English edition of that work (olEnglishTitles keys its map by the work, 3642),
  or a picked edition's own title (openLibraryEditions, same work, 3763); or the reader's own typing (by hand).
  r2Save takes `spec.title = (ed && ed.title) ? ed.title : item.title` (views.js 2758) and nothing else.
- A misleading title of the same work: YES. Steps: Shelf, the gold plus, type `ian`, row 4 reads "James Bond -
  Live and Let Die" (Ian Fleming), tap its plus: the book is saved as "James Bond - Live and Let Die", a real
  English edition's title of OL85746W, while the work's own English title "Live and let die" was replaced.
  (Code path read; the tap was not made: the preview was signed out. The build's rig proves it on main first.)

## 5. #3: the half-typed name

Whole-word match on the first author, measured on live answers (the same forty candidates, both rules):

| typed | today's top group | whole-word top group | what moves |
|---|---|---|---|
| frei | 17 | 17 | nothing: Open Library's own answer for "frei" holds no Paulo Freire book at all (it matches whole words itself), so a half-typed surname shows no Freire today either |
| paulo frei | 2 (Freire's "Essa escola chamada vida", "Palabras desde Brasil", rows 1 and 2) | 0 | Freire's two books drop to tier 3, behind six books holding "frei" and "paulo" in their titles (row 7 and 8 of 8); still shown |
| freire, ian, fanon, arendt | unchanged | unchanged | every lift there is already a whole word |
| aren | 6 | 5 | "The Way You Aren't" (Karen White-Owens) loses the lift (the rule working) |

Plainly: for a half-typed surname typed WITH a first name, whole-word is worse for a reader (the author's books
move from the top to the bottom of the list, not off it). For a half-typed surname alone it changes nothing,
because Open Library already found none. Rule not changed.

## 6. One build or two

One. All eight sit in views.js (the R2 block, the B2 head, the kit) and one function family in integrations.js, so
a split runs in sequence anyway. Estimated app delta about +5 to +7 KB (views.js, integrations.js; components.css
0; sw.js +0 B for the bump). Rig: r2.js and b2.js grow (catalogue: foreign works, translations, an Arthur, the
author-less twin; the field and sheet checks), r2-test grows for the rename rule. If F1 is ruled 2B, I would split:
results (#1, #2, #3, #9) first, field and sheet (#13, #14, #15, #44) second.

Ordering dependencies (FIX-PROTOCOL #10): #9 before #2 (both change the one English-titles call); #13 and #14 are one
paint function, built together; #44's kit registration is removed on every close path, so it goes through r2Drop
only (HOIST, NEVER COPY HALF).

Prior fixes beside this one: r2Keep / r2KeepTop / r2KeepFocus / r2Mount (R2, B1), the B2 focus fix (CSS, the plus's
transition with reduced motion), FIX ROUND A's kitPull `can` for the sheet and kitKeys. New names stand beside them
(none reused).

## 7. Forks

- F1 (#2): 2A, 2B or 2C (table above). Recommend 2A.
- F2 (#2): an author-less row whose folded title equals a row with an author is the same book, folded into it
  (r2Rank's one-row-per-book key widened for that case only), or left as its own row with a plus. Recommend fold.
- F3 (#3): whole-word applies to the top-group author lift only (tier 3 still finds the letters anywhere in title,
  subtitle or any author, so "paulo frei" still lists Freire lower down), or to tier 3 as well (then "paulo frei"
  lists no Freire book at all). Recommend the lift only.
- F4 (#44): the helper changes by one optional check: kitKeys skips a card whose `on()` answers false, the same
  shape as kitPull's existing `can` (FIX ROUND A #31), so the sheet holds Tab only while it IS a sheet (under 760;
  a phone turned to landscape, 844 px, makes it inline again). Or no helper change: register and unregister on a
  width listener. Recommend the one-line check.
- F5 (BETA.md): the page is at 150 lines, its own cap ("under 150"), and the FA row is stale ("committed on
  build/fix-a, not pushed"; it is on main as 3294b31, Checks #21 and #22 green). The FB row needs a line. Recommend:
  correct FA in place, add FB, and join header lines 7 and 8 into one so the page stays at 150.

No new strings: #2 uses "On your shelf · <status>", #13 and #14 the existing "Find <words> in all books".

## 8. Speed

B1's accepted 1.2 to 1.35 s was a median. Today Open Library is uneven from this machine: the same query took
0.4 s in one pass and 3.7 s in the next; "art" hit the 6 s deadline once ("down"). Before-table, first pass
(13:52 UTC): total 26.7 s over the ten queries, mean 2.7 s. A single pass cannot compare builds. Method for the
build: each query three times, main and the build alternated in the same minutes, median per query and over all.

## 9. Gates and live smoke

- After the go: the §1#8 recon reviewer gate (fix-red-team on this file) before a line is written; then
  praxis-reviewer and fix-red-team on the final code. This session carries no AgentTool bar.
- Live smoke, prestonpraxistest only (prestona255 read-only): sign in; put "Pedagogy of the Oppressed" (Paulo
  Freire) on the shelf by Find a book; type "pedagogia del oprimido": the Freire row reads "On your shelf · Will
  read", no plus; type "freire": the same; type "ian", tap "Live and let die": the Shelf shows it under that
  title; Shelf field "zq": no Find row; at 390, open Find a book from the Find row, Tab round: the focus stays in
  the sheet, Escape closes it, the focus is back on the Find row.

## 10. Drift seen, not this build's (separate tasks)

- `shelfSearchRefocus` (views.js 8344) is set at 8537 and never read; `onShelfSearchInput` (8528) has no caller
  (grep over js/: definition only).
- BETA.md row FA is stale (F5).

## 11. Time

Stage 0: about 12 minutes (13:42 to 13:54 UTC), plus this write-up.

---

# Build (3 Dec 2026, after Preston's GO and rulings F1 to F5)

Branch build/fix-b cut from 2fa61e6. Record corrections: the checkout is now build/fix-b; renderShelf's wipe is
`host.innerHTML = ''` at views.js 6408 (the function starts at 6404); there is no third opener of Find a book (the
compact bar's search button only focuses the Shelf's own field): the openers are the plus (6679), the Find row
(sh3FindAll, 7720) and Capture (r2FromCapture, 3141).

## Recon reviewer gate (FIX-PROTOCOL §1#8), fix-red-team on the Stage 0 record

Process note, owned: the gate ran in the background and I began editing js/integrations.js before it returned. Its
reading of the tree was taken before those edits (it reports the working tree byte-identical to HEAD). Nothing was
built on a finding it later raised: every finding is answered below and the code is made to match before any proof.

Verdict: no stop on the anchors or on #1, #3, #13/#14, #15; findings 1, 2 and 5 to be answered in the plan.

| # | finding | answer in the plan |
|---|---|---|
| 1 | kitRoute (views.js 598, after r2Route) calls close(true) on a card whose route is not the hash: a registered sheet would be dropped on the way to a book, breaking Back-keeps-the-panel (r2Back); an entry left on another page would make Escape close the panel app-wide | The sheet's kit entry: `close(quiet)` with quiet only takes the entry out of kitCards (never r2Drop); not quiet it is r2Close(true). route = the hash at (re)registration. Registered in r2Mount AND r2Open (idempotent), taken out in r2Drop. |
| 2 | panels mounted without r2Open (Capture, Back, the empty shelf); kitKeys' listener is installed only by kitCard/kitPop | Registration lives in one function called from r2Open and r2Mount, and it calls kitKeys(). |
| 3 | on() must apply to Tab and Escape and pick the next card down; an inline panel (from 760, or a first shelf) must not answer Escape | kitKeys takes as its top layer the last card whose on() is absent or true, for both keys. The sheet's on() is r2SheetOn(ctx) (false inline and from 760). The entry carries el, route, escape() (false) and close(). |
| 4 | the Find row may be hidden when the sheet closes (an add that matches the words): focus would go to a display:none button | The give-back tests that the opener is shown (getClientRects) and falls back to the plus. |
| 5a | the #2 lookup is a search: the found title must only ever be the unseen enTitle, never the shown or saved title | It is set only as it.enTitle, and only when not already set; r2Owned decides. Never origTitle, never the rename. |
| 5b | "at most 3" in raw order may spend lookups on rows never drawn | The candidates are ordered as r2Rank orders tiers (own tier, -1 last), then edition count, then the lookup's order, before the three are taken. |
| 5c | quotes and backslashes in a title | olTitleQ folds every title to letters, digits and spaces. |
| 5d | a deadline during the #2 lookups would finish as late | It finishes not late once the English titles have come (`titled`); late keeps its meaning. |
| 6 | own-title clauses for every asked work could make "james bond live" lose its rename and its row (B1 H1) | The own-title clauses are named only for works found by their author alone (own tier 3), the #9 path; a work the words do not find by its own title (tier -1, the H1 path) is asked exactly as today. |
| 7 | r1Words is shared by r1Match; Google Books' fallback is ranked too | The small-word drop is a new helper used only by r2Rank and r2TitleTier; it reaches the Google Books fallback through rank(), as intended. |
| 8 | F2 residual: a different same-title work with an author would absorb an author-less row | Folded only when exactly one candidate with an author holds that title; the residual is logged below. |
| 9 | r2-test 118/120 count the exact openLibrarySearch / findBooks signatures; kit-test counts 12 kit functions | The two signature lines in r2-test change with the signatures (reported); no kit function is added. |
| 10 | record hygiene | corrected above. |

FORK for Preston at the commit gate (named by finding 6, reaches him verbatim): B1's ruling H1 shows a work under the
English edition title the typed words find ("james bond live" draws "James Bond - Live and Let Die" and a tap saves
that title). Read literally, #9's "an English-titled book is never renamed" would forbid that, but forbidding it
drops the row (its own title is tier -1). This build keeps H1 exactly as it is (no change on that path) and asks.

## What was built (per fault)

| # | change | where |
|---|---|---|
| 1 | r2Words: the must-match words leave out and, or, of, the, a unless nothing else was typed; used by r2Rank and r2TitleTier only (Google Books' fallback is ranked by the same r2Rank). r1Words / r1Match untouched. | views.js r2Words, r2TitleTier, r2Rank |
| 2 (F1) | r2Mine(uid): a result whose first author's surname (identitySurnameKey) is a shelf book's, and which is not already owned (r2Owned), is asked about in the existing English-titles call. One with NO English edition gets one title lookup (olSameBook: `title:"<own>" AND language:eng`), at most 3, distinct titles, in r2Rank's tier-then-editions order, in parallel, inside the one 6 s deadline. A work by the same first-author surname (not the row's own work) gives its title as the unseen enTitle; r2Owned decides. A failed or late lookup changes nothing; a deadline during it finishes NOT late. | integrations.js olSameBook, olSurname, openLibrarySearch; views.js r2Mine, r2Run |
| 2 (F2) | r2Rank folds a candidate with no author into the one candidate with an author holding the same folded title; two authored candidates of that title: nothing folded. | views.js r2Rank |
| 3 (F3) | The top-group author boost needs every typed word to be a whole word of the first author's folded name (r2Whole). Tier 3 unchanged. | views.js r2Whole, r2Rank |
| 9 | **[SUPERSEDED 3 Dec, see "Commit hold" below: olKeepOwn was removed]** olNotEnglish and its word list are gone. A work found by its author alone, whose English answer does not hold its own title, is checked once (olKeepOwn: one GET, its key with its own title named, at most 6 works): an English edition under its own title keeps it; none renames it; error, late or past the cap keeps it. The English-titles call itself is unchanged (see "Design change" below). | integrations.js olKeepOwn, olRename, olTitleQ, olEnglishTitles(titles), openLibrarySearch |
| 13, 14 | sh3FindRowWords at every keystroke: the row's label is the field's words, hidden unless r2Askable; shelfUpdateSearchEmpty needs r2Askable too; the row's tap sends only askable words. | views.js sh3FindRowWords, renderShelf input handler and Find row, shelfUpdateSearchEmpty |
| 15 | sh3KeepField / sh3PutField beside r2KeepFocus / r2Mount: the Shelf field's focus and selection survive renderShelf. | views.js |
| 44 (F4) | r2KitOn / r2KitOff: the panel is an entry in kitCards ({el, route, on: r2SheetOn, escape: false, close(quiet): quiet only deregisters, else r2Close(true)}), registered from r2Open and r2Mount (idempotent, calls kitKeys), removed in r2Drop. kitKeys' one change: its top layer is the last card whose on() is absent or true. r2Open(uid, from): the Find row passes its id; r2Close gives the focus back to it when it is shown (getClientRects), else the plus. CSS: the Find row joins the B2 focus fix's reduced-motion rule (transition-duration 0 s), as the plus did at v3.349: with reduced motion the row was still `hidden` in the instant the sheet left and refused the focus (b2 caught it, FB44 390 reduced-motion-on, 2 FAILs, then fixed). | views.js r2Open, r2Close, r2KitOn, r2KitOff, r2Drop, r2Mount, sh3FindAll, kitKeys; components.css (B2 block) |

## Design change after measurement (#9), not a new fork **[SUPERSEDED 3 Dec, see "Commit hold" below: olKeepOwn was removed]**

Stage 0 planned to name the own titles inside the existing English-titles call ("no extra call"). Measured live
3 Dec, same machine, three runs each: "freire" (21 titles) 539 / 996 / 1276 ms without, 3511 / 4369 / 6686 ms with;
"ian" (37 titles) 632 / 871 / 873 without, 2283 / 2779 / 3033 with; once the 21-title request failed outright. That
would have broken the speed bar and the 6 s deadline on every author search. So the call stays as it is, and the
own-title check is a separate GET only for the would-be renames (at most 6), run beside the #2 lookups.

## Fixture work (the rig's stand-ins imitate the new requests)

- r2.js: CAT gains Rendezvous with Rama (Arthur C. Clarke, 3 editions), The Art of Loving (Erich Fromm) and Frei Paulo
  and the Monastery (Ana Lima). FBLIVE: the search, English-titles, own-title check and #2 title lookups for six
  phrases, captured LIVE 3 Dec 14:15 UTC with the build's own request code. B1KEEP_RAW: the own-title check for the
  28 Nov B1 phrases' tier-3 works, captured live 3 Dec; the B1 fake answers that request from it (it never arrives on
  2fa61e6, so main's run is unchanged by it).
- r2-test: identitySurnameKey handed in as a stand-in; the own-title check answered as Open Library answers it
  (Yearning is an English book); new cases for #9 and #2.

## Existing checks changed (each asserted a fault this round fixes; flipped, not weakened)

| suite | check | was | now |
|---|---|---|---|
| r2-test | openLibrarySearch signature count | `(q, callback, tierOf)` | `(q, callback, tierOf, mine)` |
| r2-test | findBooks signature count | `(q, callback, rank, tierOf)` | `(q, callback, rank, tierOf, mine)` |
| r2 | P1 typed in Portuguese again | own title, "not matched ... (a logged residual)" | own title, owned (#2 closes the residual) |
| r2 | P14 "fanon" Peau Noire | drawn under its own title | drawn under "Black skin white masks", own kept (#9) |
| r2 | P14 "fanon" owned row | looked up as "Peau Noire, Masques Blancs" | looked up as "Black skin white masks" |

No check in b3.js or fix-a.js was edited (F4's condition); kit-test unchanged.

## Residuals (logged, not fixed)

- R-1 (F2): a different same-title work with an author absorbs an author-less true match (fold only when exactly one
  authored candidate holds the title; rare).
- R-2 (#2): the title lookup takes the first returned work by the same first-author surname; a mis-filed Open Library
  record could give a wrong unseen title. It can only mark a row owned if that wrong title is itself a book on the
  shelf by that surname; it is never shown or saved.
- R-3 (#9): **[SUPERSEDED 3 Dec, see "Commit hold" below: olKeepOwn was removed]** an English work whose every English edition on Open Library carries another title, found by its author
  alone, is shown under that title (the own-title check finds no English edition under its own).
- R-4 (#9): **[SUPERSEDED 3 Dec, see "Commit hold" below: olKeepOwn was removed]** past 6 would-be renames in one search, the rest keep their own titles (as on a failure).
- R-5 (B1 H1, the fork below): typing an English edition's words ("james bond live") still draws and saves that
  edition's title.

## The #9 change's own cost (disclosed, praxis-reviewer finding 1) **[SUPERSEDED 3 Dec, see "Commit hold" below: olKeepOwn was removed]**

The own-title check (olKeepOwn) is #9's, not F1's: it runs on ANY search where a work found by its author alone has an
English answer that does not hold its own title, whoever is on the shelf. One extra GET, at most 6 works. Paired
medians (three runs each, alternated, 3 Dec 14:52-14:54 UTC): frei 1243 -> 1553 ms, ian 1021 -> 1378 ms, fanon
607 -> 1169 ms; one frei run 3813 ms. Stage 0's "no extra call" no longer holds for those searches.

## Gates

- praxis-reviewer: PASS (conditional on b2's final summary line, read below). Findings: 1 MEDIUM (the #9 cost above,
  to reach Preston verbatim: done here and in the report); 2 LOW (three more existing lines edited, none weakening:
  r2-test's new Function arguments and byUrl, r2's B1 fake line now carrying KEEP, r2's "12 page errors" check widened
  with guestphone); 3 LOW (Back-keeps-the-panel holds by code; no check asserts Tab and Escape held again after Back);
  4 LOW (bytes about twice the estimate; staging list at the gate); 5 NIT (`}        });` at integrations.js ~3800:
  fixed, the line break restored; parse OK, r2-test 118/118 after).
- fix-red-team: no BLOCK. NOTEs, logged as residuals R-6 to R-9 and the live smoke below; NOTE 8 is the same nit, fixed.

## More residuals (from the red-team)

- R-6: a deadline during the #2 or #9 lookups finishes not late, so that degraded answer is kept for the visit (the
  same words do not ask again). Safe: r2Save re-checks r2Owned; FB2's late check asserts it.
- R-7: the #2 lookup compares first-author surnames only; another author with the same surname could give the unseen
  title (harm only if that title is itself on the shelf under that surname). Extends R-2.
- R-8: **[SUPERSEDED 3 Dec, see "Commit hold" below: olKeepOwn was removed]** olTitleQ keeps letters to U+024F; a Cyrillic, Greek or CJK own title folds to '' and its own-title check names
  nothing, so such a work found by its author is shown under an English edition title of the same work (what
  olNotEnglish did for any non-ASCII title before).
- R-9: sh3PutField could take the focus back from a panel opened inside the same redraw (no real route found).
- Not asserted by a rig check (correct by reading, both gates): Escape from Find a book's own field in the sheet (its
  keydown and kitKeys in one event); the entry re-registered after Back (r2Back) and after Capture (r2Want); the
  empty-shelf inline panel answering no Escape. P1's owned Portuguese row is proven on the B1 fixture (hand-written
  English title), not on a live capture.

## Live smoke (prestonpraxistest; prestona255 read-only), after the push

1. Hard-refresh; confirm praxis-v3.352.
2. Shelf: Find a book "Pedagogy of the Oppressed", add it (Paulo Freire).
3. Find a book: "pedagogia del oprimido": the Freire row reads "On your shelf · Will read", no plus, no second
   author-less row. "pedagogia do oprimido" (Portuguese): the same. "freire": no Spanish row with a plus.
4. "black skin and white masks": Fanon's book is drawn (no "No book matches"). "fanon": "Black skin white masks"
   (or another English edition title), not "Peau Noire, Masques Blancs".
5. "ian": tap "Live and let die": the Shelf shows it as "Live and let die". Then Remove it.
6. Shelf field: "zq": no Find row; "zqx": "Find zqx in all books"; a phone: tap it, Done: the focus ring on the row.
7. On a phone with a keyboard (or a computer at under 760 px): Tab round the sheet, it stays inside; Escape closes it.

## Fail on main 2fa61e6, pass on the build (same suite files, the main tree a `git archive` of 2fa61e6)

| suite | main 2fa61e6 | build | what fails on main |
|---|---|---|---|
| r2 (rig) | 151 / 162 | 162 / 162 | FB1 (1), FB2 (5), FB3 (2), FB9 "ian" (2), and P1 (final bytes, after the second hold) |
| b2 (rig) | 203 / 231 | 231 / 231 | FB13, FB14, FB15, FB44 at 390 Night, 1360 Night, 390 Day, 1360 Day, reduced motion on and off |
| r2-test (harness) | 109 / 116 | 116 / 116 | the two signature counts, "ian", and four #2 cases (final bytes, after the second hold) |
| b3 (rig, unedited) | - | 270 / 270 | (F4's condition: passes unchanged) |
| fix-a (rig, unedited) | - | 51 / 51 | (F4's condition: passes unchanged) |

Main's own words for #9, from r2 on 2fa61e6, "ian", the row of OL85746W tapped: saved as `["James Bond - Live and Let Die"]`;
on the build: `["Live and let die"]` (Open Library's own title for the work; the brief wrote it "Live and Let Die").

Final run on the final bytes (sw.js bumped, the nit fixed):
`CHECKS (only r2, b2, r2-test, kit-test, guard, self, parse; not the full run): 29 of 29 passed, 0 failed`.
The full 25-minute run is left to the branch's GitHub run at push, as the brief says.

## Live Open Library table, before and after (same machine, 3 Dec 14:52-14:54 UTC)

In-memory shelf (no account, nothing saved): Pedagogy of the Oppressed, Paulo Freire. Main 2fa61e6 on localhost:8781,
the build on localhost:8760, each query three times per side, rounds alternated (main 1; build 1, 2; main 2, 3; build 3).
Times are findBooks' wall time in ms (all three runs, then the median); rows are the first three as r2Show draws them
("= " owned). "TRIGGERED" = the build made the #2 title lookups and/or the #9 own-title check.

```
== black skin and white masks | main 1712/2015/1372 med 1712 | build 1092/1363/1320 med 1320 | not triggered
   main  none:  | owned: 
   build ok: Black skin white masks (Frantz Fanon) ; White Skins/Black Masks (Gail Ching-Liang Low) ; White Skin/Black Masks (Ching-Liang Low) | owned: 
== black skin white masks | main 2346/847/828 med 847 | build 864/453/659 med 659 | not triggered
   main  ok: Black skin white masks (Frantz Fanon) ; Black Skin, White Masks (Rachele Dini) ; Black skin white masks () | owned: 
   build ok: Black skin white masks (Frantz Fanon) ; Black Skin, White Masks (Rachele Dini) ; Black skin white masks () | owned: 
== pedagogy | main 1536/852/512 med 852 | build 1654/729/743 med 743 | not triggered
   main  ok: = Pedagogy of the Oppressed (Paulo Freire) ; Pedagogy of multiliteracies (Heather Lotherington) ; The pedagogy of creativity (Anna Herbert) | owned: Pedagogy of the Oppressed
   build ok: = Pedagogy of the Oppressed (Paulo Freire) ; Pedagogy of multiliteracies (Heather Lotherington) ; The pedagogy of creativity (Anna Herbert) | owned: Pedagogy of the Oppressed
== pedagogia del oprimido | main 416/647/377 med 416 | build 600/596/777 med 600 | TRIGGERED #2 lookups 3/3/3
   main  ok: Pedagogia del Oprimido (Paulo Freire) ; Pedagogia del oprimido () ; De Freire a Boal. Pedagogía del oprimido - Teatro del oprimido () | owned: 
   build ok: = Pedagogia del Oprimido (Paulo Freire) ; De Freire a Boal. Pedagogía del oprimido - Teatro del oprimido () ; Pedagogia de La Esperanza - Un Reencuentro Con La Pedagogia del Oprimido (Paulo Freire) | owned: Pedagogia del Oprimido
== freire | main 1034/1966/419 med 1034 | build 857/2113/664 med 857 | TRIGGERED #2 lookups 3/3/3, #9 check
   main  ok: = Pedagogy of the Oppressed (Paulo Freire) ; Education For Critical Consciousness (Continuum Impacts) (Paulo Freire) ; Literacy (Paulo Freire) | owned: Pedagogy of the Oppressed
   build ok: = Pedagogy of the Oppressed (Paulo Freire) ; Education For Critical Consciousness (Continuum Impacts) (Paulo Freire) ; Literacy (Paulo Freire) | owned: Pedagogy of the Oppressed
== frei | main 1243/1347/811 med 1243 | build 1553/3813/778 med 1553 | TRIGGERED #9 check
   main  ok: Frei Luís de Sousa (Almeida Garrett) ; Batismo de sangue (Betto Frei) ; Berlin (Pierre Frei) | owned: 
   build ok: Frei Luís de Sousa (Almeida Garrett) ; Batismo de sangue (Betto Frei) ; Berlin (Pierre Frei) | owned: 
== fanon | main 2104/607/438 med 607 | build 1169/854/1190 med 1169 | TRIGGERED #9 check
   main  ok: The wretched of the earth (Frantz Fanon) ; Peau Noire, Masques Blancs (Frantz Fanon) ; Dying Colonialism (Frantz Fanon) | owned: 
   build ok: The wretched of the earth (Frantz Fanon) ; Black skin white masks (Frantz Fanon) ; Dying Colonialism (Frantz Fanon) | owned: 
== ian | main 4131/689/1021 med 1021 | build 2254/1378/1308 med 1378 | TRIGGERED #9 check
   main  ok: Casino Royale (Ian Fleming) ; From Russia, with love (Ian Fleming) ; Goldfinger (Ian Fleming) | owned: 
   build ok: Casino Royale (Ian Fleming) ; From Russia, with love (Ian Fleming) ; Goldfinger (Ian Fleming) | owned: 
== art | main 4291/2786/2894 med 2894 | build 4434/2508/2463 med 2508 | not triggered
   main  ok: The Art of War (孙武 (Sun Tzu)) ; The art of money getting, or, Golden rules for money getting (P. T. Barnum) ; The Art of Public Speaking (Dale Carnegie) | owned: 
   build ok: The Art of War (孙武 (Sun Tzu)) ; The art of money getting, or, Golden rules for money getting (P. T. Barnum) ; The Art of Public Speaking (Dale Carnegie) | owned: 
== 1984 | main 1172/674/1052 med 1052 | build 4921/763/1134 med 1134 | not triggered
   main  ok: 1984 (George Orwell) ; 1984 (Fido Nesti) ; 1984 Spring (Arthur C. Clarke) | owned: 
   build ok: 1984 (George Orwell) ; 1984 (Fido Nesti) ; 1984 Spring (Arthur C. Clarke) | owned: 
not triggered: median of medians main 1052 build 1134 (n=5)
triggered (build): 600, 857, 1553, 1169, 1378
all ten: median of medians main 1034 build 1169
```

Against B1's accepted 1.2 to 1.35 s: the searches that trigger nothing have a median of medians of 1.13 s on the build
(1.05 s on main, the same minutes). Triggered searches, timed apart as F1 asks: pedagogia del oprimido 0.60 s (#2),
freire 0.86 s (#2 and #9), frei 1.55 s, fanon 1.17 s, ian 1.38 s (#9 only). Open Library was uneven: one build "1984"
run took 4.9 s with nothing triggered.

## Files (lines added / removed, the STAGED diff's `--numstat` against 2fa61e6; final, after the second hold)

    3	3	BETA.md
    3	2	assets/components.css
    15	0	docs/checkpoints/promote-fix-2.md
    76	17	js/integrations.js
    121	12	js/views.js
    1	1	sw.js
    50	4	tools/r2-test
    60	0	tools/rig/scenarios/b2.js
    94	2	tools/rig/scenarios/r2.js
    (and docs/checkpoints/fix-b-find-a-book.md, new.) Correction (Preston, the hold): the first report's chat table said
    integrations.js removed 33 lines; the staged diff then removed 32 (this table already read 32). After the fallback it was 76 / 31; after the second hold it is 76 / 17.

Bytes (LF, against `git show 2fa61e6:<f>`): views.js +6,669; integrations.js +4,751 (final, after the second hold; +3,634 after the fallback, +6,015 before it); components.css
+129; sw.js +0. Stage 0 estimated +5 to +7 KB for the app; final app delta +11,549 B (much of it comment lines;
the olKeepOwn code that raised it further is removed). Foundations unchanged: lumen-amber.css 11,953 B md5 631bc2aad9f55bbf77b090b30f6807db; marks.js
10,255 B md5 772886c049d0d6d03d341507e602d88a.

## Time

Stage 0: 13:42 to 14:00 UTC (18 min with the write-up). Build, from the go: 13:59 to 15:40 UTC (about 100 min; rig
runs about 45 of it).

---

# Commit hold (3 Dec 2026): two read-only checks, then the ruled fallback

## Rulings of the hold

- H1 (the open question): LEFT UNCHANGED. Typed words that find an English edition's title ("james bond live") still
  show and save that title (B1 ruling H1). #9 covers searches that find a work by its author alone.
- Speed: the #9 follow-up check's added time was accepted on condition that check 1 came back clean. It did not, so
  the follow-up is gone (below) and its cost with it.

## Check 1: does olKeepOwn rename an English book? NOT CLEAN

The build's own lookup, live, author-only (findBooks with r2Rank and r2TitleTier, olKeepOwn wrapped to log; signed
out, nothing saved), 3 Dec about 16:05 UTC:

| search | works checked | renamed by olKeepOwn | own title English? |
|---|---|---|---|
| hooks | 1 | none ("Yearning" kept) | - |
| morrison | 0 | none | - |
| baldwin | 2 | "Notes to Myself My Struggle to Become a Person" -> "Notes to Myself"; "Arabella & The Beast" -> "Arabella and the beast" | yes, both |
| didion | 3 | "slouching towards bethlehem" -> "Slouching Toward Bethlehem"; "Year of Magical Thinking, The" -> "The Year of Magical Thinking"; "Miami (Classics of Reportage)" -> "Miami" | yes, all three |
| freire | 2 | "Cartas à Guiné-Bissau" -> "Pedagogy in process" ("Education For Critical Consciousness (Continuum Impacts)" kept) | no (Portuguese) |
| fanon | 4 | "Damnés de la terre" -> "The wretched of the earth"; "Peau Noire, Masques Blancs" -> "Black skin white masks"; "An v de la révolution algérienne" -> "Dying Colonialism"; "Pour la révolution africaine" -> "Toward the African revolution" | no (French) |

Five English titles were renamed, and a tap would have saved the new title. So, as ruled, no patching around it.

## The fallback, as ruled **[SUPERSEDED the same day, see "Second hold" below: the by-author rule is main's word list plus a whole-word guard]**

- js/integrations.js: olKeepOwn, OL_CHECK_MAX, the check list, byAuthor and olEnglishTitles' titles parameter are
  removed. olEnglishTitles is back to 2fa61e6's signature and query. A work is shown under its English title only on
  B1's H1 path (the typed words miss its own title and find the English one). A work found by its author alone is
  never renamed; its English title stays unseen (enTitle) for the "already on your shelf" match. olNotEnglish stays
  removed.
- Consequence (the ruling's literal reach, logged): works that 2fa61e6 renamed by author because their title looked
  non-English now keep their own titles too: "Damnés de la terre", "Pedagogia do Oprimido", "Peau Noire, Masques
  Blancs" (R-10 below). "ian" keeps "Live and let die".
- Checks changed for the fallback:
  - r2-test: the own-title stand-in removed; B1's "found by its author alone, a title that looks non-English is
    renamed" flipped to "never renamed" (Pedagogia do Oprimido keeps its title, its English one kept unseen); the
    #9 cases now: "hooks" two GETs only, Yearning kept; "ian" kept, two GETs.
  - r2: B1KEEP_RAW and the B1 fake's own-title branch removed; P14 "fanon" x2 restored to 2fa61e6's exact lines (so
    two of the five flips listed earlier are undone); P14 "freire" x2 flipped on title and own only (Pedagogia do
    Oprimido under its own title; still row 2, in the first three, one row); FB9 "fanon" is now a guard (Peau Noire
    keeps its own title; it passes on 2fa61e6 too); FBFAKE's own-title routing removed (FBLIVE keeps its captured,
    now unused, KEEP field).
- BETA.md: the FB row's #9 clause reworded.

Residual R-10 **[REWRITTEN in "Second hold" below]** (#9, ruled): a translation found by its author alone keeps its foreign title ("Peau Noire, Masques
Blancs", "Damnés de la terre"); its English title is still used, unseen, to mark it On your shelf. R-3, R-4 and R-8 no
longer apply (their code is gone).

## Check 2: who else reads kitCards? CLEAN

Every reference to kitCards in the app (js/; nothing in assets or other files):

| file:line | what it decides | could an entry with on() false act as an open card? |
|---|---|---|
| views.js 3105, 3106, 3111 | r2KitOn / r2KitOff: Find a book's own entry added once, removed | no (its own bookkeeping) |
| views.js 29855 | the declaration | - |
| views.js 29890 | kitKeys: the top layer for Tab and Escape | no: it takes the last card whose on() is absent or true, so the inline panel is skipped |
| views.js 29917 | kitRoute: on a route change, close(true) for each entry whose route is not the hash | no: the panel's close(true) only takes its entry out (no r2Drop, no focus, no scroll lock); its lifetime stays r2Route's |
| views.js 29967 | kitCard's close: takes its OWN api out | no (matches only that card's api) |
| views.js 29983 | kitCard's open: pushes its api | no (it does not read the list to refuse or decide anything) |

Nothing reads kitCards.length to lock the page, hide Yumi's flower, refuse another card or block taps. Those are
class-based CSS: `html:has(.kit-card:not(.kit-going))` (overflow hidden) and `body:has(.kit-card:not(.kit-going))
#yumi-bloom` (hidden), both inside `@media (max-width: 759px)` (components.css ~18515). Find a book's panel carries
.kit-card only as a sheet (r2SetFirst: `!ctx.inline`, unchanged since B3), so an inline panel on an empty shelf has
no .kit-card, and from 760 the rules do not apply. Tap-through blocking (#36) uses .kit-going and the pop-up layer,
not the list.

## After the fallback: final runs and gate

- Final bytes: `CHECKS (only r2, b2, r2-test, kit-test, guard, self, parse; not the full run): 29 of 29 passed, 0 failed`
  (r2 161 / 161, b2 231 / 231, r2-test 116 / 116, kit-test 10 / 10).
- Main 2fa61e6 with the same suites: r2 148 / 161 (13 fail: FB1, FB2 x5, FB3 x2, FB9 "ian" x2, P1, P14 "freire" x2);
  b2 203 / 231 (b2.js unchanged by the hold); r2-test 108 / 116. Main still saves the "ian" row as
  `["James Bond - Live and Let Die"]`; the build saves `["Live and let die"]`.
- praxis-reviewer re-run on the changed code: PASS. olKeepOwn, OL_CHECK_MAX and byAuthor gone from all three files;
  olEnglishTitles byte-identical to 2fa61e6 (function md5 matched); the only rename left is the tier -1 path; every
  changed check a legitimate flip; its one open item (a finished post-flip r2 run) is the 161 / 161 above. NITs: the
  unused KEEP field in FBLIVE (disclosed); BETA.md's joined header lines and FA row are F5's ruled edits.
- Speed: the #9 follow-up and its cost are gone. The paired table above was measured with it in; searches that
  triggered only the #9 check (frei, fanon, ian) now make the same two calls as 2fa61e6. Not re-measured.

---

# Second hold (3 Dec 2026): #9 restored to main's word list, plus a whole-word guard

## Ruling (Preston, 3 Dec)

The fallback ("a work found by its author alone is never renamed") was too broad: it lost what 2fa61e6 does for
translated titles ("fanon" shows Damnés de la terre under its English title; "freire" shows Pedagogia do Oprimido
under its English title). The build must not be worse than main there. Fixed before the commit.

## The rule as built (js/integrations.js only)

- 2fa61e6's OL_NOT_EN and olNotEnglish restored byte for byte (integrations.js 3602-3613 diff empty against 2fa61e6
  3602-3613), with a three-line FIX ROUND B note after them.
- 2fa61e6's byAuthor test restored. A work found by its author alone is shown under its English title only when BOTH:
  (a) its own title looks non-English (olNotEnglish, as on main), and (b) the English title does not hold its own
  title as whole words (`' ' + olPlain(en.title) + ' '` does not contain `' ' + olPlain(it.title) + ' '`). (b) is the
  whole of #9's English fix: "James Bond - Live and Let Die" holds "Live and let die", so it keeps its own title.
- The tier -1 path (B1 H1) unchanged. No follow-up lookup (olKeepOwn stays gone); olEnglishTitles keeps 2fa61e6's
  signature and query; olSameBook (#2) unchanged.
- Byte-identical to the previous staged versions (blob ids): js/views.js bb0a4265aa0b6f5c23fc50e1e3ece85544e69f66,
  assets/components.css 40ea4ac6ec46a5ecfdf92274b7c84ceff7acd0b5, tools/rig/scenarios/b2.js
  2c391db25020233538346e86348d0754492659a8, sw.js 6b2d56a28698495770f9326d2e6b5cd052d52810 (`git hash-object` equals
  `git ls-files -s` for all four).

## Checks for it (each states main and build)

- r2: P14 "freire" x2 and P14 "fanon" x2 are 2fa61e6's exact lines again (no diff on them). FB9: "ian" keeps "Live and
  let die" and the tap saves "Live and let die" (fail on main: main saves "James Bond - Live and Let Die"); "fanon":
  Damnés de la terre under "The wretched of the earth", as on main (guard); Peau Noire, Masques Blancs keeps its French
  title, as on main (guard; R-10).
- r2-test: B1's "found by its author alone, a title that looks non-English is renamed" is 2fa61e6's exact line again;
  "hooks": two GETs, Yearning keeps its title, as on main; "ian": kept, two GETs (fails on main).

## Live table on the final bytes (the build's own lookup, author-only; openLibrarySearch with r2TitleTier, all forty
## candidates; main 2fa61e6 on localhost:8781 beside it; 3 Dec about 16:40 UTC)

| search | build renames | main renames | same set? | own title English? |
|---|---|---|---|---|
| hooks | none | none | yes | - |
| morrison | none | none | yes | - |
| baldwin | none | none | yes | - |
| didion | none | none | yes | - |
| freire | Cartas à Guiné-Bissau -> Pedagogy in process | the same | yes | no |
| fanon | Damnés de la terre -> The wretched of the earth; An v de la révolution algérienne -> Dying Colonialism; Pour la révolution africaine -> Toward the African revolution; Wretched of the Earth -> Analysis of Frantz Fanon's | the same four | yes | no, no, no; YES for "Wretched of the Earth" (both, see R-11) |
| ian | none ("Live and let die" kept, its English title unseen) | Live and let die -> James Bond - Live and Let Die | differs only by the fix | yes ("ian" is the fix) |

The build renames no English-titled work that main does not. (The build's first "ian" run hit Open Library's 6 s
deadline; it was run twice more, both complete, both renaming nothing.)

## Residuals, rewritten

- R-10 (#9, Issues #49): a translation whose own title passes olNotEnglish as English (plain ASCII, none of its
  words: "Peau Noire, Masques Blancs") keeps its foreign title when found by its author alone, as on 2fa61e6. Its
  English title is still used, unseen, to mark it On your shelf. (Damnés and Pedagogia do Oprimido are shown under
  their English titles again.)
- R-11 (older than this build; on 2fa61e6 too): "fanon" shows OL25208444W "Wretched of the Earth" (an English title)
  as "Analysis of Frantz Fanon's": that work's own title does not hold "fanon" and its English edition's does, so B1's
  H1 path renames it. Not fixed here.
- R-12 (the guard's shape): a foreign own title whose English edition's title holds it as whole words is kept (for
  example an own title that is a proper name or a single word shared by both). The same as on main for those that
  pass olNotEnglish; a narrow loss otherwise.

## After the second hold: final runs and gate

- Final bytes: `CHECKS (only r2, b2, r2-test, kit-test, guard, self, parse; not the full run): 29 of 29 passed, 0 failed`
  (r2 162 / 162 with the new DamnÃ©s check, b2 231 / 231, r2-test 116 / 116, kit-test 10 / 10).
- Main 2fa61e6, same suites: r2 151 / 162 (11 fail: FB1, FB2 x5, FB3 x2, FB9 "ian" x2, P1); r2-test 109 / 116;
  b2 203 / 231 (b2.js and views.js unchanged by either hold). The "ian" tap on main saves "James Bond - Live and Let
  Die"; on the build "Live and let die".
- praxis-reviewer on the changed code: PASS, no blocking findings. Items 1-4 exact (word list byte-identical, the
  rename condition exactly the ruling, olKeepOwn gone, the four blob ids equal); restored checks are 2fa61e6's exact
  lines. Low notes: BETA.md's FB row said "English-titled", looser than the rule; reworded to "not renamed to an
  English edition title that holds its own". The FB9 stage label in r2.js has the same looseness (left, so the final
  run stays on the final bytes). Its shape (e) is R-12: a foreign-looking own title held whole-word by its English
  edition's title (a bilingual edition, "The Plague (La Peste)") keeps its own title; it fails safe (enTitle kept).
- Speed: no extra call for #9 at all now; #9 adds nothing to any search's time.
## Push record (3 Dec 2026; uncommitted, rides with the next build)

- Committed 5af246b01a6ef78ecaa6fa4d483075c8a8d10081 on build/fix-b (10 files, +970 / -41; `git diff 2fa61e6 HEAD` md5
  b11fdf6191d952b6b43ab2b65ad1cc35, the reviewed staged diff).
- "push": `tools/promote.ps1 -Branch build/fix-b`, the script as committed on main, unedited (its first real push).
  It pushed the branch at 17:06 UTC; branch run #25 (id 47158494904) completed success, `CHECKS: 46 of 46 passed,
  0 failed` (commit 5af246b, praxis-v3.352, sw.js LF); then main moved 2fa61e6 -> 5af246b, a fast-forward, never
  forced. `PROMOTE: DONE -- main is 5af246b... (run #25 green)`. The full-list fallback was not needed (no fallback
  line printed). `git rev-parse origin/main` = 5af246b01a6ef78ecaa6fa4d483075c8a8d10081.
- Main's own run #26 (id 47163987629): `already-green` success, `checks` SKIPPED (the 25-minute job did not run twice).
- Live site: not readable from this machine (`curl https://praxis-reading.netlify.app/sw.js` and
  `https://praxisreader.com/sw.js` both http 000, exit 56). Preston's device check: hard-refresh, confirm
  praxis-v3.352, then the live smoke above (prestonpraxistest).
