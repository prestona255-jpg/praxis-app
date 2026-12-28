B2 FOCUS FIX STARTED 2026-11-29 on main 0d4d0de (v3.348 -> v3.349)

# B2 focus fix — the focus after Done, with reduced motion (v3.349)

Built 2026-11-29 by Claude Code (Opus 5.5) on main 0d4d0de. Not committed or pushed at the time of writing:
commit waits for Preston's word "commit", push for "push". Size: small (rooms; no data, no sign-in, no storage).

## The hole
GitHub Checks run #12 on 0d4d0de (B2, v3.348) went red, 39 of 41: three focus lines failed on GitHub's
Windows machine only (this machine passed 41 of 41).
- rig b2: `P9 390 night` and `P9 390 day`: "Done closes it and the focus is on the plus" — got the page body
  (`yumi-quiet`), want `sh3-add`.
- rig r2: `b Done closes it; the pill takes the focus` — got `[false,"yumi-quiet"]`, want `[false,"sh3-add"]`.
  This line passed on GitHub in run #11 (b7da06b), before B2.

## How it was found
1. Stage 0 (here): the close path is synchronous — Done -> `r2Close(true)` (js/views.js:3028) -> `r2Drop()`
   removes the sheet -> the plus's `focus()`. Not reproducible on this machine (Chrome 158.0.8127.38, Edge
   158.0.4370.45, a CPU 6x slower, with and without a style read before `focus()`). GitHub's image
   (windows-2025, 20261124.341.2) runs Chrome 158.0.8127.89.
2. Chrome for Testing 158.0.8127.89, run through the rig: the driver page never wrote a line (twice, 10 minutes
   each); the browser itself ran a page. No result.
3. A throwaway branch `diag/b2-focus` (a3f2171, never merged) printed readings around the Done click; Preston ran
   Checks on it by hand (run #13, 39 of 41 with the two forced DIAG lines) and read the log: GitHub's machine reports
   `prefers-reduced-motion: reduce` (this machine: no); at the plus's `focus()` the sheet is gone and B2's hide rule
   no longer matches, but the plus and `.sh3-top` still read `visibility: hidden`; the focus stays on the body
   through 500 ms; nothing redraws the Shelf; the plus at 500 ms is the same node.

## The cause (confirmed)
assets/components.css:17437-17439 (L1.2b, ruling A as amended):
`@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important;
animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; } }`.
It shortens durations but leaves `transition-property` at its default, `all`, so every element gets a 0.01 ms
transition of every property, `visibility` included. When the sheet leaves, B2's rule
`body:has(.shelf.sh3 .fb.is-sheet) .shelf.sh3 :is(.sh3-top,.sh3-bar){visibility:hidden}` stops matching and the
head starts a hidden -> visible transition; at its first instant the value is still `hidden`, the plus inherits it
through `.sh3-trow` and `.sh3-acts`, and a hidden button refuses the focus. Preston's reading was right.
Reproduced here on 0d4d0de with the media feature emulated (CDP `Emulation.setEmulatedMedia`): plus `hidden` at the
call, focus on the body, still there 500 ms later; with motion on the focus lands on the plus.

## The fix
One rule at the end of the B2 CSS block (assets/components.css), for reduced motion only:
`@media (prefers-reduced-motion: reduce){ .shelf.sh3 .sh3-top,.shelf.sh3 .sh3-trow,.shelf.sh3 .sh3-acts,
.shelf.sh3 .sh3-add{transition-duration:0s !important} }` — the head and the boxes down to the plus change
visibility at once (0 s and 0.01 ms look the same). It beats the global `*` rule on specificity (both !important).
Motion on: the rule does not apply; nothing changes. sw.js: praxis-v3.348 -> praxis-v3.349. js/views.js is NOT
edited; the R2 block is untouched.

Rejected:
- Finishing the head's CSS transitions in `r2Close` (`getAnimations({subtree:true})`, then `focus()`): works, but
  edits the R2 block in JS and leans on the Web Animations API for a CSS problem.
- Focusing a frame later (`requestAnimationFrame`): the focus lands late, after any redraw, and hides the cause.
- Hiding the head with opacity instead of visibility: a hidden head could take the keyboard behind the sheet, and
  the "nothing of the head seen above the sheet" check reads visibility.
- Changing the app-wide L1.2b rule to leave visibility out: touches every reveal in the app; out of scope.
- `.sh3-top *` (the whole head) instead of the four boxes: would also change the Manage sheet's behaviour under
  reduced motion (listed below, not fixed).

## The proof (failing first)
New checks in the rig suites (the existing checks are unchanged): a helper `RM(on)` switches the app's own
`(prefers-reduced-motion: reduce)` media conditions on and `(no-preference)` off through the page's stylesheets
(the rig has no way to emulate the media feature) and reports `on` when the body's transition is 0.01 ms.
- b2, phone P9, Night and Day: "with reduced motion on: Find a book open: nothing of the head seen above the sheet",
  "with reduced motion on: Done closes it and the focus is on the plus", "reduced motion off again".
- r2 [b]: "b with reduced motion on: Done closes it; the pill takes the focus", "b reduced motion off again".
- The "reduced motion off again" lines (three: b2 Night and Day, r2 [b]) were corrected before the commit (29 Nov, Preston's
  note): they first expected `on: false` after RM(false), which holds only on a machine without reduced motion. On
  GitHub's machine the body keeps its 0.01 ms transition after the rules are put back, so all three would have failed
  there. RM now also reads the page's state before it switches anything (`was`) and counts the rules whose media text is
  back as it was (`same`); each line, now "reduced motion off again: every rule back, the page as it was before",
  expects every rule back ("N of N") and `on` equal to that line's own `was`. The before logs below were taken with the
  first wording; the after logs with the corrected one.

| run (this machine, Chrome 158.0.8127.38) | b2 | r2 |
|---|---|---|
| 0d4d0de, app unchanged, new checks (b2-focus-fix-logs/*-before.txt) | 181 / 183: FAIL `P9 390 night with reduced motion on: Done closes it…` and `P9 390 day …` (got `yumi-quiet`) | 143 / 144: FAIL `b with reduced motion on…` got `[true,false,"yumi-quiet"]` |
| after the fix (b2-focus-fix-logs/*-after.txt) | 183 / 183 | 144 / 144 |

The head stays hidden above the sheet with reduced motion on, before and after (that line passes on both).
Checks: tools/checks.ps1 on the final code — see "Checks" below.

## Other places that un-hide something and focus it in the same instant (listed, NOT fixed)
Found by reading (a scan for focus() within 15 lines of an un-hide), not tested:
- js/views.js:6593 — the Manage sheet's close button, focused as the sheet opens (its visibility: components.css
  18089-18090).
- js/views.js:25874 — the You page's planet panel close button, focused as the panel opens (components.css
  15386-15387).
- Checked and not affected: js/views.js:28363 (the capture door opens by opacity and transform, not visibility);
  js/views.js:7278 (an input shown by `display`, which does not transition).

## Safari on an iPhone with Reduce Motion on (a note; not tested)
Likely the same. Safari honours `prefers-reduced-motion` from the Reduce Motion setting, so the L1.2b rule applies;
visibility is transitioned the same way, and WebKit also refuses focus on an element whose visibility is hidden.
A reader with Reduce Motion on would have lost the focus after Done (it matters most with VoiceOver or a keyboard).

## Timing (rough)
Stage 0 and the two earlier tests (28-29 Nov, before this brief): about 25 + 30 + 25 minutes. This brief: finding
and reproducing the cause, about 15 minutes; the new checks and the failing runs, about 25; the fix and the passing
runs, about 15; the scan, BETA and this report, about 15; tools/checks.ps1, about 20; the reviewer, in parallel.

## Checks and the gate
- tools/checks.ps1 once on the final code: "CHECKS: 41 of 41 passed, 0 failed" (b2 183 / 183, r2 144 / 144;
  b2-focus-fix-logs/checks.txt). That run came before the "off again" correction. The correction changed only the two
  rig suites, not app code, so only b2 and r2 were run again on it: b2 183 / 183, r2 144 / 144 (the after logs; about
  6 and 4 minutes).
- praxis-reviewer: gates 1-6 PASS (the CSS is the one new rule inside the B2 block, +614 B; sw.js only the version;
  js/views.js and index.html unchanged; the suites' diffs are additions only; the visibility chain and specificity
  hold; nothing a reader can see changes; locked files unchanged). Gate 7 HELD on one point: tools/rig/scenarios/b2.js
  had Windows line endings in the working tree (from switching to the diag branch and back; its stored copy was
  LF). Converted back to LF, same content (23 lines added, 0 removed); cleared on that point. The reviewer graded the
  suites before the "off again" correction; after it they are still additions only against 0d4d0de (b2.js 25 lines
  added, r2.js 18, 0 removed). The reviewer was not run again.
