// Praxis rig -- suite b2: the Shelf head (B2, v3.348; the design kit of 27 Nov 2026, frame 1; docs/checkpoints/b2-shelf-head.md).
// Driven through the rendered Shelf, as a reader taps it, at 320, 360, 390, 430, 760 and 1360 px, in Night and Day.
//   P1  under 760, on #books the app's bar is not displayed and takes no height; no Search pill
//   P2  under 760, the status strip is the sky's colour (LOOK-1b E4; it was the Shelf's ground), and nothing between the top
//       and the title paints another colour
//   P3  the title: "Shelf", 34 px, the serif, 600 (LOOK-1a, 17 Dec, changed this record: 32 px under 760, 700, DM Sans); under 760 its top at or below the safe-area inset + 8
//   P4  the title row: two round 44 px buttons; three dots open Manage (same rows, same order); the gold plus
//       (class sh3-add, named "Add a book", no words) opens Find a book
//   P5  one search field in the head, open with no tap; no search button there; clear by its button, and by Escape
//   P6  the Find row: words matching no book; its words; a 44 px button; one tap opens Find a book with the words asked for;
//       words a chip hides keep today's line; an empty field shows no row
//   P7  the grouping menu: one select, its name and two options, no switch; stores nothing before a choice; a choice
//       regroups, is stored and keeps the focus; 44 px; 16 px or more under 760
//   P8  under 760, the compact bar: "Shelf", the menu, the search button, no switch; top 0; both go back to the top; it
//       takes no focus before the head has scrolled away
//   P9  under 760, Find a book open: nothing of the head above the sheet; the tab bar hidden; the sheet's top; the page
//       locked; Done gives the focus to the plus. (On b7da06b the head clause cannot fail: the app's bar holds the head
//       below the sheet there. A run labelled "...hide-rule-off..." switches B2's hide rule off to show it failing.)
//   K1  from 760 the app's bar on #books as on b7da06b     K2  other rooms under 760: the bar and the pill as on b7da06b
//   K3  opening and closing Find a book and Manage start the same animations as on b7da06b
//   K4  Yumi's flower: the same corner, hidden while Manage, a picked book in Select, or Find a book is open
//   K5  the chips as on b7da06b     K6  no sideways scroll; 44 px controls and 16 px fields under 760; no page errors
//   K7  the reach list: everything reachable from the head before is reachable after, and does its job
//   K9  the shelf search finds the same books as on b7da06b     K10 at 1360, with Find a book open, the head is still shown
//   (K8, the files, is proven on git's staged blobs outside the rig: b7da06b has no B2 block to read.)
// The K checks compare against values read off b7da06b with this same suite (BASE below, recorded 28 Nov 2026).
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite b2 -Tree . -Label HEAD -Out <log>
// The README's seven behaviours: none (B2 changes no read, write or sign-in; the grouping key it stores is today's).
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const U = 'b2-reader';
  const LATCHES_OPEN = 'booksLoaded === true && arcsLoaded === true && subTheoriesLoaded === true && themesLoaded === true && artifactsLoaded === true && notebookLoaded === true';
  const HIDE_OFF = /hide-rule-off/.test(LABEL);
  print('== B2 the Shelf head, on ' + LABEL + (HIDE_OFF ? ' (B2\'s hide rule switched off for P9)' : '') + ' ==');

  // ---- values read off b7da06b by this suite (K checks); a key missing here prints RECORD and fails
  const BASE = {
    "K1 1360 day": {"display":"flex","position":"sticky","top":14,"h":80,"w":1116,"links":["#home Home","#books Shelf","#arcs Arcs","#notebook Notebook","#scan Scan","# Capture","#about About","#profile R Rig b2-readerAccount"]},
    "K1 1360 night": {"display":"flex","position":"sticky","top":14,"h":80,"w":1116,"links":["#home Home","#books Shelf","#arcs Arcs","#notebook Notebook","#scan Scan","# Capture","#about About","#profile R Rig b2-readerAccount"]},
    "K1 760 day": {"display":"flex","position":"sticky","top":14,"h":80,"w":745,"links":["#home Home","#books Shelf","#arcs Arcs","#notebook Notebook","#scan Scan","# Capture","#about About","#profile R Rig b2-readerAccount"]},
    "K1 760 night": {"display":"flex","position":"sticky","top":14,"h":80,"w":745,"links":["#home Home","#books Shelf","#arcs Arcs","#notebook Notebook","#scan Scan","# Capture","#about About","#profile R Rig b2-readerAccount"]},
    "K2 320 day": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":305},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":305},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":320},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":305},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K2 320 night": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":305},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":305},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":320},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":305},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K2 360 day": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":345},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":345},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":360},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":345},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K2 360 night": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":345},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":345},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":360},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":345},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K2 390 day": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":375},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":375},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":390},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":375},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K2 390 night": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":375},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":375},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":390},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":375},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K2 430 day": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":415},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":415},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":430},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":415},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K2 430 night": {"#home":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":415},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#notebook":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":415},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}},"#search":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":430},"pill":{"display":"none","position":"static","top":0,"h":0,"w":0}},"#profile":{"nav":{"display":"flex","position":"relative","top":0,"h":57,"w":415},"pill":{"display":"flex","position":"static","top":5,"h":46,"w":99}}},
    "K3 1360 night": {"find":0,"manage":0},
    "K3 390 day": {"find":0,"manage":0},
    "K3 390 night": {"find":0,"manage":0},
    "K4 1360 night": {"rest":{"right":"24px","bottom":"24px","vis":"visible","display":"none"},"manage":"visible","find":"visible","picked":"visible","after":"visible"},
    "K4 390 day": {"rest":{"right":"24px","bottom":"90px","vis":"visible","display":"none"},"manage":"hidden","find":"hidden","picked":"hidden","after":"visible"},
    "K4 390 night": {"rest":{"right":"24px","bottom":"90px","vis":"visible","display":"none"},"manage":"hidden","find":"hidden","picked":"hidden","after":"visible"},
    "K5": {"chips":["All 12 *","Reading 5","Will read 3","Have read 4"],"Reading":["b_atl","b_eoa","b_hc","b_poto","b_wws"],"Will read":["b_bb","b_dp","b_poh"],"Have read":["b_aal","b_pk","b_tc","b_ttt"],"All":["b_aal","b_atl","b_bb","b_dp","b_eoa","b_hc","b_pk","b_poh","b_poto","b_tc","b_ttt","b_wws"]},
    "K9": {"a title word":["b_aal"],"an author word":["b_aal","b_bb","b_tc","b_ttt","b_wws"],"in capitals":["b_aal","b_bb","b_tc","b_ttt","b_wws"],"with Have read":["b_aal","b_tc","b_ttt"]},
    "P4 manage 1360 night": {"open":true,"position":"absolute","shown":true,"rows":["Select","Scan shelf","Scan barcode","Bulk add","Resolve covers","Tidy library"],"title":"Manage shelf"},
    "P4 manage 390 day": {"open":true,"position":"fixed","shown":true,"rows":["Select","Scan shelf","Scan barcode","Bulk add","Resolve covers","Tidy library"],"title":"Manage shelf"},
    "P4 manage 390 night": {"open":true,"position":"fixed","shown":true,"rows":["Select","Scan shelf","Scan barcode","Bulk add","Resolve covers","Tidy library"],"title":"Manage shelf"}
  };

  const ev = (d, js) => d.ev('(function(){ ' + js + ' })()');
  const go = async (d, h) => { await d.ev('location.hash = ' + J(h)); await d.wait(700); };
  const fresh = async (d) => { await go(d, '#home'); await go(d, '#books'); await ev(d, 'window.scrollTo(0, 0); return 1;'); await d.wait(300); };
  const size = async (d, w) => { d.frame.style.width = w + 'px'; d.frame.style.height = (w >= 1360 ? 900 : (w >= 760 ? 1024 : 844)) + 'px'; await d.wait(500); };
  const mood = async (d, m) => { await ev(d, 'praxisSetMood(' + J(m) + '); return 1;'); await d.wait(500); };
  const click = async (d, sel, ms) => { const r = await ev(d, 'var e = document.querySelector(' + J(sel) + '); if (!e) { return false; } e.click(); return true;'); await d.wait(ms === undefined ? 500 : ms); return r; };
  // type into the shelf's field as a reader does (on b7da06b the field opens first, by its button)
  const typeShelf = async (d, v) => { await ev(d, 'var b = document.querySelector(".shelf.sh3 .sh3-top .sh3-findbtn"); if (b) { b.click(); } var t = document.getElementById("shelf-search-input"); t.value = ' + J(v) + '; t.dispatchEvent(new Event("input")); return 1;'); await d.wait(600); };
  const clearShelf = async (d) => { await ev(d, 'shelfSearchRaw = ""; shelfSearchQuery = ""; var t = document.getElementById("shelf-search-input"); if (t) { t.value = ""; } shelfFilter.status = null; renderShelf(); return 1;'); await d.wait(400); };
  const chip = async (d, label) => { const r = await ev(d, 'var l = document.querySelectorAll(".shelf.sh3 .sh3-chip"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent.indexOf(' + J(label) + ') === 0) { l[i].click(); return true; } } return false;'); await d.wait(400); return r; };
  const near = (a, b) => Math.abs(a - b) < 1;
  function base(key, got) {
    if (!(key in BASE)) { print('  RECORD ' + J(key) + ': ' + J(got)); return null; }
    return BASE[key];
  }
  // Reduced motion on and off: the shared switch, motion() in tools/rig/motion.js (TOOLING, 1 Dec 2026).

  // the page's own helpers, put in after every open
  const HELP = '(function(){ if (window.__b2) { return "again"; } var B = window.__b2 = {};' +
    'B.px = function (c) { var cv = document.createElement("canvas"); cv.width = cv.height = 1; var g = cv.getContext("2d"); g.fillStyle = "#000"; g.fillStyle = c; g.fillRect(0, 0, 1, 1); var p = g.getImageData(0, 0, 1, 1).data; return p[0] + "," + p[1] + "," + p[2] + "," + p[3]; };' +
    'B.inset = function () { var p = document.createElement("div"); p.style.cssText = "position:fixed;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px)"; document.body.appendChild(p); var h = p.getBoundingClientRect().height; p.remove(); return h; };' +
    'B.shown = function () { var l = document.querySelectorAll("#shelf-case a[href^=\\"#book/\\"]"), o = {}, i; for (i = 0; i < l.length; i++) { o[l[i].getAttribute("href").slice(6)] = true; } return Object.keys(o).sort(); };' +
    'B.vis = function (e) { if (!e) { return false; } var r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility === "visible" && cs.display !== "none"; };' +
    'B.box = function (e) { if (!e) { return null; } var r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { display: cs.display, position: cs.position, top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width) }; };' +
    'window.__b2Calls = { ol: [], gb: [], cover: 0, bulk: 0, tidy: 0 };' +
    'window.openLibrarySearch = function (q, cb) { __b2Calls.ol.push(q); setTimeout(function () { cb([], null); }, 30); };' +
    'window.openLibraryEditions = function (k, cb) { setTimeout(function () { cb([], null); }, 30); };' +
    'window.googleBooksSearch = function (q, cb) { __b2Calls.gb.push(q); setTimeout(function () { cb([], null); }, 30); };' +
    'window.resolveBook = function (q, cb) { setTimeout(function () { cb({ status: "none", lookupFailed: false, book: { title: "", author: "", isbn: "" }, alternates: [], query: q }); }, 30); };' +
    'window.fetchAndApplyCoverByTitle = function (id, t, a, cb) { if (cb) { cb(null, null); } };' +
    'window.startCoverBackfill = function () { __b2Calls.cover++; };' +
    'window.openBulkAddEditor = function () { __b2Calls.bulk++; };' +
    'window.openLibraryCleanup = function () { __b2Calls.tidy++; };' +
    'window.__b2Anim = 0; document.addEventListener("animationstart", function (e) { var app = document.getElementById("app"); if (app && app.contains(e.target)) { window.__b2Anim++; } }, true);' +
    'window.__b2Book = function (id, title, author, status, cat) { var user = getCurrentUser(); state.books[id] = { id: id, title: title, author: author, isbn: "", addedAt: Date.now(), status: status, genre: "", coverUrl: null, category: cat }; ensureBookFields(state.books[id]); ensureUser(user.uid); state.userBooks[user.uid].bookIds.push(id); markBookPending(user.uid, id); markBooksDirty(); saveState(); return id; };' +
    'return "helped"; })()';

  // ======================================================================== setup
  await stage('setup', 'a reader with twelve books in four categories (two or more in each): Have read 4, Reading 5, Will read 3');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000); await P.wait(800);
  check('setup the page helpers are in', await P.ev(HELP), 'helped');
  // the first-run walk and the per-room panels: passed the way a reader passes them (the walk's own skip; the seen flags)
  await ev(P, 'var k = ["home", "shelf", "notebook", "yumi", "sees", "memory", "lenses", "profile", "about", "field", "search", "commons", "scan", "arcs", "book"], i; for (i = 0; i < k.length; i++) { localStorage.setItem("praxis_intro_" + k[i], "true"); }' +
    ' var s = document.getElementById("ij-skip"); if (s) { s.click(); } var p = document.querySelector(".intro-panel-wrap"); if (p && p.parentNode) { p.parentNode.removeChild(p); } return 1;');
  await P.wait(600);
  check('setup no first-run walk or room panel over the page', await ev(P, 'return !!document.querySelector(".intro-journey, .intro-panel-wrap");'), false);
  const BOOKS = [
    ['b_ttt', 'Teaching to Transgress', 'bell hooks', 'read', 'Education'], ['b_tc', 'Teaching Community', 'bell hooks', 'read', 'Education'],
    ['b_poto', 'Pedagogy of the Oppressed', 'Paulo Freire', 'reading', 'Education'], ['b_poh', 'Pedagogy of Hope', 'Paulo Freire', 'will-read', 'Education'],
    ['b_hc', 'The Human Condition', 'Hannah Arendt', 'reading', 'Theory & Philosophy'], ['b_dp', 'Discipline and Punish', 'Michel Foucault', 'will-read', 'Theory & Philosophy'],
    ['b_pk', 'Power/Knowledge', 'Michel Foucault', 'read', 'Theory & Philosophy'], ['b_aal', 'All About Love', 'bell hooks', 'read', 'Essays & Criticism'],
    ['b_bb', 'Bone Black', 'bell hooks', 'will-read', 'Essays & Criticism'], ['b_wws', 'Where We Stand', 'bell hooks', 'reading', 'Essays & Criticism'],
    ['b_eoa', 'Empire of AI', 'Karen Hao', 'reading', 'Technology & Society'], ['b_atl', 'Atlas of AI', 'Kate Crawford', 'reading', 'Technology & Society']
  ];
  for (const b of BOOKS) { await P.ev('__b2Book(' + b.map((x) => J(x)).join(', ') + ')'); }
  await P.wait(1200);
  check('setup the cloud holds the twelve', rig.cloud.books(U).length, 12);
  await fresh(P);
  check('setup the Shelf shows the twelve', await ev(P, 'return __b2.shown().length;'), 12);

  // ======================================================================== P7 first: nothing stored before a choice
  await stage('P7', 'the grouping menu');
  check('P7 before any choice, nothing is stored', await ev(P, 'return localStorage.getItem("praxis_shelf_grouping");'), null);
  const p7 = await ev(P, 'var top = document.querySelector(".shelf.sh3 .sh3-top"), s = top.querySelectorAll("select"), o = [], i;' +
    ' if (s.length) { for (i = 0; i < s[0].options.length; i++) { o.push(s[0].options[i].textContent); } }' +
    ' return { selects: s.length, name: s.length ? s[0].getAttribute("aria-label") : null, options: o, shows: s.length ? s[0].value === getShelfGrouping() : null, switch: top.querySelectorAll(".sh3-seg").length };');
  check('P7 one select "Group the shelf by", two options, showing the grouping, no Lenses | Categories switch', p7,
    { selects: 1, name: 'Group the shelf by', options: ['Grouped by category', 'Grouped by lens'], shows: true, switch: 0 });
  const p7b = await ev(P, 'var s = document.querySelector(".shelf.sh3 .sh3-top select"); if (!s) { return "no select"; } var was = getShelfGrouping(), to = was === "lenses" ? "categories" : "lenses";' +
    ' s.focus(); s.value = to; s.dispatchEvent(new Event("change", { bubbles: true }));' +
    ' var a = document.activeElement, c = document.getElementById("shelf-case");' +
    ' return { stored: ls("praxis_shelf_grouping", "") === to, grouping: getShelfGrouping() === to, regrouped: c.classList.contains("is-lens") === (to === "lenses"), focus: !!(a && a.tagName === "SELECT" && a.closest(".sh3-top") && a.value === to) };');
  check('P7 choosing the other option regroups the shelf, stores the choice, leaves the focus on the select', p7b, { stored: true, grouping: true, regrouped: true, focus: true });
  await ev(P, 'var s = document.querySelector(".shelf.sh3 .sh3-top select"); if (s) { s.value = "categories"; s.dispatchEvent(new Event("change", { bubbles: true })); } return 1;');
  await P.wait(400);

  // ======================================================================== layout: every width, both moods
  const WIDTHS = [320, 360, 390, 430, 760, 1360];
  for (const m of ['night', 'day']) {
    for (const w of WIDTHS) {
      await stage('L-' + w + '-' + m, 'the head at rest, ' + w + ' px, ' + m);
      await size(P, w); await mood(P, m); await fresh(P);
      const tag = w + ' ' + m;
      const phone = w < 760;
      const L = await ev(P, 'var B = __b2, sh = document.querySelector(".shelf.sh3"), h1 = sh.querySelector(".sh3-trow h1"), trow = sh.querySelector(".sh3-trow"), nav = document.querySelector(".app-nav"), pill = document.querySelector(".app-nav-searchpill");' +
      ' var ground = B.px(getComputedStyle(sh).backgroundColor), scrim = B.px(getComputedStyle(document.getElementById("statusbar-scrim")).backgroundColor);' +
      ' var stop = Math.min(trow.getBoundingClientRect().top, h1.getBoundingClientRect().top), bad = {}, x, y, e, el, c;' +
      ' for (y = 0; y < stop; y += 2) { for (x = 6; x < innerWidth; x += Math.max(30, Math.floor(innerWidth / 8))) { e = document.elementFromPoint(x, y); el = e; c = null;' +
      '   while (el && el !== document.documentElement) { var bg = getComputedStyle(el).backgroundColor; if (B.px(bg).split(",")[3] !== "0") { c = B.px(bg); break; } el = el.parentElement; }' +
      '   if (c !== ground) { bad[(e ? (e.className && typeof e.className === "string" ? e.tagName.toLowerCase() + "." + e.className.split(" ")[0] : e.tagName.toLowerCase()) : "none") + " " + c] = true; } } }' +
      ' var cs = getComputedStyle(h1), fam = getComputedStyle(document.documentElement).getPropertyValue("--font-serif").replace(/["\\s]/g, ""), btns = [], l = trow.querySelectorAll("button"), i, r, bs;' +
      ' for (i = 0; i < l.length; i++) { if (!B.vis(l[i])) { continue; } r = l[i].getBoundingClientRect(); bs = getComputedStyle(l[i]).borderTopLeftRadius;' +
      '   btns.push({ big: r.width >= 44 && r.height >= 44, round: near(r.width, r.height) && (bs === "50%" || parseFloat(bs) >= r.width / 2 - 0.5) }); }' +
      ' function near(a, b) { return Math.abs(a - b) < 1; }' +
      ' var sel = sh.querySelector(".sh3-top select"), sr = sel ? sel.getBoundingClientRect() : null;' +
      ' return { navDisplay: getComputedStyle(nav).display, navH: Math.round(nav.getBoundingClientRect().height), pill: !!(pill && pill.getClientRects().length && getComputedStyle(pill).display !== "none"),' +
      '   scrimIsGround: scrim === ground, scrimIsSky: scrim === (function () { var p = document.createElement("i"); p.style.color = "var(--sky-blue)"; document.body.appendChild(p); var c = B.px(getComputedStyle(p).color); p.parentNode.removeChild(p); return c; })(), bad: Object.keys(bad), title: h1.textContent, size: cs.fontSize, weight: cs.fontWeight, serif: cs.fontFamily.replace(/["\\s]/g, "") === fam,' +
      '   top: h1.getBoundingClientRect().top, inset: B.inset(), btns: btns, selH: sr ? Math.round(sr.height) : 0, selFont: sel ? parseFloat(getComputedStyle(sel).fontSize) : 0,' +
      '   wide: (function () { var o = [], all = document.body.querySelectorAll("*"), k, e2, r2, a, fixed, clip, ar; for (k = 0; k < all.length && o.length < 6; k++) { e2 = all[k]; if (e2.closest(".app-nav")) { continue; } r2 = e2.getBoundingClientRect(); if (!(r2.width > 0 && r2.right > innerWidth + 0.5)) { continue; }' +
      '     fixed = false; clip = false; a = e2; while (a && a !== document.body) { var cs2 = getComputedStyle(a); if (cs2.position === "fixed") { fixed = true; break; } if (a !== e2 && cs2.overflowX !== "visible") { ar = a.getBoundingClientRect(); if (ar.right <= innerWidth + 0.5) { clip = true; break; } } a = a.parentElement; }' +
      '     if (!fixed && !clip) { o.push(e2.tagName.toLowerCase() + "." + (typeof e2.className === "string" ? e2.className.split(" ")[0] : "") + " right " + Math.round(r2.right)); } } return o; })(),' +
      '   pageW: document.documentElement.scrollWidth };');
      if (phone) {
        check('P1 ' + tag + ': the app bar not displayed, no height; no Search pill', { nav: L.navDisplay, h: L.navH, pill: L.pill }, { nav: 'none', h: 0, pill: false });
        // LOOK-1b (19 Dec 2026, E4): the record changed on purpose. The sky band now runs to the very top of the screen over
        // the Shelf's title, so the status strip is the sky's colour (it was the Shelf's ground, B2). The band is a still
        // picture drawn under the page (a pseudo-element), which elementFromPoint does not return, so "other" still reads
        // what the page's own elements paint above the title: nothing.
        check('P2 ' + tag + ': the status strip is the sky\'s colour (LOOK-1b E4; was the Shelf\'s ground); nothing else above the title paints another colour', { strip: L.scrimIsSky, other: L.bad }, { strip: true, other: [] });
      }
      check('P3 ' + tag + ': "Shelf", ' + (phone ? '32 px' : '34 px') + ', the display face, 700 (LOOK-1a, 17 Dec: was 34 px and 600)' + (phone ? ', its top at or below the inset + 8' : ''),
        { title: L.title, size: L.size, serif: L.serif, weight: L.weight, clears: phone ? L.top >= L.inset + 8 : true }, { title: 'Shelf', size: phone ? '32px' : '34px', serif: true, weight: '700', clears: true });
      check('P4 ' + tag + ': the title row holds two buttons, each 44 px or more and round', L.btns, [{ big: true, round: true }, { big: true, round: true }]);
      check('P7 ' + tag + ': the menu 44 px or taller' + (phone ? ', 16 px or more' : ''), { h: L.selH >= 44, font: phone ? L.selFont >= 16 : true }, { h: true, font: true });
      // the page's own width, for the record: at 760 the app bar's link list (out of B2's reach, R1) is wider than the
      // screen on b7da06b too (a finding for the fix round); the check is that nothing of the Shelf adds sideways scroll
      print('        (page scroll width ' + L.pageW + ' at ' + w + ')');
      check('K6 ' + tag + ': nothing of the Shelf reaches past the screen (no sideways scroll from the Shelf)', L.wide, []);
      if (phone) {
        const k6 = await ev(P, 'var top = document.querySelector(".shelf.sh3 .sh3-top"), l = top.querySelectorAll("button, select, input, a"), small = [], fonts = [], i, r, e;' +
          ' for (i = 0; i < l.length; i++) { e = l[i]; if (!__b2.vis(e)) { continue; } r = e.getBoundingClientRect(); if (Math.min(r.width, r.height) < 44) { small.push((e.className || e.tagName) + " " + Math.round(r.width) + "x" + Math.round(r.height)); }' +
          '   if ((e.tagName === "INPUT" || e.tagName === "SELECT") && parseFloat(getComputedStyle(e).fontSize) < 16) { fonts.push(e.tagName + " " + getComputedStyle(e).fontSize); } }' +
          ' return { small: small, fonts: fonts };');
        check('K6 ' + tag + ': every control in the head 44 px or more on its short side; no field or select under 16 px', k6, { small: [], fonts: [] });
        await ev(P, 'window.scrollTo(0, 1400); return 1;'); await P.wait(700);
        const p8 = await ev(P, 'var b = document.querySelector(".shelf.sh3 .sh3-bar"); if (!b) { return "no bar"; } var r = b.getBoundingClientRect();' +
          ' return { on: b.classList.contains("is-on"), top: Math.round(r.top), title: (b.querySelector(".sh3-bar-t") || {}).textContent, selects: b.querySelectorAll("select").length, search: b.querySelectorAll(".sh3-findbtn").length, switch: b.querySelectorAll(".sh3-seg").length };');
        check('P8 ' + tag + ': scrolled past the head, the compact bar at the top holds "Shelf", the menu and the search button, no switch', p8, { on: true, top: 0, title: 'Shelf', selects: 1, search: 1, switch: 0 });
        await ev(P, 'window.scrollTo(0, 0); return 1;'); await P.wait(400);
      } else {
        const k1 = await ev(P, 'var n = document.querySelector(".app-nav"), cs = getComputedStyle(n), r = n.getBoundingClientRect(), l = n.querySelectorAll(".app-nav-list a"), t = [], i; for (i = 0; i < l.length; i++) { t.push((l[i].getAttribute("href") || "") + " " + l[i].textContent.replace(/\\s+/g, " ").trim()); }' +
          ' return { display: cs.display, position: cs.position, top: Math.round(r.top), h: Math.round(r.height), w: Math.round(r.width), links: t };');
        check('K1 ' + tag + ': on #books the app bar as on b7da06b (links, height, position)', k1, base('K1 ' + tag, k1));
      }
    }
  }
  await size(P, 390); await mood(P, 'night'); await fresh(P);

  // FIX ROUND B: one round of its checks at a width and a mood (tag, phone); run in each behaviour run below and at 1360 Day
  const fbRound = async (tag, phone) => {
    // ---- FIX ROUND B (v3.352; docs/checkpoints/fix-b-find-a-book.md): #13 the Find row only when a tap would search;
    // #14 the row reads the words a tap sends; #15 a redraw keeps the field's focus and caret; #44 Find a book's sheet
    // holds Tab, Escape closes it, the focus goes back to what opened it. #15 and #44 with reduced motion on and off.
    await ev(P, 'if (!window.__fb) { window.__fb = {' +
      ' key: function (key, code, shift) { var t = document.activeElement || document.body, k = new KeyboardEvent("keydown", { key: key, keyCode: code, shiftKey: !!shift, bubbles: true, cancelable: true }); t.dispatchEvent(k); return k.defaultPrevented; },' +
      ' tabs: function (root) { var l = root ? root.querySelectorAll("button, input, select, textarea, a[href], [tabindex]") : [], o = [], i, e, cs; for (i = 0; i < l.length; i++) { e = l[i]; if (e.disabled || e.getAttribute("tabindex") === "-1" || !e.getClientRects().length) { continue; } cs = getComputedStyle(e); if (cs.visibility !== "visible" || cs.display === "none") { continue; } o.push(e); } return o; },' +
      ' who: function () { var a = document.activeElement; return a ? (a.id || (typeof a.className === "string" && a.className) || a.tagName) : null; } }; } return 1;');
    await clearShelf(P); await fresh(P);
    await typeShelf(P, 'zq');
    check('FB13 ' + tag + ': two letters matching no book: no Find row (a tap could only say "Type 3 letters or more.")', await ev(P, 'var r = document.getElementById("shelf-find-all"); return !!(r && !r.hidden);'), false);
    await typeShelf(P, 'zqx');
    check('FB13 ' + tag + ': three letters matching no book: the Find row', await ev(P, 'var r = document.getElementById("shelf-find-all"); return (r && !r.hidden) ? r.textContent : "no row";'), 'Find zqx in all books');
    check('FB14 ' + tag + ': one more letter and the row tapped at once (inside the 200 ms): it read the words it sent', await ev(P, 'var t = document.getElementById("shelf-search-input"), r = document.getElementById("shelf-find-all");' +
      ' t.value = "zqxy"; t.dispatchEvent(new Event("input")); var label = r.textContent; r.click(); var q = document.getElementById("fb-q"); return { label: label, sent: q ? q.value : null };'),
      { label: 'Find zqxy in all books', sent: 'zqxy' });
    await P.wait(500); await ev(P, 'r2Close(false); return 1;'); await P.wait(300);
    for (const rm of ['on', 'off']) {
      await P.ev(motion(rm));
      await clearShelf(P); await fresh(P);
      await typeShelf(P, 'love');
      check('FB15 ' + tag + ', reduced motion ' + rm + ': the Shelf redrawn while the cursor is in its field at 2: the focus and the caret stay', await ev(P, 'var t = document.getElementById("shelf-search-input"); t.focus(); t.setSelectionRange(2, 2); renderShelf();' +
        ' var n = document.getElementById("shelf-search-input"); return { focus: document.activeElement === n, caret: [n.selectionStart, n.selectionEnd], value: n.value };'), { focus: true, caret: [2, 2], value: 'love' });
      await clearShelf(P); await fresh(P);
      await click(P, '.shelf.sh3 .sh3-add', 800);
      const t44 = await ev(P, 'var f = document.getElementById("fb"), l = __fb.tabs(f), first = l[0], last = l[l.length - 1]; if (!f || l.length < 2) { return "no sheet"; }' +
        ' last.focus(); var p1 = __fb.key("Tab", 9, false), a1 = document.activeElement === first; first.focus(); var p2 = __fb.key("Tab", 9, true), a2 = document.activeElement === last; return { sheet: r2SheetOn(r2Shelf), tabFromLast: [p1, a1], shiftTabFromFirst: [p2, a2] };');
      check('FB44 ' + tag + ', reduced motion ' + rm + (phone ? ': a sheet: Tab from its last control goes to its first, Shift+Tab from its first to its last' : ': inline from 760 (not a sheet): Tab is the page\'s own'),
        t44, phone ? { sheet: true, tabFromLast: [true, true], shiftTabFromFirst: [true, true] } : { sheet: false, tabFromLast: [false, false], shiftTabFromFirst: [false, false] });
      const e44 = await ev(P, 'var d = document.getElementById("fb-done"); d.focus(); var p = __fb.key("Escape", 27, false); return { prevented: p };');
      await P.wait(600);
      check('FB44 ' + tag + ', reduced motion ' + rm + (phone ? ': Escape with the focus on Done closes the sheet, the focus on the plus' : ': Escape on Done leaves the inline panel open'),
        Object.assign(e44, await ev(P, 'return ' + (phone ? '{ open: !!document.getElementById("fb"), focus: __fb.who(), entries: kitCards.length }' : '{ open: !!document.getElementById("fb"), focus: __fb.who() }') + ';')),
        phone ? { prevented: true, open: false, focus: 'sh3-add', entries: 0 } : { prevented: false, open: true, focus: 'fb-done' });
      if (!phone) { await ev(P, 'r2Close(false); return 1;'); await P.wait(300); }
      if (phone) {
        await clearShelf(P); await fresh(P);
        await typeShelf(P, 'zqxw');
        await ev(P, 'var r = document.getElementById("shelf-find-all"); r.focus(); r.click(); return 1;'); await P.wait(800);
        await ev(P, 'document.getElementById("fb-done").focus(); __fb.key("Escape", 27, false); return 1;'); await P.wait(600);
        check('FB44 ' + tag + ', reduced motion ' + rm + ': opened from the Find row, closed by Escape: the focus back on the Find row', await ev(P, 'return { open: !!document.getElementById("fb"), focus: __fb.who() };'), { open: false, focus: 'shelf-find-all' });
        // the Find row hides once the words match a book on the shelf: Done then gives the focus to the plus
        await ev(P, 'var r = document.getElementById("shelf-find-all"); r.click(); return 1;'); await P.wait(800);
        await ev(P, '__b2Book("fb44-zqxw", "Zqxw Quarterly", "Fix Round", "will-read", "Fiction"); renderShelf(); return 1;'); await P.wait(600);
        await ev(P, 'document.getElementById("fb-done").click(); return 1;'); await P.wait(700);
        check('FB44 ' + tag + ', reduced motion ' + rm + ': opened from the Find row, the row hidden by then: Done gives the focus to the plus', await ev(P, 'var r = document.getElementById("shelf-find-all"); return { row: !!(r && !r.hidden), focus: __fb.who() };'), { row: false, focus: 'sh3-add' });
        await ev(P, 'deleteBook(getCurrentUser().uid, "fb44-zqxw"); return 1;'); await P.wait(300);
      }
    }
    await P.ev(motion('machine'));
    await clearShelf(P); await fresh(P);
  };
  // ======================================================================== behaviour: 390 and 1360 in Night, 390 in Day
  const RUNS = [[390, 'night'], [1360, 'night'], [390, 'day']];
  for (const [w, m] of RUNS) {
    const tag = w + ' ' + m, phone = w < 760;
    await stage('B-' + w + '-' + m, 'the head\'s behaviour, ' + tag);
    await size(P, w); await mood(P, m); await fresh(P);

    // ---- P4: the two buttons
    const p4 = await ev(P, 'var l = document.querySelectorAll(".shelf.sh3 .sh3-trow button"), v = [], i; for (i = 0; i < l.length; i++) { if (__b2.vis(l[i])) { v.push(l[i]); } }' +
      ' return v.map(function (b) { return { cls: b.className, name: b.getAttribute("aria-label"), words: b.textContent.replace(/\\s+/g, "") }; });');
    check('P4 ' + tag + ': the first is three dots "Select and manage books"; the second is the plus: class sh3-add, "Add a book", no words', p4,
      [{ cls: 'shelf-manage-btn sh3-more', name: 'Select and manage books', words: '' }, { cls: 'sh3-add', name: 'Add a book', words: '' }]);
    await click(P, '.shelf.sh3 .shelf-manage-btn', 600);
    const mg = await ev(P, 'var w = document.querySelector(".shelf.sh3 .shelf-manage"), s = w.querySelector(".shelf-manage-sheet"), l = w.querySelectorAll(".shelf-manage-body button"), t = [], i; for (i = 0; i < l.length; i++) { t.push(l[i].textContent); }' +
      ' return { open: w.classList.contains("is-open"), position: getComputedStyle(s).position, shown: __b2.vis(s), rows: t, title: (s.querySelector(".shelf-manage-title") || {}).textContent };');
    check('P4 ' + tag + ': the three dots open Manage: the same sheet or popover, the same rows in the same order as on b7da06b', mg, base('P4 manage ' + tag, mg));
    await click(P, '.shelf.sh3 .shelf-manage-close', 500);
    await click(P, '.shelf.sh3 .sh3-add', 800);
    check('P4 ' + tag + ': the plus opens Find a book', await ev(P, 'return !!document.querySelector("#shelf-editor-host > #fb");'), true);
    await ev(P, 'r2Close(true); return 1;'); await P.wait(400);

    // ---- P5: the field
    await fresh(P);
    const p5a = await ev(P, 'var top = document.querySelector(".shelf.sh3 .sh3-top"), t = document.getElementById("shelf-search-input");' +
      ' return { inHead: !!(t && top.contains(t)), open: !!(t && __b2.vis(t.parentNode) && __b2.vis(t)), button: top.querySelectorAll(".sh3-findbtn").length };');
    check('P5 ' + tag + ': the search field is in the head and open with no tap; no search button in the head', p5a, { inHead: true, open: true, button: 0 });
    await typeShelf(P, 'zzqx');
    const none = await ev(P, 'return __b2.shown().length;');
    await click(P, '.shelf.sh3 .sh3-findx', 500);
    const p5b = await ev(P, 'var t = document.getElementById("shelf-search-input"); return { before: ' + none + ', after: __b2.shown().length, value: t.value, focus: document.activeElement === t, x: (document.querySelector(".shelf.sh3 .sh3-findx") || {}).hidden };');
    check('P5 ' + tag + ': no match, then the clear button: every book back, the field empty, the focus in the field, the button gone', p5b, { before: 0, after: 12, value: '', focus: true, x: true });
    await typeShelf(P, 'zzqx');
    await ev(P, 'var t = document.getElementById("shelf-search-input"); t.focus(); t.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); return 1;');
    await P.wait(500);
    check('P5 ' + tag + ': again by Escape: every book back, the focus in the field', await ev(P, 'var t = document.getElementById("shelf-search-input"); return { after: __b2.shown().length, value: t.value, focus: document.activeElement === t };'), { after: 12, value: '', focus: true });

    // ---- P6: the Find row
    await fresh(P);
    await typeShelf(P, 'zzqx');
    const p6a = await ev(P, 'var r = document.getElementById("shelf-find-all"); if (!r || r.hidden) { return "no row"; } var b = r.getBoundingClientRect(), f = document.querySelector(".shelf.sh3 .sh3-find").getBoundingClientRect();' +
      ' return { tag: r.tagName, words: r.textContent, h: b.height >= 44, under: b.top >= f.bottom - 1, line: document.getElementById("shelf-search-empty").classList.contains("is-shown") };');
    check('P6 ' + tag + ': words matching no book: one row under the field, "Find zzqx in all books", a button 44 px or taller', p6a, { tag: 'BUTTON', words: 'Find zzqx in all books', h: true, under: true, line: false });
    const n0 = await ev(P, 'return __b2Calls.ol.length;');
    await click(P, '#shelf-find-all', 900);
    check('P6 ' + tag + ': one tap opens Find a book with the words in its field and asked for', await ev(P, 'var q = document.getElementById("fb-q"); return { open: !!document.querySelector("#shelf-editor-host > #fb"), words: q ? q.value : null, asked: __b2Calls.ol.slice(' + n0 + ').indexOf("zzqx") !== -1 };'),
      { open: true, words: 'zzqx', asked: true });
    await ev(P, 'r2Close(true); return 1;'); await P.wait(300);
    await clearShelf(P); await fresh(P);
    await chip(P, 'Have read');
    await typeShelf(P, 'karen');
    check('P6 ' + tag + ': words matching only a book the chip hides: no Find row, today\'s line', await ev(P, 'var r = document.getElementById("shelf-find-all"), e = document.getElementById("shelf-search-empty"); return { row: !!(r && !r.hidden), line: e.classList.contains("is-shown"), text: e.textContent };'),
      { row: false, line: true, text: 'No books match. Try another title or author, or choose All.' });
    await clearShelf(P); await fresh(P);
    check('P6 ' + tag + ': an empty field shows no Find row', await ev(P, 'var r = document.getElementById("shelf-find-all"); return { exists: !!r, row: !!(r && !r.hidden) };'), { exists: true, row: false });

    await fbRound(tag, phone);   // FIX ROUND B

    // ---- K9: the search finds the same books as on b7da06b
    const k9 = {};
    for (const [label, words, chipName] of [['a title word', 'love', null], ['an author word', 'hooks', null], ['in capitals', 'HOOKS', null], ['with Have read', 'hooks', 'Have read']]) {
      await fresh(P);
      if (chipName) { await chip(P, chipName); }
      await typeShelf(P, words);
      k9[label] = await ev(P, 'return __b2.shown();');
      await clearShelf(P);
    }
    check('K9 ' + tag + ': the shelf search shows the same books as on b7da06b (a title word, an author word, capitals, a chip on)', k9, base('K9', k9));

    // ---- K5: the chips
    await fresh(P);
    const k5 = { chips: await ev(P, 'var l = document.querySelectorAll(".shelf.sh3 .sh3-chip"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].textContent + (l[i].getAttribute("aria-pressed") === "true" ? " *" : "")); } return o;') };
    for (const c of ['Reading', 'Will read', 'Have read', 'All']) { await chip(P, c); k5[c] = await ev(P, 'return __b2.shown();'); }
    check('K5 ' + tag + ': the four chips, their counts and what each hides, as on b7da06b', k5, base('K5', k5));

    // ---- K4: the flower
    await fresh(P);
    const flower = 'var y = document.getElementById("yumi-bloom"); if (!y) { return null; } var cs = getComputedStyle(y); return { right: cs.right, bottom: cs.bottom, vis: cs.visibility, display: cs.display };';
    const k4 = { rest: await ev(P, flower) };
    await click(P, '.shelf.sh3 .shelf-manage-btn', 600); k4.manage = (await ev(P, flower) || {}).vis; await click(P, '.shelf.sh3 .shelf-manage-close', 400);
    await click(P, '.shelf.sh3 .sh3-add', 800); k4.find = (await ev(P, flower) || {}).vis; await ev(P, 'r2Close(true); return 1;'); await P.wait(300);
    await ev(P, 'shelfSelecting = true; shelfPicked = {}; renderShelf(); return 1;'); await P.wait(400);
    await click(P, '#shelf-case .sh3-cv', 500); k4.picked = (await ev(P, flower) || {}).vis;
    await ev(P, 'shelfSelecting = false; shelfPicked = {}; renderShelf(); return 1;'); await P.wait(400);
    k4.after = (await ev(P, flower) || {}).vis;
    check('K4 ' + tag + ': the flower in the same corner; hidden while Manage, a picked book or Find a book is open, as on b7da06b', k4, base('K4 ' + tag, k4));

    // ---- K3: the animations Find a book and Manage start
    await fresh(P); await P.wait(600);
    await ev(P, 'window.__b2Anim = 0; return 1;');
    await click(P, '.shelf.sh3 .sh3-add', 800); await ev(P, 'var d = document.getElementById("fb-done"); if (d) { d.click(); } return 1;'); await P.wait(800);
    const aFind = await ev(P, 'return window.__b2Anim;');
    await ev(P, 'window.__b2Anim = 0; return 1;');
    await click(P, '.shelf.sh3 .shelf-manage-btn', 600); await click(P, '.shelf.sh3 .shelf-manage-close', 800);
    const aMan = await ev(P, 'return window.__b2Anim;');
    check('K3 ' + tag + ': opening and closing Find a book, and Manage, start the same animations as on b7da06b', { find: aFind, manage: aMan }, base('K3 ' + tag, { find: aFind, manage: aMan }));

    if (phone) {
      // ---- P8: the compact bar's behaviour
      await fresh(P);
      const p8a = await ev(P, 'var b = document.querySelector(".shelf.sh3 .sh3-bar"), l = b.querySelectorAll("button, select"), took = [], i; for (i = 0; i < l.length; i++) { l[i].focus(); if (document.activeElement === l[i]) { took.push(l[i].tagName); } }' +
        ' return { hidden: getComputedStyle(b).visibility, aria: b.getAttribute("aria-hidden"), took: took };');
      check('P8 ' + tag + ': before the head has scrolled away the bar is not painted and takes no focus', p8a, { hidden: 'hidden', aria: 'true', took: [] });
      await ev(P, 'window.scrollTo(0, 1400); return 1;'); await P.wait(700);
      const p8b = await ev(P, 'var s = document.querySelector(".shelf.sh3 .sh3-bar select"); if (!s) { return "no select in the bar"; } var to = getShelfGrouping() === "lenses" ? "categories" : "lenses"; s.value = to; s.dispatchEvent(new Event("change", { bubbles: true }));' +
        ' return { top: window.pageYOffset, grouping: getShelfGrouping() === to };');
      check('P8 ' + tag + ': a change of grouping in the bar goes back to the top', p8b, { top: 0, grouping: true });
      await ev(P, 'setShelfGrouping("categories"); renderShelf(); return 1;'); await P.wait(300);
      await ev(P, 'window.scrollTo(0, 1400); return 1;'); await P.wait(700);
      await click(P, '.shelf.sh3 .sh3-bar .sh3-findbtn', 600);
      check('P8 ' + tag + ': the bar\'s search button goes back to the top with the focus in the field', await ev(P, 'return { top: window.pageYOffset, focus: document.activeElement === document.getElementById("shelf-search-input") };'), { top: 0, focus: true });

      // ---- P9: Find a book as a sheet
      await fresh(P);
      if (HIDE_OFF) { await ev(P, 'var s = document.createElement("style"); s.id = "__b2hideoff"; s.textContent = "body:has(.shelf.sh3 .fb.is-sheet) .shelf.sh3 :is(.sh3-top,.sh3-bar){visibility:visible!important}"; document.head.appendChild(s); return 1;'); }
      await click(P, '.shelf.sh3 .sh3-add', 900);
      const p9 = await ev(P, 'var f = document.getElementById("fb"), tp = f.getBoundingClientRect().top, top = document.querySelector(".shelf.sh3 .sh3-top"), l = [top].concat([].slice.call(top.querySelectorAll("*"))), seen = [], i, r;' +
        ' for (i = 0; i < l.length; i++) { r = l[i].getBoundingClientRect(); if (getComputedStyle(l[i]).visibility === "visible" && r.width > 0 && r.height > 0 && r.top < tp && r.bottom > 0) { seen.push(l[i].tagName.toLowerCase() + (typeof l[i].className === "string" && l[i].className ? "." + l[i].className.split(" ")[0] : "")); } }' +
        // the lock is the page's own overflow (a reader cannot scroll it; a script's scrollTo still could, so it is not the test)
        ' return { headAbove: seen.slice(0, 6), tabbar: getComputedStyle(document.getElementById("tabbar")).visibility, top: Math.round(tp) === Math.round(Math.max(54, __b2.inset() + 8)), locked: getComputedStyle(document.documentElement).overflowY === "hidden" && getComputedStyle(document.body).overflowY === "hidden" };');
      check('P9 ' + tag + ': Find a book open: nothing of the head seen above the sheet' + (HIDE_OFF ? ' (B2\'s hide rule OFF)' : ''), p9.headAbove, []);
      check('P9 ' + tag + ': the tab bar hidden, the sheet\'s top max(54px, inset + 8), the page behind does not scroll', { tabbar: p9.tabbar, top: p9.top, locked: p9.locked }, { tabbar: 'hidden', top: true, locked: true });
      await ev(P, 'document.getElementById("fb-done").click(); return 1;'); await P.wait(500);
      check('P9 ' + tag + ': Done closes it and the focus is on the plus (class sh3-add, "Add a book", no words)', await ev(P, 'var a = document.activeElement; return { open: !!document.getElementById("fb"), cls: a && a.className, name: a && a.getAttribute("aria-label"), words: a ? a.textContent.replace(/\\s+/g, "") : null };'),
        { open: false, cls: 'sh3-add', name: 'Add a book', words: '' });
      if (HIDE_OFF) { await ev(P, 'var s = document.getElementById("__b2hideoff"); if (s) { s.remove(); } return 1;'); }

      // ---- P9, again with reduced motion forced ON, then forced OFF (B2 focus fix, v3.349; Checks run #12 failed here:
      // GitHub's machine has it on). TOOLING (1 Dec): the shared switch (tools/rig/motion.js) forces off as well as on,
      // so both passes run on every machine, whatever its own setting.
      for (const rmm of ['on', 'off']) {
        await fresh(P);
        const rm9 = await P.ev(motion(rmm));
        await click(P, '.shelf.sh3 .sh3-add', 900);
        const p9r = await ev(P, 'var f = document.getElementById("fb"), tp = f.getBoundingClientRect().top, top = document.querySelector(".shelf.sh3 .sh3-top"), l = [top].concat([].slice.call(top.querySelectorAll("*"))), seen = [], i, r;' +
          ' for (i = 0; i < l.length; i++) { r = l[i].getBoundingClientRect(); if (getComputedStyle(l[i]).visibility === "visible" && r.width > 0 && r.height > 0 && r.top < tp && r.bottom > 0) { seen.push(l[i].tagName.toLowerCase() + (typeof l[i].className === "string" && l[i].className ? "." + l[i].className.split(" ")[0] : "")); } }' +
          ' return seen.slice(0, 6);');
        check('P9 ' + tag + ' with reduced motion ' + rmm + ': Find a book open: nothing of the head seen above the sheet', { reduced: motionTook(rm9), headAbove: p9r }, { reduced: motionWant(rmm, rm9), headAbove: [] });
        await ev(P, 'document.getElementById("fb-done").click(); return 1;'); await P.wait(500);
        check('P9 ' + tag + ' with reduced motion ' + rmm + ': Done closes it and the focus is on the plus (class sh3-add, "Add a book", no words)', await ev(P, 'var a = document.activeElement; return { open: !!document.getElementById("fb"), cls: a && a.className, name: a && a.getAttribute("aria-label"), words: a ? a.textContent.replace(/\\s+/g, "") : null };'),
          { open: false, cls: 'sh3-add', name: 'Add a book', words: '' });
      }
      const rm9back = await P.ev(motion('machine'));
      check('P9 ' + tag + ' reduced motion back to the machine' + String.fromCharCode(39) + 's own: every rule back, the real matchMedia', motionTook(rm9back), motionWant('machine', rm9back));
    } else {
      // ---- K10: at 1360 the head stays with Find a book open
      await fresh(P);
      await click(P, '.shelf.sh3 .sh3-add', 900);
      check('K10 ' + tag + ': with Find a book open, the head is still shown (title, field, chips)', await ev(P, 'var t = document.querySelector(".shelf.sh3 .sh3-top"), h = t.querySelector("h1"); return { head: getComputedStyle(t).visibility, title: __b2.vis(h), chips: __b2.vis(t.querySelector(".sh3-chips")), sheet: getComputedStyle(document.getElementById("fb")).position };'),
        { head: 'visible', title: true, chips: true, sheet: 'static' });
      await ev(P, 'r2Close(true); return 1;'); await P.wait(300);
    }
  }

  // ======================================================================== K2: other rooms under 760
  for (const m of ['night', 'day']) {
    for (const w of [320, 360, 390, 430]) {
      const tag = w + ' ' + m;
      await stage('K2-' + w + '-' + m, 'the other rooms\' top, ' + tag);
      await size(P, w); await mood(P, m);
      const k2 = {};
      for (const h of ['#home', '#notebook', '#search', '#profile']) {
        await go(P, h); await P.wait(300);
        k2[h] = await ev(P, 'return { nav: __b2.box(document.querySelector(".app-nav")), pill: __b2.box(document.querySelector(".app-nav-searchpill")) };');
      }
      check('K2 ' + tag + ': on Home, Notebook, Search and You the app bar and the Search pill as on b7da06b', k2, base('K2 ' + tag, k2));
    }
  }
  await size(P, 390); await mood(P, 'night');
  await go(P, '#home');
  await click(P, '.app-nav-searchpill', 700);
  check('K2 390 night: Home\'s Search pill still opens Search', await ev(P, 'return location.hash;'), '#search');

  // ======================================================================== K7: the reach list
  await stage('K7', 'the reach list: each control reachable from the Shelf\'s head before is there after and does its job');
  await size(P, 390); await mood(P, 'night'); await fresh(P);
  await click(P, '.tabbar-tab[data-tab="home"]', 700);
  check('K7 row 1 (390) Home: the Home tab goes to Home (the wordmark\'s job)', await ev(P, 'return location.hash;'), '#home');
  await click(P, '.app-nav-searchpill', 700);
  check('K7 row 2 (390) app-wide Search: Home, then its Search pill', await ev(P, 'return location.hash;'), '#search');
  for (const w of [390, 1360]) {
    await size(P, w); await fresh(P);
    const rowsDone = {};
    await click(P, '.shelf.sh3 .shelf-manage-btn', 600);
    await ev(P, 'var l = document.querySelectorAll(".shelf.sh3 .shelf-manage-body button"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent === "Select") { l[i].click(); } } return 1;'); await P.wait(500);
    rowsDone.Select = await ev(P, 'return !!document.querySelector(".shelf.sh3.is-selecting");');
    await ev(P, 'shelfSelecting = false; shelfPicked = {}; renderShelf(); return 1;'); await P.wait(300);
    for (const [row, want] of [['Scan shelf', '#scan/shelf'], ['Scan barcode', '#scan']]) {
      await fresh(P); await click(P, '.shelf.sh3 .shelf-manage-btn', 600);
      await ev(P, 'var l = document.querySelectorAll(".shelf.sh3 .shelf-manage-body button"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent === ' + J(row) + ') { l[i].click(); } } return 1;'); await P.wait(500);
      rowsDone[row] = (await ev(P, 'return location.hash;')) === want;
    }
    for (const [row, key] of [['Bulk add', 'bulk'], ['Resolve covers', 'cover'], ['Tidy library', 'tidy']]) {
      await fresh(P); await click(P, '.shelf.sh3 .shelf-manage-btn', 600);
      const before = await ev(P, 'return __b2Calls.' + key + ';');
      await ev(P, 'var l = document.querySelectorAll(".shelf.sh3 .shelf-manage-body button"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent === ' + J(row) + ') { l[i].click(); } } return 1;'); await P.wait(400);
      rowsDone[row] = (await ev(P, 'return __b2Calls.' + key + ';')) === before + 1;
      await ev(P, 'closeShelfManageSheet(false); return 1;');
    }
    await fresh(P); await click(P, '.shelf.sh3 .shelf-manage-btn', 600); await click(P, '.shelf.sh3 .shelf-manage-close', 500);
    rowsDone.close = await ev(P, 'return !document.querySelector(".shelf.sh3 .shelf-manage").classList.contains("is-open");');
    check('K7 rows 3-4 (' + w + ') Manage: Select, Scan shelf, Scan barcode, Bulk add, Resolve covers, Tidy library each do their job; the close closes', rowsDone,
      { Select: true, 'Scan shelf': true, 'Scan barcode': true, 'Bulk add': true, 'Resolve covers': true, 'Tidy library': true, close: true });
    await fresh(P); await click(P, '.shelf.sh3 .sh3-add', 800);
    check('K7 row 5 (' + w + ') Add a book: opens Find a book', await ev(P, 'return !!document.getElementById("fb");'), true);
    await ev(P, 'r2Close(true); return 1;'); await P.wait(300);
    await fresh(P);
    const g = await ev(P, 'var to = getShelfGrouping() === "lenses" ? "categories" : "lenses", s = document.querySelector(".shelf.sh3 .sh3-top select"), b = document.querySelector(".shelf.sh3 .sh3-top .sh3-seg button[data-mode=\\"" + to + "\\"]");' +
      ' if (s) { s.value = to; s.dispatchEvent(new Event("change", { bubbles: true })); } else if (b) { b.click(); } return getShelfGrouping() === to;');
    check('K7 row 6 (' + w + ') the grouping: changed from the head', g, true);
    await ev(P, 'setShelfGrouping("categories"); renderShelf(); return 1;'); await P.wait(300);
    await typeShelf(P, 'freire');
    check('K7 row 7 (' + w + ') searching the shelf: typing filters', await ev(P, 'return __b2.shown();'), ['b_poh', 'b_poto']);
    await ev(P, 'var x = document.querySelector(".shelf.sh3 .sh3-findx"); if (x) { x.click(); } return 1;'); await P.wait(500);
    check('K7 row 8 (' + w + ') clearing the search: every book back', await ev(P, 'return __b2.shown().length;'), 12);
    await chip(P, 'Will read');
    check('K7 row 9 (' + w + ') a chip: Will read shows its three', await ev(P, 'return __b2.shown();'), ['b_bb', 'b_dp', 'b_poh']);
    await chip(P, 'All');
    check('K7 row 10 (' + w + ') the count line reads as today', await ev(P, 'return document.querySelector(".shelf.sh3 .sh3-count").textContent;'), '12 books');
    if (w >= 760) {
      const links = await ev(P, 'var l = document.querySelectorAll(".app-nav .app-nav-list a"), o = [], i; for (i = 0; i < l.length; i++) { if (__b2.vis(l[i])) { o.push(l[i].getAttribute("href")); } } return o;');
      check('K7 row 12 (1360) the app bar\'s links, each shown', links, ['#home', '#books', '#arcs', '#notebook', '#scan', '#', '#about', '#profile']);
    } else {
      const tabs = await ev(P, 'var l = document.querySelectorAll("#tabbar .tabbar-tab"), o = [], i; for (i = 0; i < l.length; i++) { if (__b2.vis(l[i])) { o.push(l[i].getAttribute("data-tab")); } } return o;');
      check('K7 row 13 (390) the tab bar: five tabs shown', tabs, ['home', 'shelf', 'notebook', 'capture', 'you']);
      await ev(P, 'window.scrollTo(0, 1400); return 1;'); await P.wait(700);
      check('K7 row 11 (390) the compact bar: the grouping and the search button there once the head has gone', await ev(P, 'var b = document.querySelector(".shelf.sh3 .sh3-bar"); return { on: b.classList.contains("is-on"), group: !!b.querySelector("select, .sh3-seg"), search: !!b.querySelector(".sh3-findbtn") };'), { on: true, group: true, search: true });
      await ev(P, 'window.scrollTo(0, 0); return 1;'); await P.wait(300);
    }
    check('K7 row 14 (' + w + ') Yumi\'s flower is on the Shelf', await ev(P, 'return !!document.getElementById("yumi-bloom");'), true);
  }

  // FIX ROUND B: its checks at the computer width in Day too (the behaviour runs above have 1360 in Night only)
  await stage('FB-1360-day', 'FIX ROUND B checks, 1360 day');
  await size(P, 1360); await mood(P, 'day'); await fresh(P);
  await fbRound('1360 day', false);

  // ======================================================================== K6: page errors
  await stage('K6', 'no page errors');
  check('K6 page errors on the device', P.errors, []);
});
