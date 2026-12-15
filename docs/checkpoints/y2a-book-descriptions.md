# Y2a — book descriptions kept on every book

Y2a STARTED 6 Dec 2026. DATA build (Tier C). Model: Opus 5.5 (MODEL LAW v2: ruled work, Opus executes).
Branch to cut: build/y2a-book-descriptions from origin/main. Version: praxis-v3.355 -> praxis-v3.356.

## Stage 0 (read only) — 6 Dec 2026

### 0.1 Protocol docs
Found: CLAUDE.md, BETA.md (150 lines), PROTOCOL.md (v1.3), docs/FIX-PROTOCOL.md (v1.4), .claude/agents/
fix-implementer.md, fix-red-team.md, praxis-recon.md, praxis-reviewer.md, repo-mapper.md, studio-mockup.md,
studio-scan.md. Missing: none. `sh tools/ground-truth`: HEAD b8d524c, hook gate ARMED (core.hooksPath = hooks),
FIX-PROTOCOL v1.4, seven agents.

### 0.2 Git
- `git fetch origin`; origin/main = b8d524ca89eae5e50edfdd9812b8c14c824a5240 (as the brief expects).
- Local checkout is on build/y1b-deep-read-engine at b8d524c; no tracked file dirty.
- Branches not merged into origin/main (`git branch -a --no-merged origin/main`): audit-hold-22nov,
  claude/agitated-leavitt-706609, claude/musing-rosalind-c8e19f, claude/naughty-bell-cab163 (+ its origin copy),
  claude/pedantic-einstein-085c75, claude/praxis-umber-mockup, claude/serene-bassi-8e5dd6, claude/strange-morse-dca897,
  claude/suspicious-cohen-b55561, mockup/arc-standard (+ origin), rshelf-mockup. All old side/mockup branches; none
  is a build waiting to land.
- sw.js CACHE_VERSION = 'praxis-v3.355' (sw.js:12). Foundations: lumen-amber.css 11,953 B md5 631bc2aa..07db (ok),
  marks.js 10,255 B md5 772886c0..a88a (ok).
- The Y1b push record is NOT yet written anywhere (docs/checkpoints/y1-deep-read-engine.md ends at "Minutes"); it
  will be written into that report in this build (run #34, 50 of 50, main = b8d524c), confirmed from the GitHub API
  at build time, not from memory.

### 0.3 Premise check
The brief's premise holds and is sharper than stated: today NO reachable add path stores a description.
- `book.description` is already a schema field ('' default, state.js:407 ensureBookFields).
- The one path that stores it (confirmReviewBooks, views.js:10179/10195) is unreachable: its only entry
  openManualLookup (views.js:9777) has zero callers (`grep -c 'openManualLookup('` = 1, the definition).
- Open Library's search (integrations.js:3714) carries `description: ''` always; Google Books records carry one
  (volumeToBook, integrations.js:3361), but every reachable add path drops it on the way to the record.
- The book page already shows `book.description` as its synopsis (views.js:15897, 16468, textContent), so a filled
  description is also visible to the reader there, not only to Yumi.

### 0.4 Every add path
| # | Path (how a reader reaches it) | File:function | Catalogue record in hand at the add | Description stored today |
|---|---|---|---|---|
| 1 | Find a book, a row from typed words | views.js:2800 r2Save -> :12722 scanCommitBook | OL search item (no description); GB fallback item (has one) | No: r2Save's spec (:2806) drops item.description |
| 2 | Find a book, an ISBN typed | same; item from resolveBook (integrations.js:3848-3854 copies description) | GB record (has); OL fallback (none) | No (same drop) |
| 3 | Find a book, Add by hand | views.js:2873 r2Hand -> r2Save | none (description '' at :2940) | No |
| 4 | Scan, Book mode, verdict "Add to shelf" | views.js:12651 scanVerdictAdd -> scanCommitBook; spec built :12631 | resolveBook ISBN record | No (spec has no description) |
| 5 | Scan, denied/offline ISBN door | views.js:12828 scanWireIsbnDoor -> :12845 scanCommitBook | resolveBook ISBN record | No |
| 6 | Scan, Shelf mode, Shelve N | views.js:13510 scanShelve -> :13526 scanCommitBook; items from :12984 scanResolveAndFill (resolveBook title) | GB title record (it.resolved.book) | No |
| 7 | Shelf Manage sheet, "Bulk add" (views.js:6705) | views.js:9266 openBulkAddEditor -> :9454 processBulkLines; background fetchBookByTitle / fetchAndApplyCover | none kept (fetchBookByIsbn/ByTitle shapes have no description, integrations.js:2995, 3077, 3179) | No |
| 8 | Onboarding finish | yumi-ui.js:984 finishOnboarding -> processBulkLines | as 7 | No |
| 9 | The typed Add a book form (?findbook=old :6736, the empty-shelf add :8055, the scan's "Add manually" :12646) | views.js:8991 openShelfEditor | none (cover fetch only) | No |
| 10 | First-run intro journey, shelve a title (also Retake, views.js:28171) | intros.js:319 doShelve | none (title only) | No |
| 11 | Book review confirm | views.js:10159 confirmReviewBooks | resolveBook record | YES, but unreachable (0.3). Left alone. |

Not add paths, but they touch a description (left alone): mergeBookDuplicates :11187 (fills a blank from the
dropped copy), reResolveCover :11398 (fills a blank), bkFixLookup :14969 "Fix this book" (OVERWRITES; a reader's
own tap). import-capture.js creates no book (no bookIds push; file import is out of the beta).

### 0.5 Lookups that exist today, their order, the ceiling
- `googleBooksSearch(q)` (integrations.js:3539): POST to the google-books-proxy function (netlify/functions/
  google-books-proxy.js), which forwards to googleapis.com/books/v1/volumes with GOOGLE_BOOKS_API_KEY when set.
  Retries 429/503 twice (400, 1200 ms), then a 20 s breaker (integrations.js:3533-3535).
- `resolveBook` (integrations.js:3884): ISBN -> Google Books `isbn:`, Open Library ISBN fallback (no description);
  title -> Google Books `intitle:+inauthor:` only.
- `findBooks` (integrations.js:3840): words -> Open Library search first, Google Books only when Open Library has
  nothing or cannot be asked; ISBN -> resolveBook.
- `fetchBookByIsbn` (integrations.js:2913): Open Library first, Google Books fallback (cover path; no description).
- So the order is not one order: ISBN lookups are Google first, word searches are Open Library first. For a
  description, only Google Books records carry one in what the app reads today; Open Library holds descriptions on
  its work and edition records (`/works/<key>.json`, `/isbn/<isbn>.json` -> `description`). The app already calls
  `/isbn/<isbn>.json` (integrations.js:2987) and `/works/<key>/editions.json` (:3801); `/works/<key>.json` itself
  is a new endpoint on the same service (openlibrary.org). No new service, no new key.
- The real daily ceiling is NOT in the repo. The proxy has only a 300-character query cap (google-books-proxy.js:6).
  The binding limit is the "Queries per day" quota of the Google Cloud project behind GOOGLE_BOOKS_API_KEY,
  read in the Google Cloud console (BETA.md:131 says so). The only measured number on record is the KEYLESS
  consumer's: quota 0, every request 429 (docs/checkpoints/stale-draft.md:41, 25 of 25). Google's usual default
  for a keyed Books API project is 1,000 queries a day; that is recalled, not read, and the key is app-wide: every
  reader's adds and scans share it. Open Library publishes no daily ceiling; it answers 429 to heavy clients.

### 0.6 Who may write a book record
- A book is not shared between readers. Each reader's books live in one cloud document, userBooks/<uid>
  (buildUserBookDoc integrations.js:1758, a full-document .set() at :1792). state.books is one map on the device,
  but userBooks[uid].bookIds names which records belong to whom; two accounts on one device have disjoint ids.
- firestore.rules:67-71: userBooks/{uid} read/create/update only when on the invite list and request.auth.uid ==
  uid; delete by the owner. No field-level validation, so new fields need no rule change.
- The save path for an edit: markBooksDirty() + saveState() (state.js:999, :3571), which writes localStorage, then
  (once the books load has settled, integrations.js:1805) the whole userBooks/<uid> document, measured and printed by
  D1a's d1aSend. New books also take markBookPending. The fill uses exactly this; no direct cloud write.

### 0.7 Proposed new fields and the match rule
New fields, set ONLY on a book this build looks up (never stamped on every book by ensureBookFields, so no other
book record changes):
- `descFrom`: 'google' | 'openlibrary' (the description saved came from there) | 'none' (looked up, none found).
  Absent = never looked up. A book with descFrom set is never looked up again.
- `descAt`: ms epoch of that lookup (lets a later build re-ask old 'none' marks; nothing reads it now).
`description` itself is written only when it is blank (trimmed) — never overwritten.

Match rule (a description is saved only from a record that passes it; a doubtful record saves nothing):
- ISBN match: the book's ISBN, digits and X only, ISBN-10 turned to ISBN-13, equals one of the record's ISBNs
  normalised the same way.
- Otherwise title AND author must agree:
  - Title: both folded (lower case, accents removed, "&" as "and", anything not a letter or digit a space, a leading
    "the", "a" or "an" dropped); the main title is the part before the first ":". Agree when the two main titles are
    equal. No partial-word or "contains" matches.
  - Author: the book must have one. Its first author's surname (identitySurnameKey, the shelf's own identity rule)
    equals the surname of one of the record's authors.
  - The record is not a periodical/scan artefact (candidateIsPeriodical, integrations.js:3276).
- A description is kept only if, cleaned (tags stripped, the five common entities decoded, whitespace collapsed),
  it is at least 40 characters (catalogue filler like "No description available" saves nothing).

Per-book lookup order (fill and on-add the same): Google Books `isbn:` (when the book has an ISBN) -> Google Books
`intitle:+inauthor:` (when it has an author) -> Open Library (`/isbn/<isbn>.json` and its work; or a title+author
search and the work). The first record that passes the rule and has a description wins. A lookup sends only the
title, author and ISBN.

### 0.8 Where the fill starts
Recommended: a "Book descriptions" block on the hidden #deepread page (the page Preston already uses): one line of
counts (books, with a description, looked up and none found, not yet looked up), "Look up descriptions" and
"Stop", a running line, and why it stopped. One book at a time, a pause between requests, saved after every batch
of 10 through markBooksDirty + saveState; Stop finishes the book in hand and saves; Resume is the same button (it
asks only books still unmarked). A Google 429/403 = the ceiling, a network/5xx/timeout = a network failure: both
stop at once, mark nothing for the book in hand, and say which. It runs only for the signed-in uid, only after the
books load has settled, and only over that uid's bookIds.

### 0.9 Forks (Preston's call)
- F1 Where the fill starts. (A, rec) the #deepread page, as 0.8. (B) a hidden route of its own. (C) a chip in the
  Shelf's Manage sheet: a room's design, a non-goal.
- F2 Run by itself for every reader? (A, rec) No, not in this build: no reader is invited yet, so every beta shelf
  is built under the on-add fix; the Google key is one app-wide quota; Preston's console number is not known. (B) Yes:
  a quiet background fill at each sign-in, a few books per session.
- F3 How much of a description is kept. (A, rec) cleaned text cut at 1,000 characters on a word boundary with "…":
  the deep read reads 400; the book page shows a full paragraph; 144 books stay under ~150 KB of the 700 KB warning
  on the one-document-per-reader store (D1A_ROOM, integrations.js:416). (B) The full cleaned text: a 400-book shelf
  of long blurbs can reach the 700 KB warning by descriptions alone.
- F4 Books with neither an author nor an ISBN (the intro's title-only shelve is one). (A, rec) not looked up and not
  marked; counted on the page as "can't be matched: no author or ISBN"; they are filled once the reader adds an
  author. (B) looked up and marked 'none' (title alone is always doubtful, so the request is spent for nothing).
- F5 Find a book's "Add by hand". B1's ruling gives a hand-added book no cover found by its title. (A, rec) it still
  gets a description lookup under the match rule (ISBN, or title and author agreeing): the rule is what prevents a
  guess, and the cover ruling was about a picture on the shelf. (B) extend the cover ruling: no description lookup
  for a hand-added book unless it has an ISBN.

### 0.10 Plan and size
- js/integrations.js: the lookup, the match rule, the cleaner, the on-add queue (one request at a time) and the fill
  (batches, Stop, Resume, ceiling and network stops). Floor +11 KB, expected 11-16 KB.
- js/views.js: scanCommitBook takes spec.description and, on a real create, keeps an in-hand description that
  passes the rule, else queues one lookup; r2Save, the scan verdict, the ISBN door and Shelve N pass the record's
  description in the spec; processBulkLines and openShelfEditor queue a lookup after their own backfill settles
  (so the author and ISBN it fills are used). Folds onto an existing book are left alone (the fill covers them).
  Floor +1.5 KB, expected 1.5-3 KB.
- js/intros.js doShelve: one queued lookup (F4 decides whether it does anything). ~+0.2 KB.
- js/deep-read.js: the "Will send" line at the top of the copied report; the descriptions block (F1); the header
  comment corrected (the page then saves something). Floor +3 KB, expected 3-5 KB.
- sw.js: 'praxis-v3.355' -> 'praxis-v3.356', equal length, +0 B.
- tools/rig/scenarios/y2a.js: new suite, catalogue faked at fetch (google-books-proxy and openlibrary.org), two
  readers. ~25-35 KB.
- Docs: this report, BETA.md (the Y2a row, under 150 lines), the Y1b push record in y1-deep-read-engine.md.
- App code total: expected ~16-24 KB.
- ORDERING: the lookup functions (integrations.js) land in the same commit as the hooks that call them; hooks are
  typeof-guarded. js/yumi-brain.js, the instruction texts, netlify/functions and the Capture sheet are untouched.

### 0.11 Gates
This session's system prompt carries no AgentTool bar, so the gate agents can run. After the rulings: the §1#8 recon
gate (fix-red-team on this recon), then the build; before the commit gate: fix-red-team (§9, deep: data tier) and
praxis-reviewer.

### 0.12 Live smoke (named, for after the push; executor's machine cannot reach the origin)
On prestonpraxistest first: open https://praxisreader.com/#deepread signed in, hard-refresh, confirm praxis-v3.356;
note the descriptions line; tap "Look up descriptions"; tap Stop part-way; reload; confirm the counts kept what was
found; tap again and let it finish; open a filled book's page and see its synopsis; Show what would be sent and
confirm "(N with a description)" rose. Then Preston's account: the fill, then a second deep read with the same three
answers, and Copy.

STAGE 0 HALT — awaiting Preston's go and rulings F1-F5.

## Rulings (Preston, 6 Dec 2026)
F1 = A (a "Book descriptions" block on #deepread: counts, Look up, Stop; saves every 10 books). F2 = A (no automatic
fill). F3 = 600 characters: cut at the last sentence end inside 600 where there is one, otherwise at a word (sized for
an 800-book shelf in one 1 MB document). F4 = A (no author and no ISBN: not looked up, not marked, counted "can't be
matched"). F5 = A (a hand-added book gets the lookup under the match rule). Open Library /works/<key>.json approved.
Match rule tightened: on the title-and-author path only, when BOTH sides have a subtitle (text after the first ":")
and the folded subtitles share no real word, the match is doubtful and saves nothing. Six conditions (1-6) and the
added proofs are in the go message; each is answered below.

## Condition 1 — what makes a book "thin" (answered from the code before building)
The gather does not decide it. deepReadGather (js/deep-read.js:330) only counts `withDesc`: books whose description,
tags stripped and cut at 400, is not empty (:346, :349). "thin" is the MODEL's own verdict in step 1: the step-1
text (:30-33) asks it to mark each book "known" ("you know this book's argument or story well enough to say what it
does") or "thin" ("you know it only from the title, author and the description given here"), and deepReadCheckStep1
stores that verdict unchanged (:597-598). So the 97 not-thin books of 6 Dec were books the model said it already
knew from its own training; no description was needed for that. By the instruction's own definition a book known
only through its description is still "thin", and step 3 gives thin books by title only (:535) and admits one to a
lens "only when its title plainly places it" (:108). What this changes: nothing about what the fill does, and
nothing about what "with a description" counts (the same withDesc test). What it does change is the expectation for
the second run: the fill should raise "(N with a description)" and give steps 1 and 2 a description for thin books
(step 2's "From its description," line, :64), but it is not expected, by itself, to lower the thin count. Not a stop
under condition 1; stated here so the comparison of the two runs reads the right number.

## Condition 5 — how the book page renders book.description today
Escaped. Both synopsis blocks set it as text: views.js:15900 via lxEl (:29818-29821, textContent) and views.js:16474
(syn.textContent). No file renders a book's description as HTML (grep of innerHTML/insertAdjacent with "description"
across js/: none). Not a stop.

## Recon gate (FIX-PROTOCOL §1#8) — fix-red-team, 6 Dec 2026: STOP before building
Anchors all resolve (finishOnboarding is at yumi-ui.js:978; its processBulkLines call at :984). Census: no missing
reachable add path (genBookId at intros.js:324, views.js:9122/9540/10189/12742; state.js:4140 is the legacy
pedagogyOfDesire seed, on no shelf). confirmReviewBooks has a caller (:10148, inside openBookReview), but the chain
openBookReview <- handoffResolvedSingle <- openManualLookup ends at no caller: unreachable, as stated. No served file
uses descFrom, descAt or bookDesc*. Condition 1 confirmed (step 3 sees descriptions only indirectly, through step 2's
output). New fields survive buildUserBookDoc, mergeRemoteBookDoc, ensureBookFields and the rules (no whitelist).

FINDING A (blocks until ruled): F3's sizing premise does not hold, and the fill has no room guard.
Measured: a typical book record as the add paths build it today (two cover URLs, a category, ensureBookFields' fields,
no description) is 748 B of JSON; with the map key and punctuation ~780 B. A description of 600 characters adds
~640 B. The one document per reader (1 MiB hard limit, the 700 KB warning at D1A_ROOM integrations.js:416):
  144 books: 112 KB now -> ~204 KB with 600-character descriptions on every book
  400 books: 311 KB -> ~567 KB
  800 books: 622 KB with NO descriptions -> ~1,134 KB with them: over the 1 MiB limit; the service refuses the save
  and the reader sees D1A_FULL_LINE ("Praxis can't save more of your library to the cloud").
The 700 KB warning is crossed at ~560 books with 600-character descriptions; the hard limit at ~760. No cap length
makes 800 books fit: 800 books alone are already ~620 KB.

FINDING B (designed in, no ruling needed; logged as build decisions):
  - googleBooksSearch has no timeout: the engine sets its own per-book deadline; a deadline is a failure stop, nothing
    marked.
  - The write re-reads state.books[id], the uid's bookIds and the signed-in uid at write time (a merge can replace
    the record object while a lookup is in flight).
  - Per-status rule: Google 429 or 403 = the ceiling (stop; which of the two Google sends at the daily limit is not in
    the repo: assumed both); network failure, timeout, 5xx, 401, parse = a failure (stop); 400 or 413 (that one
    book's query refused) = that book skipped, unmarked, the run goes on. Open Library: 429 = the ceiling; 404 on a
    work or edition = answered, nothing there; anything else not ok = a failure (stop). No error ever writes 'none'.
  - The match rule reads Google's raw volumeInfo (industryIdentifiers, authors[]), not volumeToBook's flattened copy;
    Open Library's description may be a string or {type, value}; isbnKey13 and identitySurnameKey (views.js) are
    called at run time behind typeof guards.
  - The descriptions block on #deepread is its own element with its own classes (no deepread-run/-show/-copy/-out/
    -line/-status), and deepReadSendLine is not changed (y1b Z11 reads it exactly). The engine lives in
    integrations.js: a fill keeps running if the page re-renders or the reader leaves it; the block re-reads its state.

FINDING C (put to Preston, the red-team's item 6): the match rule on a record the reader PICKED. Condition 2 says use
the picked record's own description first. The add paths hold only a flattened copy of that record, and the book is
built FROM it (its title, author and ISBN are the record's; a Find a book row may be renamed to its English title, and
a Shelf-mode scan keeps the camera's title and author but the record's ISBN). Recommendation: a picked record is the
same book by construction (the reader chose it, or confirmed the scan's confident match); its own description is kept
without the title-and-author test. The rule (with the subtitle tightening) governs every LOOKUP: the fill, and the add
fallback when the picked record has no description.

HALT — awaiting Preston's ruling on A (and C).

## Rulings on the recon gate (Preston, 6 Dec 2026)
A = YES: 600 characters and a room guard at 650 KB, measured by the app's own meter, checked before any request in
the fill and after an add; it never blocks or delays an add; the fill stops "no room" with the counts. C = YES: a
picked record or a confirmed scan match is the same book by construction, its description kept without the
title-and-author test (still plain, still 600); the rule governs every lookup. The designed-in items accepted; the
block names each stop and shows its status (a Google 403 can be a refused key). Condition 1 accepted as answered.

# Y2a — the build (6 Dec 2026)

## What changed
- js/integrations.js (+22,600 B LF, 280,915 -> 303,515: 17,030 B code lines, 5,570 B whole-comment lines; beside resolveBatch): the
  engine. descPlain / descCut / descText (plain text, 600, a sentence end); descMatches (the rule, with the subtitle
  tightening and DESC_STOP); descAsk (one book's lookup, the order below); descOlGet (Open Library with a status and an
  8 s limit); the queue (descEnqueue, descPump, descAfter, descEnd, descFlush: one book at a time, 250 ms apart, saved
  through markBooksDirty + saveState after every 10 written and at the end); the room guard (descDocBytes / descRoom);
  the add doors (descKeepPicked, descOnAdd); the fill (descCounts, descFillStart, descFillStop).
- js/views.js (+1,870 B, 1,579,417 -> 1,581,287): r2Save passes the picked row (spec.descHand: a Google Books row's text, or an Open Library
  row's work key); scanCommitBook keeps a picked description on its first save (descKeepPicked) or queues one lookup
  (descOnAdd) after it; the barcode card's spec, the ISBN entry box and Shelve N pass the confirmed record's
  description; processBulkLines (both kinds of line) and openShelfEditor (both backfills) queue a lookup after their
  own backfill has filled the author and ISBN. Onboarding's end reaches processBulkLines (yumi-ui.js:984), unchanged.
- js/intros.js (+130 B, 40,472 -> 40,602): doShelve queues a lookup (its title-only book is "can't be matched": F4).
- js/deep-read.js (+4,125 B, 67,487 -> 71,612): the "Book descriptions" block on #deepread (its own classes deepread-desc-*; counts,
  Look up descriptions, Stop, the run line naming each stop and its status); the copied report carries
  deepReadSendLine as its third line; the header comment corrected (the page's block saves; the deep read does not).
  deepReadSendLine, the three instruction texts and everything the y1 suites read are unchanged.
- sw.js: praxis-v3.355 -> praxis-v3.356 (+0 B). BETA.md: the Y1 row's push, a Y2 row, two lines of one blocker joined
  (150 lines, as before). docs/checkpoints/y1-deep-read-engine.md: the Y1b push record.
- tools/rig/scenarios/y2a.js: the new suite (48,939 B).
- Untouched: js/yumi-brain.js, netlify/functions, the Capture sheet, any room's design, fb1aPrint / d1aSend / every
  prior fix's machinery (d1aSend is CALLED, not changed), confirmReviewBooks (unreachable).

## Decisions (mine, inside the rulings)
- Lookup order for one book: the picked Open Library work (an add only) -> Google Books `isbn:` (with an ISBN) ->
  Google Books `intitle:<main title>+inauthor:<author>` (with an author) -> Open Library `search.json?q=isbn:` ->
  Open Library `search.json?title=&author=`, then up to three matching works' `/works/<key>.json`. The first record
  that passes the rule with a description of 40+ characters wins.
- The per-book deadline: **60 s** (DESC_WAIT_MS = 60000), every request for that book included; Open Library's own
  limit 8 s a request. A deadline is a failure stop; the late answer is dropped (a generation counter).
- The response table: Google 429 or 403 = the ceiling (stop; 429 is first retried by googleBooksSearch's own 400 ms +
  1,200 ms backoff, then its 20 s breaker); Google 400 or 413 = that book skipped, unmarked, the run goes on; any other
  Google status, a network failure, a reply that is not JSON = a failure (stop); Open Library 429 = the ceiling; 404 =
  answered, nothing there; any other status, a network failure, its 8 s limit = a failure (stop). No stop and no skip
  ever writes "none".
- "Real word" (the subtitle rule): a word of the folded subtitle (lower case, accents folded by r1Fold, "&" as
  "and", anything else not a letter or digit a space) with three or more letters or digits, not one of: and the for
  with from into onto upon its his her hers their our your this that these those are was were not but nor yet via per
  vol volume volumes book books part parts. So "An Introduction" {introduction} vs "The Use of Pleasure" {use,
  pleasure}: doubtful; "Volume 1" vs "Volume 2": no real words, doubtful; "A Novel" vs "A Novel": a match.
- The room measure is D1a's own meter: d1aSend('books', uid, buildUserBookDoc(uid)) (integrations.js:538), which
  measures the document saveState would send and keeps it in d1aDocBytes.books. Calling it only refreshes its own memo
  (d1aCache, read by d1aSend alone) and, past 700 KB, says the existing once-a-day warning. No request is made while
  the document + 1,900 B (the most one 600-character description and its two marks can add) is over 665,600 B (650 KB).
  A document that cannot be measured counts as no room.
- Entities decoded: numeric (decimal, hex), the five (amp lt gt quot apos), nbsp, and a table of 28 common named ones
  (mdash, ndash, hellip, curly quotes, accented letters...). An unknown named entity stays as written. A tag spelled by
  entities (&lt;b&gt;) is stripped after decoding.
- descFrom/descAt are not stamped by ensureBookFields: only a book looked up carries them.
- The red-team's F1 (below): a sentence-end cut is taken only when it falls in the second half of 600 (at or after
  300). An early one ("Dr. ...", "A novel. ...") would have kept a stub, marked, never asked again. This is my
  reading of F3's "the last sentence end inside 600 where there is one". CONFIRMED by Preston, 6 Dec.

## The proof — rig suite y2a (tools/rig/scenarios/y2a.js), catalogue simulated at fetch
Runs (6 Dec, this machine, local static server, Chrome headless):
- HEAD (final bytes): **61 / 61 passed** (scratchpad rig-y2a-3.txt).
- origin/main b8d524c (`git archive` copy): **12 / 61 passed, 49 failed**, no stop. The 12 that pass are controls that
  pass because main does nothing: an existing description untouched, a no-author no-ISBN book not asked, requests name
  only the shelf's own words, no other field and no other reader touched, "C1 no further request", "none" never
  written by a stop, the 60 s figure (set by the suite itself), C9 and R1's "an add still saves its book", no page
  errors.
- Deliberately broken copies of js/integrations.js, each caught (y2a against the build with one change):
  | mutant | the break | checks that fail |
  |---|---|---|
  | M1 | the subtitle rule off | 7 (A1 none marks, A1/A2 counts, M siblings, M real words) |
  | M2 | a stop marks the book in hand "none" | 9 (B1-B4, "no stop ever wrote none", C9) |
  | M3 | no room guard | 3 (R1 x3) |
  | M4 | an existing description may be replaced | 4 (A1 kept byte for byte, field by field, marks, the run line) |
  | M5 | no sentence-end cut | pre-fix: 3 (A1 long, C1, S1); re-run on the FINAL bytes: 4 (A1 long, M2 late cut, C1, S1), 57 / 61 |
  | M6 | a picked description never kept | 5 (C1 x2, C4, C5, C6) |
  | M7 | an early sentence end is a cut (F1 put back) | 1 (M2 early sentence end) |
  | M8 | a timed-out lookup goes on asking (F3 put back) | 1 (B5) |
  M1-M4 and M6 ran on the build before the red-team's fixes (the 56-check suite); the code each of those breaks is
  unchanged by the fixes. M5 breaks descCut, which F1's fix rewrote, so it was re-run on the final (staged) bytes on
  Preston's instruction of 6 Dec: caught, 57 / 61 passed, 4 failed (scratchpad rig-y2a-M5final.txt; the mutant removes
  the line `if (end >= DESC_MAX / 2) { return t.substring(0, end); }`). M7-M8 ran on the final bytes.

What the suite shows (stage: the brief's or the go message's line it answers):
- A0-A2 the fill on a 21-book shelf (written by the add sites' own statements): 15 found (14 Google, 1 Open Library
  work given as {type, value}), 4 marked none (nowhere; the sibling without ISBN; a wrong author; a 6-character
  blurb), the existing description byte for byte and never asked about, the no-author no-ISBN book neither asked nor
  marked, plain text (tags, the five, named and numeric entities, a tag spelled by entities), 600 at a sentence end,
  600 at a word with an ellipsis, every request naming only the shelf's own title/author/ISBN, one request at a time,
  saved every 10 (19 written = 2 saves of userBooks/<reader>, nothing else written), field by field nothing else
  changed, another reader's records (in the same device's state and in the cloud) untouched, the block's counts and
  run line; a second run: no request, "Nothing to look up."; the deep read's gather 1 -> 16 with a description; the
  copied report's third line is the "Will send" line.
- M, M2 the match rule (siblings with and without ISBN, ISBN-10 form, a subtitle against none both ways, a shared real
  word, "Volume 1"/"Volume 2", "A Novel", wrong author, other main title, no author, article and accents, the ruled
  "Capital" residual), the cut (early sentence end, a late one), the surrogate.
- B1-B5 stops during the fill: Google 429 (after the app's own two retries), Google network failure, Google 403,
  Open Library failure, the per-book deadline, a slow answer after the deadline asks nothing more; each leaves the
  book in hand unmarked and names its stop and status; Look up carries on at the book in hand; a 400 skips one book.
- C1-C9 each add path: Find a book's Google row (kept, no further request), Open Library row (one request, to its
  work), by hand (found by title and author); the ISBN entry box; the barcode card; Shelve N; bulk add of five
  (each through the engine, never two lookups at once); the typed form; an add with the catalogue down, and at its
  ceiling: saved on the device and in the cloud, unmarked.
- R0-R1 the room guard: a shelf measured by d1aSend at exactly 650 KB - 1,900 - 100 B; the fill fills one, stops
  "no room" before the next, no request for it, nothing marked; a picked add on that shelf saved, no description,
  unmarked, no request.
- S1-S2 the two numbers asked for (below).

## The numbers the go message asked for
- **Size (S1):** a 144-book shelf shaped as the add paths save it (two cover URLs, publisher, pages, year, category),
  every catalogue blurb about 1,200 characters: the cloud document **101,905 B before, 191,077 B after the fill
  (+89,172 B, 619 B a book)**; the app's meter (d1aSend) 101,873 -> 191,045 B; stored descriptions 565-583 characters.
  On the small A shelf (short fixture blurbs): 8,375 -> 11,509 B, 209 B a described book. At 619 B a book the room
  guard (650 KB) stops a shelf of ~780 B a book at about 560 books with descriptions; the rest stay unmarked.
- **Most Google Books requests for one fill of a 144-book shelf (S2):** **288 queries** (two a book: by ISBN, then by
  title and author), measured on 144 books that each have an ISBN and an author and match nothing (all 144 marked
  none; Open Library 288 requests in the same fill). googleBooksSearch retries a 429 or 503 twice inside one query,
  so the HTTP ceiling is 3 x 288 = 864 only if every query met a 429/503 and then succeeded on a retry; a 429/503 that
  survives the retries stops the fill. A book found by ISBN costs one query (S1: 144). How many of Preston's books have no
  description is not known from the repo (47 was 6 Dec's thin count, the model's verdict, not that number); the block on
  #deepread shows it as "not yet looked up", and the most Google Books queries one fill can make is twice that number
  (288 for all 144).

## Gates
- Recon gate (§1#8, fix-red-team on the Stage 0 report): findings A (sizing) and C (picked records) ruled by Preston;
  B designed in.
- praxis-reviewer: CLEARED TO COMMIT on the pre-fix bytes (ES3 0; parse 0; byte deltas matched to the byte; EOL
  i/lf w/lf; sw.js one line; diff --check clean; non-goals untouched; no Firestore call added; new fields descFrom and
  descAt only; BETA 150 lines; empty states). Re-check of the post-fix delta (the four fixes below): CLEARED TO COMMIT
  (bytes as above to the byte, ES3 0, parse 0, diff --check clean, foundations unchanged, M7/M8 and origin/main logs read).
- fix-red-team (§9, deep): no data-loss or overwrite path; condition 3 and 4 hold on every branch; flush on every
  branch; d1aSend's side effects safe. Findings and what was done:
  F1 an early sentence end kept a permanent stub -> FIXED (second-half rule), proved by M2, mutant M7.
  F2 the page said "Nothing is saved" above a block that saves -> FIXED ("The deep read saves nothing").
  F3 a timed-out lookup went on asking -> FIXED (descAsk's alive check), proved by B5, mutant M8.
  F4 one-sided subtitles are not tested (as ruled) -> residual R4.
  F5 a numeric surrogate entity -> FIXED (a space), proved by M2; the add queue's stop shows on the block, and a stop
  drops add lookups queued behind it -> residual R5.

## Residuals (named, not absorbed)
- R1 D1a's print of a book (fb1aPrint) names only what the reader writes, so a description is catalogue data like a
  cover: a fill whose save never reached the cloud before a close or a reload's merge is redone on the next run
  (requests, not data). Unchanged by this build.
- R2 BR-04 (two devices, a whole-document save): a device behind the cloud that saves its books can drop
  descriptions written on the other device; those books become unmarked again and the fill redoes them. D1c.
- R3 Ruling C, the Shelf-scan known limit: Shelve N keeps the confirmed match's description with its ISBN; a wrong
  scan match brings a wrong description along with the wrong ISBN. Carried to B4b; the scan is unchanged.
- R4 Ruled: a book with no subtitle matches a record with one (and the other way): "Capital" by Marx matches "Capital:
  Volume 2" with no ISBN and keeps volume 2's blurb. Siblings are refused only when both sides carry a subtitle.
- R5 The engine is one queue: a stop reached by an add's lookup (ceiling, failure, no room) shows on the #deepread
  block as "Stopped: ..." though no fill was started, and a stop drops every lookup queued behind it (those books stay
  unmarked; the fill picks them up).
- R6 The room measure re-serialises the whole shelf (d1aSend) before every request: a few ms on 144 books, more on
  800; acceptable for a one-time fill.
- R7 Which status Google sends at its daily limit (429 or 403) is not in the repo; both are treated as the ceiling,
  and the block shows the number, since a 403 can also be a refused key.
- R8 The real daily quota of the key behind google-books-proxy is still not read (BETA.md open blocker).
- R9 Bulk add's own backfill (fetchBookByTitle / fetchAndApplyCover) runs beside the engine as before, so during a
  bulk add one backfill request and one description request can be out at once; the engine's own lookups are never two
  at once (C7).
- R10 Not driven: the first-run intro's doShelve (inside intros.js's closure) and onboarding's end. The first calls
  descOnAdd after its own save; its title-only book is "can't be matched" (F4), so it asks nothing. The second calls
  processBulkLines, which C7 drives.
- R11 A "none" mark is permanent: nothing in this build un-marks it, so a book marked none is never asked again. And
  nothing ran against the real Google Books or Open Library (both are simulated in the rig). So the first live fill runs
  on prestonpraxistest, and its found-against-none counts are read before Preston's own account is filled.

## What was not checked
- Nothing ran against the real Google Books, Open Library, Netlify or Firestore: the rig fakes the catalogue at
  fetch and the cloud in the page. Real descriptions' shapes (markdown in Open Library, HTML in some Google ones) are
  covered only by the cleaner's rules. Persistence on the real cloud: unverified, the rig is signed out of Firebase.
- The page's look: a hidden test page built from existing classes, no designed surface; no screenshots taken and no
  felt pass asked for (no owner-visible delta in any room: the book page's synopsis block already existed and now has
  more books to show).

## After the push (Preston): the live smoke, then his account
The origin is unreachable from this machine (as for Y1a/Y1b). On praxisreader.com, hard-refresh, confirm praxis-v3.356:
1. prestonpraxistest: open #deepread; read the "Book descriptions" line; tap **Look up descriptions**; tap **Stop**
   part-way (the line says "Stopped, as asked"); reload; the counts keep what was found; tap again and let it finish
   (Done, or a named stop with its status); open a book that was filled: "What it's about" shows its description;
   add a book with Find a book and open it: it has a description (or the next run fills it).
2. Preston's account: #deepread -> Look up descriptions, to the end (or a named stop: Look up again later carries on).
   Then the same three answers -> Run -> Copy. The report's third line is the "Will send" line: compare its "(N with
   a description)" with 6 Dec's run. The thin count is the model's verdict (condition 1) and is not expected to fall
   by itself.

## Checks (once, on the final bytes, 6 Dec 15:27-16:0x)
`powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1`: **`CHECKS: 51 of 51 passed, 0 failed`** (50 before
plus rig y2a). Every harness and suite at its count, none changed: fx1c 72, delete 58, export 58, ceiling-core 36,
lens-data 101, lens-eval 68, r1 88, r3 68, r2-test 116, lc2 76, kit 10; rig _template 1, b2 231, b3 270,
capture-circle 259, d1a 82, fb-1a 99, fb-1a-extras 20, fix-a 51, motion-switch 12, r2 158, r3 32, y1a 66, y1b 78,
y2a 61. No y1a or y1b check was changed. Foundations: lumen-amber.css 631bc2aa..07db, marks.js 772886c0..a88a,
unchanged.

## Commit gate
Staged by name, NOT committed: BETA.md, docs/checkpoints/y1-deep-read-engine.md, docs/checkpoints/y2a-book-descriptions.md,
js/deep-read.js, js/integrations.js, js/intros.js, js/views.js, sw.js, tools/rig/scenarios/y2a.js. The full staged
diff: C:\Users\pallen\Downloads\y2a-book-descriptions-staged-diff.txt (not staged). Commit on Preston's word "commit";
push is its own word (tools/promote.ps1 -Branch build/y2a-book-descriptions, unedited).

## The push (6 Dec 2026) — recorded after the commit; rides the next build
- "commit" (Preston): 6c4c3c6 on build/y2a-book-descriptions, praxis-v3.356, 9 files, +1,429 / -9, subject em-dash
  intact, staged blobs CR=0.
- "push" (Preston) ran `tools/promote.ps1 -Branch build/y2a-book-descriptions`, unedited: branch run **#36**
  (id 47710956285) green, `CHECKS: 51 of 51 passed, 0 failed` (commit 6c4c3c6, praxis-v3.356, sw.js LF); main moved
  b8d524c -> 6c4c3c6, a fast-forward, never forced: `PROMOTE: DONE -- main is 6c4c3c6… (run #36 green)`.
  `git ls-remote`: main = build/y2a-book-descriptions = 6c4c3c6.
- Live check from this machine: the origin is unreachable (`curl` -> 000, exit 56, praxisreader.com and
  praxis-reading.netlify.app). Discharged by Preston on device: "After the push (Preston)" above.
