# The phone gate and the standard test library: design note

15 Dec 2026, on origin/main `ec449e3` (praxis-v3.357). Builds nothing; a separate brief builds what Preston rules.

## For Preston

The phone gate is one more rig suite. On every push it opens the app at phone widths and fails the build when
something NEW appears that you would otherwise find only on your phone walk: a text field under 16 px (the page
zooms when you tap it), a new layer stuck to the screen, a tap target under 44 px, sideways scroll, Yumi's flower
over a control, a page error, or Back losing your place. Today's faults go on a list and do not block a build.

It visits every beta room, with each sheet and Yumi's panel open, in every mood the app offers, on one made-up
library of 150 books that every suite can load.

It cannot see the keyboard, Safari's toolbars, the installed app, real sync, a dropped connection or how a tap
feels. Those stay in your phone walk.

Today's app: no field under 16 px, 31 small targets, 16 stuck layers, 2 sideways faults, no page errors; Back
from a book puts the Shelf at 308 px when you left it at 1306.

Cost: about 10 to 14 more minutes per GitHub run (today 30 to 32), estimated.

## Choices for Preston

1. **Where:** inside the shared page rig, one suite, run the same by the chat, Claude Code and GitHub on every
   push (recommended); or Claude Code's own browser, which fakes touch and the notch but runs only here.
2. **The old-fault list:** any build may remove a line; adding one needs your ruling, named in its report
   (recommended); or any build may add one if its report lists it.
3. **The library:** made up, in the repo, the only library the rig uses; your 148-book account stays for felt
   passes and is never copied (recommended); or ruling 83's "the main account is the test library" for the rig too.
4. **Moods:** every mood the app offers, read from the app at each run (recommended); or the first mood only,
   saving about 2 minutes a run (estimated).
5. **The flower:** fail only where it covers a control the reader cannot scroll out from under (the page's end, a
   sheet, a bar) (recommended); or at every 120 px scroll step, as the audit measured.
6. **The builds:** two small process-lane builds, the library then the gate, placed before R4 (recommended); or one.

## A. The seven checks

All seven run in the page rig (`tools/rig/`; a device is an iframe, its width the phone's), so the chat, Claude
Code and GitHub run them alike. None needs Claude Code's browser.

| # | Check | Measured as |
|---|---|---|
| 1 | Field < 16 px | visible `input`, `textarea`, `select`, `[contenteditable]`: computed `font-size` |
| 2 | New fixed layer | rendered elements with computed `position` fixed or sticky, by tag and class, per room and state |
| 3 | Target < 44 px | visible, on-screen `a[href]`, `button`, field, `summary`, `[role=button/link/tab/switch]`: either side < 44; links in running text excused |
| 4 | Sideways | `scrollWidth > clientWidth + 1`; names the widest element no scroller clips |
| 5 | Flower over a control | flower hidden a moment, `elementFromPoint` at its centre and four corners (choice 5) |
| 6 | Page errors | the bridge's uncaught errors and rejections (`tools/rig/bridge.js:39-43`), plus `console.error` |
| 7 | Back | scroll, tap a row by a hit-tested tap (L19), Back: `scrollY` within 50 px |

The gate adds two page-side switches, as `tools/rig/motion.js` does for reduced motion: a **notch switch** that
rewrites `env(safe-area-inset-*)` to 47 px top and 34 px bottom (the rig gives 0, so its flower sits 24 px lower
than an iPhone's: `--tabbar-h`, `assets/components.css:17763`), and a `console.error` catch.

## B. Old faults against new

Measured read-only on `ec449e3` by throwaway suites in a scratchpad copy of the rig (not committed): made-up
150-book library, 14 rooms, 4 open states, 390 and 320, both moods. A thing counts once per room.

| Check | Things | Room-states | Where |
|---|---|---|---|
| 1 | **0** | 0 | every visible field 16 or 17 px |
| 2 | **16** | 126 | 6 on every room (status strip, tab bar, flower, Capture's closed scrim, sheet, toast); Shelf +4; Notebook +3 sticky; You, Yumi's panel, Find a book +1 each |
| 3 | **31** | 61 | wordmark and flower (42 × 42) on most rooms; Notebook 6 (incl. ⋯); You 8; Yumi's panel 7; #deepread 6; About 5; a note 4; Capture 4 |
| 4 | **2** | 34 | nav list at 760 (861 px) and 900 (945 px), all 14 rooms; #deepread's answer box 24 px too wide at the other six widths |
| 5 | **0** at page end (43 by steps) | 0 | 11 of 13 rooms at 390 and 12 at 320; Home at 390 not measured; flower hidden on the Shelf |
| 6 | **0** | 0 | 72 visits |
| 7 | **1** | 1 | Shelf 1306 → 308; Notebook, category, lens NOT MEASURED (the probe found no row to tap) |

The closed Capture sheet sits 570 px below the screen: a closed layer is a layer (2), an off-screen target is not (3).

**The list:** `tools/rig/phone-gate/known.json`, a line per check, room, state and thing (tag and class, never px).
Not on it: fail. On it but gone: printed, and the fixing build removes it. Adding: choice 2. Its size is printed.

## C. What it visits

Rooms (`renderRoute`, `js/views.js:508`): Home, Shelf, a category, a book (short and 120-character title), Search,
Notebook, a note, Lenses, a lens, You, What Yumi sees, About, #deepread; not #scan, #deleted or out-of-beta rooms.
States: full library; empty account before first run; Yumi's panel; Capture in each way; Find a book; Manage; the
Details card and Remove pop-up; the lens sheet. Widths: 390 × 844 and 320 × 568 (check 4 also 360, 430, 760, 900,
1024 and 1360, Preston's desktop). Moods: read from the Mood row's `data-act="mood-…"` (`_pfMoodRow`,
`js/views.js:26066`), each switch proved by the page's attribute, since `praxisSetMood` (`js/views.js:26060`)
treats an unknown name as Night.

## D. The standard test library

`tools/rig/fixtures/library/library.js`, all made up, written through the app's writers (`ensureBookFields`,
`markBookPending`, `captureNote`, `createUserTheme`, `assignBookToTheme`, `setProfile`). **150 books:** 17
categories, Uncategorized and blank, one of 26; every status; a 120-character title; a repeated title; no author;
titles in six other scripts. **Covers:** data: images at 2:3, 3:2, 3:4, 1:1, 1:2; 10% none; 10% a 404; no outside
host. **6 lenses:** 40 books; a three-line name; one book; books gone; a why line; a say-back. **Notes:** margins on
20 books (5 on one), question, journal, inbox, overlong, private, each `how`. **Accounts:** that one, and an empty
one before first run. **Same every run:** fixed ids, dates from one constant, no `Date.now()` or `Math.random()`;
it prints a hash of what it wrote, checked against the file's.

## E. When it runs, and the cost

`tools/checks.ps1` runs every suite in `tools/rig/scenarios/` by itself, so the gate runs on every build-branch
push. A look build (any served file but `sw.js` and `netlify/`; in doubt, yes) also runs `-Only phone-gate` here
before its commit. MEASURED: 260 s here for 72 visits, 112 sideways visits and Back. ESTIMATED: the full design
about doubles it, about 9 minutes here; 10 to 14 on GitHub (no measured ratio between the machines).

## F. What it cannot see (the phone walk keeps these)

The keyboard; Safari's toolbars and `100vh`; the installed app; real sync; a dropped connection; a finger's tap
and swipe-back; WebKit's drawing; the camera; Google's sign-in; slow real covers; text size and VoiceOver; the
sky's speed and battery; a real reader's shelf (L11).

## G. How a failure reads

One line per new fault, posted on the run by `tools/checks.ps1`:

    FAIL phone-gate  target    Notebook               390 night  a.app-nav-wordmark          64.8 x 21 (needs 44)
    FAIL phone-gate  sideways  #deepread              390        textarea#deepread-a1        399 px (page 375)
    FAIL phone-gate  back      Shelf > book > Back    390        left at 1306, back at 308

## H. The builds

Two SMALL tools-only builds (no served file, no `sw.js` bump), process lane:

1. **LIB** (about 2 hours, estimated): two runs print the same hash; a copy missing one writer call fails;
   `_template` and one existing suite pass on it.
2. **PG** (about 4 hours, estimated): fails first on main with the list empty (B's counts), passes with it written;
   seven scratch copies, one planted fault per check, each fail by their own line.

## Disagreements found

1. **"The test library."** Ruling 83 (`docs/checkpoints/p2-seventeenth-sitting-rulings.md:7`;
   `docs/studio/sequence.md:224-225`; `docs/studio/l4-lens-engine-contract.md:54, 255`) names Preston's 148-book
   account; L11 (`docs/studio/lessons.md:80-89`) verifies felt rounds on it. This brief bars copying it (choice 3).
2. **The audit's machinery.** Its spec (`docs/audit/beta-readiness-22nov.md` §e, lines 157-179, on the parked
   local branch `audit-hold-22nov`) uses CDP, dpr 2, touch, a `phone-gate` agent at Stage 1, `tools/phone-gate`
   and `tools/rig-library.js`. The repo's rig is an iframe page; suites and fixtures live under `tools/rig/`. Touch
   changes no CSS: `pointer:coarse` / `hover:none` occur 0 times in `assets/components.css` and `assets/theme.css`.
3. **The audit's details.** It names Night and Day (Night is to become Evening); its library carries Arcs (out of
   beta, `BETA.md:32`) and slow covers (`serve.ps1` has no delay route); its check 6 adds screenshots (they stay
   Preston's visual gate); its flower count takes every 120 px step (choice 5).
4. **The name.** `BETA.md:60` and `docs/studio/sequence.md:80` call Preston's 25-step walk the phone gate;
   `docs/checkpoints/rig-1.md:110` and `docs/studio/sequence.md:98` call this tool that. `BETA.md` has no row for
   either build (choice 6).
5. **Run time.** `BETA.md:104` and `.github/workflows/checks.yml:8` say 25 minutes; the six full runs #28 to #38 took 30.3 to 32.3.
6. **Stale counts.** The audit's §A1 fields at 14 and 15 px are gone (R1's rule, `assets/components.css:18331-18359`);
   B is the old list, not the audit.
7. **docs/ is public** until D2 (`BETA.md:44-45, 81, 128`); this note holds only the audit's gate spec.
