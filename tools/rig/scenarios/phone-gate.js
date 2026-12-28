// Praxis rig -- suite phone-gate: THE PHONE GATE (PG, 16 Dec 2026; docs/gate-design-note.md sections A, B, C, E, G and
// H build 2; docs/checkpoints/pg-phone-gate.md). On every push it opens the app at phone widths, on the standard test
// library (tools/rig/fixtures/library/library.js) and its empty account, and fails when something NEW appears that
// Preston would otherwise find only on his phone walk. Today's faults are on the old-fault list,
// tools/rig/phone-gate/known.json, and do not block.
//
// THE SEVEN CHECKS (section A; the page side is tools/rig/phone-gate/page.js)
//   field     a visible field (input, textarea, select, contenteditable) whose computed font-size is under 16 px
//   layer     a rendered element whose computed position is fixed or sticky, by tag and class, per room and state
//   target    a visible, on-screen a[href], button, field, summary or [role=button/link/tab/switch] with a side
//             under 44 px; a link in running text excused
//   sideways  scrollWidth > clientWidth + 1; names the widest element no scroller clips
//   flower    Yumi's flower hidden a moment, elementFromPoint at its centre and four corners: a control there counts
//             only where the reader cannot scroll it out from under (the page's end, a sheet, a bar; choice 5)
//   error     the bridge's uncaught errors and rejections, and every console.error (the page's catch)
//   back      scroll, tap a row by a hit-tested tap (L19), Back: scrollY within 50 px of where it was left
// WHAT IT VISITS (section C)
//   Rooms: Home, Shelf, a category, a book (a short title and the 120-character title), Search, Notebook, a note,
//   Lenses, a lens, You, What Yumi sees, About, #deepread. Not #scan, #deleted or the rooms out of the beta.
//   States: the full library; the empty account before its first run; Yumi's panel; Capture in each way (read from
//   the sheet's own ways); Find a book; Manage; the Details card and the Remove pop-up; the lens sheet;
//   the sky room with a lens card at half and at full height (Y3).
//   Widths: 390 x 844 and 320 x 568 for every check; sideways also at 360, 430, 760, 900, 1024 and 1360.
//   Moods: every mood the app offers, read from the Mood row on You (data-act="mood-...") at each run, each switch
//   proved by the page's own attribute (html[data-mood]); none is named here.
//   Back: the Shelf, the Notebook, a category and a lens, at 390 and 320, in every mood.
// THE OLD-FAULT LIST (section B): one line per check, room, state and thing (tag and class, never pixels). A fault on
// it does not block; a fault not on it fails, one line each in section G's form:
//   FAIL phone-gate <check> <room> <width> <mood> <element> <measurement>
// A line on the list that no longer appears is printed by name (GONE); the build that fixed it removes the line. Any
// build may remove a line; ADDING a line needs Preston's ruling, named in its report.
// The settings it runs under, the same on every machine: reduced motion forced ON (tools/rig/motion.js, so every
// sheet is settled when it is measured, here and on GitHub's machine alike), the notch switch on (47 px top, 34 px
// bottom), no outside host (every lookup the rooms could make answers at once, empty; any request to another host is
// refused and fails the run; the guard covers fetch and XMLHttpRequest, put in after sign-in).
// A phone measurement without the notch switch in force fails (PG9).
// A check that measured nothing fails (PG9: fields and targets looked at, the flower shown, every Back row); a known
// line naming a room or state the gate never visits fails (PG0); the library's books and notes in the cloud are the
// same at the end as after the load, and so is every value its lenses held (the app fills a lens's empty fields by
// itself, its defaults and its look: those are counted, not failed) (PG9).
// KNOWN LIMITS (the red-team's notes of 16 Dec, carried as residuals in the checkpoint): a GONE line passes, so a fault
// that comes back before its line is removed passes too; a line's key leaves out width and mood, so a known thing in a
// known room and state that goes wrong at another width or mood, or a second element with the same first class, is not
// new; a console.error the app makes while it loads, before this suite puts its catch in, is not caught (an uncaught
// error at load still is, by the bridge); an image, script or socket request to another host is not guarded.
// Run alone: powershell -NoProfile -ExecutionPolicy Bypass -File tools/checks.ps1 -Only phone-gate
// The README's seven behaviours: none (the gate reads; its only writes are the library's own and the yes to Yumi).
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const T_START = Date.now();
  (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());   // PraxisLibrary
  const LIB = PraxisLibrary, U = LIB.uid, E = LIB.emptyUid;
  const KNOWN_URL = '/__rig/phone-gate/known.json';
  const LATCHES_OPEN = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true';
  const CHECKS = ['field', 'layer', 'target', 'sideways', 'flower', 'error', 'back'];
  const PHONE = [[390, 844], [320, 568]];
  const WIDE = [[360, 800], [430, 932], [760, 1024], [900, 1024], [1024, 768], [1360, 900]];
  print('== PG the phone gate, on ' + LABEL + ' ==');

  const ev = (d, js) => d.ev('(function(){ ' + js + ' })()');
  const PAGE = "(async function () { (0, eval)(await (await fetch('/__rig/phone-gate/page.js', { cache: 'no-store' })).text()); return __pg.catchErrors(); })()";
  // Nothing leaves the machine: the lookups a room can make answer at once with nothing (as b2 and b3 do), and any
  // other request to a host that is not this device's own is refused and counted.
  const STUBS = '(function(){' +
    'window.openLibrarySearch = function (q, cb) { setTimeout(function () { cb([], null); }, 10); };' +
    'window.openLibraryEditions = function (k, cb) { setTimeout(function () { cb([], null); }, 10); };' +
    'window.googleBooksSearch = function (q, cb) { setTimeout(function () { cb([], null); }, 10); };' +
    'window.resolveBook = function (q, cb) { setTimeout(function () { cb({ status: "none", lookupFailed: false, book: { title: "", author: "", isbn: "" }, alternates: [], query: q }); }, 10); };' +
    'window.fetchAndApplyCover = function (id, isbn, cb) { if (cb) { setTimeout(cb, 10); } };' +
    'window.fetchAndApplyCoverByTitle = function (id, t, a, cb) { if (cb) { cb(null, null); } };' +
    'window.startCoverBackfill = function () {};' +
    'window.__pgOut = []; var here = function (u) { try { var x = new URL(String(u), location.href); return x.protocol === "data:" || x.protocol === "blob:" || x.host === location.host; } catch (e) { return true; } };' +
    'var of = window.fetch; window.fetch = function (u, o) { var s = (u && u.url) ? u.url : u; if (!here(s)) { __pgOut.push(String(s).slice(0, 120)); return Promise.reject(new TypeError("rig: no outside host")); } return of.apply(this, arguments); };' +
    'var ox = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (!here(u)) { __pgOut.push(String(u).slice(0, 120)); arguments[1] = "/__rig/no-outside-host"; } return ox.apply(this, arguments); };' +
    'return "stubbed"; })()';
  const INTROS = 'var k = ["home", "shelf", "notebook", "yumi", "sees", "memory", "lenses", "profile", "about", "field", "search", "commons", "scan", "arcs", "book"], i; for (i = 0; i < k.length; i++) { localStorage.setItem("praxis_intro_" + k[i], "true"); }' +
    ' var s = document.getElementById("ij-skip"); if (s) { s.click(); } var p = document.querySelector(".intro-panel-wrap"); if (p && p.parentNode) { p.parentNode.removeChild(p); } return 1;';

  const SETTLES = { n: 0, capped: 0 };   // how many settle waits ran out at 2.5 s with the page still changing (printed)
  const settle = async (d) => { const ms = await d.ev('__pg.settle()'); SETTLES.n++; if (ms >= 2500) { SETTLES.capped++; } return ms; };
  const size = async (d, w, h) => { d.frame.style.width = w + 'px'; d.frame.style.height = h + 'px'; await d.wait(100); await settle(d); };
  // a route as a reader reaches it: the hash set (the router draws it); the same hash again is drawn again
  const go = async (d, h) => {
    await ev(d, 'if (location.hash === ' + J(h) + ') { renderRoute(); } else { location.hash = ' + J(h) + '; } return 1;');
    await settle(d);
    await ev(d, 'window.scrollTo(0, 0); return 1;');
    await settle(d);
  };
  const tapSel = (d, sel) => ev(d, 'return __pg.tap(document.querySelector(' + J(sel) + '));');
  // every open state closed the way the app closes it, then a check that none is left open
  const CLOSE_ALL = 'try { if (window.YumiUI && YumiUI.close) { YumiUI.close(); } } catch (e) {}' +
    ' try { var cs = document.getElementById("capSheet"); if (cs && cs.classList.contains("is-open")) { capClose(); } } catch (e) {}' +
    ' try { if (typeof r2Close === "function") { r2Close(false); } } catch (e) {}' +
    ' try { if (typeof closeShelfManageSheet === "function") { closeShelfManageSheet(false); } } catch (e) {}' +
    ' try { if (lxSheetOpen) { lxSheetOpen(true); } } catch (e) {}' +
    ' try { if (kitPopApi) { kitPopApi.close(true); } var i; for (i = kitCards.length - 1; i >= 0; i--) { if (kitCards[i]) { kitCards[i].close(true); } } } catch (e) {}' +
    ' return 1;';
  const OPEN_NOW = 'return { yumi: !!document.querySelector(".yumi-panel.yumi-panel-open"), capture: !!document.querySelector("#capSheet.is-open"),' +
    ' kit: (typeof kitCards !== "undefined" ? kitCards.length : 0) + (kitPopApi ? 1 : 0), lens: !!lxSheetOpen, manage: !!document.querySelector(".shelf-manage.is-open") };';
  const NONE_OPEN = { yumi: false, capture: false, kit: 0, lens: false, manage: false };
  // closed, and gone: on a phone a kit card leaves the page only after its own close time (js/views.js, KIT_GO_MS),
  // so the next state does not start until no card, ask, pop-up or Find a book sheet is left in the page
  const closeAll = async (d) => {
    await ev(d, CLOSE_ALL);
    await d.waitFor('!document.querySelector(".kit-card, .kit-ask, .kit-pop, .kit-layer, #fb, .yumi-panel.yumi-panel-open, #capSheet.is-open, .shelf-manage.is-open") && !lxSheetOpen', 8000);
    await settle(d);
  };

  // ------------------------------------------------------------------ the faults this run sees
  const SEEN = new Map();   // key -> { check, room, state, thing, width, mood, m }
  const keyOf = (c, room, state, thing) => c + '|' + room + '|' + state + '|' + thing;
  function fault(c, room, state, width, mood, thing, m) {
    const k = keyOf(c, room, state, thing);
    if (!SEEN.has(k)) { SEEN.set(k, { check: c, room: room, state: state, thing: thing, width: width, mood: mood, m: m }); }
  }
  const NOT_OPENED = [];   // a state the gate could not open proves nothing: it fails the run
  const LOOKED = { fields: 0, targets: 0, layers: 0, flower: 0 };   // what the phone visits measured, summed: none may be 0
  const NOTCH_MISS = [];   // a phone visit measured without the notch switch in force (none may be)

  // one visit: measure the page as it stands. phone: checks 1 to 6; wide: sideways and errors only
  async function measure(d, room, state, w, mood, phone) {
    await ev(d, 'return __pg.notch(true);');
    const p = await ev(d, 'return __pg.probe();');
    if (phone) {
      // the switch must be in force for every phone measurement; a visit without it fails the run (PG9)
      if (!(await ev(d, 'return __pg.notchHeld();'))) { NOTCH_MISS.push(room + ' / ' + state + ' ' + w + ' ' + mood + ' ' + J(await ev(d, 'return __pg.notchState();'))); }
      LOOKED.fields += p.looked.fields; LOOKED.targets += p.looked.targets; LOOKED.layers += p.layers.length;
      for (const f of p.fields) { fault('field', room, state, w, mood, f.thing, f.m); }
      for (const f of p.layers) { fault('layer', room, state, w, mood, f.thing, f.m); }
      for (const f of p.targets) { fault('target', room, state, w, mood, f.thing, f.m); }
      const fl = await ev(d, 'return __pg.flower();');
      if (fl.flower === 'shown') { LOOKED.flower++; }
      for (const f of fl.hits) { fault('flower', room, state, w, mood, f.thing, f.m); }
    }
    if (p.sideways) { fault('sideways', room, state, w, mood, p.sideways.thing, p.sideways.m); }
    await errorsSince(d, room, state, w, mood);
  }
  async function errorsSince(d, room, state, w, mood) {
    const pageErrs = d.errors.splice(0);
    const conErrs = await ev(d, 'return __pg.errs.splice(0);');
    for (const t of pageErrs.concat(conErrs)) {
      const msg = String(t).split('\n')[0].replace(/https?:\/\/localhost:\d+/g, '').replace(/:\d+:\d+/g, '').slice(0, 140);
      fault('error', room, state, w, mood, msg, (pageErrs.indexOf(t) !== -1 ? 'uncaught' : 'console.error'));
    }
  }

  // ======================================================================== setup
  await stage('PG0', 'the library loaded; the page switches in; nothing leaves the machine; the old-fault list read');
  const KNOWN = await (await fetch(KNOWN_URL, { cache: 'no-store' })).json();
  const KL = (KNOWN && KNOWN.faults) || [];
  const badLines = [], KSET = new Map();
  for (const f of KL) {
    if (!f || CHECKS.indexOf(f.check) === -1 || typeof f.room !== 'string' || typeof f.state !== 'string' || typeof f.thing !== 'string' || /\d+(\.\d+)? ?px/.test(f.thing)) { badLines.push(J(f)); continue; }
    const k = keyOf(f.check, f.room, f.state, f.thing);
    if (KSET.has(k)) { badLines.push('twice: ' + J(f)); continue; }
    KSET.set(k, f);
  }
  print('  known.json: ' + KL.length + ' lines (' + CHECKS.map((c) => c + ' ' + KL.filter((f) => f && f.check === c).length).join(', ') + ')');
  check('PG0 known.json: every line names a check, a room, a state and a thing (no pixels), none twice', badLines, []);

  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000);
  check('PG0 the page side is in (the console.error catch on)', await P.ev(PAGE), 'caught');
  check('PG0 the lookups answer here; other hosts refused', await P.ev(STUBS), 'stubbed');
  const RM = await P.ev(motion('on'));
  print('  (this machine: reduced motion ' + (RM.machine ? 'on' : 'off') + '; forced on for the gate, ' + RM.rules + ' rules)');
  check('PG0 reduced motion forced on (the same on every machine)', motionTook(RM), motionWant('on', RM));
  await ev(P, INTROS); await P.wait(400);
  const lib = await P.ev(LIB.LOAD);
  check('PG0 the library, by its hash', lib.hash, lib.want);
  check('PG0 the library holds what section D lists', lib.counts, lib.wantCounts);
  await ev(P, 'setProfile(getCurrentUser().uid, { yumiYes: "granted" }); return 1;');
  for (let i = 0; i < 300 && rig.cloud.books(U).length < 150; i++) { await sleep(100); }
  await P.wait(800);
  // the library as the cloud holds it now (its books, notes and lenses), to be found the same at the end: the gate reads
  const CLOUD_LIB = () => { const o = {}; ['userBooks', 'userNotebook', 'userThemes'].forEach((c) => { o[c] = JSON.parse(J(rig.cloud.docs[c + '/' + U] || null)); }); return o; };
  // where two copies differ: each path down to the first value that differs (at most 12). A lens field the earlier copy
  // held no value in (absent or null) is skipped (and counted) when keepNew says so: the app fills a lens's own fields by itself
  // (opening a lens adds its defaults: origin, an empty why, empty lists; the README's behaviour 3 gives a lens its look),
  // measured 16 Dec. A value the library wrote must not change; a lens added or removed is a difference too.
  const ADDED = [];
  const diffs = (a, b, path, out, keepNew) => {
    if (out.length >= 12) { return out; }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const ks = new Set(Object.keys(a).concat(Object.keys(b)));
      for (const k of ks) {
        if (keepNew && (a[k] === undefined || a[k] === null) && path.split('.').length >= 4) { if (J(a[k]) !== J(b[k])) { ADDED.push(path + '.' + k); } continue; }
        diffs(a[k], b[k], path + '.' + k, out, keepNew);
      }
    } else if (J(a) !== J(b)) { out.push(path + ': ' + String(J(a)).slice(0, 60) + ' -> ' + String(J(b)).slice(0, 60)); }
    return out;
  };
  const LIB_AT_LOAD = CLOUD_LIB();
  check('PG0 the cloud holds the library: 150 books, 30 notes, 6 lenses',
    [rig.cloud.books(U).length, Object.keys(rig.cloud.notes(U)).length, Object.keys(rig.cloud.lens_names(U)).length], [150, 30, 6]);
  const IDS = await ev(P, 'var u = getCurrentUser().uid, ids = state.userBooks[u].bookIds, i, b, short = null, long = null, k, e, note = null, lens = null, nl = -1;' +
    ' for (i = 0; i < ids.length; i++) { b = state.books[ids[i]]; if (!b) { continue; } if (b.title.length === 120) { long = ids[i]; } if (!short && b.title.length <= 12 && b.author) { short = ids[i]; } }' +
    ' var keys = Object.keys(state.notebookEntries).sort(); for (i = 0; i < keys.length; i++) { e = state.notebookEntries[keys[i]]; if (e && e.userId === u && e.register === "marginalia" && e.bookIds && e.bookIds.length && state.books[e.bookIds[0]]) { note = keys[i]; break; } }' +
    ' var tk = Object.keys(state.userThemes).sort(); for (i = 0; i < tk.length; i++) { k = state.userThemes[tk[i]]; if (k && k.userId === u && k.bookIds.length > nl) { nl = k.bookIds.length; lens = tk[i]; } }' +
    ' return { short: short, long: long, note: note, lens: lens, lensBooks: nl, yes: isYumiYesGranted(u) };');
  print('  the rooms\' own objects: ' + J(IDS));
  check('PG0 a short-titled book, the 120-character title, a note on a book, the 40-book lens; the yes given',
    [!!IDS.short, !!IDS.long, !!IDS.note, IDS.lensBooks, IDS.yes], [true, true, true, 40, true]);
  const CAT = LIB.WANT.categories.largestName;
  const ROOMS = [
    ['Home', '#home'], ['Shelf', '#books'], ['Category', '#category/' + encodeURIComponent(CAT)], ['Book', '#book/' + IDS.short],
    ['Book (long title)', '#book/' + IDS.long], ['Search', '#search'], ['Notebook', '#notebook'], ['Note', '#note/' + IDS.note],
    ['Lenses', '#lenses'], ['Lens', '#lens/' + IDS.lens], ['You', '#profile'], ['What Yumi sees', '#yumi-sees'], ['About', '#about'],
    ['#deepread', '#deepread']];
  // the notch switch: the tab bar and the flower move up by the bottom inset (34 px less the 10 px floor the bar keeps)
  await size(P, 390, 844); await go(P, '#home');
  const n0 = await ev(P, 'return __pg.notchRead();');
  const nOn = await ev(P, 'return __pg.notch(true);');
  // read at once, and again after two frames: one full run in seventeen (16 Dec, the error plant's) read the tab bar
  // unchanged at once although the 45 rules were rewritten; its later measurements were unaffected. A miss at once is
  // printed with the page's state; the check reads after the frames, and every phone visit checks the switch again
  const nNow = await ev(P, 'return __pg.notchRead();');
  if (nNow.tabbar - n0.tabbar !== 24) { print('  NOTCH read at once ' + J(nNow) + ', page ' + J(await ev(P, 'return __pg.notchState();'))); }
  await settle(P);
  const n1 = await ev(P, 'return __pg.notchRead();');
  print('  notch switch: ' + nOn.rules + ' rules and ' + nOn.inline + ' inline styles rewritten; tab bar ' + n0.tabbar + ' -> ' + n1.tabbar + ' px, flower gap ' + n0.flowerGap + ' -> ' + n1.flowerGap + ' px');
  check('PG0 the notch switch: the tab bar 24 px taller, the flower 24 px higher', [n1.tabbar - n0.tabbar, n1.flowerGap - n0.flowerGap], [24, 24]);

  // ------------------------------------------------------------------ the moods, read from the app
  await go(P, '#profile');
  const MOODS = await ev(P, 'var l = document.querySelectorAll(".pf-mood-row [data-act^=\\"mood-\\"]"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].getAttribute("data-act").slice(5)); } return o;');
  print('  moods the app offers (its Mood row): ' + MOODS.join(', '));
  check('PG0 the Mood row offers at least one mood', MOODS.length > 0, true);
  const ATTR = {};
  // a mood switched as a reader switches it (a hit-tested tap on its button in the Mood row), proved by the page's own
  // attribute: every mood answers a different html[data-mood], the one it names or none, and its button reads pressed.
  // On the empty account the first run covers the row: there the row's own button is clicked (its own handler, the one
  // a tap reaches), and the attribute must be the one the library's tap gave.
  async function setMood(d, m, coveredOk) {
    await go(d, '#profile');
    const sel = '.pf-mood-row [data-act="mood-' + m + '"]';
    let t = await tapSel(d, sel);
    if (t !== 'ok' && coveredOk && /^covered by/.test(t)) { t = 'clicked (' + t + ')'; await ev(d, 'document.querySelector(' + J(sel) + ').click(); return 1;'); }
    await settle(d);
    const r = await ev(d, 'var b = document.querySelector(' + J(sel) + '); return { attr: document.documentElement.getAttribute("data-mood"), pressed: b ? b.getAttribute("aria-checked") : null };');
    return { tap: t, attr: r.attr, pressed: r.pressed };
  }

  // ------------------------------------------------------------------ the states, each opened from its room
  const TALK_ON = 'talkList = { uid: getCurrentUser().uid, st: "yes", at: Date.now(), since: 0, timer: null }; renderLensesPage();';
  const TALK_OFF = 'talkDrop(getCurrentUser().uid); talkList = { uid: getCurrentUser().uid, st: "failed", at: Date.now(), since: 0, timer: null }; location.hash = "#lenses"; renderRoute(); return 1;';
  const ASIDE = "(async function () { if (!window.__y3) { (0, eval)(await (await fetch('/__rig/fixtures/y3/y3-fixtures.js', { cache: 'no-store' })).text()); } __y3.keep(); var u = getCurrentUser().uid, D = lensDeepCards(u); D.cards.forEach(function (c) { lensDeepDecide(u, D.reading.id, c.i, 'later'); }); renderRoute(); return 1; })()";
  const ASIDE_OFF = 'location.hash = "#lenses"; var u = getCurrentUser().uid, d = lensOffersDoc(u); Object.keys(d.offers).forEach(function (k) { if (d.offers[k].deep) { removeLensOffer(u, k); } }); d.readings = []; markLensOffersDirty(); saveState(); renderRoute(); return 1;';
  const STATES = [
    { state: 'Yumi', room: 'Home', open: async (d) => tapSel(d, '#yumi-bloom'), isOpen: 'return !!document.querySelector(".yumi-panel.yumi-panel-open");' },
    { state: 'Find a book', room: 'Shelf', open: async (d) => tapSel(d, '.shelf.sh3 .sh3-add'), isOpen: 'return !!document.getElementById("fb");' },
    { state: 'Manage', room: 'Shelf', open: async (d) => tapSel(d, '.shelf.sh3 .shelf-manage-btn'), isOpen: 'return !!document.querySelector(".shelf.sh3 .shelf-manage.is-open");' },
    { state: 'Details', room: 'Book', open: async (d) => tapSel(d, '#bk4-drow'), isOpen: 'return !!document.querySelector(".kit-card.bk4d");' },
    { state: 'Remove', room: 'Book', open: async (d) => { const a = await tapSel(d, '#bk4-drow'); await settle(d); return a + ' / ' + await tapSel(d, '#bk4d-remove'); }, isOpen: 'return !!document.querySelector(".kit-ask");' },
    { state: 'Lens sheet', room: 'Lenses', open: async (d) => tapSel(d, '.lx-lrow'), isOpen: 'return !!lxSheetOpen;' },
    // Y3 (23 Dec 2026): the sky room, with the first lens's card at half height, then the whole card with its fold open.
    // Its made-up reading (tools/rig/fixtures/y3) is kept by the app's own keep for this state alone and taken out after
    // it, before the Lenses page is measured again; nothing is decided, so no lens and no offer is made.
    { state: 'Sky room', room: 'Lenses', open: async (d) => { await d.ev("(async function () { if (!window.__y3) { (0, eval)(await (await fetch('/__rig/fixtures/y3/y3-fixtures.js', { cache: 'no-store' })).text()); } __y3.keep(); renderRoute(); return 1; })()"); await settle(d); const a = await tapSel(d, '.dc-ready button'); await d.wait(200); return a; },
      isOpen: 'return location.hash === "#lenses/sky" && !!document.querySelector(".kit-card.dc-half .dc-more");',
      then: async (d) => { const a = await tapSel(d, '.kit-card .dc-more'); await settle(d); const b = await tapSel(d, '.kit-card .dc-foldb'); await settle(d); return a + ' / ' + b; },
      isThen: 'return !!document.querySelector(".kit-card:not(.dc-half) .dc-foldb[aria-expanded=true]");',
      after: 'location.hash = "#lenses"; var u = getCurrentUser().uid; lensOffersDoc(u).readings = []; markLensOffersDirty(); saveState(); renderRoute(); return 1;' },
    // Issues #123 (25 Dec 2026): the same reading with every lens set aside: the page with the row back into the sky (measured
    // as that page, "full"), and the return visit (measured as the sky room it is). Taken out after each, offers and all.
    { state: 'Later row', as: 'full', room: 'Lenses', open: async (d) => { await d.ev(ASIDE); return ev(d, 'return document.querySelector(".dc-again") ? "ok" : "no row";'); }, isOpen: 'return !!document.querySelector(".dc-again .lx-lrow");', after: ASIDE_OFF },
    { state: 'Return visit', as: 'Sky room', room: 'Lenses', open: async (d) => { await d.ev(ASIDE); await settle(d); const a = await tapSel(d, '.dc-again .lx-lrow'); await d.wait(200); return a; },
      isOpen: 'return location.hash === "#lenses/sky" && !!dcRoom.back && !!document.querySelector(".kit-card.dc-half .dc-more");',
      then: async (d) => { const a = await tapSel(d, '.kit-card .dc-more'); await settle(d); const b = await tapSel(d, '.kit-card .dc-foldb'); await settle(d); return a + ' / ' + b; },
      isThen: 'return !!document.querySelector(".kit-card:not(.dc-half) .dc-foldb[aria-expanded=true]");', after: ASIDE_OFF },
    // Y4a (24 Dec 2026): the talk's door on Lenses, then its sheet; and its room. The rig has no server to say who is on the
    // deep-read list, so the answer is set here for these states and taken out after each; nothing is sent and nothing read.
    // The door is a card on the Lenses page itself, so it and the sheet over it are measured as that page ("full").
    { state: 'Talk door', as: 'full', room: 'Lenses', open: async (d) => ev(d, TALK_ON + ' return document.querySelector(".tk-door") ? "ok" : "no door";'), isOpen: 'return !!document.querySelector(".tk-door .pill");',
      then: async (d) => tapSel(d, '.tk-door .pill'), isThen: 'return !!document.querySelector(".kit-card.tk-sheet");', after: TALK_OFF },
    { state: 'Talk room', room: 'Lenses', open: async (d) => { await ev(d, TALK_ON + ' return 1;'); const a = await tapSel(d, '.tk-door .pill'); await settle(d); const b = await tapSel(d, '.tk-sheet .is-gold'); await d.waitFor('!!document.querySelector(".tk-room .tk-field") && !document.querySelector(".kit-card")', 8000).catch(() => {}); return a + ' / ' + b; },
      isOpen: 'return location.hash === "#lenses/talk" && !!document.querySelector(".tk-room .tk-field");', after: TALK_OFF }
  ];
  // Capture in each way: the ways are read from the sheet itself (its .capdoor-mode buttons), as the moods are
  const CAP_TAB = '.tabbar-tab[data-tab="capture"]';
  async function captureWays(d) {
    await tapSel(d, CAP_TAB); await settle(d);
    const ways = await ev(d, 'var l = document.querySelectorAll("#capSheet .capdoor-mode[data-mode]"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].getAttribute("data-mode")); } return o;');
    await closeAll(d);
    return ways;
  }

  async function visitState(d, s, w, mood) {
    const room = ROOMS.find((r) => r[0] === s.room);
    await go(d, room[1]);
    const how = await s.open(d);
    await settle(d);
    const open = await ev(d, s.isOpen);
    if (!open) { NOT_OPENED.push(s.state + ' at ' + w + ' ' + mood + ': ' + how); }
    else { await measure(d, s.room, s.as || s.state, w, mood, true); }
    if (open && s.then) {   // Y3: the same state opened further, measured again
      const more = await s.then(d);
      if (!(await ev(d, s.isThen))) { NOT_OPENED.push(s.state + ', opened further, at ' + w + ' ' + mood + ': ' + more); }
      else { await measure(d, s.room, s.as || s.state, w, mood, true); }
    }
    await closeAll(d);
    if (s.after) { await ev(d, s.after); await settle(d); }
  }
  // a way is tapped on its label, as a finger lands on the drawn third of the circle (capture-circle's own way)
  async function visitCapture(d, way, w, mood) {
    await go(d, '#notebook');
    const a = await tapSel(d, CAP_TAB); await settle(d);
    const b = await ev(d, 'return __pg.tapLabel(document.querySelector("#capSheet .capdoor-mode[data-mode=\\"' + way + '\\"]"), ".capdoor-way-lbl");');
    await settle(d);
    const open = await ev(d, 'var s = document.getElementById("capSheet"), m = document.querySelector("#capSheet .capdoor-mode[data-mode=\\"' + way + '\\"]"); return !!(s && s.classList.contains("is-open")) && !!m && m.getAttribute("aria-pressed") === "true";');
    if (!open) { NOT_OPENED.push('Capture ' + way + ' at ' + w + ' ' + mood + ': ' + a + ' / ' + b); }
    else { await measure(d, 'Notebook', 'Capture ' + way, w, mood, true); }
    await closeAll(d);
  }

  // ------------------------------------------------------------------ check 7: Back
  // The room scrolled so a row 60% of the way down its rows (of those drawn across the screen, not off the side of a
  // row that scrolls sideways) sits mid-screen; that row tapped by a hit-tested tap (L19);
  // Back: the room must come back within 50 px of where it was when the reader left it. On a lens a cover picks its
  // book first, and its "Open the book" (tapped where it is drawn, scrolled to as a reader would) leaves the room.
  const ROW = {
    Shelf: [{ rows: 'a[href^="#book/"]' }], Category: [{ rows: '.cp-cv, .ol-rw' }], Notebook: [{ rows: '.notebook-entry-body' }],
    Lens: [{ rows: '.ol-cvb' }, { rows: '.ol-acts .ol-lnk', text: 'Open the book' }]
  };
  const TAP_ROW = (step) => 'var l = document.querySelectorAll(' + J(step.rows) + '), c = [], i, r, e, h;' +
    ' for (i = 0; i < l.length; i++) { r = l[i].getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.left + r.width / 2 > 0 && r.left + r.width / 2 < document.documentElement.clientWidth && (' + J(step.text || '') + ' === "" || l[i].textContent.replace(/^\\s+|\\s+$/g, "") === ' + J(step.text || '') + ')) { c.push(l[i]); } }' +
    ' if (!c.length) { return null; } e = c[Math.floor((c.length - 1) * 0.6)];' +
    ' var de = document.scrollingElement, max = de.scrollHeight - innerHeight; r = e.getBoundingClientRect();' +
    ' window.scrollTo(0, Math.max(0, Math.min(max, Math.round(scrollY + r.top + r.height / 2 - innerHeight / 2)))); r = e.getBoundingClientRect();' +
    ' h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(h === e || e.contains(h))) { return { covered: __pg.name(h), row: __pg.name(e) }; }' +
    ' var at = Math.round(scrollY), from = location.hash; __pg.tapAt(r.left + r.width / 2, r.top + r.height / 2); return { at: at, from: from, row: __pg.name(e) };';
  async function backCheck(d, roomName, w, mood) {
    const room = ROOMS.find((r) => r[0] === roomName);
    await go(d, room[1]);
    await ev(d, '__pg.notch(true); return 1;');
    let tap = null;
    for (const step of ROW[roomName]) {
      tap = await ev(d, TAP_ROW(step));
      if (!tap || tap.covered) { break; }
      await d.wait(300); await settle(d);
    }
    if (!tap) { NOT_OPENED.push('Back on ' + roomName + ' at ' + w + ' ' + mood + ': no row to tap'); return; }
    if (tap.covered) { NOT_OPENED.push('Back on ' + roomName + ' at ' + w + ' ' + mood + ': ' + tap.row + ' covered by ' + tap.covered); return; }
    await d.wait(600); await settle(d);
    const away = await ev(d, 'return location.hash;');
    if (away === tap.from) { NOT_OPENED.push('Back on ' + roomName + ' at ' + w + ' ' + mood + ': the tap on ' + tap.row + ' did not leave the room'); return; }
    await ev(d, 'history.back(); return 1;');
    await d.wait(900); await settle(d);
    const back = await ev(d, 'return { hash: location.hash, y: Math.round(scrollY) };');
    const what = roomName + ' > ' + away.replace(/^#/, '').split('/')[0] + ' > Back';
    if (back.hash !== tap.from || Math.abs(back.y - tap.at) > 50) {
      fault('back', roomName, 'full', w, mood, what, 'left at ' + tap.at + ', back at ' + back.y + (back.hash !== tap.from ? ' on ' + back.hash : ''));
    }
    BACKS.push(roomName + ' ' + w + ' ' + mood + ': ' + tap.row + ', left at ' + tap.at + ', back at ' + back.y);
    await errorsSince(d, roomName, 'full', w, mood);
  }
  const BACKS = [];

  // ======================================================================== the full library, every mood
  const WAYS = await captureWays(P);
  print('  Capture\'s ways (its own buttons): ' + WAYS.join(', '));
  check('PG0 Capture offers at least one way', WAYS.length > 0, true);
  // a known line must name a room and a state the gate visits (else it could never be seen, and would sit as GONE)
  const ROOM_NAMES = ROOMS.map((r) => r[0]).concat(['After the visits']);
  const STATE_NAMES = ['full', 'empty'].concat(STATES.map((s) => s.state), WAYS.map((w) => 'Capture ' + w));
  check('PG0 known.json: every line names a room and a state the gate visits',
    KL.filter((f) => f && (ROOM_NAMES.indexOf(f.room) === -1 || STATE_NAMES.indexOf(f.state) === -1)).map(J), []);
  let visits = 0;
  for (const m of MOODS) {
    await stage('M ' + m, 'the library in ' + m + ': every room and state at 390 and 320; sideways at six more widths; Back');
    await size(P, 390, 844);
    const s = await setMood(P, m, false);
    ATTR[m] = s.attr;
    check('M ' + m + ': its button in the Mood row tapped, and it reads pressed', [s.tap, s.pressed], ['ok', 'true']);
    for (const [w, h] of PHONE) {
      await size(P, w, h);
      for (const [name, hash] of ROOMS) { await go(P, hash); await measure(P, name, 'full', w, m, true); visits++; }
      for (const st of STATES) { await visitState(P, st, w, m); visits++; }
      for (const way of WAYS) { await visitCapture(P, way, w, m); visits++; }
      for (const r of ['Shelf', 'Notebook', 'Category', 'Lens']) { await backCheck(P, r, w, m); visits++; }
    }
    for (const [w, h] of WIDE) {
      await size(P, w, h);
      for (const [name, hash] of ROOMS) { await go(P, hash); await measure(P, name, 'full', w, m, false); visits++; }
    }
    check('M ' + m + ': nothing left open', await ev(P, OPEN_NOW), NONE_OPEN);
  }
  const attrs = MOODS.map((m) => ATTR[m]);
  print('  each mood\'s html[data-mood]: ' + MOODS.map((m) => m + ' ' + J(ATTR[m])).join(', '));
  check('M every mood proved by the page\'s attribute: its own name or none, no two alike',
    { own: MOODS.every((m) => ATTR[m] === m || ATTR[m] === null), distinct: new Set(attrs.map(String)).size === MOODS.length }, { own: true, distinct: true });
  for (const b of BACKS) { print('  back ' + b); }

  // ======================================================================== the empty account, before its first run
  await stage('E', 'the empty account before its first run: the rooms it has, at 390 and 320, every mood');
  check('E the cloud holds nothing for the empty account before it signs in', rig.cloud.user_docs(E), []);
  const N = await (await rig.device('laptop').open()).sign_in(E);
  await N.waitFor(LATCHES_OPEN, 40000);
  check('E the page side is in; the lookups answer here', [await N.ev(PAGE), await N.ev(STUBS)], ['caught', 'stubbed']);
  const RMN = await N.ev(motion('on'));
  check('E reduced motion forced on', motionTook(RMN), motionWant('on', RMN));
  check('E the empty account holds nothing and has not seen its first run', await ev(N, 'var u = getCurrentUser().uid; return { books: (state.userBooks[u] ? state.userBooks[u].bookIds.length : 0), seen: getProfile(u).onboardingSeen === true };'), { books: 0, seen: false });
  const EMPTY_ROOMS = ROOMS.filter((r) => ['Home', 'Shelf', 'Search', 'Notebook', 'Lenses', 'You', 'What Yumi sees', 'About', '#deepread'].indexOf(r[0]) !== -1);
  for (const m of MOODS) {
    await size(N, 390, 844);
    const s = await setMood(N, m, true);
    print('  ' + m + ' on the empty account: ' + s.tap);
    check('E ' + m + ': set from the empty account\'s own Mood row; the attribute the library\'s tap gave', [s.attr, s.pressed], [ATTR[m], 'true']);
    for (const [w, h] of PHONE) {
      await size(N, w, h);
      for (const [name, hash] of EMPTY_ROOMS) { await go(N, hash); await measure(N, name, 'empty', w, m, true); visits++; }
    }
  }

  // ======================================================================== the verdict
  await stage('PG9', 'new faults fail; known faults pass; known faults gone are named');
  // a page error that came after the last visit was read still counts (the README's last check, as a fault line)
  await errorsSince(P, 'After the visits', 'full', '-', '-');
  await errorsSince(N, 'After the visits', 'empty', '-', '-');
  const outside = (await ev(P, 'return __pgOut;')).concat(await ev(N, 'return __pgOut;'));
  check('PG9 no request left the machine', outside, []);
  check('PG9 every state, way and Back row opened (a state not opened proves nothing)', NOT_OPENED, []);
  print('  measured: ' + LOOKED.fields + ' fields, ' + LOOKED.targets + ' targets, ' + LOOKED.layers + ' layers, the flower shown on ' + LOOKED.flower +
    ' visits, ' + BACKS.length + ' Backs; settle waits ' + SETTLES.n + ', ' + SETTLES.capped + ' ran out at 2.5 s');
  check('PG9 the notch switch in force at every phone measurement', NOTCH_MISS, []);
  check('PG9 every check measured something (fields, targets, layers, the flower shown, every Back)',
    { fields: LOOKED.fields > 0, targets: LOOKED.targets > 0, layers: LOOKED.layers > 0, flower: LOOKED.flower > 0, backs: BACKS.length },
    { fields: true, targets: true, layers: true, flower: true, backs: 4 * 2 * MOODS.length });
  const libNow = CLOUD_LIB();
  const libDiff = diffs(LIB_AT_LOAD.userBooks, libNow.userBooks, '.userBooks', [], false)
    .concat(diffs(LIB_AT_LOAD.userNotebook, libNow.userNotebook, '.userNotebook', [], false))
    .concat(diffs(LIB_AT_LOAD.userThemes, libNow.userThemes, '.userThemes', [], true));
  print('  the library in the cloud: ' + ADDED.length + ' lens field(s) the app filled by itself (empty at the load)' + (ADDED.length ? ' (' + ADDED.slice(0, 3).join(', ') + (ADDED.length > 3 ? ', ...' : '') + ')' : ''));
  check('PG9 the library in the cloud as after the load: books and notes the same, every value a lens had the same (the gate wrote none)', libDiff, []);
  const pad = (s, n) => { s = String(s); return s.length >= n ? s + ' ' : s + ' '.repeat(n - s.length); };
  const roomOf = (f) => f.state === 'full' ? f.room : f.room + ' / ' + f.state;
  const fresh = [], gone = [];
  for (const [k, f] of SEEN) { if (!KSET.has(k)) { fresh.push(f); } }
  for (const [k, f] of KSET) { if (!SEEN.has(k)) { gone.push(f); } }
  const order = (a, b) => CHECKS.indexOf(a.check) - CHECKS.indexOf(b.check) || (a.room + a.state + a.thing < b.room + b.state + b.thing ? -1 : 1);
  fresh.sort(order); gone.sort(order);
  print('  ' + visits + ' visits; ' + SEEN.size + ' faults seen, ' + KSET.size + ' on the list, ' + fresh.length + ' new, ' + gone.length + ' gone');
  for (const c of CHECKS) {
    const all = [...SEEN.values()].filter((f) => f.check === c);
    print('  ' + pad(c, 9) + ' seen ' + pad(all.length, 4) + '(things ' + pad(new Set(all.map((f) => f.thing)).size, 3) + ') on the list ' + pad(KL.filter((f) => f && f.check === c).length, 4) + 'new ' + pad(fresh.filter((f) => f.check === c).length, 4) + 'gone ' + gone.filter((f) => f.check === c).length);
  }
  for (const f of fresh) {
    print('FAIL phone-gate  ' + pad(f.check, 9) + pad(roomOf(f), 26) + pad(f.width, 5) + pad(f.mood, 6) + pad(f.thing, 34) + f.m);
  }
  for (const f of gone) {
    print('GONE phone-gate  ' + pad(f.check, 9) + pad(roomOf(f), 26) + pad(f.thing, 34) + 'on the list, not seen this run: the build that fixed it removes this line');
  }
  if (fresh.length && !KL.length) {
    // with the list empty (the baseline run only): every fault this run saw, in known.json's form. A line is added to
    // the list only on Preston's ruling, named in the build's report.
    print('  SEEN-LIST ' + J({ faults: [...SEEN.values()].sort(order).map((f) => ({ check: f.check, room: f.room, state: f.state, thing: f.thing })) }));
  }
  CHECKS.forEach((c, i) => { check('PG' + (i + 1) + ' ' + c + ': no new fault', fresh.filter((f) => f.check === c).length, 0); });
  print('  the gate took ' + Math.round((Date.now() - T_START) / 1000) + ' s');
});
