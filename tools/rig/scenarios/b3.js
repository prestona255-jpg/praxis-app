// Praxis rig -- suite b3: book details and Remove, and the touch kit's card and small pop-up (B3, v3.350; the design kit
// of 27 Nov 2026, frames 6 to 8; the pattern page of 30 Nov; Preston's rulings of 30 Nov; docs/checkpoints/b3-book-details.md).
// Driven through the rendered book page as a reader taps it: every tap is hit-tested first (the control is on top at its
// own centre, L19), then clicked. Behaviour at 390 and 1360 px in Night and Day; the layout at 320, 360, 390, 430, 760
// and 1360 px in both moods.
//   P1  the pill by the title; its small pop-up (Reading, Will read, Have read; the standing one pressed); each status
//       saved on the device and in the cloud; the Undo the status row gave appears and puts the earlier status (and the
//       finish stamp) back on the device and in the cloud; no Reading status row at the foot
//   P2  the pop-up closes by a choice, a tap outside it and Escape; the focus back on the pill, reduced motion off and on
//   P3  one Details row, no More fold; the Details card: every drawn row in order, no Tradition picker, the fold's other
//       pieces under them in the fold's order; its writes (a star, This moved me, Category, ISBN) on the device and in
//       the cloud; Fix this book's own state; Add to an arc and Send to sub-theory open their pickers in the card
//   P4  the card closes by Done, a pull down (a short pull springs back) and Escape on a phone, by Done and Escape from
//       760; the focus back on the Details row each time, reduced motion off and on
//   P5  Remove asks first, names the book, says what goes (D1), Keep it first, gold and focused; Keep it leaves the book;
//       Remove deletes it once, on the device and in the cloud: the artifact gone, the notes kept and no longer filed to
//       it, no Undo, the Shelf. The words for 0, 1 and 3 notes, with and without an artifact.
//   P6  Yumi's flower steps aside while a card or a pop-up is open (its computed visibility; the rig reader's flower is
//       display:none, as b2's K4 records)
//   P7  layout: no sideways scroll; every control 44 px or more; fields 16 px or more; the card a sheet under 760 and a
//       centred 520 px panel from 760; the stars on their own line only when the row is too narrow; Night and Day
//   P8  Find a book on the kit card: it carries the kit's classes, and its sheet, its dimmed page, its ground, grabber,
//       title and Done compute exactly as on b6e53b9 (BASE, read off b6e53b9 with this suite); Done gives the focus to
//       the plus
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite b3 -Tree . -Label HEAD -Out <log>
// The README's seven behaviours: none (B3 changes no read, write or sign-in: every write it drives is an existing one).
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const U = 'b3-reader';
  const LATCHES_OPEN = 'booksLoaded === true && arcsLoaded === true && subTheoriesLoaded === true && themesLoaded === true && artifactsLoaded === true && notebookLoaded === true';
  const AP = String.fromCharCode(8217);
  print('== B3 book details and Remove, on ' + LABEL + ' ==');

  // ---- P8: Find a book's sheet, read off b6e53b9 by this suite; a key missing here prints RECORD and fails
  // (recorded 30 Nov 2026 off a git archive of b6e53b9; at 1360 the panel is inline and where it sits depends on the page's scroll, so only its styles count)
  const BASE = {
    "P8 390 night": {"rect":[0,54,390,790],"fb":{"position":"fixed","top":"54px","right":"0px","bottom":"0px","left":"0px","z-index":"10021","box-sizing":"border-box","padding-top":"8px","padding-right":"20px","padding-bottom":"0px","padding-left":"20px","border-top-left-radius":"28px","border-top-right-radius":"28px","border-bottom-left-radius":"0px","display":"flex","flex-direction":"column","row-gap":"12px","background-color":"rgba(0, 0, 0, 0)"},"before":{"content":"\"\"","position":"fixed","top":"0px","right":"0px","bottom":"0px","left":"0px","z-index":"-2","background-color":"rgba(15, 9, 4, 0.7)","opacity":"1","border-top-left-radius":"0px","box-shadow":"none"},"after":{"content":"\"\"","position":"absolute","top":"0px","right":"0px","bottom":"0px","left":"0px","z-index":"-1","background-color":"rgb(31, 20, 12)","opacity":"1","border-top-left-radius":"28px","box-shadow":"rgba(0, 0, 0, 0.5) 0px 10px 30px 0px"},"grab":{"display":"block","flex-shrink":"0","align-self":"center","width":"40px","height":"5px","border-top-left-radius":"3px","background-color":"rgba(255, 255, 255, 0.14)"},"head":{"display":"flex","flex-shrink":"0","min-height":"44px","justify-content":"space-between","align-items":"center","column-gap":"12px"},"h":{"font-family":"Fraunces, Georgia, serif","font-size":"26px","font-weight":"600","line-height":"29.9px","letter-spacing":"-0.39px","color":"rgb(251, 244, 230)","margin-top":"0px","margin-bottom":"0px"},"done":{"font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif","font-size":"17px","font-weight":"600","color":"rgb(227, 184, 138)","min-height":"44px","padding-left":"8px","padding-right":"8px","margin-right":"-8px","border-top-left-radius":"10px","background-color":"rgba(0, 0, 0, 0)"},"html":"hidden","body":"hidden","flower":"hidden"},
    "P8 1360 night": {"rect":"inline","fb":{"position":"static","top":"auto","right":"auto","bottom":"auto","left":"auto","z-index":"auto","box-sizing":"content-box","padding-top":"0px","padding-right":"0px","padding-bottom":"0px","padding-left":"0px","border-top-left-radius":"0px","border-top-right-radius":"0px","border-bottom-left-radius":"0px","display":"flex","flex-direction":"column","row-gap":"14px","background-color":"rgba(0, 0, 0, 0)"},"before":{"content":"none","position":"static","top":"auto","right":"auto","bottom":"auto","left":"auto","z-index":"auto","background-color":"rgba(0, 0, 0, 0)","opacity":"1","border-top-left-radius":"0px","box-shadow":"none"},"after":{"content":"none","position":"static","top":"auto","right":"auto","bottom":"auto","left":"auto","z-index":"auto","background-color":"rgba(0, 0, 0, 0)","opacity":"1","border-top-left-radius":"0px","box-shadow":"none"},"grab":{"display":"none","flex-shrink":"1","align-self":"auto","width":"auto","height":"auto","border-top-left-radius":"0px","background-color":"rgba(0, 0, 0, 0)"},"head":{"display":"flex","flex-shrink":"1","min-height":"44px","justify-content":"space-between","align-items":"center","column-gap":"12px"},"h":{"font-family":"Fraunces, Georgia, serif","font-size":"22px","font-weight":"500","line-height":"25.3px","letter-spacing":"-0.33px","color":"rgb(251, 244, 230)","margin-top":"0px","margin-bottom":"0px"},"done":{"font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif","font-size":"15px","font-weight":"500","color":"rgb(227, 184, 138)","min-height":"44px","padding-left":"8px","padding-right":"8px","margin-right":"-8px","border-top-left-radius":"10px","background-color":"rgba(0, 0, 0, 0)"},"html":"visible","body":"visible","flower":"visible"},
    "P8 390 day": {"rect":[0,54,390,790],"fb":{"position":"fixed","top":"54px","right":"0px","bottom":"0px","left":"0px","z-index":"10021","box-sizing":"border-box","padding-top":"8px","padding-right":"20px","padding-bottom":"0px","padding-left":"20px","border-top-left-radius":"28px","border-top-right-radius":"28px","border-bottom-left-radius":"0px","display":"flex","flex-direction":"column","row-gap":"12px","background-color":"rgba(0, 0, 0, 0)"},"before":{"content":"\"\"","position":"fixed","top":"0px","right":"0px","bottom":"0px","left":"0px","z-index":"-2","background-color":"rgba(15, 9, 4, 0.6)","opacity":"1","border-top-left-radius":"0px","box-shadow":"none"},"after":{"content":"\"\"","position":"absolute","top":"0px","right":"0px","bottom":"0px","left":"0px","z-index":"-1","background-color":"rgb(251, 248, 241)","opacity":"1","border-top-left-radius":"28px","box-shadow":"rgba(28, 18, 9, 0.18) 0px 10px 30px 0px"},"grab":{"display":"block","flex-shrink":"0","align-self":"center","width":"40px","height":"5px","border-top-left-radius":"3px","background-color":"rgba(43, 27, 16, 0.14)"},"head":{"display":"flex","flex-shrink":"0","min-height":"44px","justify-content":"space-between","align-items":"center","column-gap":"12px"},"h":{"font-family":"Fraunces, Georgia, serif","font-size":"26px","font-weight":"600","line-height":"29.9px","letter-spacing":"-0.39px","color":"rgb(43, 27, 16)","margin-top":"0px","margin-bottom":"0px"},"done":{"font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif","font-size":"17px","font-weight":"600","color":"rgb(122, 69, 32)","min-height":"44px","padding-left":"8px","padding-right":"8px","margin-right":"-8px","border-top-left-radius":"10px","background-color":"rgba(0, 0, 0, 0)"},"html":"hidden","body":"hidden","flower":"hidden"},
    "P8 1360 day": {"rect":"inline","fb":{"position":"static","top":"auto","right":"auto","bottom":"auto","left":"auto","z-index":"auto","box-sizing":"content-box","padding-top":"0px","padding-right":"0px","padding-bottom":"0px","padding-left":"0px","border-top-left-radius":"0px","border-top-right-radius":"0px","border-bottom-left-radius":"0px","display":"flex","flex-direction":"column","row-gap":"14px","background-color":"rgba(0, 0, 0, 0)"},"before":{"content":"none","position":"static","top":"auto","right":"auto","bottom":"auto","left":"auto","z-index":"auto","background-color":"rgba(0, 0, 0, 0)","opacity":"1","border-top-left-radius":"0px","box-shadow":"none"},"after":{"content":"none","position":"static","top":"auto","right":"auto","bottom":"auto","left":"auto","z-index":"auto","background-color":"rgba(0, 0, 0, 0)","opacity":"1","border-top-left-radius":"0px","box-shadow":"none"},"grab":{"display":"none","flex-shrink":"1","align-self":"auto","width":"auto","height":"auto","border-top-left-radius":"0px","background-color":"rgba(0, 0, 0, 0)"},"head":{"display":"flex","flex-shrink":"1","min-height":"44px","justify-content":"space-between","align-items":"center","column-gap":"12px"},"h":{"font-family":"Fraunces, Georgia, serif","font-size":"22px","font-weight":"500","line-height":"25.3px","letter-spacing":"-0.33px","color":"rgb(43, 27, 16)","margin-top":"0px","margin-bottom":"0px"},"done":{"font-family":"\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif","font-size":"15px","font-weight":"500","color":"rgb(122, 69, 32)","min-height":"44px","padding-left":"8px","padding-right":"8px","margin-right":"-8px","border-top-left-radius":"10px","background-color":"rgba(0, 0, 0, 0)"},"html":"visible","body":"visible","flower":"visible"}
  };

  const ev = (d, js) => d.ev('(function(){ ' + js + ' })()');
  const go = async (d, h) => { await d.ev('location.hash = ' + J(h)); await d.wait(800); };
  const size = async (d, w) => { d.frame.style.width = w + 'px'; d.frame.style.height = (w >= 1360 ? 900 : (w >= 760 ? 1024 : 844)) + 'px'; await d.wait(500); };
  const mood = async (d, m) => { await ev(d, 'praxisSetMood(' + J(m) + '); return 1;'); await d.wait(400); };
  const tap = async (d, sel, ms) => { const r = await ev(d, 'return __b3.tap(document.querySelector(' + J(sel) + '));'); await d.wait(ms === undefined ? 600 : ms); return r; };
  const tapText = async (d, sel, txt, ms) => { const r = await ev(d, 'var l = document.querySelectorAll(' + J(sel) + '), i; for (i = 0; i < l.length; i++) { if (l[i].textContent.replace(/^\\s+|\\s+$/g, "") === ' + J(txt) + ') { return __b3.tap(l[i]); } } return "none";'); await d.wait(ms === undefined ? 600 : ms); return r; };
  const focusIs = (d) => ev(d, 'var a = document.activeElement; return a ? (a.id || (typeof a.className === "string" && a.className) || a.tagName) : null;');
  function base(key, got) {
    if (!(key in BASE)) { print('  RECORD ' + J(key) + ': ' + J(got)); return null; }
    return BASE[key];
  }
  // Reduced motion, as b2 switches it (the B2 focus fix): every (prefers-reduced-motion: reduce) condition made always true
  const RM = (on) => '(function(){ var want = ' + (on ? 'true' : 'false') + ', i, k, s;' +
    ' if (!window.__rmList) { window.__rmList = []; var walk = function (rules) { var j, r; for (j = 0; j < rules.length; j++) { r = rules[j]; if (r.media && r.cssRules) { if (/prefers-reduced-motion/.test(r.media.mediaText)) { window.__rmList.push({ r: r, t: r.media.mediaText }); } walk(r.cssRules); } } };' +
    '   for (k = 0; k < document.styleSheets.length; k++) { s = document.styleSheets[k]; try { walk(s.cssRules); } catch (e) {} } }' +
    ' for (i = 0; i < window.__rmList.length; i++) { var it = window.__rmList[i]; it.r.media.mediaText = want ? it.t.replace(/\\(\\s*prefers-reduced-motion\\s*:\\s*reduce\\s*\\)/g, "(min-width: 0px)").replace(/\\(\\s*prefers-reduced-motion\\s*:\\s*no-preference\\s*\\)/g, "(max-width: 0px)") : it.t; }' +
    ' var td = parseFloat(getComputedStyle(document.body).transitionDuration), same = 0; for (i = 0; i < window.__rmList.length; i++) { if (window.__rmList[i].r.media.mediaText === window.__rmList[i].t) { same++; } }' +
    ' return { rules: window.__rmList.length, on: td > 0 && td < 0.001, same: same }; })()';

  // the page's own helpers
  const HELP = '(function(){ if (window.__b3) { return "again"; } var B = window.__b3 = {};' +
    'B.vis = function (e) { if (!e) { return false; } var r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility === "visible" && cs.display !== "none"; };' +
    // a hit-tested tap: scrolled into view, the control (or a label for it) on top at its own centre, then clicked
    'B.tap = function (e) { if (!e) { return "none"; } try { e.scrollIntoView({ block: "center" }); } catch (x) {} var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) { return "no size"; }' +
    '  var h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(h === e || e.contains(h) || (h.htmlFor && h.htmlFor === e.id))) { return "covered by " + (h ? (h.id || (typeof h.className === "string" ? h.className : "") || h.tagName) : "nothing"); } try { e.focus({ preventScroll: true }); } catch (x2) {} e.click(); return "ok"; };' +
    'B.esc = function () { var t = document.activeElement || document.body; t.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", keyCode: 27, bubbles: true, cancelable: true })); return 1; };' +
    // a tap outside the pop-up: the top thing 10 px in from the bottom left corner
    'B.outside = function () { var h = document.elementFromPoint(10, innerHeight - 10); if (!h) { return "nothing"; } var n = (typeof h.className === "string" && h.className) || h.tagName; h.click(); return n; };' +
    'B.settle = function (on) { var s = document.getElementById("__b3settle"); if (!s) { s = document.createElement("style"); s.id = "__b3settle"; document.head.appendChild(s); } s.textContent = on ? ".kit-card,.kit-card::before,.kit-layer::before,.kit-pop,.bk4d-sw::before,.bk4d-sw::after{transition:none!important;animation:none!important}" : ""; return 1; };' +
    // a pull down on the card's title row with a finger (pointer events; the kit listens on the grabber and the title row)
    'B.pullHead = function (dy) { var c = document.querySelector(".kit-card.bk4d"); if (!c) { return "no card"; } var h = c.querySelector(".kit-head"), r = h.getBoundingClientRect(), x = r.left + 40, y = r.top + r.height / 2, t = document.elementFromPoint(x, y);' +
    '  if (!t || !h.contains(t)) { return "title row covered"; } var o = function (yy) { return { bubbles: true, cancelable: true, clientX: x, clientY: yy, pointerId: 9, pointerType: "touch", isPrimary: true, button: 0 }; };' +
    '  t.dispatchEvent(new PointerEvent("pointerdown", o(y))); t.dispatchEvent(new PointerEvent("pointermove", o(y + dy / 2))); t.dispatchEvent(new PointerEvent("pointermove", o(y + dy))); var mid = Math.round(c.getBoundingClientRect().top); t.dispatchEvent(new PointerEvent("pointerup", o(y + dy))); return mid; };' +
    // the same pull by the body of the card, at its top (touch events)
    'B.pullBody = function (dy) { var c = document.querySelector(".kit-card.bk4d"); if (!c) { return "no card"; } if (typeof Touch === "undefined" || typeof TouchEvent === "undefined") { return "no touch here"; } var b = c.querySelector(".kit-body"); b.scrollTop = 0; var r = b.getBoundingClientRect(), x = r.left + 30, y = r.top + 30;' +
    '  var tt = function (yy) { return new Touch({ identifier: 3, target: b, clientX: x, clientY: yy }); };' +
    '  b.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [tt(y)], targetTouches: [tt(y)], changedTouches: [tt(y)] }));' +
    '  b.dispatchEvent(new TouchEvent("touchmove", { bubbles: true, cancelable: true, touches: [tt(y + dy / 2)], targetTouches: [tt(y + dy / 2)], changedTouches: [tt(y + dy / 2)] }));' +
    '  b.dispatchEvent(new TouchEvent("touchmove", { bubbles: true, cancelable: true, touches: [tt(y + dy)], targetTouches: [tt(y + dy)], changedTouches: [tt(y + dy)] }));' +
    '  var mid = Math.round(c.getBoundingClientRect().top); b.dispatchEvent(new TouchEvent("touchend", { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [tt(y + dy)] })); return mid; };' +
    'B.flower = function () { var f = document.getElementById("yumi-bloom"); return f ? getComputedStyle(f).visibility : "no flower"; };' +
    'B.page = function () { var p = document.createElement("div"); p.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;background:var(--page)"; document.body.appendChild(p); var c = getComputedStyle(p).backgroundColor; p.remove(); return c; };' +
    // what reaches past the right edge (the app bar is out of B3's reach: B2's F-5 at 760), not counting what a fixed or clipping box holds
    'B.wide = function () { var o = [], all = document.body.querySelectorAll("*"), k, e2, r2, a, fixed, clip, ar; for (k = 0; k < all.length && o.length < 6; k++) { e2 = all[k]; if (e2.closest(".app-nav")) { continue; } r2 = e2.getBoundingClientRect(); if (!(r2.width > 0 && r2.right > innerWidth + 0.5)) { continue; }' +
    '  fixed = false; clip = false; a = e2; while (a && a !== document.body) { var cs2 = getComputedStyle(a); if (cs2.position === "fixed" && !a.classList.contains("kit-card") && !a.classList.contains("kit-layer")) { fixed = true; break; } if (a !== e2 && cs2.overflowX !== "visible") { ar = a.getBoundingClientRect(); if (ar.right <= innerWidth + 0.5) { clip = true; break; } } a = a.parentElement; }' +
    '  if (!fixed && !clip) { o.push(e2.tagName.toLowerCase() + "." + (typeof e2.className === "string" ? e2.className.split(" ")[0] : "") + " right " + Math.round(r2.right)); } } return o; };' +
    // every control in root: its short side under 44 px, and any field under 16 px
    'B.small = function (root) { var l = root ? root.querySelectorAll("button, select, input, a[href]") : [], s = [], f = [], i, r, e; for (i = 0; i < l.length; i++) { e = l[i]; if (!B.vis(e)) { continue; } r = e.getBoundingClientRect();' +
    '  if (Math.min(r.width, r.height) < 43.5) { s.push(((typeof e.className === "string" && e.className.split(" ")[0]) || e.tagName) + " " + Math.round(r.width) + "x" + Math.round(r.height)); }' +
    '  if ((e.tagName === "INPUT" || e.tagName === "SELECT") && parseFloat(getComputedStyle(e).fontSize) < 16) { f.push(e.tagName + " " + getComputedStyle(e).fontSize); } } return { small: s, fonts: f }; };' +
    'B.inView = function (e) { if (!e) { return null; } var r = e.getBoundingClientRect(); return r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };' +
    'B.cs = function (e, pseudo, props) { if (!e) { return null; } var c = getComputedStyle(e, pseudo || null), o = {}, i; for (i = 0; i < props.length; i++) { o[props[i]] = c.getPropertyValue(props[i]); } return o; };' +
    // what the rig must not reach: lookups and covers answer at once, Fix this book after 300 ms, nothing found
    'window.fetchAndApplyCover = function (id, isbn, cb) { if (cb) { setTimeout(cb, 20); } };' +
    'window.fetchAndApplyCoverByTitle = function (id, t, a, cb) { if (cb) { cb(null, null); } };' +
    'window.resolveBook = function (q, cb) { setTimeout(function () { cb({ status: "none", lookupFailed: false, book: { title: "", author: "", isbn: "" }, alternates: [], query: q }); }, 300); };' +
    'window.openLibrarySearch = function (q, cb) { setTimeout(function () { cb([], null); }, 30); };' +
    'window.googleBooksSearch = function (q, cb) { setTimeout(function () { cb([], null); }, 30); };' +
    // deleteBook counted, and otherwise the app's own
    'window.__b3Del = 0; var od = window.deleteBook; window.deleteBook = function () { window.__b3Del++; return od.apply(this, arguments); };' +
    // a book through the Add-a-book write site (as T.addBook), with its details
    'B.book = function (id, title, author, status, more) { var user = getCurrentUser(), k; state.books[id] = { id: id, title: title, author: author, isbn: "", addedAt: Date.now(), status: status, genre: "", coverUrl: null }; for (k in (more || {})) { state.books[id][k] = more[k]; } ensureBookFields(state.books[id]); ensureUser(user.uid); state.userBooks[user.uid].bookIds.push(id); markBookPending(user.uid, id); markBooksDirty(); saveState(); return id; };' +
    'B.note = function (bookId, body) { captureNote("marginalia", body, bookId, [], true); return nbJustSavedId; };' +
    'return "helped"; })()';

  // ======================================================================== setup
  await stage('setup', 'a reader with seven books: The Overstory (every detail), and six to remove (0, 1 and 3 notes, with and without an artifact)');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000); await P.wait(800);
  check('setup the page helpers are in', await P.ev(HELP), 'helped');
  // The machine's own reduced-motion setting, read once before any switching (as b2 reads rm9.was): this machine has it
  // off; GitHub's Windows machine has it on (the B2 focus fix; Checks run #15). The second pass of P2 and P4 runs under it.
  const RM0 = await ev(P, 'return ' + RM(false) + ';');
  const MACHINE_RM = RM0.on;
  print('  (this machine: reduced motion ' + (MACHINE_RM ? 'on' : 'off') + ', ' + RM0.rules + ' reduced-motion rules found)');
  await ev(P, 'var k = ["home", "shelf", "notebook", "yumi", "sees", "memory", "lenses", "profile", "about", "field", "search", "commons", "scan", "arcs", "book"], i; for (i = 0; i < k.length; i++) { localStorage.setItem("praxis_intro_" + k[i], "true"); }' +
    ' var s = document.getElementById("ij-skip"); if (s) { s.click(); } var p = document.querySelector(".intro-panel-wrap"); if (p && p.parentNode) { p.parentNode.removeChild(p); } return 1;');
  await P.wait(600);
  const MAIN = 'b_ovs';
  await ev(P, '__b3.book("b_ovs", "The Overstory", "Richard Powers", "reading", { year: 2018, publisher: "W. W. Norton", isbn: "9780393635522", pageCount: 502, description: "A novel of trees and the people who come to hear them." }); return 1;');
  const RMV = [
    // id, title, notes, artifact, the words the ask must say
    ['r00', 'Remove None', 0, false, 'This can' + AP + 't be undone.'],
    ['r0a', 'Remove Art', 0, true, 'Your artifact goes with it. This can' + AP + 't be undone.'],
    ['r10', 'Remove One', 1, false, 'Its 1 note stays in your Notebook. This can' + AP + 't be undone.'],
    ['r1a', 'Remove One Art', 1, true, 'Your artifact goes with it. Its 1 note stays in your Notebook. This can' + AP + 't be undone.'],
    ['r30', 'Remove Three', 3, false, 'Its 3 notes stay in your Notebook. This can' + AP + 't be undone.'],
    ['r3a', 'Remove Three Art', 3, true, 'Your artifact goes with it. Its 3 notes stay in your Notebook. This can' + AP + 't be undone.'],
    // Preston's ruling of 30 Nov at the first commit stop: the ask also says what deleteBook does to arcs, lenses and
    // sub-theories, with real counts; a book in none of them keeps the six words above byte for byte
    ['rL2', 'Remove Linked', 3, true, 'Your artifact goes with it. Its 3 notes stay in your Notebook. It also leaves 2 arcs and 2 lenses, and 2 sub-theories lose it as evidence. This can' + AP + 't be undone.', 'in 2 arcs, 2 lenses and 2 sub-theories'],
    ['rL1', 'Remove Linked One', 0, false, 'It also leaves 1 arc and 1 lens, and 1 sub-theory loses it as evidence. This can' + AP + 't be undone.', 'in 1 arc, 1 lens and 1 sub-theory'],
    ['rSO', 'Remove Evidence Only', 0, false, '1 sub-theory loses it as evidence. This can' + AP + 't be undone.', 'evidence in 1 sub-theory only'],
    ['rLO', 'Remove Lens Only', 1, false, 'Its 1 note stays in your Notebook. It also leaves 1 lens. This can' + AP + 't be undone.', 'in 1 lens only']
  ];
  const NOTES = {};
  for (const r of RMV) {
    await ev(P, '__b3.book(' + J(r[0]) + ', ' + J(r[1]) + ', "A. Author", "read"); return 1;');
    NOTES[r[0]] = [];
    for (let n = 0; n < r[2]; n++) { NOTES[r[0]].push(await ev(P, 'return __b3.note(' + J(r[0]) + ', ' + J('note ' + (n + 1) + ' on ' + r[1]) + ');')); }
    if (r[3]) { await P.ev('T.artifact(' + J(r[0]) + ', ' + J('the artifact of ' + r[1]) + ')'); }
  }
  // an arc holding The Overstory, so its arc chips show in Details
  await ev(P, 'var id = T.arc("Trees and time"); state.arcs[id].bookIds.push({ id: "b_ovs", addedAt: Date.now() }); markArcsDirty(); saveState(); return id;');
  // the linked books, through the app's own writers: two arcs, two lenses (assignBookToTheme), three sub-theories
  // (createSubTheory, addEvidence kind "book"). rL2: 2 arcs, 2 lenses, 2 sub-theories; rL1: 1 of each; rSO: evidence in
  // 1 sub-theory (its arc does not hold the book); rLO: 1 lens.
  const LINK = await ev(P, 'var A = T.arc("Linked arc A"), Bc = T.arc("Linked arc B"), now = Date.now();' +
    ' state.arcs[A].bookIds.push({ id: "rL2", addedAt: now }); state.arcs[A].bookIds.push({ id: "rL1", addedAt: now }); state.arcs[Bc].bookIds.push({ id: "rL2", addedAt: now }); markArcsDirty();' +
    ' var LA = T.lens("Linked lens A"), LB = T.lens("Linked lens B"); assignBookToTheme(LA, "rL2"); assignBookToTheme(LA, "rL1"); assignBookToTheme(LA, "rLO"); assignBookToTheme(LB, "rL2"); if (typeof markThemesDirty === "function") { markThemesDirty(); }' +
    ' var S1 = createSubTheory(A, { header: "Linked sub-theory one" }).id, S2 = createSubTheory(A, { header: "Linked sub-theory two" }).id, S3 = createSubTheory(Bc, { header: "Linked sub-theory three" }).id;' +
    ' addEvidence(S1, { kind: "book", refId: "rL2" }); addEvidence(S1, { kind: "book", refId: "rL1" }); addEvidence(S2, { kind: "book", refId: "rL2" }); addEvidence(S3, { kind: "book", refId: "rSO" });' +
    ' markSubTheoriesDirty(); saveState(); return { A: A, B: Bc, LA: LA, LB: LB, S1: S1, S2: S2, S3: S3 };');
  await P.wait(1500);
  check('setup the cloud holds the eleven books', rig.cloud.books(U).length, 11);
  check('setup the cloud holds the twelve notes and the four artifacts', [Object.keys(rig.cloud.notes(U)).length, Object.keys(rig.cloud.arts(U)).length], [12, 4]);
  check('setup the cloud holds the linked sub-theories\' book evidence (rL2 in two, rL1 in one, rSO in one)',
    [LINK.S1, LINK.S2, LINK.S3].map((s) => (get(rig.cloud.sub(U, s), 'evidence') || []).map((e) => get(e, 'refId')).sort()), [['rL1', 'rL2'], ['rL2'], ['rSO']]);

  // ======================================================================== P5 words: 0, 1, 3 notes, with and without an artifact
  await stage('P5-words', 'the ask\'s words for each of the ten, at 390 Night');
  await size(P, 390); await mood(P, 'night');
  for (const r of RMV) {
    await go(P, '#book/' + r[0]);
    await tap(P, '#bk4-drow', 700);
    const t = await tap(P, '#bk4d-remove', 500);
    const a = await ev(P, 'var a = document.querySelector(".kit-layer .kit-ask"); if (!a) { return null; } return { title: (a.querySelector(".kit-ask-t") || {}).textContent, words: (a.querySelector(".kit-ask-p") || {}).textContent };');
    check('P5 the words for ' + r[2] + ' note' + (r[2] === 1 ? '' : 's') + (r[3] ? ', an artifact' : ', no artifact') + (r[5] ? ', ' + r[5] : '') + ' (' + r[1] + ')', { tap: t, ask: a }, { tap: 'ok', ask: { title: 'Remove ' + r[1] + '?', words: r[4] } });
    await tapText(P, '.kit-ask .kit-btn', 'Keep it', 400);
    await ev(P, 'return __b3.esc();'); await P.wait(700);
  }
  // the words are true: removing rL1 takes it out of its arc and its lens, and out of its sub-theory's evidence, on the
  // device and in the cloud; the other books keep theirs
  await stage('P5-linked', 'Remove Linked One, removed through the ask; what deleteBook did to its arc, lens and sub-theory');
  await go(P, '#book/rL1');
  await tap(P, '#bk4-drow', 700); await tap(P, '#bk4d-remove', 500);
  const lg = await tapText(P, '.kit-ask .kit-btn', 'Remove from shelf', 1500);
  const lk = await ev(P, 'var L = ' + J(LINK) + ', ids = function (a) { var o = [], i; for (i = 0; i < a.length; i++) { o.push((a[i] && a[i].id) ? a[i].id : a[i]); } return o.sort(); }, ev2 = function (s) { var o = [], i, e = state.subTheories[s].evidence || []; for (i = 0; i < e.length; i++) { o.push(e[i].refId); } return o.sort(); };' +
    ' return { book: !!state.books.rL1, arcA: ids(state.arcs[L.A].bookIds), lensA: state.userThemes[L.LA].bookIds.slice().sort(), s1: ev2(L.S1), s2: ev2(L.S2) };');
  check('P5 Remove Linked One: gone; its arc, its lens and its sub-theory hold it no more; the others\' links untouched (device)', [lg, lk],
    ['ok', { book: false, arcA: ['rL2'], lensA: ['rL2', 'rLO'], s1: ['rL2'], s2: ['rL2'] }]);
  check('P5 Remove Linked One: and in the cloud, its sub-theory holds it no more',
    [LINK.S1, LINK.S2].map((s) => (get(rig.cloud.sub(U, s), 'evidence') || []).map((e) => get(e, 'refId')).sort()), [['rL2'], ['rL2']]);

  // ======================================================================== behaviour: 390 and 1360, Night and Day
  const RUNS = [[390, 'night', 'r1a'], [1360, 'night', 'r30'], [390, 'day', 'r3a'], [1360, 'day', 'r0a']];
  let runIx = 0;
  for (const [w, m, gone] of RUNS) {
    const tag = w + ' ' + m, phone = w < 760;
    runIx++;
    await stage('B-' + w + '-' + m, 'the book page\'s behaviour, ' + tag);
    await size(P, w); await mood(P, m); await ev(P, 'return ' + RM(false) + ';');
    await go(P, '#home'); await go(P, '#book/' + MAIN);

    // ---- P1: the pill
    const p1 = await ev(P, 'var p = document.getElementById("bk4-pill"), h = document.querySelector(".bk4 .bk4-tx h2"), au = document.querySelector(".bk4 .bk4-au"); if (!p) { return null; } var r = p.getBoundingClientRect();' +
      ' return { byTitle: p.parentNode === h.parentNode && au.nextElementSibling === p, words: p.textContent, dot: !!p.querySelector("i"), tall: r.height >= 44, name: p.getAttribute("aria-label"), pops: p.getAttribute("aria-haspopup") };');
    check('P1 ' + tag + ': the pill by the title (after the author), "Reading" with its dot, 44 px tall, named, it opens a pop-up', p1,
      { byTitle: true, words: 'Reading', dot: true, tall: true, name: 'Reading status: Reading. Change it', pops: 'dialog' });
    check('P1 ' + tag + ': no Reading status row at the foot', await ev(P, 'var l = document.querySelectorAll(".bk4 .bk4-rt"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent === "Reading status") { return true; } } return !!document.getElementById("bk4-srow");'), false);
    const pop = async () => ev(P, 'var p = document.querySelector(".kit-layer .kit-pop"); if (!p) { return null; } var l = p.querySelectorAll("button"), o = [], on = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].textContent); if (l[i].getAttribute("aria-pressed") === "true") { on.push(l[i].textContent); } }' +
      ' return { role: p.getAttribute("role"), name: p.getAttribute("aria-label"), first: (p.querySelector(".kit-pop-k") || {}).textContent, buttons: o, pressed: on, focus: document.activeElement && document.activeElement.textContent, seen: __b3.inView(p) };');
    const status = async (want, fin) => {
      const dv = await ev(P, 'var b = state.books[' + J(MAIN) + ']; return { status: b.status, fin: b.hasOwnProperty("finishedAt") ? typeof b.finishedAt : "none" };');
      await P.wait(700);
      const cb = rig.cloud.book(U, MAIN) || {};
      return { device: dv, cloud: { status: cb.status, fin: (cb.finishedAt === undefined || cb.finishedAt === null) ? 'none' : typeof cb.finishedAt } };
    };
    check('P1 ' + tag + ': a tap on the pill opens the small pop-up: "Reading status", the three, Reading pressed, Reading focused, in view', [await tap(P, '#bk4-pill', 600), await pop()],
      ['ok', { role: 'dialog', name: 'Reading status', first: 'Reading status', buttons: ['Reading', 'Will read', 'Have read'], pressed: ['Reading'], focus: 'Reading', seen: true }]);
    await tapText(P, '.kit-pop .kit-btn', 'Will read', 700);
    const toast1 = await ev(P, 'var t = document.getElementById("lx-toast"), u = t && t.querySelector(".lx-toast-b"); return { shown: !!(t && t.classList.contains("is-show")), words: t ? t.querySelector(".lx-toast-t").textContent : null, undo: !!(u && u.style.display !== "none") };');
    check('P1 ' + tag + ': Will read: saved on the device and in the cloud; the pop-up gone, the pill reads it, the focus on the pill; the Undo bar as before',
      [await status(), await ev(P, 'return { pop: !!document.querySelector(".kit-layer:not(.kit-going)"), pill: (document.getElementById("bk4-pill") || {}).textContent, focus: document.activeElement && document.activeElement.id };'), toast1],
      [{ device: { status: 'will-read', fin: 'none' }, cloud: { status: 'will-read', fin: 'none' } }, { pop: false, pill: 'Will read', focus: 'bk4-pill' }, { shown: true, words: 'Will read.', undo: true }]);
    await tap(P, '#bk4-pill', 600); await tapText(P, '.kit-pop .kit-btn', 'Have read', 700);
    check('P1 ' + tag + ': Have read: saved, with the finish stamp, on the device and in the cloud', await status(), { device: { status: 'read', fin: 'number' }, cloud: { status: 'read', fin: 'number' } });
    const un = await tap(P, '#lx-toast .lx-toast-b', 700);
    check('P1 ' + tag + ': Undo puts back Will read and takes the finish stamp away, on the device and in the cloud', [un, await status(), await ev(P, 'return (document.getElementById("bk4-pill") || {}).textContent;')],
      ['ok', { device: { status: 'will-read', fin: 'none' }, cloud: { status: 'will-read', fin: 'none' } }, 'Will read']);
    await tap(P, '#bk4-pill', 600); await tapText(P, '.kit-pop .kit-btn', 'Reading', 700);
    check('P1 ' + tag + ': Reading: saved on the device and in the cloud', await status(), { device: { status: 'reading', fin: 'none' }, cloud: { status: 'reading', fin: 'none' } });
    await ev(P, 'var t = document.getElementById("lx-toast"); if (t) { t.classList.remove("is-show"); } return 1;');

    // ---- P2 and P6: the pop-up's ways to close, the focus, the flower; reduced motion off and on
    for (const rm of [true, false]) {
      const rmTag = tag + (rm ? ', reduced motion on' : ', reduced motion as this machine has it');
      const rs = await ev(P, 'return ' + RM(rm) + ';');
      // on: the switch took; as the machine has it: every rule back, and the motion setting the machine's own (b2's P9 line)
      check('P2 ' + rmTag + (rm ? ': the switch took' : ': every rule back, the motion setting the machine' + String.fromCharCode(39) + 's own'), rm ? rs.on : { restored: rs.same + ' of ' + rs.rules, reduced: rs.on }, rm ? true : { restored: rs.rules + ' of ' + rs.rules, reduced: MACHINE_RM });
      const out = {};
      await tap(P, '#bk4-pill', 600); out.flowerOpen = await ev(P, 'return __b3.flower();');
      await ev(P, 'return __b3.esc();'); await P.wait(400);
      out.esc = [await ev(P, 'return !!document.querySelector(".kit-layer");'), await focusIs(P)];
      await tap(P, '#bk4-pill', 600); out.outsideHit = await ev(P, 'return __b3.outside();'); await P.wait(400);
      out.outside = [await ev(P, 'return !!document.querySelector(".kit-layer");'), await focusIs(P)];
      await tap(P, '#bk4-pill', 600); await tapText(P, '.kit-pop .kit-btn', 'Reading', 400);
      out.choice = [await ev(P, 'return !!document.querySelector(".kit-layer");'), await focusIs(P), await ev(P, 'return state.books[' + J(MAIN) + '].status;')];
      out.flowerAfter = await ev(P, 'return __b3.flower();');
      check('P2 ' + rmTag + ': the pop-up closes by Escape, by a tap outside it and by a choice (the standing one: nothing saved); the focus back on the pill each time',
        { esc: out.esc, outsideHit: out.outsideHit, outside: out.outside, choice: out.choice },
        { esc: [false, 'bk4-pill'], outsideHit: 'kit-layer kit-on', outside: [false, 'bk4-pill'], choice: [false, 'bk4-pill', 'reading'] });
      check('P6 ' + rmTag + ': the flower steps aside while the pop-up is open and comes back', [out.flowerOpen, out.flowerAfter], ['hidden', 'visible']);
    }
    await ev(P, 'return ' + RM(false) + ';');

    // ---- P3: the Details row and the card
    const p3 = await ev(P, 'var d = document.getElementById("bk4-drow"); return { row: d ? d.textContent : null, tall: d ? d.getBoundingClientRect().height >= 44 : null, pops: d ? d.getAttribute("aria-haspopup") : null, fold: !!document.getElementById("bk4-mrow") || document.querySelector(".bk4").textContent.indexOf("More about this book") !== -1 };');
    check('P3 ' + tag + ': one Details row (its line as drawn), 44 px or more; no More about this book', p3, { row: 'DetailsRating, dates, edition and category' + String.fromCharCode(8250), tall: true, pops: 'dialog', fold: false });
    check('P3 ' + tag + ': a tap on it opens the Details card, Done focused', [await tap(P, '#bk4-drow', 800), await ev(P, 'var c = document.querySelector(".kit-card.bk4d"); if (!c) { return null; } return { role: c.getAttribute("role"), name: c.getAttribute("aria-label"), title: (c.querySelector(".kit-h") || {}).textContent, focus: document.activeElement && document.activeElement.textContent };')],
      ['ok', { role: 'dialog', name: 'Details for The Overstory', title: 'Details', focus: 'Done' }]);
    const rows = await ev(P, 'var c = document.querySelector(".kit-card.bk4d"); if (!c) { return null; } var l = c.querySelectorAll(".bk4d-k, .bk4d-at, .bk4d-rm"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].textContent); }' +
      ' var tr = c.textContent.indexOf("Tradition") !== -1, sel = c.querySelectorAll("select"), j, trSel = false; for (i = 0; i < sel.length; i++) { for (j = 0; j < sel[i].options.length; j++) { if (typeof TRADITION_LABELS !== "undefined" && TRADITION_LABELS[sel[i].options[j].value]) { trSel = true; } } }' +
      ' return { rows: o, tradition: tr || trSel, finished: (c.querySelector(".bk4d-v") || {}).textContent, edition: (c.querySelectorAll(".bk4d-v")[1] || {}).textContent, isbn: (c.querySelector("#bk4d-isbn") || {}).value };');
    check('P3 ' + tag + ': the drawn rows in order; no Tradition picker; Finished, Edition and ISBN as stored', rows,
      { rows: ['Rating', 'Finished', 'This moved me', 'Category', 'Edition', 'ISBN', 'Values', 'Fix this book', 'Remove from shelf'], tradition: false, finished: 'Not finished yet', edition: '2018 ' + String.fromCharCode(183) + ' W. W. Norton', isbn: runIx === 1 ? '9780393635522' : '978000000000' + (runIx - 1) });
    const kept = await ev(P, 'var c = document.querySelector(".kit-card.bk4d"); if (!c) { return null; } var k = c.querySelector(".bk4d-kept"); if (!k) { return "no kept"; } var o = [], all = k.querySelectorAll(".bk-arcchips, .bk-actionbtn, .bk-blabel, .bk-synopsis, dt, dd, .bk-find"), i;' +
      ' for (i = 0; i < all.length; i++) { o.push(all[i].textContent.replace(/\\s+/g, " ").replace(/^ | $/g, "")); } return { after: !!(c.querySelector("#bk4d-remove").compareDocumentPosition(k) & 4), order: o, shop: (k.querySelector(".bk-find") || {}).href ? true : false };');
    check('P3 ' + tag + ': under the drawn rows, the fold\'s other pieces in its order: the arc, Add to an arc, Send to sub-theory, the synopsis, the page count, Find this book', kept,
      { after: true, order: ['In arcsTrees and time', 'Add to an arc', 'Send to sub-theory', 'What it' + AP + 's about', 'A novel of trees and the people who come to hear them.', 'The book', 'Pages', '502', 'Find this book'], shop: true });
    // the writes, each the existing one
    const star = runIx + 1;
    const st = await tap(P, '.kit-card.bk4d .bk-star:nth-child(' + star + ')', 700);
    const stDev = await ev(P, 'return { rating: state.books[' + J(MAIN) + '].rating, lit: document.querySelectorAll(".kit-card.bk4d .bk-star.on").length, open: !!document.querySelector(".kit-card.bk4d:not(.kit-going)"), focus: document.activeElement && document.activeElement.getAttribute("aria-label") };');
    await P.wait(600);
    check('P3 ' + tag + ': a star: ' + star + ' saved on the device and in the cloud; the card stays open, drawn again with ' + star + ' lit, the focus kept on the star', [st, stDev, (rig.cloud.book(U, MAIN) || {}).rating],
      ['ok', { rating: star, lit: star, open: true, focus: star + ' stars' }, star]);
    const mv0 = await ev(P, 'return !!state.books[' + J(MAIN) + '].movedMe;');
    const sw = await tap(P, '#bk4d-moved', 500);
    await P.wait(600);
    check('P3 ' + tag + ': This moved me, a switch: turned ' + (mv0 ? 'off' : 'on') + ', on the device and in the cloud',
      [sw, await ev(P, 'var s = document.getElementById("bk4d-moved"); if (!s) { return null; } return { role: s.getAttribute("role"), checked: s.getAttribute("aria-checked"), device: !!state.books[' + J(MAIN) + '].movedMe };'), !!(rig.cloud.book(U, MAIN) || {}).movedMe],
      ['ok', { role: 'switch', checked: mv0 ? 'false' : 'true', device: !mv0 }, !mv0]);
    const catTo = await ev(P, 'return SHELF_CATEGORIES[' + runIx + '];');
    const ct = await ev(P, 'var s = document.getElementById("bk4d-cat"); if (!s) { return "none"; } var r = __b3.tap(s); s.value = ' + J(catTo) + '; s.dispatchEvent(new Event("change", { bubbles: true })); return r;');
    await P.wait(900);
    check('P3 ' + tag + ': Category: ' + catTo + ' chosen, saved on the device and in the cloud, the card drawn again showing it',
      [ct, await ev(P, 'return { device: state.books[' + J(MAIN) + '].categoryOverride, shows: (document.getElementById("bk4d-cat") || {}).value };'), (rig.cloud.book(U, MAIN) || {}).categoryOverride],
      ['ok', { device: catTo, shows: catTo }, catTo]);
    const isbnTo = '978000000000' + runIx;
    const ib = await ev(P, 'var s = document.getElementById("bk4d-isbn"); if (!s) { return "none"; } var r = __b3.tap(s); s.focus(); s.value = ' + J(isbnTo) + '; s.blur(); return r;');
    await P.wait(900);
    check('P3 ' + tag + ': ISBN: changed and left, saved on the device and in the cloud', [ib, await ev(P, 'return state.books[' + J(MAIN) + '].isbn;'), (rig.cloud.book(U, MAIN) || {}).isbn], ['ok', isbnTo, isbnTo]);
    const fx = await tap(P, '#bk4d-fix', 60);
    const fx1 = await ev(P, 'var f = document.getElementById("bk4d-fix"); return f ? { disabled: f.disabled, words: (f.querySelector(".bk4d-at") || {}).textContent } : null;');
    await P.wait(900);
    const fx2 = await ev(P, 'var f = document.getElementById("bk4d-fix"); return f ? { disabled: f.disabled, words: (f.querySelector(".bk4d-at") || {}).textContent, open: !!document.querySelector(".kit-card.bk4d:not(.kit-going)") } : null;');
    check('P3 ' + tag + ': Fix this book: its own state "Looking up..." and disabled, then (nothing found) itself again, the card still open',
      [fx, fx1, fx2], ['ok', { disabled: true, words: 'Looking up' + String.fromCharCode(8230) }, { disabled: false, words: 'Fix this book', open: true }]);
    const pk = [await tapText(P, '.kit-card.bk4d .bk-actionbtn', 'Add to an arc', 700), await ev(P, 'var h = document.getElementById("book-detail-arc-picker-host"), c = document.querySelector(".kit-card.bk4d"); return !!(h && c && h.children.length && c.contains(h));'),
      await tapText(P, '.kit-card.bk4d .bk-actionbtn', 'Send to sub-theory', 700), await ev(P, 'var h = document.getElementById("book-detail-subtheory-picker-host"), c = document.querySelector(".kit-card.bk4d"); return !!(h && c && h.children.length && c.contains(h));')];
    check('P3 ' + tag + ': Add to an arc and Send to sub-theory open their pickers inside the card', pk, ['ok', true, 'ok', true]);

    // ---- P4 and P6: the card's ways to close, the focus, the flower; reduced motion off and on
    await ev(P, 'var c = document.querySelector(".kit-card.bk4d"); if (c) { var d = c.querySelector(".kit-done"); if (d) { d.click(); } } return 1;'); await P.wait(800);
    for (const rm of [true, false]) {
      const rmTag = tag + (rm ? ', reduced motion on' : ', reduced motion as this machine has it');
      const rs = await ev(P, 'return ' + RM(rm) + ';');
      check('P4 ' + rmTag + (rm ? ': the switch took' : ': every rule back, the motion setting the machine' + String.fromCharCode(39) + 's own'), rm ? rs.on : { restored: rs.same + ' of ' + rs.rules, reduced: rs.on }, rm ? true : { restored: rs.rules + ' of ' + rs.rules, reduced: MACHINE_RM });
      const open = async () => { await tap(P, '#bk4-drow', 800); return ev(P, 'return { open: !!document.querySelector(".kit-card.bk4d:not(.kit-going)"), flower: __b3.flower() };'); };
      const shut = async () => { await P.wait(700); return ev(P, 'return { open: !!document.querySelector(".kit-card"), focus: document.activeElement && document.activeElement.id, flower: __b3.flower(), locked: getComputedStyle(document.documentElement).overflow === "hidden" };'); };
      const SHUT = { open: false, focus: 'bk4-drow', flower: 'visible', locked: false };
      const o1 = await open(); await tap(P, '.kit-card.bk4d .kit-done', 0);
      check('P4 ' + rmTag + ': Done closes the card; the focus on the Details row', [o1, await shut()], [{ open: true, flower: 'hidden' }, SHUT]);
      if (phone) {
        await open();
        const mid1 = await ev(P, 'return __b3.pullHead(60);'); await P.wait(700);
        const back = await ev(P, 'var c = document.querySelector(".kit-card.bk4d:not(.kit-going)"); return c ? Math.round(c.getBoundingClientRect().top) : null;');
        check('P4 ' + rmTag + ': a short pull (60 px) moves the card with the finger and springs back', { moved: typeof mid1 === 'number' && mid1 >= 100, back: back }, { moved: true, back: 54 });
        const mid2 = await ev(P, 'return __b3.pullHead(160);');
        check('P4 ' + rmTag + ': a pull of 160 px by the title row sends it away; the focus on the Details row', [typeof mid2 === 'number' && mid2 >= 200, await shut()], [true, SHUT]);
        await open();
        const mid3 = await ev(P, 'return __b3.pullBody(160);');
        check('P4 ' + rmTag + ': a pull of 160 px by the card\'s body at its top sends it away too; the focus on the Details row', [typeof mid3 === 'number' && mid3 >= 200, await shut()], [true, SHUT]);
      }
      await open(); await ev(P, 'return __b3.esc();');
      check('P4 ' + rmTag + ': Escape closes the card; the focus on the Details row', await shut(), SHUT);
    }
    await ev(P, 'return ' + RM(false) + ';');

    // ---- P5: Remove asks first; Keep it; then Remove
    const X = RMV.find((r) => r[0] === gone);
    await go(P, '#book/' + X[0]);
    await ev(P, 'window.__b3Del = 0; return 1;');
    await tap(P, '#bk4-drow', 800);
    const ask = async () => ev(P, 'var a = document.querySelector(".kit-layer:not(.kit-going) .kit-ask"); if (!a) { return null; } var l = a.querySelectorAll("button"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].textContent); }' +
      ' return { role: a.getAttribute("role"), title: (a.querySelector(".kit-ask-t") || {}).textContent, words: (a.querySelector(".kit-ask-p") || {}).textContent, buttons: o, gold: l[0] ? l[0].classList.contains("is-gold") : null, focus: document.activeElement && document.activeElement.textContent, seen: __b3.inView(a), flower: __b3.flower() };');
    check('P5 ' + tag + ': Remove from shelf asks first: the book named, what goes with it, Keep it first, gold and focused; the flower aside', [await tap(P, '#bk4d-remove', 600), await ask()],
      ['ok', { role: 'alertdialog', title: 'Remove ' + X[1] + '?', words: X[4], buttons: ['Keep it', 'Remove from shelf'], gold: true, focus: 'Keep it', seen: true, flower: 'hidden' }]);
    await tapText(P, '.kit-ask .kit-btn', 'Keep it', 700);
    check('P5 ' + tag + ': Keep it: the ask gone, the book kept on the device and in the cloud, the focus on Remove from shelf, the card still open',
      [await ev(P, 'return { ask: !!document.querySelector(".kit-layer"), book: !!state.books[' + J(X[0]) + '], focus: document.activeElement && document.activeElement.id, card: !!document.querySelector(".kit-card.bk4d:not(.kit-going)"), deletes: window.__b3Del };'), rig.cloud.books(U).indexOf(X[0]) !== -1],
      [{ ask: false, book: true, focus: 'bk4d-remove', card: true, deletes: 0 }, true]);
    await tap(P, '#bk4d-remove', 600);
    const goTap = await tapText(P, '.kit-ask .kit-btn', 'Remove from shelf', 1200);
    const dv = await ev(P, 'var u = getCurrentUser().uid, n = ' + J(NOTES[X[0]]) + ', kept = [], i, t = document.getElementById("lx-toast");' +
      ' for (i = 0; i < n.length; i++) { var e = state.notebookEntries[n[i]]; kept.push(!!e && e.bookIds.indexOf(' + J(X[0]) + ') === -1); }' +
      ' return { deletes: window.__b3Del, book: !!state.books[' + J(X[0]) + '], listed: state.userBooks[u].bookIds.indexOf(' + J(X[0]) + ') !== -1, artifact: !!state.bookArtifacts[artifactKey(u, ' + J(X[0]) + ')], notesKept: kept,' +
      '   hash: location.hash, card: !!document.querySelector(".kit-card:not(.kit-going)"), ask: !!document.querySelector(".kit-layer:not(.kit-going)"), toast: T.toast(), undo: !!(t && t.classList.contains("is-show") && t.querySelector(".lx-toast-b").style.display !== "none") };');
    const ndoc = (rig.cloud.docs['userNotebook/' + U] || {}).notebookEntries || {};
    const cloudNotes = NOTES[X[0]].map((id) => !!ndoc[id] && (get(ndoc[id], 'bookIds') || []).indexOf(X[0]) === -1);
    check('P5 ' + tag + ': Remove from shelf: deleted once; gone from the device; its ' + X[2] + ' note' + (X[2] === 1 ? '' : 's') + ' kept, filed to it no more; ' + (X[3] ? 'its artifact gone' : 'no artifact') + '; no Undo; the Shelf',
      [goTap, dv], ['ok', { deletes: 1, book: false, listed: false, artifact: false, notesKept: NOTES[X[0]].map(() => true), hash: '#books', card: false, ask: false, toast: 'Removed from your shelf', undo: false }]);
    check('P5 ' + tag + ': and in the cloud: the book gone, the notes kept and unfiled, no artifact',
      { listed: rig.cloud.books(U).indexOf(X[0]) !== -1, record: !!rig.cloud.book(U, X[0]), notes: cloudNotes, artifact: Object.keys(rig.cloud.arts(U)).some((k) => k.indexOf(X[0]) !== -1) },
      { listed: false, record: false, notes: NOTES[X[0]].map(() => true), artifact: false });

    // ---- P8: Find a book on the kit card, as on b6e53b9
    await go(P, '#home'); await go(P, '#books'); await ev(P, 'window.scrollTo(0, 0); return 1;'); await P.wait(300);
    await ev(P, 'return __b3.settle(true);');
    const ft = await tap(P, '.shelf.sh3 .sh3-add', 900);
    const fb = await ev(P, 'var f = document.getElementById("fb"); if (!f) { return null; } var r = f.getBoundingClientRect();' +
      ' var A = ["position", "top", "right", "bottom", "left", "z-index", "box-sizing", "padding-top", "padding-right", "padding-bottom", "padding-left", "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "display", "flex-direction", "row-gap", "background-color"];' +
      ' var PS = ["content", "position", "top", "right", "bottom", "left", "z-index", "background-color", "opacity", "border-top-left-radius", "box-shadow"];' +
      ' var T2 = ["display", "flex-shrink", "align-self", "width", "height", "border-top-left-radius", "background-color"], H = ["display", "flex-shrink", "min-height", "justify-content", "align-items", "column-gap"];' +
      ' var F = ["font-family", "font-size", "font-weight", "line-height", "letter-spacing", "color", "margin-top", "margin-bottom"], D = ["font-family", "font-size", "font-weight", "color", "min-height", "padding-left", "padding-right", "margin-right", "border-top-left-radius", "background-color"];' +
      ' return { rect: getComputedStyle(f).position === "fixed" ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : "inline", fb: __b3.cs(f, null, A), before: __b3.cs(f, "::before", PS), after: __b3.cs(f, "::after", PS),' +
      '   grab: __b3.cs(f.querySelector(".fb-grab"), null, T2), head: __b3.cs(f.querySelector(".fb-head"), null, H), h: __b3.cs(f.querySelector(".fb-h"), null, F), done: __b3.cs(f.querySelector(".fb-done"), null, D),' +
      '   html: getComputedStyle(document.documentElement).overflow, body: getComputedStyle(document.body).overflow, flower: __b3.flower() };');
    check('P8 ' + tag + ': Find a book opens by the plus' + (phone ? ' as the sheet' : ''), ft, 'ok');
    check('P8 ' + tag + ': Find a book' + (phone ? '\'s sheet' : ' inline') + ' computes as on b6e53b9: its box, the dimmed page, its ground, grabber, title, Done, the page lock', fb, base('P8 ' + tag, fb));
    const kitNames = await ev(P, 'var f = document.getElementById("fb"); if (!f) { return null; } return { card: f.classList.contains("kit-card"), sheet: f.classList.contains("is-sheet"), grab: !!f.querySelector(".fb-grab.kit-grab"), head: !!f.querySelector(".fb-head.kit-head"), h: !!f.querySelector(".fb-h.kit-h"), done: !!f.querySelector("#fb-done.fb-done.kit-done") };');
    check('P8 ' + tag + ': Find a book is built on the kit card (its top from kitCardTop, the kit-card class as a sheet), its own names kept', kitNames, { card: true, sheet: true, grab: true, head: true, h: true, done: true });
    await tap(P, '#fb-done', 700);
    check('P8 ' + tag + ': Done closes it, the focus on the plus', await ev(P, 'return [!!document.getElementById("fb"), document.activeElement && document.activeElement.className];'), [false, 'sh3-add']);
    await ev(P, 'return __b3.settle(false);');
  }

  // ======================================================================== layout: six widths, both moods
  const WIDTHS = [320, 360, 390, 430, 760, 1360];
  const grounds = {};
  for (const m of ['night', 'day']) {
    for (const w of WIDTHS) {
      const tag = w + ' ' + m, phone = w < 760;
      await stage('L-' + w + '-' + m, 'the book page, the card, the pop-up and the ask, ' + tag);
      await size(P, w); await mood(P, m); await go(P, '#home'); await go(P, '#book/' + MAIN);
      await ev(P, 'window.scrollTo(0, 0); return __b3.settle(true);'); await P.wait(300);
      const pg = await ev(P, 'var p = document.getElementById("bk4-pill"), d = document.getElementById("bk4-drow"); return { wide: __b3.wide(), pill: p ? Math.round(p.getBoundingClientRect().height) >= 44 : null, row: d ? Math.round(d.getBoundingClientRect().height) >= 44 : null };');
      check('P7 ' + tag + ': the page reaches past no edge; the pill and the Details row 44 px or more', pg, { wide: [], pill: true, row: true });
      await tap(P, '#bk4-drow', 700);
      const cd = await ev(P, 'var c = document.querySelector(".kit-card.bk4d"); if (!c) { return null; } var r = c.getBoundingClientRect(), cs = getComputedStyle(c), b = c.querySelector(".kit-body"), k = c.querySelector(".bk4d-rate .bk4d-k"), s = c.querySelector(".bk4d-rate .bk-rate-stars");' +
        ' var sm = __b3.small(c), kr = k ? k.getBoundingClientRect() : null, sr = s ? s.getBoundingClientRect() : null;' +
        ' return { position: cs.position, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), vw: document.documentElement.clientWidth, vh: document.documentElement.clientHeight, ih: innerHeight, radius: [cs.borderTopLeftRadius, cs.borderBottomLeftRadius],' +
        '   grab: !!(c.querySelector(".kit-grab") && __b3.vis(c.querySelector(".kit-grab"))), sideways: b.scrollWidth > b.clientWidth + 0.5, small: sm.small, fonts: sm.fonts, starsBelow: sr && kr ? sr.top >= kr.bottom - 0.5 : null, starsFit: sr && kr ? (function () { var row = k.parentNode, rc = getComputedStyle(row); return row.clientWidth - parseFloat(rc.paddingLeft) - parseFloat(rc.paddingRight) >= kr.width + parseFloat(rc.columnGap) + sr.width - 0.5; })() : null, starsIn: sr ? sr.right <= c.querySelector(".bk4d-rate").getBoundingClientRect().right + 0.5 : null, ground: getComputedStyle(c, "::after").backgroundColor, page: __b3.page(), wide: __b3.wide() };');
      if (!cd) { check('P7 ' + tag + ': the card opens', cd, 'open'); continue; }
      grounds[m] = cd.ground;
      check('P7 ' + tag + ': every control in the card 44 px or more on its short side, every field 16 px or more; nothing scrolls sideways', { small: cd.small, fonts: cd.fonts, sideways: cd.sideways, wide: cd.wide }, { small: [], fonts: [], sideways: false, wide: [] });
      check('P7 ' + tag + ': the card\'s ground is the page colour of this mood', cd.ground, cd.page);
      // the row's room depends on the card's scrollbar (a computer's takes width, a phone's does not), so the rule is checked as written:
      // the stars drop to their own line exactly when the row is too narrow for them; at 320 it always is, from 390 it never is
      check('P7 ' + tag + ': the stars drop to their own line only when the row is too narrow for them, and never reach past it', { below: cd.starsBelow, tooNarrow: !cd.starsFit, inside: cd.starsIn, edge: w <= 320 ? cd.starsBelow : (w >= 390 ? !cd.starsBelow : true) }, { below: !cd.starsFit, tooNarrow: !cd.starsFit, inside: true, edge: true });
      if (phone) {
        check('P7 ' + tag + ': under 760 the card is a sheet: fixed, full width, its top 54 px down, to the bottom, 28 px top corners, a grabber',
          { position: cd.position, left: cd.left, right: cd.right, top: cd.top, bottom: cd.bottom, radius: cd.radius, grab: cd.grab },
          { position: 'fixed', left: 0, right: cd.vw, top: 54, bottom: cd.vh, radius: ['28px', '0px'], grab: true });
      } else {
        const want = Math.min(520, cd.vw - 48);
        check('P7 ' + tag + ': from 760 the card is a centred panel, ' + want + ' px wide, 28 px corners, no grabber, at most 88% of the window high',
          { position: cd.position, w: cd.w, centred: Math.abs(cd.left - (cd.vw - cd.w) / 2) <= 1 && Math.abs((cd.top + cd.bottom) / 2 - cd.vh / 2) <= 1, high: cd.h <= cd.ih * 0.88 + 1, radius: cd.radius, grab: cd.grab },
          { position: 'fixed', w: want, centred: true, high: true, radius: ['28px', '28px'], grab: false });
      }
      await tap(P, '#bk4d-remove', 500);
      const ak = await ev(P, 'var a = document.querySelector(".kit-ask"); if (!a) { return null; } var s = __b3.small(a); return { seen: __b3.inView(a), small: s.small, w: Math.round(a.getBoundingClientRect().width) };');
      check('P7 ' + tag + ': the ask in view, its buttons 44 px or more, ' + Math.min(400, w - 48) + ' px wide', ak, { seen: true, small: [], w: Math.min(400, w - 48) });
      await tapText(P, '.kit-ask .kit-btn', 'Keep it', 300);
      await tap(P, '.kit-card.bk4d .kit-done', 700);
      await ev(P, 'window.scrollTo(0, 0); return 1;');
      await tap(P, '#bk4-pill', 500);
      const pp = await ev(P, 'var p = document.querySelector(".kit-pop"); if (!p) { return null; } var s = __b3.small(p), r = p.getBoundingClientRect(); return { inside: r.left >= 11.5 && r.right <= innerWidth - 11.5 && r.top >= 0 && r.bottom <= innerHeight, small: s.small, w: Math.round(r.width) };');
      check('P7 ' + tag + ': the status pop-up, 268 px, 12 px or more from either edge, its buttons 44 px or more', pp, { inside: true, small: [], w: 268 });
      await ev(P, 'return __b3.esc();'); await P.wait(400);
      await ev(P, 'return __b3.settle(false);');
    }
  }
  check('P7 Night and Day give the card different grounds (each the page colour of its mood)', !!(grounds.night && grounds.day && grounds.night !== grounds.day), true);

  // ======================================================================== page errors
  await stage('E', 'no page errors');
  check('E page errors on the device', P.errors, []);
});
