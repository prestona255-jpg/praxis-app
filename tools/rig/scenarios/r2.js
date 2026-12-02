// Praxis rig -- suite r2: Find a book (R2, v3.346). Driven through the rendered Shelf panel, Search's "All books"
// side and the Capture sheet, as a reader taps them. The lookups are replaced on each device with fixed answers --
// the drawing's own catalogue (praxis-r2-kit-26nov.zip, drawing/index.html, CAT), so no run needs the network:
// openLibrarySearch, openLibraryEditions, googleBooksSearch and resolveBook are swapped; findBooks is the shipped one.
//    1  a tap adds: on the device, in the cloud, and read by a second device, as Will read
//    2  Undo straight after the tap, before the save has landed: gone on the device and in the cloud, and after a reopen
//    3  a tap with no signal, the app closed, the signal back, reopened: the book is kept
//    4  a book already on the shelf (by title and author; by ISBN) is not added again, from the panel or from Search;
//       no Undo is offered for it; deleteBook is never called for it; a row drawn before the book arrived adds nothing
//    5  an edition picked: its year, publisher, pageCount and ISBN are what is stored
//    6  by hand: a title alone saves; with no title "Add to shelf" stays disabled, even with an ISBN typed
//    7  Open Library failing falls to Google Books; both failing: the lookup-down card; both empty: no results;
//       offline: the offline card and no call
//    8  findbook=old: the pill opens the typed form, Search has no All books side, the Capture chip is absent
//    9  a late answer for older words is not drawn over the newer words' rows
//   10  after a tap the field keeps its words and the cursor, the list is there, the Shelf's count line reads one more
//   11  a title holding <img src=x onerror=...> is drawn as text and runs nothing
//   12  no page errors on any device
//   Claude Code's own: c the Capture chip opens the panel with the cursor in the field; b Back from a book opened from
//   the panel brings the panel back with its words and list; s Back from a book opened from All books keeps Search's words.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite r2 -Tree . -Label HEAD -Out <log>
// The README's seven behaviours this suite imitates: 3 (the app writing by itself: a cover lookup landing after an
// add, which redraws the Shelf under the panel; 1, 10), 4 (a second device behind the cloud: 1), 5 (the app closed
// before a write lands: 2, 3). Not 1, 2, 6, 7.
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const U = 'r2-reader';
  const LATCHES_OPEN = 'booksLoaded === true && arcsLoaded === true && subTheoriesLoaded === true && themesLoaded === true && artifactsLoaded === true && notebookLoaded === true';
  print('== R2 behaviour rig on ' + LABEL + ' ==');

  // ---- the drawing's catalogue (CAT), with an Open Library work number (n), a real cover id (cov) and the ISBNs
  // the scenarios need; eds are the drawing's editions. Two rows are the suite's own: the ISBN-only twin of a shelved
  // book (4) and the hostile title (11).
  const CAT = [
    { n: 1, t: 'All About Love', a: 'bell hooks', y: 2000, cat: 'Essays & Criticism', cov: 42317, isbn: '9780060959470', isbnTitle: 'All About Love: New Visions' },
    { n: 2, t: 'Teaching to Transgress', a: 'bell hooks', y: 1994, cat: 'Education', cov: 3881117, eds: [{ y: 1994, p: 'Routledge', n: '216 pages', isbn: '9780415908085' }, { y: 2014, p: 'Routledge', n: 'E-book', isbn: '9781135200008' }] },
    { n: 3, t: 'Teaching Community', a: 'bell hooks', y: 2003, cat: 'Education', cov: 269813 },
    { n: 4, t: 'Teaching Critical Thinking', a: 'bell hooks', y: 2010, cat: 'Education', cov: 7370449 },
    { n: 5, t: "Ain't I a Woman", a: 'bell hooks', y: 1981, cat: 'Race & Identity', cov: 7884139 },
    { n: 6, t: 'The Will to Change', a: 'bell hooks', y: 2004, cat: 'Essays & Criticism', cov: 477610, eds: [{ y: 2004, p: 'Atria Books', n: '188 pages' }, { y: 2004, p: 'Washington Square Press', n: '208 pages' }] },
    { n: 7, t: 'Where We Stand', a: 'bell hooks', y: 2000, cat: 'Essays & Criticism', cov: 269176 },
    { n: 8, t: 'Feminism Is for Everybody', a: 'bell hooks', y: 2000, cat: 'Essays & Criticism', cov: 695380, eds: [{ y: 2014, p: 'Routledge', n: '138 pages' }, { y: 2000, p: 'South End Press', n: '123 pages' }] },
    { n: 9, t: 'Bone Black', a: 'bell hooks', y: 1996, cat: 'Essays & Criticism', cov: 8278801 },
    { n: 10, t: 'Pedagogy of the Oppressed', a: 'Paulo Freire', y: 1970, cat: 'Education', cov: 630082, isbn: '9781501314131', eds: [{ y: 2018, p: 'Bloomsbury Academic', n: '50th anniversary edition' }, { y: 2000, p: 'Continuum', n: '30th anniversary edition' }, { y: 1970, p: 'Herder and Herder', n: 'First edition in English' }] },
    { n: 11, t: 'Pedagogy of Hope', a: 'Paulo Freire', y: 1994, cat: 'Education', cov: 629886 },
    { n: 12, t: 'Pedagogy of Freedom', a: 'Paulo Freire', y: 1998, cat: 'Education', cov: 0 },
    { n: 13, t: 'Pedagogy of the Heart', a: 'Paulo Freire', y: 1997, cat: 'Education', cov: 13354505 },
    { n: 14, t: 'Education for Critical Consciousness', a: 'Paulo Freire', y: 1974, cat: 'Education', cov: 630851 },
    { n: 15, t: 'We Make the Road by Walking', a: 'Myles Horton, Paulo Freire', y: 1990, cat: 'Education', cov: 6574841 },
    { n: 16, t: 'Empire of AI', a: 'Karen Hao', y: 2025, cat: 'Technology & Society', cov: 15092439 },
    { n: 17, t: 'Power/Knowledge', a: 'Michel Foucault', y: 1980, cat: 'Theory & Philosophy', cov: 358378 },
    { n: 18, t: 'Discipline and Punish', a: 'Michel Foucault', y: 1975, cat: 'Theory & Philosophy', cov: 5539160, eds: [{ y: 1995, p: 'Vintage Books', n: '333 pages', isbn: '9780679752554' }, { y: 1977, p: 'Pantheon Books', n: 'First edition in English', isbn: '9780394499420' }, { y: 1975, p: 'Gallimard', n: 'First edition, in French' }] },
    { n: 19, t: 'The Human Condition', a: 'Hannah Arendt', y: 1958, cat: 'Theory & Philosophy', cov: 5746840 },
    { n: 20, t: 'The Origins of Totalitarianism', a: 'Hannah Arendt', y: 1951, cat: 'Theory & Philosophy', cov: 10793645 },
    { n: 21, t: 'The Undercommons', a: 'Stefano Harney, Fred Moten', y: 2013, cat: 'Theory & Philosophy', cov: 0 },
    { n: 22, t: '<img src=x onerror="window.__xss=1">Xss Book', a: 'Mallory <b onclick="window.__xss=2">Bold</b>', y: 2020, cat: 'Fiction', cov: 0 },
    // B1 (P1, P8): a work Open Library files under its French title; its editions carry their own titles
    { n: 930, t: 'Damnés de la terre', a: 'Frantz Fanon', y: 1961, cat: 'Theory & Philosophy', cov: 0, eds: [{ y: 2004, p: 'Grove Press', n: '251 pages', title: 'The Wretched of the Earth' }, { y: 1961, p: 'François Maspero', n: 'First edition, in French', title: 'Les Damnés de la terre' }] }
  ];
  const STUB = '(function(){' +
    'if (window.__r2Stubbed) { return "again"; } window.__r2Stubbed = true;' +
    'window.__r2RealOLS = window.openLibrarySearch; window.__r2RealOLE = window.openLibraryEditions;' +   // B1: the shipped lookup, put back for the B1 stages (fetch is faked there instead)
    'var CAT = ' + JSON.stringify(CAT) + ';' +
    'window.__r2Mode = { ol: "ok", gb: "ok", rbFail: false, eds: "ok", delay: {}, online: true };' +
    // TOOLING (Issues #37): the online signal is the stand-in's too, as every lookup is: findBooks answers "offline" at once
    // when navigator.onLine is false, and this suite needs no network, so the real machine's signal stays out of it (7 sets it)
    'Object.defineProperty(navigator, "onLine", { configurable: true, get: function () { return window.__r2Mode.online !== false; } });' +
    'window.__r2Calls = { ol: [], gb: [], rb: [], eds: [], del: [] };' +
    'function norm(s){ return String(s).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\\s+/g, " ").trim(); }' +
    'function look(q){ var nq = norm(q), toks = nq.split(" ").filter(Boolean); var l = CAT.filter(function(b){ var k = norm(b.t + " " + b.a); return toks.every(function(t){ return k.indexOf(t) !== -1; }); });' +
    '  l.sort(function(x, y){ return (norm(y.t).indexOf(nq) === 0) - (norm(x.t).indexOf(nq) === 0); }); return l.slice(0, 10); }' +
    'function cov(b){ return b.cov ? "https://covers.openlibrary.org/b/id/" + b.cov + "-M.jpg" : null; }' +
    'function item(b){ var c = cov(b); return { title: b.t, author: b.a, year: String(b.y), pageCount: null, publisher: "", description: "", isbn: "", coverUrl: c, coverCandidates: c ? [c] : [], rawCategories: [], workKey: "/works/OL" + b.n + "W", editionCount: b.eds ? b.eds.length : 1 }; }' +
    'function later(q, f){ var ms = (window.__r2Mode.delay && window.__r2Mode.delay[q]) || 60; setTimeout(f, ms); }' +
    'window.openLibrarySearch = function(q, cb){ __r2Calls.ol.push(q); later(q, function(){ var m = __r2Mode.ol; if (m === "fail") { cb([], { kind: "network", status: 0 }); return; } if (m === "empty") { cb([], null); return; } cb(look(q).map(item), null); }); };' +
    'window.openLibraryEditions = function(key, cb){ __r2Calls.eds.push(key); setTimeout(function(){ if (__r2Mode.eds === "fail") { cb([], { kind: "network" }); return; } var b = CAT.filter(function(x){ return "/works/OL" + x.n + "W" === key; })[0]; if (!b || !b.eds) { cb([], null); return; }' +
    '  cb(b.eds.map(function(e){ var m = /([0-9]+) pages/.exec(e.n); return { year: String(e.y), publisher: e.p, pageCount: m ? +m[1] : null, isbn: e.isbn || "", coverUrl: cov(b), detail: e.n, title: e.title || "" }; }), null); }, 60); };' +
    'window.googleBooksSearch = function(q, cb){ __r2Calls.gb.push(q); setTimeout(function(){ var m = __r2Mode.gb; if (m === "fail") { cb([], { kind: "http", status: 429 }); return; } if (m === "empty") { cb([], null); return; }' +
    '  if (m === "unrelated") { cb([{ volumeInfo: { title: "Gardening for Beginners", authors: ["Ann Smith"], publishedDate: "2011" }, printType: "BOOK" }, { volumeInfo: { title: "A History of Bridges", authors: ["Tom Reed"], publishedDate: "1999" }, printType: "BOOK" }], null); return; }' +
    '  cb(look(q).map(function(b){ return { volumeInfo: { title: b.t, authors: b.a.split(", "), publishedDate: String(b.y), publisher: "GB Press", pageCount: 222, categories: [b.cat], industryIdentifiers: b.isbn ? [{ type: "ISBN_13", identifier: b.isbn }] : [] }, printType: "BOOK" }; }), null); }, 60); };' +
    'window.resolveBook = function(query, cb){ __r2Calls.rb.push(query); setTimeout(function(){ var b = CAT.filter(function(x){ return x.isbn && x.isbn === query.isbn; })[0];' +
    '  if (b) { cb({ status: "strong", book: { title: b.isbnTitle || b.t, author: b.a, year: String(b.y), pageCount: null, publisher: "", description: "", isbn: b.isbn, coverUrl: cov(b), coverCandidates: cov(b) ? [cov(b)] : [], rawCategories: [] }, alternates: [], query: query }); return; }' +
    '  cb({ status: "none", lookupFailed: !!__r2Mode.rbFail, book: { title: "", author: "", isbn: query.isbn }, alternates: [], query: query }); }, 60); };' +
    'var del0 = window.deleteBook; window.deleteBook = function(u, id){ __r2Calls.del.push(id); return del0(u, id); };' +
    // a book put on the shelf the way the app's own add sites do it (T.addBook, with its author, ISBN and status)
    'window.__r2Book = function(title, author, isbn, status){ var user = getCurrentUser(), id = "bk_" + title.replace(/[^a-z0-9]/gi, "_"); state.books[id] = { id: id, title: title, author: author, isbn: isbn || "", addedAt: Date.now(), status: status, genre: "", coverUrl: null }; ensureBookFields(state.books[id]); ensureUser(user.uid); state.userBooks[user.uid].bookIds.push(id); markBookPending(user.uid, id); markBooksDirty(); saveState(); return id; };' +
    'return "stubbed"; })()';

  const stub = (d) => d.ev(STUB);
  // Reduced motion on and off: the shared switch, motion() in tools/rig/motion.js (TOOLING, 1 Dec 2026).
  async function reopen(d) { d.close(); await d.open(); await d.waitFor(LATCHES_OPEN, 40000); await d.wait(1200); await stub(d); return d; }
  const go = async (d, h) => { await d.ev('location.hash = ' + J(h)); await d.wait(700); };
  const ev = (d, js) => d.ev('(function(){ ' + js + ' })()');
  const click = async (d, sel) => { const r = await ev(d, 'var e = document.querySelector(' + J(sel) + '); if (!e) { return false; } e.click(); return true;'); await d.wait(400); return r; };
  const clickText = async (d, sel, txt) => { const r = await ev(d, 'var l = document.querySelectorAll(' + J(sel) + '), i; for (i = 0; i < l.length; i++) { if (l[i].textContent.replace(/^\\s+|\\s+$/g, "") === ' + J(txt) + ') { l[i].click(); return true; } } return false;'); await d.wait(400); return r; };
  // type into a field as a reader does: focused, its value set, an input event
  const type = async (d, sel, v, ms) => { await ev(d, 'var t = document.querySelector(' + J(sel) + '); if (!t) { return false; } t.focus(); t.value = ' + J(v) + '; t.dispatchEvent(new Event("input")); return true;'); await d.wait(ms === undefined ? 700 : ms); };
  // the rows in the results holder: "+" added, "=" owned, "" a plus row; the two scan rows are left out
  const rows = (d) => ev(d, 'var l = document.querySelectorAll("#fb-body .fb-row:not(.is-way):not(.is-wait)"), o = [], i; for (i = 0; i < l.length; i++) { var b = l[i].querySelector(".fb-tx > b"); o.push((l[i].classList.contains("is-added") ? "+" : (l[i].classList.contains("is-owned") ? "=" : "")) + (b ? b.textContent : "?")); } return o;');
  const rowOf = (title) => 'var rs = document.querySelectorAll("#fb-body .fb-row"), row = null, i; for (i = 0; i < rs.length; i++) { var b = rs[i].querySelector(".fb-tx > b"); if (b && b.textContent === ' + J(title) + ') { row = rs[i]; } }';
  const tapRow = async (d, title, ms) => { const r = await ev(d, rowOf(title) + ' if (!row) { return "no row"; } var h = row.querySelector(":scope > .fb-hit"); if (!h) { return "no hit"; } h.click(); return h.getAttribute("aria-label");'); await d.wait(ms === undefined ? 500 : ms); return r; };
  const rowInfo = (d, title) => ev(d, rowOf(title) + ' if (!row) { return null; } var seg = row.querySelector(".fb-seg"), p = seg ? seg.querySelector("[aria-pressed=true]") : null, on = row.querySelector(".fb-on");' +
    ' return { cls: row.className, on: on ? on.textContent : null, undo: !!row.querySelector(".fb-undo"), plus: !!row.querySelector(":scope > .fb-hit[aria-label^=\\"Add \\"]"), pressed: p ? p.textContent : null, eds: !!row.querySelector(".fb-eds"), small: row.querySelector(".fb-tx > small").textContent };');
  const card = (d) => ev(d, 'var n = document.querySelector("#fb-body .fb-note"); if (!n) { return null; } var b = n.querySelectorAll(".fb-btn"), o = [], i; for (i = 0; i < b.length; i++) { o.push(b[i].textContent); } return { title: n.querySelector("b").textContent, text: n.querySelector("p").textContent, btns: o };');
  const byTitle = (d, t) => ev(d, 'var k, b; for (k in state.books) { b = state.books[k]; if (b && b.title === ' + J(t) + ' && state.userBooks[getCurrentUser().uid].bookIds.indexOf(k) !== -1) { return { id: k, status: b.status, year: b.year, publisher: b.publisher, pageCount: b.pageCount, isbn: b.isbn, author: b.author }; } } return null;');
  const countTitle = (d, t) => ev(d, 'var n = 0, k, ids = state.userBooks[getCurrentUser().uid].bookIds; for (k = 0; k < ids.length; k++) { if (state.books[ids[k]] && state.books[ids[k]].title === ' + J(t) + ') { n++; } } return n;');
  const cloudTitle = (t) => { const ids = rig.cloud.books(U); for (let i = 0; i < ids.length; i++) { const b = rig.cloud.book(U, ids[i]); if (b && b.title === t) { return { id: ids[i], status: b.status, year: b.year, publisher: b.publisher, pageCount: b.pageCount, isbn: b.isbn }; } } return null; };
  const countLine = (d) => ev(d, 'var c = document.querySelector(".shelf.sh3 .sh3-count"); return c ? c.textContent : null;');
  const openPanel = async (d) => { await go(d, '#books'); await click(d, '.shelf.sh3 .sh3-add'); return ev(d, 'return { panel: !!document.querySelector("#shelf-editor-host > .fb"), focus: document.activeElement && document.activeElement.id };'); };
  const panelState = (d) => ev(d, 'var q = document.getElementById("fb-q"), a = document.activeElement; return { q: q ? q.value : null, focus: !!(a && a === q), caret: (a === q) ? [q.selectionStart, q.selectionEnd] : null, rows: document.querySelectorAll("#fb-body .fb-row:not(.is-way)").length, inShelf: !!document.querySelector(".shelf.sh3 #shelf-editor-host > .fb") };');
  const mode = (d, m) => ev(d, 'var k, m = ' + J(m) + '; for (k in m) { window.__r2Mode[k] = m[k]; } return true;');
  // what Find a book's results holder shows: rows (added, owned, plus), waiting rows, a card, a line, the scan tiles
  const diag = (d) => ev(d, 'var b = document.getElementById("fb-body"), n = b ? b.querySelector(".fb-note b") : null, ln = b ? b.querySelector(".fb-line") : null;' +
    ' return { body: !!b, rows: b ? b.querySelectorAll(".fb-row:not(.is-way):not(.is-wait)").length : null, wait: b ? b.querySelectorAll(".fb-row.is-wait").length : null,' +
    ' card: n ? n.textContent : null, line: ln ? ln.textContent : null, ways: b ? b.querySelectorAll(".fb-way").length : null,' +
    ' asked: { ol: __r2Calls.ol.length, gb: __r2Calls.gb.length, rb: __r2Calls.rb.length }, onLine: navigator.onLine, machineOnLine: Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine").get.call(navigator), q: (document.getElementById("fb-q") || {}).value };');
  const calls = (d) => ev(d,'return { ol: __r2Calls.ol.length, gb: __r2Calls.gb.length, rb: __r2Calls.rb.length, eds: __r2Calls.eds.length, del: __r2Calls.del.slice() };');

  await stage('setup', 'a reader with three books on the shelf: All About Love (Have read), Teaching Community (Have read), Empire of AI (Reading)');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000); await P.wait(800);
  check('setup the lookups are replaced on the device', await stub(P), 'stubbed');
  const sAAL = await P.ev("__r2Book('All About Love', 'bell hooks', '9780060959470', 'read')");
  await P.ev("__r2Book('Teaching Community', 'bell hooks', '', 'read')");
  await P.ev("__r2Book('Empire of AI', 'Karen Hao', '', 'reading')");
  await P.wait(1500);
  check('setup the cloud holds the three', rig.cloud.books(U).length, 3);

  // ---------------------------------------------------------------- 1 and 10
  await stage('1', 'a tap adds: on the device, in the cloud, and read by a second device, as Will read (and 10: the panel holds)');
  const o1 = await openPanel(P);
  check('1 the pill opens the panel under the Shelf\'s head, the cursor in its field', o1, { panel: true, focus: 'fb-q' });
  check('1 nothing typed: the two scan rows', await ev(P, 'var l = document.querySelectorAll("#fb-body .fb-way .fb-tx b"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].textContent); } return o;'), ['Scan a book', 'Scan a shelf']);
  check('1 the count line before', await countLine(P), '3 books');
  await type(P, '#fb-q', 'teach');
  // TOOLING (Issues #37): one diagnostic line, printed on every run (not a check). Twice (27 and 30 Nov) a full Checks
  // run found no rows here, not even the three waiting rows, seconds later; this says what the panel showed instead,
  // how many lookups the stand-in was asked for, and the online signal the app reads (findBooks answers "offline" at once).
  print('  (r2 diag, 1 "teach": ' + J(await diag(P)) + ')');
  check('1 "teach": three rows, the shelved one as owned', await rows(P), ['Teaching to Transgress', '=Teaching Community', 'Teaching Critical Thinking']);
  check('1 the plus\'s name', await tapRow(P, 'Teaching to Transgress', 900), 'Add Teaching to Transgress by bell hooks to your shelf');
  check('1 the row is the added row: the tick, On your shelf · Undo, Will read pressed', await rowInfo(P, 'Teaching to Transgress'),
    { cls: 'fb-row is-added', on: 'Added to your shelfUndo', undo: true, plus: false, pressed: 'Will read', eds: false, small: 'bell hooks · 1994' });
  const b1 = await byTitle(P, 'Teaching to Transgress');
  check('1 on the device: Will read, the year kept', [b1 && b1.status, b1 && b1.year, b1 && b1.author], ['will-read', '1994', 'bell hooks']);
  // 10 -- read straight after the tap
  check('10 the field keeps its words and the cursor, the list is there, the panel is in the redrawn Shelf', await panelState(P), { q: 'teach', focus: true, caret: [5, 5], rows: 3, inShelf: true });
  check('10 the Shelf\'s count line reads one more', await countLine(P), '4 books');
  await P.wait(1500);
  const c1 = cloudTitle('Teaching to Transgress');
  check('1 in the cloud: Will read, 1994', [c1 && c1.status, c1 && c1.year], ['will-read', '1994']);
  const L = await (await rig.device('laptop').open()).sign_in(U);
  await L.waitFor(LATCHES_OPEN, 40000); await L.wait(1000);
  check('1 a second device reads it as Will read', await byTitle(L, 'Teaching to Transgress').then((b) => b && b.status), 'will-read');
  L.close();
  // the status buttons write as the book page does
  await ev(P, rowOf('Teaching to Transgress') + ' var l = row.querySelectorAll(".fb-seg button"), i; for (i = 0; i < l.length; i++) { if (l[i].textContent === "Reading") { l[i].click(); } } return true;');
  await P.wait(900);
  check('1 Reading pressed: on the device and the row, the panel still holds', [await byTitle(P, 'Teaching to Transgress').then((b) => b.status), (await rowInfo(P, 'Teaching to Transgress')).pressed, (await panelState(P)).q], ['reading', 'Reading', 'teach']);
  await P.wait(1200);
  check('1 Reading reaches the cloud', cloudTitle('Teaching to Transgress').status, 'reading');

  // ---------------------------------------------------------------- 2
  await stage('2', 'Undo straight after the tap, before the save has landed');
  const before2 = rig.cloud.books(U).length;
  await ev(P, rowOf('Teaching Critical Thinking') + ' row.querySelector(":scope > .fb-hit").click(); var u = document.evaluate("//*[@id=\'fb-body\']//div[contains(@class,\'is-added\')][.//b[text()=\'Teaching Critical Thinking\']]//button[contains(@class,\'fb-undo\')]", document, null, 9, null).singleNodeValue; if (!u) { return "no undo"; } u.click(); return true;');
  check('2 the row is a plus row again', (await rowInfo(P, 'Teaching Critical Thinking')).plus, true);
  check('2 gone on the device', await countTitle(P, 'Teaching Critical Thinking'), 0);
  check('2 deleteBook called once, for the book this visit created', (await calls(P)).del.length, 1);
  await P.wait(2000);
  check('2 gone in the cloud', [cloudTitle('Teaching Critical Thinking'), rig.cloud.books(U).length], [null, before2]);
  await reopen(P);
  check('2 after a close and a reopen: still gone, on the device and in the cloud', [await countTitle(P, 'Teaching Critical Thinking'), cloudTitle('Teaching Critical Thinking')], [0, null]);

  // ---------------------------------------------------------------- 3
  await stage('3', 'a tap with no signal, the app closed, the signal back, reopened');
  rig.cloud.offline.add('phone');
  await openPanel(P);
  await type(P, '#fb-q', 'bone');
  check('3 the tap', await tapRow(P, 'Bone Black', 800), 'Add Bone Black by bell hooks to your shelf');
  check('3 on the device; not yet in the cloud', [await countTitle(P, 'Bone Black'), cloudTitle('Bone Black')], [1, null]);
  await P.wait(400);
  P.close(); rig.cloud.offline.delete('phone'); await reopen(P);
  check('3 reopened with the signal back: kept, on the device and in the cloud', [await countTitle(P, 'Bone Black'), cloudTitle('Bone Black') && cloudTitle('Bone Black').status], [1, 'will-read']);
  // the guard for 6's finishedAt check: a book added as Will read by a tap carries no finishedAt
  const fin3 = await ev(P, 'var k, b; for (k in state.books) { b = state.books[k]; if (b && b.title === "Bone Black") { return { id: k, fin: (b.finishedAt === undefined || b.finishedAt === null) ? "none" : b.finishedAt }; } } return null;');
  const c3 = rig.cloud.book(U, fin3.id);
  check('3 a tap adds Will read: no finishedAt, on the device or in the cloud', [fin3.fin, c3 ? ((c3.finishedAt === undefined || c3.finishedAt === null) ? 'none' : c3.finishedAt) : 'no cloud record'], ['none', 'none']);

  // ---------------------------------------------------------------- 4
  await stage('4', 'a book already on the shelf is never added again, and Undo never reaches it');
  const del4 = (await calls(P)).del.length;
  await openPanel(P);
  await type(P, '#fb-q', 'love');
  check('4 by title and author: an owned row with its status, no plus, no Undo, no Editions', await rowInfo(P, 'All About Love'),
    { cls: 'fb-row is-owned', on: 'On your shelf · Have read', undo: false, plus: false, pressed: null, eds: false, small: 'bell hooks · 2000' });
  check('4 its tap target names it', await ev(P, rowOf('All About Love') + ' return row.querySelector(".fb-hit").getAttribute("aria-label");'), 'Open All About Love, already on your shelf');
  await type(P, '#fb-q', '978-0-06-095947-0', 900);
  check('4 by ISBN (a title the identity key would not match): found by resolveBook, owned', [await rows(P), (await calls(P)).rb], [['=All About Love: New Visions'], 1]);
  check('4 the ISBN row\'s second line', (await rowInfo(P, 'All About Love: New Visions')).small, 'bell hooks · 2000 · ISBN 9780060959470');
  // a row drawn as a plus, then the same book arrives (another device, a scan): the tap adds nothing
  await type(P, '#fb-q', 'will to change');
  check('4 The Will to Change: a plus row', (await rowInfo(P, 'The Will to Change')).plus, true);
  await P.ev("__r2Book('The Will to Change', 'bell hooks', '', 'reading')");
  await tapRow(P, 'The Will to Change', 700);
  check('4 tapped after it arrived: one copy, the row owned, no Undo', [await countTitle(P, 'The Will to Change'), (await rowInfo(P, 'The Will to Change')).cls, (await rowInfo(P, 'The Will to Change')).undo], [1, 'fb-row is-owned', false]);
  // and from Search's All books side
  await go(P, '#search');
  await clickText(P, '.r1-search .r1-side-b', 'All books');
  await type(P, '#r1-q', 'love');
  check('4 from Search: the owned row', (await rowInfo(P, 'All About Love')).cls, 'fb-row is-owned');
  await type(P, '#r1-q', '9780060959470', 900);
  check('4 from Search, by ISBN: owned', await rows(P), ['=All About Love: New Visions']);
  check('4 deleteBook never called in 4; one All About Love on the shelf', [(await calls(P)).del.length - del4, await countTitle(P, 'All About Love')], [0, 1]);

  // ---------------------------------------------------------------- 5
  await stage('5', 'an edition picked: its year, publisher, pageCount and ISBN are what is stored');
  await openPanel(P);
  await type(P, '#fb-q', 'discipline');
  check('5 the row offers Editions', (await rowInfo(P, 'Discipline and Punish')).eds, true);
  await ev(P, rowOf('Discipline and Punish') + ' row.querySelector(".fb-eds").click(); return true;');
  await P.wait(500);
  check('5 the picker opens inside the row', await ev(P, rowOf('Discipline and Punish') + ' var l = row.querySelectorAll(".fb-edl .fb-ed .fb-tx b"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].textContent); } return [row.querySelector(".fb-eds").getAttribute("aria-expanded"), o];'),
    ['true', ['1995 · Vintage Books', '1977 · Pantheon Books', '1975 · Gallimard']]);
  check('5 the edition\'s plus names it', await ev(P, rowOf('Discipline and Punish') + ' var h = row.querySelector(".fb-edl .fb-ed .fb-hit"); h.click(); return h.getAttribute("aria-label");'), 'Add the 1995 Vintage Books edition of Discipline and Punish');
  await P.wait(900);
  check('5 on the device: 1995, Vintage Books, 333, its ISBN', await byTitle(P, 'Discipline and Punish').then((b) => [b.year, b.publisher, b.pageCount, b.isbn]), ['1995', 'Vintage Books', 333, '9780679752554']);
  check('5 the row: added, the edition\'s year', (await rowInfo(P, 'Discipline and Punish')).small, 'Michel Foucault · 1995');
  await P.wait(1500);
  check('5 in the cloud the same', [cloudTitle('Discipline and Punish').year, cloudTitle('Discipline and Punish').publisher, cloudTitle('Discipline and Punish').pageCount, cloudTitle('Discipline and Punish').isbn], ['1995', 'Vintage Books', 333, '9780679752554']);
  // a picker that fails: the link goes away quietly
  await mode(P, { eds: 'fail' });
  await type(P, '#fb-q', 'feminism');
  await ev(P, rowOf('Feminism Is for Everybody') + ' row.querySelector(".fb-eds").click(); return true;');
  await P.wait(500);
  check('5 the picker failing: the Editions link goes, the row stays', [(await rowInfo(P, 'Feminism Is for Everybody')).eds, (await rowInfo(P, 'Feminism Is for Everybody')).plus], [false, true]);
  await mode(P, { eds: 'ok' });

  // ---------------------------------------------------------------- 6
  await stage('6', 'by hand: a title alone saves; no title, no save, even with an ISBN');
  await type(P, '#fb-q', 'the lathe of heaven');
  check('6 no results: the card', await card(P), { title: 'No book matches “the lathe of heaven”', text: 'Check the spelling or try the author’s name. You can also add it by hand.', btns: ['Add it by hand'] });
  await clickText(P, '#fb-body .fb-btn', 'Add it by hand');
  const hf = await ev(P, 'return { t: document.getElementById("fb-ht").value, i: document.getElementById("fb-hi").value, dis: document.getElementById("fb-hsave").disabled, focus: document.activeElement && document.activeElement.id, pressed: document.querySelector("#fb-hs [aria-pressed=true]").textContent };');
  check('6 the form: what was typed is the title, the cursor there, Will read pressed', hf, { t: 'the lathe of heaven', i: '', dis: false, focus: 'fb-ht', pressed: 'Will read' });
  await type(P, '#fb-ht', '', 200); await type(P, '#fb-hi', '9780000000002', 200);
  check('6 no title, an ISBN: Add to shelf disabled', await ev(P, 'return document.getElementById("fb-hsave").disabled;'), true);
  const n6 = await ev(P, 'return state.userBooks[getCurrentUser().uid].bookIds.length;');
  await ev(P, 'var f = document.getElementById("fb-form"); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit")); return true;');
  await P.wait(500);
  check('6 a submit anyway (Enter): nothing saved', await ev(P, 'return state.userBooks[getCurrentUser().uid].bookIds.length;'), n6);
  await type(P, '#fb-hi', '', 200); await type(P, '#fb-ht', 'The Lathe of Heaven', 200);
  await clickText(P, '#fb-body .fb-seg button', 'Have read');
  await clickText(P, '#fb-body .fb-btn', 'Add to shelf');
  await P.wait(800);
  check('6 a title alone: saved, no author, Have read', await byTitle(P, 'The Lathe of Heaven').then((b) => b && [b.author, b.status, b.isbn]), ['', 'read', '']);
  // Have read by hand stamps finishedAt, as the book page and the status buttons do the first time a book goes 'read'
  await P.wait(1500);
  const fin6 = await ev(P, 'var k, b; for (k in state.books) { b = state.books[k]; if (b && b.title === "The Lathe of Heaven") { return { id: k, fin: typeof b.finishedAt }; } } return null;');
  const c6 = rig.cloud.book(U, fin6.id);
  check('6 Have read by hand: finishedAt a number, on the device and in the cloud', [fin6.fin, c6 ? typeof c6.finishedAt : 'no cloud record'], ['number', 'number']);
  check('6 the field emptied; the scan rows and every book added in this visit (the edition from 5, then this one), its second line empty (nothing invented)', [(await panelState(P)).q, await rows(P), (await rowInfo(P, 'The Lathe of Heaven')).small], ['', ['+Discipline and Punish', '+The Lathe of Heaven'], '']);
  await type(P, '#fb-q', '0123456789', 900);
  check('6 an ISBN with no match: its own card', (await card(P)).text, 'Check the number, or add the book by hand.');
  await clickText(P, '#fb-body .fb-btn', 'Add it by hand');
  check('6 an ISBN typed goes into ISBN; Title starts empty; Add to shelf disabled', await ev(P, 'return [document.getElementById("fb-ht").value, document.getElementById("fb-hi").value, document.getElementById("fb-hsave").disabled];'), ['', '0123456789', true]);
  await click(P, '#fb-body .fb-back');   // B1: the by-hand step's way back is a "Search" link (frame 5)
  check('6 Back to search: the card again, from memory', [((await card(P)) || { text: 'no card' }).text, (await calls(P)).rb], ['Check the number, or add the book by hand.', 3]);

  // ---------------------------------------------------------------- 7
  await stage('7', 'the lookup failing, empty, and with no connection');
  await mode(P, { ol: 'fail', gb: 'ok' });
  let c7 = await calls(P);
  await type(P, '#fb-q', 'hope', 900);
  check('7 Open Library failing: Google Books answers', [await rows(P), (await calls(P)).gb - c7.gb], [['Pedagogy of Hope'], 1]);
  await tapRow(P, 'Pedagogy of Hope', 800);
  check('7 a Google Books row adds with its publisher, pages and subjects', await ev(P, 'var k, b; for (k in state.books) { b = state.books[k]; if (b.title === "Pedagogy of Hope") { return [b.publisher, b.pageCount, b.rawCategories]; } } return null;'), ['GB Press', 222, ['Education']]);
  await mode(P, { ol: 'fail', gb: 'fail' });
  await type(P, '#fb-q', 'freedom', 900);
  check('7 both failing: the lookup-down card', await card(P), { title: 'The book lookup isn’t answering', text: 'Try again in a minute, or add the book by hand.', btns: ['Try again', 'Add it by hand'] });
  await mode(P, { ol: 'ok', gb: 'ok' });
  await clickText(P, '#fb-body .fb-btn', 'Try again');
  await P.wait(500);
  check('7 Try again asks again for the same words', await rows(P), ['Pedagogy of Freedom']);
  await mode(P, { ol: 'empty', gb: 'empty' });
  await type(P, '#fb-q', 'zzzz nothing', 900);
  check('7 both empty: no results', (await card(P)).title, 'No book matches “zzzz nothing”');
  await mode(P, { ol: 'ok', gb: 'ok' });
  await mode(P, { online: false });
  c7 = await calls(P);
  await type(P, '#fb-q', 'origins', 900);
  check('7 offline: the offline card', await card(P), { title: 'You’re offline', text: 'Finding a book needs a connection. You can still add one by hand.', btns: ['Add it by hand', 'Try again'] });
  const c7b = await calls(P);
  check('7 offline: nothing was asked', [c7b.ol - c7.ol, c7b.gb - c7.gb, c7b.rb - c7.rb], [0, 0, 0]);
  await mode(P, { online: true });
  await clickText(P, '#fb-body .fb-btn', 'Try again');
  await P.wait(500);
  check('7 back online, Try again: the rows', await rows(P), ['The Origins of Totalitarianism']);

  // ---------------------------------------------------------------- 9
  await stage('9', 'a late answer for older words is not drawn over the newer words\' rows');
  await mode(P, { delay: { pedag: 1600 } });
  await type(P, '#fb-q', 'pedag', 500);    // asked; its answer is held back
  await type(P, '#fb-q', 'arendt', 700);   // asked and answered
  check('9 the newer words\' rows', await rows(P), ['The Human Condition', 'The Origins of Totalitarianism']);
  await P.wait(1600);                      // the older answer lands now
  check('9 after the late answer: still the newer words\' rows, the field unchanged', [await rows(P), (await panelState(P)).q], [['The Human Condition', 'The Origins of Totalitarianism'], 'arendt']);
  check('9 the late answer is kept: "pedag" again is drawn from memory, not asked again', await (async () => { const n = (await calls(P)).ol; await type(P, '#fb-q', 'pedag', 500); return [(await calls(P)).ol - n, (await rows(P)).length]; })(), [0, 4]);
  // B4: a later lookup leaves the old list in place, dimmed, until the new one lands (the red-team's second pass: it never did)
  await mode(P, { delay: { freire: 1500 } });
  await type(P, '#fb-q', 'freire', 600);
  check('9 while the next answer is on its way: the old list stays, dimmed; no placeholder rows', await ev(P, 'var l = document.querySelector("#fb-body .fb-list"); return [l ? l.className : null, document.querySelectorAll("#fb-body .fb-row.is-wait").length, document.querySelectorAll("#fb-body .fb-list .fb-row").length];'), ['fb-list is-stale', 0, 4]);
  await P.wait(1500);
  check('9 then the new rows, not dimmed', await ev(P, 'var l = document.querySelector("#fb-body .fb-list"); return [l.className, l.querySelectorAll(".fb-row").length > 4];'), ['fb-list', true]);
  await mode(P, { delay: {} });

  // ---------------------------------------------------------------- 11
  await stage('11', 'a title holding markup is drawn as text and runs nothing');
  await type(P, '#fb-q', 'xss book', 900);
  const x11 = await ev(P, 'var r = document.querySelector("#fb-body .fb-row:not(.is-way)"); return { title: r.querySelector(".fb-tx > b").textContent, small: r.querySelector(".fb-tx > small").textContent, imgs: r.querySelectorAll(".fb-tx img, .fb-tx b b").length, xss: window.__xss === undefined ? "none" : window.__xss, tile: r.querySelector(".fb-cov").textContent };');
  check('11 drawn as text; no element made from it; nothing ran', x11, { title: '<img src=x onerror="window.__xss=1">Xss Book', small: 'Mallory <b onclick="window.__xss=2">Bold</b> · 2020', imgs: 0, xss: 'none', tile: '<' });
  await tapRow(P, '<img src=x onerror="window.__xss=1">Xss Book', 800);
  await go(P, '#books');
  check('11 added and drawn on the Shelf: still nothing ran', await ev(P, 'return window.__xss === undefined ? "none" : window.__xss;'), 'none');

  // ---------------------------------------------------------------- b
  await stage('b', 'Back from a book opened from the panel: the panel, its words and its list');
  await openPanel(P);
  await type(P, '#fb-q', 'teach');
  const rb0 = await rows(P);
  await tapRow(P, 'Teaching Community', 800);
  check('b an owned row opens its book page', await P.ev('location.hash.indexOf("#book/") === 0'), true);
  await click(P, '#app .ol-back');
  await P.wait(700);
  check('b Back: the Shelf with the panel open, the same words and list', [await P.ev('location.hash'), (await panelState(P)).inShelf, (await panelState(P)).q, await rows(P)], ['#books', true, 'teach', rb0]);
  await go(P, '#home'); await go(P, '#books');
  check('b any other way back to the Shelf: the panel closed', await ev(P, 'return !!document.querySelector("#shelf-editor-host > .fb");'), false);
  await openPanel(P);
  await clickText(P, '.shelf.sh3 .fb-done', 'Done');
  check('b Done closes it; the pill takes the focus', await ev(P, 'return [!!document.querySelector("#fb"), document.activeElement && document.activeElement.className];'), [false, 'sh3-add']);
  // the same with reduced motion forced ON, then forced OFF (B2 focus fix, v3.349; Checks run #12 failed here: GitHub's
  // machine has it on). TOOLING (1 Dec): the shared switch (tools/rig/motion.js) forces off too, on every machine.
  for (const rmm of ['on', 'off']) {
    const rmb = await P.ev(motion(rmm));
    await openPanel(P);
    await clickText(P, '.shelf.sh3 .fb-done', 'Done');
    check('b with reduced motion ' + rmm + ': Done closes it; the pill takes the focus', [motionTook(rmb), !!(await ev(P, 'return !!document.querySelector("#fb");')), await ev(P, 'return document.activeElement && document.activeElement.className;')], [motionWant(rmm, rmb), false, 'sh3-add']);
  }
  const rmback = await P.ev(motion('machine'));
  check('b reduced motion back to the machine' + String.fromCharCode(39) + 's own: every rule back, the real matchMedia', motionTook(rmback), motionWant('machine', rmback));

  // ---------------------------------------------------------------- u (the red-team's F1)
  await stage('u', 'Undo ends when the reader leaves the room the book was added in');
  const delU = (await calls(P)).del.length;
  await openPanel(P);
  await type(P, '#fb-q', 'hooks');
  await tapRow(P, 'Feminism Is for Everybody', 800);
  check('u added: the row offers Undo', (await rowInfo(P, 'Feminism Is for Everybody')).undo, true);
  await tapRow(P, 'Teaching Community', 800);   // leaves for a book page
  await P.ev('T.artifact(' + J((await byTitle(P, 'Feminism Is for Everybody')).id) + ", 'words written on the new book while away')");
  await click(P, '#app .ol-back');
  await P.wait(700);
  check('u Back: the panel and its words; the added book is now an owned row with no Undo; nothing deleted',
    [(await panelState(P)).q, (await rowInfo(P, 'Feminism Is for Everybody')).cls, (await rowInfo(P, 'Feminism Is for Everybody')).undo, await ev(P, 'return document.querySelectorAll("#fb-body .fb-undo").length;'), (await calls(P)).del.length - delU, await countTitle(P, 'Feminism Is for Everybody')],
    ['hooks', 'fb-row is-owned', false, 0, 0, 1]);
  await go(P, '#search');
  await clickText(P, '.r1-search .r1-side-b', 'All books');
  await type(P, '#r1-q', 'freire', 800);
  await tapRow(P, 'Pedagogy of the Heart', 800);
  check('u on Search: added, with Undo', (await rowInfo(P, 'Pedagogy of the Heart')).undo, true);
  await tapRow(P, 'Pedagogy of Hope', 800);   // an owned row: leaves for its book page
  await click(P, '#app .ol-back');
  await P.wait(700);
  check('u on Search, back from the book: All books, the words, the row owned with no Undo; nothing deleted',
    [await P.ev('location.hash'), await P.ev('document.getElementById("r1-q").value'), (await rowInfo(P, 'Pedagogy of the Heart')).undo, (await rowInfo(P, 'Pedagogy of the Heart')).cls, (await calls(P)).del.length - delU],
    ['#search', 'freire', false, 'fb-row is-owned', 0]);

  // ---------------------------------------------------------------- f (the red-team's F3)
  await stage('f', 'a redraw the panel did not ask for (a sync landing) keeps the field\'s focus and caret');
  await openPanel(P);
  await type(P, '#fb-q', 'arendt');
  await ev(P, 'var q = document.getElementById("fb-q"); q.focus(); q.setSelectionRange(2, 4); return true;');
  await ev(P, 'renderShelf(); return true;');
  check('f after renderShelf from outside: the same words, focus, caret [2,4], the list', await panelState(P), { q: 'arendt', focus: true, caret: [2, 4], rows: 2, inShelf: true });
  await clickText(P, '.shelf.sh3 .fb-done', 'Done');

  // ---------------------------------------------------------------- s
  await stage('s', 'All books: Back from a book opened from it keeps the words; a fresh visit forgets them (R-1)');
  await go(P, '#search');
  check('s a fresh visit opens on Your library, its hint as before', await ev(P, 'var q = document.getElementById("r1-q"); return [q.value, q.placeholder, q.getAttribute("aria-label")];'), ['', 'A title, an author, a note, a lens', 'Search your shelf, notes and lenses']);
  await type(P, '#r1-q', 'nothing like it', 400);
  check('s no match on Your library: the line and a way to All books, in one fb-body', await ev(P, 'var b = document.querySelector("#r1-res .fb-body"); return b ? [b.querySelector(".ol-foot").textContent, b.querySelector(".fb-hand").textContent] : null;'),
    ['Nothing on your shelf, in your notes or among your lenses matches “nothing like it”.', 'Look for “nothing like it” in All books']);
  await click(P, '#r1-res .fb-body .fb-hand');
  await P.wait(500);
  check('s it switches to All books with the words kept', await ev(P, 'var q = document.getElementById("r1-q"); return [q.value, q.placeholder, q.getAttribute("aria-label"), document.querySelectorAll(".r1-side-b")[1].getAttribute("aria-pressed")];'), ['nothing like it', 'Title, author or ISBN', 'Find a book by title, author or ISBN', 'true']);
  await type(P, '#r1-q', 'hooks', 800);
  check('s All books rows in the full-width holder', await ev(P, 'return !!document.querySelector("#r1-res .r1-wide > .fb-body > .fb-list");'), true);
  await tapRow(P, 'Teaching Community', 800);
  await click(P, '#app .ol-back');
  await P.wait(700);
  check('s Back from the book: Search, All books, the words kept', await ev(P, 'return [location.hash, document.getElementById("r1-q").value, document.querySelectorAll(".r1-side-b")[1].getAttribute("aria-pressed")];'), ['#search', 'hooks', 'true']);
  await tapRow(P, 'Teaching Community', 800);
  await go(P, '#home');
  await go(P, '#book/' + (await byTitle(P, 'Teaching Community')).id);
  await go(P, '#search');
  check('s R-1: book from Search, then Home, then the same book, then Search: a fresh visit', await ev(P, 'return [document.getElementById("r1-q").value, document.querySelectorAll(".r1-side-b")[0].getAttribute("aria-pressed")];'), ['', 'true']);
  check('s C-1: the device line', await ev(P, 'return document.querySelector(".r1-under .ol-foot").textContent;'), 'Searched on this device. The Journal is never searched.');

  // ---------------------------------------------------------------- c
  await stage('c', 'the Capture chip: after Scan a book; it opens the panel with the cursor in the field');
  await go(P, '#home');
  await click(P, '#capCreateDoor');
  check('c the chip follows "Scan a book"', await ev(P, 'var l = document.querySelectorAll(".capdoor-modes .capdoor-mode"), o = [], i; for (i = 0; i < l.length; i++) { o.push(l[i].getAttribute("data-mode") + ":" + l[i].textContent.replace(/[^ -~]/g, "")); } return o.slice(-2);'), ['scan:Scan a book', 'find:Find a book']);
  await click(P, '.capdoor-mode[data-mode="find"]');
  await P.wait(900);
  check('c the sheet closed; the Shelf with the panel open, the cursor in its field', await ev(P, 'return [document.getElementById("capSheet").classList.contains("is-open"), location.hash, !!document.querySelector("#shelf-editor-host > .fb"), document.activeElement && document.activeElement.id];'), [false, '#books', true, 'fb-q']);

  // ---------------------------------------------------------------- 8
  await stage('8', 'findbook=old: the typed form, no All books side, no Capture chip');
  await ev(P, 'sv("praxis_r1_findbook_" + getCurrentUser().uid, false); return true;');
  await go(P, '#home'); await go(P, '#books');
  await click(P, '.shelf.sh3 .sh3-add');
  check('8 the pill opens the typed form, not the panel', await ev(P, 'var h = document.getElementById("shelf-editor-host"); return [!!h.querySelector(".fb"), !!h.querySelector("input"), h.childElementCount > 0];'), [false, true, true]);
  await go(P, '#search');
  check('8 Search has no All books side', await ev(P, 'return document.querySelectorAll(".r1-sides").length;'), 0);
  await click(P, '#capCreateDoor');
  check('8 the Capture chip is absent', await ev(P, 'return document.querySelectorAll(".capdoor-mode[data-mode=find]").length;'), 0);
  await ev(P, 'capClose(); sv("praxis_r1_findbook_" + getCurrentUser().uid, true); return true;');
  await click(P, '#capCreateDoor');
  check('8 back to new: the chip again', await ev(P, 'var n = document.querySelectorAll(".capdoor-mode[data-mode=find]").length; capClose(); return n;'), 1);

  // ---------------------------------------------------------------- e (an empty shelf)
  await stage('e', 'an empty shelf: the panel is always there, for the first book, with no Done');
  const E = await (await rig.device('newphone').open()).sign_in('r2-empty');
  await E.waitFor(LATCHES_OPEN, 40000); await E.wait(800); await stub(E);
  await go(E, '#books');
  check('e the panel is open, headed for the first book, no Done; the empty line reworded; no "+ Add a book"', await ev(E, 'var f = document.querySelector("#shelf-editor-host > .fb"); return [!!f, f && f.className, f && f.querySelector(".fb-h").textContent, !!document.querySelector(".fb-done"), document.querySelector(".shelf-empty-zero-line").textContent, document.querySelectorAll(".shelf-empty-zero-add").length];'),
    [true, 'fb is-first', 'Find your first book', false, 'Your shelf is empty. Each book you add shows up here.', 0]);
  await type(E, '#fb-q', 'undercommons');
  check('e a book with no cover: its first letter, The skipped', await ev(E, 'var c = document.querySelector("#fb-body .fb-row:not(.is-way) .fb-cov"); return [c.className, c.textContent];'), ['fb-cov is-none', 'U']);
  await tapRow(E, 'The Undercommons', 900);
  check('e the first book added: the panel stays, now "Find a book" with Done; the shelf reads 1 book', await ev(E, 'var f = document.querySelector("#shelf-editor-host > .fb"); return [f && f.className, f && f.querySelector(".fb-h").textContent, !!document.querySelector(".fb-done"), document.querySelector(".sh3-count").textContent];'), ['fb', 'Find a book', true, '1 book']);
  E.close();

  // ================================================================ B1 (v3.347): P1 to P10
  // Run on their own devices (tablet: a reader with books; spare: an empty shelf), with the SHIPPED openLibrarySearch
  // put back and fetch faked for openlibrary.org/search.json, so the two calls, the English titles and the shared
  // deadline are the app's own. B1OL is the fake search: the docs each typed phrase returns, IN THE LOOKUP'S ORDER,
  // as many as the request's limit asks for. B1EN is the fake English-edition answer (the batched key:(...) call).
  const B1OL = {
    'pedagogy': [
      { key: '/works/OL901W', title: 'Schooling in Capitalist America', author_name: ['Samuel Bowles'], first_publish_year: 1976, edition_count: 4 },
      { key: '/works/OL902W', title: 'Notes on Teaching', author_name: ['The Pedagogy Collective'], first_publish_year: 2001, edition_count: 2 },
      { key: '/works/OL903W', title: 'Teaching Community', subtitle: 'A Pedagogy of Hope', author_name: ['bell hooks'], first_publish_year: 2003, edition_count: 7 },
      { key: '/works/OL904W', title: 'Critical Pedagogy Primer', author_name: ['Joe L. Kincheloe'], first_publish_year: 2004, edition_count: 2 },
      { key: '/works/OL905W', title: 'Deschooling Society', author_name: ['Ivan Illich'], first_publish_year: 1971, edition_count: 9 },
      { key: '/works/OL906W', title: 'Pedagogy of the Oppressed', author_name: ['Paulo Freire'], first_publish_year: 1970, edition_count: 9 },
      { key: '/works/OL907W', title: 'Pedagogia do Oprimido', author_name: ['Paulo Freire'], first_publish_year: 1968, edition_count: 19 },
      { key: '/works/OL908W', title: 'Pedagogy of Hope', author_name: ['Paulo Freire'], first_publish_year: 1994, edition_count: 3 },
      { key: '/works/OL909W', title: 'Democracy and Education', author_name: ['John Dewey'], first_publish_year: 1916, edition_count: 12 },
      { key: '/works/OL910W', title: 'Pedagogy of Freedom', author_name: ['Paulo Freire'], first_publish_year: 1998, edition_count: 5 },
      { key: '/works/OL911W', title: 'Pedagogy of the Heart', author_name: ['Paulo Freire'], first_publish_year: 1997, edition_count: 3 },   // place 11
      { key: '/works/OL912W', title: 'Teaching to Transgress', author_name: ['bell hooks'], first_publish_year: 1994, edition_count: 3 }
    ],
    'pedagogia do oprimido': [
      { key: '/works/OL907W', title: 'Pedagogia do Oprimido', author_name: ['Paulo Freire'], first_publish_year: 1968, edition_count: 19 },
      { key: '/works/OL920W', title: 'Pedagogia da esperança', author_name: ['Paulo Freire'], first_publish_year: 1992, edition_count: 3 }
    ],
    'pedagogy of the oppressed': [
      { key: '/works/OL907W', title: 'Pedagogia do Oprimido', author_name: ['Paulo Freire'], first_publish_year: 1968, edition_count: 19 },
      { key: '/works/OL906W', title: 'Pedagogy of the Oppressed', author_name: ['Paulo Freire'], first_publish_year: 1970, edition_count: 9 },
      { key: '/works/OL921W', title: 'Pedagogy of the oppressed', author_name: ['Freire, Paulo'], first_publish_year: 1993, edition_count: 1 }
    ],
    'damnes de la terre': [
      { key: '/works/OL930W', title: 'Damnés de la terre', author_name: ['Frantz Fanon'], first_publish_year: 1961, edition_count: 84 }
    ],
    'outlaw culture': [
      { key: '/works/OL950W', title: 'Outlaw Culture', author_name: ['bell hooks'], first_publish_year: 1994, edition_count: 1 },
      { key: '/works/OL951W', title: 'Outlaw culture', author_name: ['bell hooks'], first_publish_year: 1994, edition_count: 6 }
    ],
    'the trial kafka': [   // the red-team's BLOCK: a leading The in the words, then an author
      { key: '/works/OL980W', title: 'Kafka on the Shore', author_name: ['Haruki Murakami'], first_publish_year: 2002, edition_count: 30 },
      { key: '/works/OL981W', title: 'The Trial', author_name: ['Franz Kafka'], first_publish_year: 1925, edition_count: 120 }
    ],
    'essays': [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => ({ key: '/works/OL97' + (i < 10 ? '0' : '') + i + 'W', title: 'Essays ' + i, author_name: ['Writer ' + i], first_publish_year: 2000 + i, edition_count: 1 }))
  };
  const B1EN = { '/works/OL907W': 'Pedagogy of the Oppressed', '/works/OL930W': 'The Wretched of the Earth', '/works/OL920W': 'Pedagogy of Hope' };
  // B1 fix (P11, P12, P14): LIVE answers, captured 28 Nov 2026 from openlibrary.org with the app's own requests: the
  // search (limit 40, the app's seven fields; cover_i left out so no run needs the network) and the second call as the
  // fixed code makes it (key:(...) AND language:eng AND (the typed words)). Same keys, titles, authors, edition counts and
  // lookup order as captured. B1LIVE_EN is per typed phrase: the English edition Open Library picked for each work.
  const B1LIVE_OL = {"black skin white masks":[{"key":"/works/OL1323771W","title":"Peau Noire, Masques Blancs","author_name":["Frantz Fanon","Richard Philcox","Anthony Appiah"],"first_publish_year":1952,"edition_count":52},{"key":"/works/OL18447495W","title":"Frantz Fanon\u0027s Black skin, white masks","author_name":["Maxim Silverman"],"first_publish_year":2005,"edition_count":1},{"key":"/works/OL25189470W","title":"Black Skin, White Masks","author_name":["Rachele Dini"],"first_publish_year":2017,"edition_count":2},{"key":"/works/OL36841144W","title":"Get Political","author_name":["Frantz Fanon"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL29322659W","title":"Analysis of Frantz Fanon\u0027s Black Skin, White Masks","author_name":["Rachele Dini"],"first_publish_year":2017,"edition_count":3},{"key":"/works/OL34551124W","title":"Black skin white masks","edition_count":1},{"key":"/works/OL9204892M","title":"Black Skin, White Masks","first_publish_year":1991,"edition_count":1},{"key":"/works/OL26327804W","title":"Frantz Fanon\u0027s \u0027Black Skin, White Masks\u0027","author_name":["Max Silverman","Jeff Wallace","John Whale"],"first_publish_year":2017,"edition_count":1},{"key":"/works/OL21044320W","title":"Frantz Fanon\u0027s Black Skin White Masks","author_name":["Max Silverman"],"first_publish_year":2013,"edition_count":1},{"key":"/works/OL13661054W","title":"FRANTZ FANON\u0027S BLACK SKIN, WHITE MASKS: NEW INTERDISCIPLINARY ESSAYS","author_name":["MAX SILVERMAN"],"edition_count":1},{"key":"/works/OL8376594W","title":"Frantz Fanon\u0027s \u0027Black Skin, White Masks\u0027 (Texts in Culture)","author_name":["Max Silverman"],"first_publish_year":2006,"edition_count":1},{"key":"/works/OL28575824W","title":"Study Guide for Frantz Fanon\u0027s Black Skin, White Masks","author_name":["Course Hero"],"first_publish_year":2021,"edition_count":1},{"key":"/works/OL25240003W","title":"White Skins/Black Masks","author_name":["Gail Ching-Liang Low","Gail Ching-Liang Low"],"first_publish_year":2003,"edition_count":6},{"key":"/works/OL3750058W","title":"White skins/Black masks","author_name":["Gail Ching-Liang Low"],"first_publish_year":1991,"edition_count":2},{"key":"/works/OL16162031W","title":"African identity in post-apartheid public architecture","author_name":["Jonathan Alfred Noble"],"first_publish_year":2011,"edition_count":5},{"key":"/works/OL8091509W","title":"White Skin/Black Masks","author_name":["Ching-Liang Low"],"first_publish_year":1995,"edition_count":2},{"key":"/works/OL29666529W","title":"Barack OBAMA","author_name":["Ghislain TAKRI"],"first_publish_year":2018,"edition_count":1},{"key":"/works/OL16162032W","title":"African identity in post-apartheid public architecture","author_name":["Jonathan Alfred Noble"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL40211844W","title":"Organic All-Natural Skin Products to Make at Home for Healthy Glowing Skin","author_name":["Josephine Simon"],"first_publish_year":2018,"edition_count":2},{"key":"/works/OL24321078W","title":"Identitti","author_name":["Mithu M. Sanyal"],"first_publish_year":2021,"edition_count":4},{"key":"/works/OL16596128W","title":"Kissing the mask","author_name":["William T. Vollmann"],"first_publish_year":2010,"edition_count":1},{"key":"/works/OL22925032W","title":"Viewpoints","first_publish_year":1980,"edition_count":1},{"key":"/works/OL18007170W","title":"Contested terrains and constructed categories","author_name":["George C. Bond","Nigel C. Gibson"],"first_publish_year":2002,"edition_count":3},{"key":"/works/OL19979961W","title":"Francophone cultures through film","author_name":["Nabil Boudraa"],"first_publish_year":2014,"edition_count":1},{"key":"/works/OL30941617W","title":"Tatto Coloring Book for Adult","author_name":["Dream Tattos"],"first_publish_year":2020,"edition_count":108},{"key":"/works/OL30585691W","title":"Tattoo Coloring Book for Adults","author_name":["Jenny Olsen"],"first_publish_year":2020,"edition_count":128},{"key":"/works/OL32078754W","title":"Littérature, sciences sociales et didactique des langues","author_name":["Aliou Sow"],"first_publish_year":2019,"edition_count":1},{"key":"/works/OL16148464W","title":"Plantation memories","author_name":["Grada Kilomba","Paula Anacaona"],"first_publish_year":2008,"edition_count":6},{"key":"/works/OL32548386W","title":"The Platypus review reader","author_name":["Spencer A. Leonard"],"first_publish_year":2015,"edition_count":1},{"key":"/works/OL7869005W","title":"The ugly-girl papers","author_name":["S. D. Power"],"first_publish_year":1874,"edition_count":8},{"key":"/works/OL16028709W","title":"Making Face, Making Soul/Haciendo Caras","author_name":["Gloria Anzaldúa"],"first_publish_year":1990,"edition_count":4},{"key":"/works/OL15443636W","title":"The handbook of race and adult education","author_name":["Vanessa Sheared"],"first_publish_year":2010,"edition_count":1},{"key":"/works/OL15520257W","title":"The handbook of race and adult education","author_name":["Vanessa Sheared"],"first_publish_year":2010,"edition_count":1},{"key":"/works/OL20830762W","title":"Peter Watts is an Angry Sentient Tumor","subtitle":"Revenge Fantasies and Essays","author_name":["Peter Watts"],"first_publish_year":2019,"edition_count":2},{"key":"/works/OL16797282W","title":"Complete Photo Manual","author_name":["editors of Popular Photography magazine"],"first_publish_year":2012,"edition_count":1},{"key":"/works/OL17043988W","title":"Your Change is coming","author_name":["Antony Douglas"],"first_publish_year":2014,"edition_count":1},{"key":"/works/OL26423716W","title":"Gravity Of Frustration","first_publish_year":2021,"edition_count":1}],"thus spoke zarathustra":[{"key":"/works/OL98130W","title":"Also sprach Zarathustra","subtitle":"Ein Buch für Alle und Keinen","author_name":["Friedrich Nietzsche"],"first_publish_year":1883,"edition_count":555},{"key":"/works/OL30880017W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2021,"edition_count":2},{"key":"/works/OL27530178W","title":"Thus Spoke Zarathustra:(illustarted)","author_name":["Friedrich Nietzsche"],"first_publish_year":2021,"edition_count":2},{"key":"/works/OL19890850W","title":"Nietzsche\u0027s Thus Spoke Zarathustra","author_name":["Douglas Burnham"],"first_publish_year":2010,"edition_count":4},{"key":"/works/OL18623203W","title":"Nietzsche\u0027s Thus spoke Zarathustra","author_name":["James Luchte"],"first_publish_year":2008,"edition_count":5},{"key":"/works/OL32501765W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2005,"edition_count":3},{"key":"/works/OL24528372W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2016,"edition_count":3},{"key":"/works/OL29597837W","title":"Thus Spoke Zarathustra with Jordan B Peterson Lecture Foreword","author_name":["Friedrich Nietzsche","Thomas Common","Leon Trost","Jordan B. Peterson"],"first_publish_year":2018,"edition_count":1},{"key":"/works/OL3752015W","title":"Nietzsche\u0027s teaching","author_name":["Laurence Lampert"],"first_publish_year":1986,"edition_count":4},{"key":"/works/OL30708821W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2020,"edition_count":2},{"key":"/works/OL26347869W","title":"Nietzsche\u0027s \u0027Thus Spoke Zarathustra\u0027","author_name":["Keith Ansell-Pearson","Paul Loeb"],"first_publish_year":2022,"edition_count":2},{"key":"/works/OL20227403W","title":"Leo Strauss on Nietzsche\u0027s Thus Spoke Zarathustra","author_name":["Leo Strauss"],"first_publish_year":2017,"edition_count":2},{"key":"/works/OL17420199W","title":"Thus Spoke Zarathustra A Book For Everyone And No One","author_name":["Friedrich Nietzsche"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL28084215W","title":"Thus Spoke Zarathustra by Friedrich Nietzsche","author_name":["Friedrich Nietzsche"],"first_publish_year":2022,"edition_count":1},{"key":"/works/OL370329W","title":"Zarathustra, the Laughing Prophet","subtitle":"talks on Friedrich Nietzsche\u0027s Thus spoke Zarathustra","author_name":["Bhagwan Rajneesh"],"first_publish_year":1987,"edition_count":2},{"key":"/works/OL40968978W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche","Oskar Topolski"],"first_publish_year":2014,"edition_count":4},{"key":"/works/OL15899842W","title":"Nietzsche\u0027s Thus spoke Zarathustra","author_name":["Douglas Burnham"],"first_publish_year":2010,"edition_count":1},{"key":"/works/OL29134480W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2017,"edition_count":3},{"key":"/works/OL38151299W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2018,"edition_count":3},{"key":"/works/OL40410485W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2015,"edition_count":4},{"key":"/works/OL24696426W","title":"Nietzsche\u0027s Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche","Zakir Hossain"],"first_publish_year":2016,"edition_count":1},{"key":"/works/OL39836418W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2013,"edition_count":3},{"key":"/works/OL15325869W","title":"Asi Hablo Zaratustra / Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":1999,"edition_count":1},{"key":"/works/OL25224624W","title":"Routledge Guidebook to Nietzsche\u0027s Thus Spoke Zarathustra","author_name":["Matthew Meyer"],"first_publish_year":2022,"edition_count":4},{"key":"/works/OL35318963W","title":"Thus Spoke Zarathustra (Signature Classics)","edition_count":1},{"key":"/works/OL40890743W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2016,"edition_count":2},{"key":"/works/OL40023595W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2010,"edition_count":2},{"key":"/works/OL21336001W","title":"Unpublished Fragments from the Period of Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche","Alan D. Schrift","David F. Tinsley","Paul S. Loeb","Duncan Large"],"first_publish_year":2019,"edition_count":4},{"key":"/works/OL36028092W","title":"Nietzsche\u0027s \u0027Thus Spoke Zarathustra\u0027","author_name":["Clancy Martin","Daw-Nay Evans"],"first_publish_year":2014,"edition_count":2},{"key":"/works/OL13664806W","title":"Nietzsche\u0027s epic of the soul","author_name":["T.K. Seung"],"first_publish_year":2005,"edition_count":2},{"key":"/works/OL37873756W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2024,"edition_count":2},{"key":"/works/OL40338967W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2016,"edition_count":2},{"key":"/works/OL41832033W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2018,"edition_count":2},{"key":"/works/OL98160W","title":"The portable Nietzsche","author_name":["Friedrich Nietzsche"],"first_publish_year":1954,"edition_count":17},{"key":"/works/OL35850845W","title":"Ethical Dimension of Love in Friedrich Nietzsche\u0027s Thus Spoke Zarathustra","author_name":["Mirella Lombardo","Claudia Vitale","Emanuele Mariani"],"first_publish_year":2021,"edition_count":2},{"key":"/works/OL32235849W","title":"Chalasitula ru shi shuo","author_name":["Friedrich Nietzsche"],"first_publish_year":1949,"edition_count":1},{"key":"/works/OL28077741W","title":"Thus Spoke Zarathustra(classics Illustrated)","author_name":["Friedrich Nietzsche"],"first_publish_year":2022,"edition_count":2},{"key":"/works/OL30353747W","title":"Thus Spoke Zarathustra","author_name":["José Alberto Morales"],"first_publish_year":2019,"edition_count":1},{"key":"/works/OL41783989W","title":"Thus Spoke Zarathustra","author_name":["Friedrich Nietzsche"],"first_publish_year":2018,"edition_count":1},{"key":"/works/OL12728001W","title":"FLESH OF BEING: ON NIETZSCHE\u0027S THUS SPOKE ZARATHUSTRA","author_name":["DAVID ROSS","David Ross"],"first_publish_year":2006,"edition_count":2}],"all quiet on the western front":[{"key":"/works/OL1209288W","title":"Im Westen nichts Neues","author_name":["Erich Maria Remarque"],"first_publish_year":1928,"edition_count":226},{"key":"/works/OL38898913W","title":"All Quiet on the Western Front","author_name":["Erich Maria Remarque"],"first_publish_year":1956,"edition_count":13},{"key":"/works/OL185403W","title":"Remarque\u0027s All quiet on the western front","author_name":["John Springer White"],"first_publish_year":1966,"edition_count":2},{"key":"/works/OL24208506W","title":"All quiet on the western front and related readings","author_name":["Erich Maria Remarque"],"first_publish_year":2000,"edition_count":1},{"key":"/works/OL29058805W","title":"All Quiet on the Western Front","author_name":["Mary Ellen Snodgrass"],"first_publish_year":2004,"edition_count":1},{"key":"/works/OL19441715W","title":"Erich Maria Remarque\u0027s All quiet on the western front","author_name":["Harold Bloom"],"first_publish_year":2001,"edition_count":1},{"key":"/works/OL17741737W","title":"All quiet on the western front","author_name":["Spark Publishing","SparkNotes"],"first_publish_year":2007,"edition_count":2},{"key":"/works/OL15597652W","title":"All quiet on the western front","author_name":["Brian Murdoch"],"first_publish_year":2010,"edition_count":1},{"key":"/works/OL3904439W","title":"All quiet on the western front","author_name":["Richard Arthur Firda"],"first_publish_year":1993,"edition_count":1},{"key":"/works/OL17727227W","title":"CliffsNotes Remarque\u0027s All quiet on the Western Front","author_name":["Susan Van Kirk"],"first_publish_year":2001,"edition_count":2},{"key":"/works/OL42975781W","title":"all quiet on the western front","author_name":["Erich Maria Remarque"],"first_publish_year":1929,"edition_count":2},{"key":"/works/OL3596546W","title":"All quiet on the western front notes","author_name":["Rollin O. Glaser"],"first_publish_year":1965,"edition_count":1},{"key":"/works/OL43044753W","title":"All Quiet on the Western Front ","author_name":["Erich Maria Remarque"],"first_publish_year":1929,"edition_count":2},{"key":"/works/OL2175505W","title":"\u0027All Quiet On the Western Front\u0027","author_name":["Andrew Kelly"],"first_publish_year":2002,"edition_count":1},{"key":"/works/OL15132547W","title":"All quiet on the western front","subtitle":"notes ...","author_name":["Rollin O. Glaser"],"first_publish_year":1965,"edition_count":1},{"key":"/works/OL21788177W","title":"CliffsNotes on Remarque\u0027s All Quiet on the Western Front","author_name":["Susan Van Kirk"],"first_publish_year":2011,"edition_count":5},{"key":"/works/OL16055017W","title":"Erich Maria Remarque\u0027s All quiet on the western front","author_name":["John Springer White"],"first_publish_year":1998,"edition_count":2},{"key":"/works/OL8605542W","title":"All Quiet on the Western Front","subtitle":"Teacher\u0027s Resource Manual","author_name":["Globe Fearon"],"first_publish_year":1996,"edition_count":2},{"key":"/works/OL43239072W","title":"All Quiet on the Western Front","author_name":["Erich Maria Remarque"],"first_publish_year":1964,"edition_count":4},{"key":"/works/OL37887588W","title":"All Quiet on the Western Front - Unabridged","author_name":["Erich Maria Remarque"],"first_publish_year":2024,"edition_count":2},{"key":"/works/OL14942110W","title":"Erich Maria Remarque\u0027s All quiet on the western front","author_name":["Harold Bloom"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL9682058W","title":"All Quiet on the Western Front","author_name":["Diane Hughes"],"first_publish_year":2005,"edition_count":1},{"key":"/works/OL14941888W","title":"All Quiet on the Western Front","author_name":["Harold Bloom"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL14941889W","title":"All Quiet on the Western Front","author_name":["Harold Bloom"],"first_publish_year":2000,"edition_count":1},{"key":"/works/OL24685555W","title":"Erich Maria Remarque\u0027s All Quiet on the Western Front","author_name":["BookCaps"],"first_publish_year":2013,"edition_count":1},{"key":"/works/OL19637805W","title":"Readings on All Quiet on the Western Front (Greenhaven Press Literary Companion to World Literature)","author_name":["O\u0027Neill, Terry"],"first_publish_year":1999,"edition_count":1},{"key":"/works/OL21185797W","title":"The story behind Erich Maria Remarque\u0027s All quiet on the Western Front","author_name":["Peter Gutierrez"],"first_publish_year":2007,"edition_count":1},{"key":"/works/OL36071124W","title":"All Quiet on the Western Front : Erich Maria Remarque, and Job","author_name":["Helmuth Kiesel"],"first_publish_year":2004,"edition_count":1},{"key":"/works/OL15218993W","title":"All quiet on the western front","subtitle":"notes ...","author_name":["Mary Ellen Snodgrass"],"first_publish_year":1995,"edition_count":1},{"key":"/works/OL39984105W","title":"All Quiet on the Western Front","author_name":["P. Belcher"],"first_publish_year":2012,"edition_count":1},{"key":"/works/OL8960002W","title":"All Quiet on the Western Front","author_name":["James S. Scott"],"first_publish_year":1999,"edition_count":1},{"key":"/works/OL29395228W","title":"All Quiet on the Western Front","edition_count":1},{"key":"/works/OL34604040W","title":"All Quiet on the Western Front","author_name":["Brian Murdoch"],"first_publish_year":2024,"edition_count":1},{"key":"/works/OL35679220W","title":"All Quiet On The Western Front","edition_count":1},{"key":"/works/OL34609631W","title":"All Quiet On The Western Front","edition_count":1},{"key":"/works/OL37933474W","title":"All Quiet on the Western Front","author_name":["Wayne Vansant"],"first_publish_year":2019,"edition_count":1},{"key":"/works/OL38181356W","title":"All Quiet on the Western Front","author_name":["minute"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL42452152W","title":"All Quiet on the Western Front","author_name":["Erich Maria emarque","A. W. Wheen"],"first_publish_year":2025,"edition_count":1},{"key":"/works/OL34556951W","title":"All Quiet on the Western Front.","edition_count":1},{"key":"/works/OL43116413W","title":"All Quiet on the western FRont","author_name":["Erich Marie Remarque"],"first_publish_year":1929,"edition_count":1}],"hopscotch cortazar":[{"key":"/works/OL14860424W","title":"Rayuela","author_name":["Julio Cortázar"],"first_publish_year":1963,"edition_count":129},{"key":"/works/OL25041787W","title":"Hopscotch, Blow-up, We Love Glenda So Much","author_name":["Julio Cortázar"],"first_publish_year":2014,"edition_count":1},{"key":"/works/OL20915221W","title":"Hopscotch, Blow-Up, We Love Glenda So Much","author_name":["Julio Cortázar","Gregory Rabassa","Paul Blackburn","Ilan Stavans"],"first_publish_year":2014,"edition_count":1},{"key":"/works/OL13578590W","title":"Paris in hopscotch","author_name":["Héctor Zampaglione"],"first_publish_year":1998,"edition_count":1},{"key":"/works/OL14942303W","title":"Julio Cortázar","author_name":["Harold Bloom"],"first_publish_year":2004,"edition_count":1},{"key":"/works/OL37176351W","title":"\"Play in the cemetery of the language\"","author_name":["Marianne F. Kaletzky"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL20052252W","title":"Literature class","author_name":["Julio Cortázar"],"first_publish_year":2017,"edition_count":1},{"key":"/works/OL14944330W","title":"New World /New Words","subtitle":"Recent Writing from the Americas, A Bilingual Anthology (Two Lines World Library)","author_name":["Gregory Rabassa"],"first_publish_year":2006,"edition_count":2}],"blindness saramago":[{"key":"/works/OL27420W","title":"Ensaio Sobre a Cegueira","author_name":["José Saramago"],"first_publish_year":1995,"edition_count":43},{"key":"/works/OL7922559W","title":"Blindness (Harvest Book)","author_name":["José Saramago"],"first_publish_year":2000,"edition_count":1},{"key":"/works/OL25681676W","title":"Blindness","author_name":["José Saramago"],"first_publish_year":2013,"edition_count":1},{"key":"/works/OL27360642W","title":"Blindness","author_name":["José Saramago"],"first_publish_year":2013,"edition_count":1},{"key":"/works/OL33699894W","title":"Blindness","author_name":["José Saramago"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL27492461W","title":"Ensayo Sobre la Ceguera / Blindness","author_name":["José Saramago"],"first_publish_year":2022,"edition_count":1},{"key":"/works/OL29319956W","title":"Blindness (film Tie-In)","author_name":["José Saramago"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL34638181W","title":"Blindness (Movie Tie-In)","author_name":["José Saramago"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL21039938W","title":"Saramago\u0027s Labyrinths","author_name":["Rhian Atkin"],"first_publish_year":2012,"edition_count":1},{"key":"/works/OL7922556W","title":"Year of the Death of Ricardo Reis - The Gospel According to Jesus Christ - Blindness [3 Books in One]","author_name":["José Saramago"],"first_publish_year":1999,"edition_count":1},{"key":"/works/OL23299660W","title":"Littérature et scénarios d\u0027aveuglement","author_name":["Laura T. Ilea"],"first_publish_year":2013,"edition_count":1},{"key":"/works/OL43453480W","title":"ʻAl ha-ʻiṿaron","author_name":["José Saramago","Miriam Tivon"],"first_publish_year":2000,"edition_count":1},{"key":"/works/OL44391503W","title":"Kwêrî","author_name":["José Saramago","Selaḧeddînî Aştî"],"first_publish_year":2001,"edition_count":1},{"key":"/works/OL21885963W","title":"Study Guide The Lucifer Effect by Philip G. Zimbardo","author_name":["SuperSummary"],"first_publish_year":2019,"edition_count":301},{"key":"/works/OL33048214W","title":"Blanco","author_name":["Stefano De Luigi"],"first_publish_year":2010,"edition_count":1},{"key":"/works/OL23330833W","title":"Cegueira, um ensaio","author_name":["Fernando Meirelles"],"first_publish_year":2010,"edition_count":1},{"key":"/works/OL16577487W","title":"Seeing politics otherwise","author_name":["Patricia I. Vieira"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL2201127W","title":"Short Stories for Students","author_name":["Kathleen Wilson","Jennifer Smith","David Galens","Ira Mark Milne","Tim Akers","Carol Ullmann","Sara Constantakis","Michael L. LaBlanc","Jerry Moore","Timothy J. Sisler","Anne Marie Hacht"],"first_publish_year":2010,"edition_count":3},{"key":"/works/OL32667699W","title":"La ceguera y la mirada como representaciones metafóricas en la literatura","author_name":["Óscar Gerardo Alvarado Vega"],"first_publish_year":2013,"edition_count":1},{"key":"/works/OL20031317W","title":"Rio noir","author_name":["Tony Bellotto","Clifford E. Landers"],"first_publish_year":2014,"edition_count":2},{"key":"/works/OL18636146W","title":"At the crossroads of art and religion","author_name":["Hetty Zock"],"first_publish_year":2008,"edition_count":2}],"do androids dream of electric sheep":[{"key":"/works/OL2172356W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"],"first_publish_year":1968,"edition_count":90},{"key":"/works/OL20262345W","title":"Do Androids Dream of Electric Sheep Omnibus","author_name":["Philip K. Dick"],"first_publish_year":2015,"edition_count":2},{"key":"/works/OL15729471W","title":"Do Androids Dream of Electric Sheep? Vol. 1","author_name":["Philip K. Dick"],"first_publish_year":2009,"edition_count":1},{"key":"/works/OL28816518W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"],"first_publish_year":2013,"edition_count":1},{"key":"/works/OL17831868W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"]},{"key":"/works/OL28771187W","title":"Cacciatore di androidi","author_name":["Philip K. Dick"],"first_publish_year":1986,"edition_count":1},{"key":"/works/OL31146497W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"],"first_publish_year":2010,"edition_count":2},{"key":"/works/OL15729472W","title":"Do Androids Dream of Electric Sheep? Vol. 2","author_name":["Philip K. Dick"],"first_publish_year":2010,"edition_count":2},{"key":"/works/OL17931075W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"]},{"key":"/works/OL39974269W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip Dick"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL8564740W","title":"Retrofitting Blade Runner","author_name":["Judith B. Kerman"],"first_publish_year":1991,"edition_count":4},{"key":"/works/OL42573286W","title":"仿生人会梦见电子羊吗?","author_name":["菲利普·迪克"],"first_publish_year":2024,"edition_count":1},{"key":"/works/OL15729480W","title":"Do Androids Dream of Electric Sheep? Vol. 3","author_name":["Philip K. Dick"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL32437664W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"]},{"key":"/works/OL19948147W","title":"Do androids dream of electric sheep? Dust to Dust","author_name":["Philip K. Dick"],"first_publish_year":2011,"edition_count":2},{"key":"/works/OL46327199W","title":"Palkkionmetsästäjä","author_name":["Philip K. Dick","Kari Nenonen","Kustannus Jalava"],"first_publish_year":1989,"edition_count":1},{"key":"/works/OL36431174W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"],"first_publish_year":2022,"edition_count":2},{"key":"/works/OL37247030W","title":"Do Androids Dream of Electric Sheep? (Chinese Edition)","edition_count":1},{"key":"/works/OL15729482W","title":"Do Androids Dream of Electric Sheep? Vol. 4","author_name":["Philip K. Dick"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL15729483W","title":"Do Androids Dream of Electric Sheep? Vol. 5","author_name":["Philip K. Dick"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL24349740W","title":"Do Androids Dream of Electric Sheep? Vol. 1","author_name":["Philip K. Dick"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL36573332W","title":"Science Fiction Analysis Philip K. Dick\u0027s Do Androids Dream of Electric Sheep?","author_name":["Michael Kratky"],"first_publish_year":2007,"edition_count":1},{"key":"/works/OL28560511W","title":"Study Guide for Philip K. Dick\u0027s Do Androids Dream of Electric Sheep?","author_name":["Course Hero"],"first_publish_year":2021,"edition_count":1},{"key":"/works/OL24799969W","title":"A Study Guide for PhilipK. Dick\u0027s Do Androids Dream of Electric Sheep?","author_name":["Gale Cengage Learning"],"first_publish_year":2017,"edition_count":1},{"key":"/works/OL31632042W","title":"Do Androids Dream of Electric Sheep?","author_name":["Philip K. Dick"]},{"key":"/works/OL36706749W","title":"The Differences between Humans and Androids in Philip K. Dick\u0027s \"Do Androids Dream of Electric Sheep?\"","author_name":["J. J"],"first_publish_year":2018,"edition_count":1},{"key":"/works/OL20272454W","title":"GradeSaver  ClassicNotes","author_name":["Lane Davis"],"first_publish_year":2010,"edition_count":3},{"key":"/works/OL36680442W","title":"Dreams of Lost Humanity? a Marxist Analysis of Do Androids Dream of Electric Sheep? by Philip K. Dick","author_name":["Martin Lausten"],"first_publish_year":2016,"edition_count":1},{"key":"/works/OL2172507W","title":"Four novels of the 1960s","author_name":["Philip K. Dick"],"first_publish_year":2007,"edition_count":4},{"key":"/works/OL37896228W","title":"Read a Great Movie Collection (The Postman Always Rings Twice, The Bourne Identity, Double Indemnity, The Maltese Falcon, Hombre , Minority Report , The Hound of the Baskervilles, The Pianist , The Grifters , Do Androids Dream of Electric Sheep? (Filmed as Bladerunner)) (The Postman Always Rings Twice, The Bourne Identity, Double Indemnity, The Maltese Falcon, Hombre , Minority Report , The Hound ","first_publish_year":2012,"edition_count":1},{"key":"/works/OL34059769W","title":"E.I. #39 - Earth Invasion","author_name":["Hannibal Tabu","Neal Yamamoto","Josephine Roberts","Nate Wunderman"],"first_publish_year":2022,"edition_count":1},{"key":"/works/OL9353974W","title":"Philip K. Dick","author_name":["Lejla Kucukalic"],"first_publish_year":2008,"edition_count":9},{"key":"/works/OL16134253W","title":"The twisted worlds of Philip K. Dick","author_name":["Umberto Rossi"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL17102097W","title":"The Philip K. Dick Collection","author_name":["Philip K. Dick"],"first_publish_year":2009,"edition_count":1},{"key":"/works/OL20027264W","title":"Environments in science fiction","author_name":["Susan M. Bernardo"],"first_publish_year":2014,"edition_count":2},{"key":"/works/OL15201539W","title":"I think I am","subtitle":"Philip K. Dick","author_name":["Laurence A. Rickels"],"first_publish_year":2010,"edition_count":2},{"key":"/works/OL43174829W","title":"Dystopian States of America","author_name":["Matthew B. Hill"],"first_publish_year":2023,"edition_count":1},{"key":"/works/OL20046779W","title":"Literary wonderlands","author_name":["Laura Miller"],"first_publish_year":2016,"edition_count":2},{"key":"/works/OL26573105W","title":"The Human Future?","author_name":["Stefan Lampadius"],"first_publish_year":2020,"edition_count":1},{"key":"/works/OL19616559W","title":"Novels for students","author_name":["Marie Rose Napierkowski"],"first_publish_year":1999,"edition_count":1}],"freire":[{"key":"/works/OL1870556W","title":"Pedagogia do Oprimido","author_name":["Paulo Freire"],"first_publish_year":1967,"edition_count":19},{"key":"/works/OL1870486W","title":"Education For Critical Consciousness (Continuum Impacts)","author_name":["Paulo Freire","Freire"],"first_publish_year":1967,"edition_count":21},{"key":"/works/OL1870518W","title":"Pedagogy of the Oppressed","author_name":["Paulo Freire"],"first_publish_year":1970,"edition_count":9},{"key":"/works/OL566718W","title":"Paulo Freire","author_name":["United States Catholic Conference."],"first_publish_year":1974,"edition_count":1},{"key":"/works/OL17903397W","title":"The Redemption of Darius Sterne","author_name":["Carole Mortimer","Catalina Freire Hernández"],"first_publish_year":2015,"edition_count":11},{"key":"/works/OL1010185W","title":"Ordem médica e norma familiar","author_name":["Jurandir Freire Costa"],"first_publish_year":1979,"edition_count":3},{"key":"/works/OL21131979W","title":"Paulo Freire","author_name":["Peter Leonard","Peter McLaren"],"first_publish_year":1993,"edition_count":9},{"key":"/works/OL1870547W","title":"Pedagogy of Freedom","author_name":["Paulo Freire"],"first_publish_year":2000,"edition_count":3},{"key":"/works/OL1870548W","title":"Pedagogy of hope","subtitle":"reliving Pedagogy of the oppressed","author_name":["Paulo Freire"],"first_publish_year":1994,"edition_count":3},{"key":"/works/OL1870552W","title":"The Politics of Education","subtitle":"culture, power, and liberation","author_name":["Paulo Freire"],"first_publish_year":1984,"edition_count":4},{"key":"/works/OL20709551W","title":"Pedagogia do Oprimido","author_name":["Paulo Freire"],"first_publish_year":2011,"edition_count":1},{"key":"/works/OL1870551W","title":"Pedagogia del Oprimido","author_name":["Paulo Freire"],"first_publish_year":1970,"edition_count":6},{"key":"/works/OL1870553W","title":"Cultural action for freedom","author_name":["Paulo Freire"],"first_publish_year":1970,"edition_count":5},{"key":"/works/OL3506725W","title":"Paulo Freire","author_name":["John L. Elias"],"first_publish_year":1993,"edition_count":2},{"key":"/works/OL19742237W","title":"El chico de la flecha","author_name":["Espido Freire"],"first_publish_year":2016,"edition_count":1},{"key":"/works/OL18218410W","title":"Paulo Freire","author_name":["Moacir Gadotti","Ana Maria Araújo Freire"],"first_publish_year":1996,"edition_count":3},{"key":"/works/OL16132250W","title":"Paulo Freire","author_name":["James D. Kirylo"],"first_publish_year":2010,"edition_count":7},{"key":"/works/OL1756533W","title":"Educação ambiental","author_name":["Genebaldo Freire Dias"],"first_publish_year":1992,"edition_count":2},{"key":"/works/OL1870546W","title":"Pedagogia da esperança","subtitle":"um reencontro com a Pedagogia do oprimido","author_name":["Paulo Freire"],"first_publish_year":1992,"edition_count":3},{"key":"/works/OL3418426W","title":"Reinventing Paulo Freire","author_name":["Antonia Darder"],"first_publish_year":2002,"edition_count":7},{"key":"/works/OL3144735W","title":"Paulo Freire","author_name":["Armando Bandera"],"first_publish_year":1981,"edition_count":1},{"key":"/works/OL27805771W","title":"Paulo Freire","author_name":["Peter Roberts"],"first_publish_year":2022,"edition_count":5},{"key":"/works/OL21296006W","title":"Paulo Freire and the Curriculum","author_name":["Georgios Grollios","Henry A. Giroux","Panayota Gounari","Donaldo Macedo"],"first_publish_year":2015,"edition_count":5},{"key":"/works/OL1870538W","title":"Learning to question","subtitle":"a pedagogy of liberation","author_name":["Paulo Freire","Antonio Faundez"],"first_publish_year":1989,"edition_count":3},{"key":"/works/OL1870539W","title":"Literacy","subtitle":"Reading the Word and the World","author_name":["Paulo Freire","Donaldo Macedo"],"first_publish_year":1987,"edition_count":8},{"key":"/works/OL1927586W","title":"Gramsci, Freire, and adult education","author_name":["Peter Mayo"],"first_publish_year":1999,"edition_count":1},{"key":"/works/OL18284643W","title":"Paulo Freire","first_publish_year":1970,"edition_count":1},{"key":"/works/OL1844351W","title":"Radical heroes","author_name":["Diana Coben"],"first_publish_year":1998,"edition_count":7},{"key":"/works/OL17516145W","title":"Paulo Freire Encyclopedia","author_name":["Danilo R. Streck"],"first_publish_year":2012,"edition_count":1},{"key":"/works/OL2669730W","title":"The texts of Paulo Freire","author_name":["Paul V. Taylor"],"first_publish_year":1993,"edition_count":1},{"key":"/works/OL27558388W","title":"Bell Hooks \u0026 Paulo Freire","author_name":["Benton Fazzolari"],"first_publish_year":2022,"edition_count":1},{"key":"/works/OL26415542W","title":"Pedagogia da Autonomia - Edicao especial","author_name":["Paulo Freire"],"first_publish_year":2019,"edition_count":1},{"key":"/works/OL2126797W","title":"Estratégia","author_name":["Adriano Freire"],"first_publish_year":1997,"edition_count":1},{"key":"/works/OL21096495W","title":"Paulo Freire","author_name":["Michael A. Peters","Tina Besley"],"first_publish_year":2014,"edition_count":5},{"key":"/works/OL18325827W","title":"Paulo Freire e a educação brasileira","first_publish_year":1982,"edition_count":1},{"key":"/works/OL20175854W","title":"The Student Guide to Freire\u0027s \u0027Pedagogy of the Oppressed\u0027","author_name":["Antonia Darder"],"first_publish_year":2018,"edition_count":6},{"key":"/works/OL21251804W","title":"Freire and Education","author_name":["Antonia Darder"],"first_publish_year":2014,"edition_count":6},{"key":"/works/OL15042678W","title":"We Make the Road by Walking","subtitle":"Conversations on Education and Social Change","author_name":["Paulo Freire"],"first_publish_year":1991,"edition_count":2},{"key":"/works/OL1870554W","title":"Cartas à Guiné-Bissau","subtitle":"the letters to Guinea-Bissau","author_name":["Paulo Freire"],"first_publish_year":1977,"edition_count":7},{"key":"/works/OL21081090W","title":"Pedagogy of the Heart","author_name":["Paulo Freire"],"first_publish_year":1998,"edition_count":3}],"fanon":[{"key":"/works/OL31677379W","title":"Damnés de la terre","author_name":["Frantz Fanon","Frantz Fanon"],"first_publish_year":1961,"edition_count":84},{"key":"/works/OL1323771W","title":"Peau Noire, Masques Blancs","author_name":["Frantz Fanon","Richard Philcox","Anthony Appiah"],"first_publish_year":1952,"edition_count":52},{"key":"/works/OL1323770W","title":"An v de la révolution algérienne","author_name":["Frantz Fanon"],"first_publish_year":1959,"edition_count":34},{"key":"/works/OL1323777W","title":"Pour la révolution africaine","author_name":["Frantz Fanon"],"first_publish_year":1900,"edition_count":24},{"key":"/works/OL3936742W","title":"Frantz Fanon","author_name":["David Macey"],"first_publish_year":2000,"edition_count":6},{"key":"/works/OL5839745W","title":"Frantz Fanon","author_name":["Alice Cherki"],"first_publish_year":2000,"edition_count":2},{"key":"/works/OL7308550W","title":"Fanon","author_name":["Peter Geismar"],"first_publish_year":1971,"edition_count":7},{"key":"/works/OL3296390W","title":"Frantz Fanon","author_name":["Irene L. Gendzier"],"first_publish_year":1973,"edition_count":7},{"key":"/works/OL8094690W","title":"Frantz Fanon","author_name":["Alessandrini","Anthony C. Alessandrini"],"first_publish_year":1999,"edition_count":8},{"key":"/works/OL646386W","title":"Fanon","author_name":["David Caute"],"first_publish_year":1970,"edition_count":7},{"key":"/works/OL7319119W","title":"Frantz Fanon","author_name":["Renate Zahar"],"first_publish_year":1975,"edition_count":3},{"key":"/works/OL15090630W","title":"Forms of Fanonism","subtitle":"Frantz Fanon\u0027s critical theory and the dialectics of decolonization","author_name":["Reiland Rabaka"],"first_publish_year":2010,"edition_count":5},{"key":"/works/OL22292588W","title":"Frantz Fanon","author_name":["Frédéric Ciriez","Romain Lamy"],"first_publish_year":2020,"edition_count":3},{"key":"/works/OL3389672W","title":"Fanon","author_name":["Adele Jinadu","L. Adele. Jinadu","L. Adele Jinadu"],"first_publish_year":1980,"edition_count":11},{"key":"/works/OL8853938W","title":"Fanon","author_name":["Renee T. White","Lewis R. Gordon","T. Denean Sharpley-Whiting"],"first_publish_year":1996,"edition_count":3},{"key":"/works/OL37535550W","title":"The Rebel\u0027s Clinic","author_name":["Adam Shatz"],"first_publish_year":2024,"edition_count":6},{"key":"/works/OL20918136W","title":"Great Ideas Concerning Violence","author_name":["Frantz Fanon"],"first_publish_year":2008,"edition_count":1},{"key":"/works/OL4284331W","title":"The Fact of Blackness","subtitle":"Frantz Fanon and Visual Representation","author_name":["Alan Read"],"first_publish_year":1996,"edition_count":3},{"key":"/works/OL18447495W","title":"Frantz Fanon\u0027s Black skin, white masks","author_name":["Maxim Silverman"],"first_publish_year":2005,"edition_count":1},{"key":"/works/OL5955170W","title":"Fanon","author_name":["Nigel C. Gibson"],"first_publish_year":2003,"edition_count":6},{"key":"/works/OL20308293W","title":"Frantz Fanon","author_name":["Peter Hudis"],"first_publish_year":2015,"edition_count":3},{"key":"/works/OL20807525W","title":"Decolonizing Madness","author_name":["Frantz Fanon","Nigel Gibson","Lisa Damon","Roberto Beneduce","Alice Cherki"],"first_publish_year":2016,"edition_count":2},{"key":"/works/OL42832949W","title":"A dying colonialism","author_name":["Frantz Fanon"],"first_publish_year":1965,"edition_count":2},{"key":"/works/OL5955169W","title":"Rethinking Fanon","author_name":["Nigel C. Gibson"],"first_publish_year":1999,"edition_count":3},{"key":"/works/OL25755327W","title":"Arendt Fanon and Political Violence in Islam","author_name":["Patrycja Sasnal"],"first_publish_year":2019,"edition_count":6},{"key":"/works/OL16694831W","title":"Frantz Fanon","author_name":["David Macey"],"first_publish_year":2012,"edition_count":1},{"key":"/works/OL221216W","title":"Frantz Fanon","author_name":["Patrick Ehlen"],"first_publish_year":2000,"edition_count":3},{"key":"/works/OL25750896W","title":"Frantz Fanon\u0027s Psychotherapeutic Approaches to Clinical Work","author_name":["Lou Turner","Helen Neville"],"first_publish_year":2019,"edition_count":5},{"key":"/works/OL646373W","title":"Frantz Fanon","author_name":["David Caute"],"first_publish_year":1970,"edition_count":6},{"key":"/works/OL21147541W","title":"Frantz Fanon, Postcolonialism and the Ethics of Difference","author_name":["Azzedine Haddour"],"first_publish_year":2019,"edition_count":5},{"key":"/works/OL1828947W","title":"Fanon","author_name":["John Edgar Wideman"],"first_publish_year":2008,"edition_count":2},{"key":"/works/OL13607316W","title":"FANON: THE POSTCOLONIAL IMAGINATION","author_name":["NIGEL C. GIBSON"],"edition_count":1},{"key":"/works/OL24466657W","title":"Fanon, Phenomenology and Psychology","author_name":["Leswin Laubscher","Derek Hook","Miraj U. Desai"],"first_publish_year":2021,"edition_count":5},{"key":"/works/OL21728315W","title":"Fanon","author_name":["John Edgar Wideman"],"first_publish_year":2010,"edition_count":4},{"key":"/works/OL25208444W","title":"Wretched of the Earth","author_name":["Riley Quinn"],"first_publish_year":2017,"edition_count":5},{"key":"/works/OL17509415W","title":"Frantz Fanon","author_name":["Pramod K. Nayar"],"first_publish_year":2012,"edition_count":2},{"key":"/works/OL3843564W","title":"Frantz Fanon","author_name":["Emmanuel Hansen"],"first_publish_year":1977,"edition_count":2},{"key":"/works/OL21574155W","title":"Frantz Fanon","author_name":["Christopher J. Lee"],"first_publish_year":2015,"edition_count":2},{"key":"/works/OL26742428W","title":"Frantz Fanon","author_name":["Pramod K. Nayar"],"first_publish_year":2012,"edition_count":4},{"key":"/works/OL1323775W","title":"The Fanon reader","author_name":["Frantz Fanon"],"first_publish_year":2006,"edition_count":2}]};
  const B1LIVE_EN = {"black skin white masks":{"/works/OL1323771W":"Black skin white masks","/works/OL18447495W":"Frantz Fanon\u0027s Black skin, white masks","/works/OL25189470W":"Black Skin, White Masks","/works/OL36841144W":"Get Political","/works/OL29322659W":"Analysis of Frantz Fanon\u0027s Black Skin, White Masks","/works/OL26327804W":"Frantz Fanon\u0027s \u0027Black Skin, White Masks\u0027","/works/OL21044320W":"Frantz Fanon\u0027s Black Skin White Masks","/works/OL8376594W":"Frantz Fanon\u0027s \u0027Black Skin, White Masks\u0027 (Texts in Culture)","/works/OL28575824W":"Study Guide for Frantz Fanon\u0027s Black Skin, White Masks","/works/OL25240003W":"White Skins/Black Masks","/works/OL3750058W":"White skins/Black masks","/works/OL16162031W":"African Identity in Post-Apartheid Public Architecture","/works/OL8091509W":"White Skin/Black Masks","/works/OL29666529W":"Barack OBAMA","/works/OL16162032W":"African identity in post-apartheid public architecture","/works/OL40211844W":"Organic All-Natural Skin Products to Make at Home for Healthy Glowing Skin","/works/OL24321078W":"Identitti","/works/OL16596128W":"Kissing the mask","/works/OL30585691W":"Tattoo Coloring Book for Adults","/works/OL30941617W":"Tatto Coloring Book for Adult","/works/OL22925032W":"Viewpoints","/works/OL18007170W":"Contested terrains and constructed categories","/works/OL19979961W":"Francophone cultures through film","/works/OL32078754W":"Littérature, sciences sociales et didactique des langues","/works/OL16148464W":"Plantation memories","/works/OL7869005W":"The ugly-girl papers","/works/OL16028709W":"Making Face, Making Soul/Haciendo Caras","/works/OL32548386W":"The Platypus review reader","/works/OL16797282W":"Complete Photo Manual","/works/OL20830762W":"Peter Watts is an Angry Sentient Tumor","/works/OL15443636W":"The handbook of race and adult education","/works/OL15520257W":"The handbook of race and adult education","/works/OL17043988W":"Your Change is coming"},"thus spoke zarathustra":{"/works/OL98130W":"Thus Spoke Zarathustra","/works/OL30880017W":"Thus Spoke Zarathustra","/works/OL27530178W":"Thus Spoke Zarathustra (Illustarted)","/works/OL19890850W":"Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL18623203W":"Nietzsche\u0027s Thus spoke Zarathustra","/works/OL32501765W":"Thus Spoke Zarathustra","/works/OL29597837W":"Thus Spoke Zarathustra with Jordan B Peterson Lecture Foreword","/works/OL3752015W":"Nietzsche\u0027s teaching","/works/OL30708821W":"Thus Spoke Zarathustra","/works/OL26347869W":"Nietzsche\u0027s \u0027Thus Spoke Zarathustra\u0027","/works/OL20227403W":"Leo Strauss on Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL17420199W":"Thus Spoke Zarathustra A Book For Everyone And No One","/works/OL28084215W":"Thus Spoke Zarathustra by Friedrich Nietzsche","/works/OL370329W":"Zarathustra, the laughing prophet","/works/OL40968978W":"Thus Spoke Zarathustra","/works/OL15899842W":"Nietzsche\u0027s Thus spoke Zarathustra","/works/OL29134480W":"Thus Spoke Zarathustra","/works/OL38151299W":"Thus Spoke Zarathustra","/works/OL40410485W":"Thus Spoke Zarathustra","/works/OL39836418W":"Thus Spoke Zarathustra","/works/OL25224624W":"Routledge Guidebook to Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL40890743W":"Thus Spoke Zarathustra","/works/OL40023595W":"Thus Spoke Zarathustra","/works/OL21336001W":"Unpublished Fragments from the Period of Thus Spoke Zarathustra","/works/OL36028092W":"Nietzsche\u0027s \u0027Thus Spoke Zarathustra\u0027","/works/OL13664806W":"Nietzsche\u0027s Epic of the Soul","/works/OL37873756W":"Thus Spoke Zarathustra","/works/OL40338967W":"Thus Spoke Zarathustra","/works/OL41832033W":"Thus Spoke Zarathustra","/works/OL98160W":"The portable Nietzsche","/works/OL35850845W":"Ethical Dimension of Love in Friedrich Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL28077741W":"Thus Spoke Zarathustra(classics Illustrated)","/works/OL30353747W":"Thus Spoke Zarathustra","/works/OL41783989W":"Thus Spoke Zarathustra","/works/OL12728001W":"FLESH OF BEING: ON NIETZSCHE\u0027S THUS SPOKE ZARATHUSTRA."},"all quiet on the western front":{"/works/OL1209288W":"All Quiet on the Western Front","/works/OL38898913W":"All Quiet on the Western Front","/works/OL185403W":"Remarque\u0027s All quiet on the western front","/works/OL24208506W":"All quiet on the western front and related readings","/works/OL29058805W":"All Quiet on the Western Front","/works/OL19441715W":"Erich Maria Remarque\u0027s All quiet on the western front","/works/OL17741737W":"All quiet on the western front","/works/OL15597652W":"All quiet on the western front","/works/OL3904439W":"All quiet on the western front","/works/OL17727227W":"CliffsNotes Remarque\u0027s All quiet on the Western Front","/works/OL42975781W":"all quiet on the western front","/works/OL3596546W":"All quiet on the western front notes.","/works/OL43044753W":"All Quiet on the Western Front ","/works/OL2175505W":"\u0027All Quiet On the Western Front\u0027","/works/OL21788177W":"Cliffsnotes on Remarque\u0027s All Quiet on the Western Front","/works/OL16055017W":"Erich Maria Remarque\u0027s All quiet on the western front","/works/OL8605542W":"All Quiet on the Western Front (Pacemaker Classics)","/works/OL43239072W":"All Quiet on the Western Front","/works/OL37887588W":"All Quiet on the Western Front - Unabridged","/works/OL14942110W":"Erich Maria Remarque\u0027s All quiet on the western front","/works/OL9682058W":"All Quiet on the Western Front","/works/OL14941888W":"All Quiet on the Western Front","/works/OL14941889W":"All Quiet on the Western Front","/works/OL24685555W":"Erich Maria Remarque\u0027s All Quiet on the Western Front","/works/OL19637805W":"Readings on All quiet on the western front","/works/OL21185797W":"The story behind Erich Maria Remarque\u0027s All quiet on the Western Front","/works/OL36071124W":"All Quiet on the Western Front : Erich Maria Remarque, and Job","/works/OL15218993W":"All quiet on the western front","/works/OL39984105W":"All Quiet on the Western Front","/works/OL8960002W":"All Quiet on the Western Front","/works/OL37933474W":"All Quiet on the Western Front","/works/OL38181356W":"All Quiet on the Western Front","/works/OL42452152W":"All Quiet on the Western Front","/works/OL43116413W":"All Quiet on the western FRont"},"hopscotch cortazar":{"/works/OL14860424W":"Hopscotch","/works/OL25041787W":"Hopscotch, Blow-up, We Love Glenda So Much","/works/OL13578590W":"Paris in hopscotch","/works/OL14942303W":"Julio Cortázar","/works/OL37176351W":"\"Play in the cemetery of the language\"","/works/OL20052252W":"Literature class","/works/OL14944330W":"New world, new words, recent writing from the Americas"},"blindness saramago":{"/works/OL27420W":"Blindness","/works/OL7922559W":"Blindness (Harvest Book)","/works/OL25681676W":"Blindness","/works/OL27360642W":"Blindness","/works/OL29319956W":"Blindness (film Tie-In)","/works/OL21039938W":"Saramago\u0027s Labyrinths","/works/OL7922556W":"Year of the Death of Ricardo Reis - The Gospel According to Jesus Christ - Blindness [3 Books in One]","/works/OL21885963W":"Study Guide","/works/OL2201127W":"Short stories for students","/works/OL33048214W":"Blanco","/works/OL23330833W":"Cegueira, um ensaio","/works/OL20031317W":"Rio noir","/works/OL16577487W":"Seeing politics otherwise","/works/OL18636146W":"At the crossroads of art and religion"},"do androids dream of electric sheep":{"/works/OL2172356W":"Blade runner","/works/OL20262345W":"Do Androids Dream of Electric Sheep Omnibus","/works/OL28816518W":"Do Androids Dream of Electric Sheep?","/works/OL31146497W":"Do Androids Dream of Electric Sheep?","/works/OL15729472W":"Do Androids Dream of Electric Sheep? Vol. 2","/works/OL8564740W":"Retrofitting Blade Runner","/works/OL39974269W":"Do Androids Dream of Electric Sheep?","/works/OL19948147W":"Do Androids Dream of Electric Sheep","/works/OL15729482W":"Do Androids Dream of Electric Sheep? Vol. 4","/works/OL15729483W":"Do Androids Dream of Electric Sheep? Vol. 5","/works/OL36573332W":"Science Fiction Analysis Philip K. Dick\u0027s Do Androids Dream of Electric Sheep?","/works/OL28560511W":"Study Guide for Philip K. Dick\u0027s Do Androids Dream of Electric Sheep?","/works/OL36680442W":"Dreams of Lost Humanity? a Marxist Analysis of Do Androids Dream of Electric Sheep? by Philip K. Dick","/works/OL2172507W":"Four novels of the 1960s","/works/OL34059769W":"E.I. #39 - Earth Invasion","/works/OL9353974W":"Philip K. Dick","/works/OL16134253W":"The twisted worlds of Philip K. Dick","/works/OL17102097W":"The Philip K. Dick Collection","/works/OL20027264W":"Environments in science fiction","/works/OL15201539W":"I think I am","/works/OL20046779W":"Literary wonderlands","/works/OL43174829W":"Dystopian States of America","/works/OL26573105W":"The Human Future?","/works/OL19616559W":"Novels for Students"},"freire":{"/works/OL1870556W":"Pedagogy of the Oppressed","/works/OL1870486W":"Education for critical consciousness","/works/OL1870518W":"Pedagogy of the Oppressed","/works/OL566718W":"Paulo Freire.","/works/OL17903397W":"The redemption of Darius Sterne","/works/OL1870547W":"Pedagogy of Freedom","/works/OL21131979W":"Paulo Freire","/works/OL1870548W":"Pedagogy of hope","/works/OL1870552W":"The politics of education","/works/OL1870553W":"Cultural action for freedom","/works/OL3506725W":"Paulo Freire","/works/OL16132250W":"Paulo Freire","/works/OL3418426W":"Reinventing Paulo Freire","/works/OL27805771W":"Paulo Freire","/works/OL1870538W":"Learning to question","/works/OL21296006W":"Paulo Freire and the Curriculum","/works/OL1870539W":"Literacy","/works/OL1927586W":"Gramsci, Freire, and adult education","/works/OL18284643W":"Paulo Freire.","/works/OL1844351W":"Radical heroes","/works/OL2669730W":"The texts of Paulo Freire","/works/OL17516145W":"Paulo Freire Encyclopedia","/works/OL27558388W":"Bell Hooks \u0026 Paulo Freire","/works/OL21096495W":"Paulo Freire","/works/OL15042678W":"We Make the Road by Walking","/works/OL20175854W":"Student Guide to Freire\u0027s \u0027Pedagogy of the Oppressed\u0027","/works/OL21251804W":"Freire and Education","/works/OL1870554W":"Pedagogy in process","/works/OL21081090W":"Pedagogy of the Heart"},"fanon":{"/works/OL31677379W":"The wretched of the earth","/works/OL1323771W":"Black skin white masks","/works/OL1323770W":"Dying Colonialism","/works/OL1323777W":"Toward the African revolution","/works/OL3936742W":"Frantz Fanon","/works/OL5839745W":"Frantz Fanon","/works/OL7308550W":"Fanon.","/works/OL3296390W":"Frantz Fanon","/works/OL8094690W":"Frantz Fanon","/works/OL646386W":"Fanon","/works/OL7319119W":"Frantz Fanon","/works/OL15090630W":"Forms of Fanonism","/works/OL3389672W":"Fanon","/works/OL8853938W":"Fanon","/works/OL37535550W":"Rebel\u0027s Clinic","/works/OL4284331W":"The Fact of Blackness","/works/OL18447495W":"Frantz Fanon\u0027s Black skin, white masks","/works/OL5955170W":"Fanon","/works/OL20308293W":"Frantz Fanon","/works/OL20807525W":"Decolonizing Madness","/works/OL42832949W":"A Dying Colonialism : Written by Frantz Fanon, 1965 Edition, Publisher","/works/OL25755327W":"Arendt, Fanon and Political Violence in Islam","/works/OL5955169W":"Rethinking Fanon","/works/OL16694831W":"Frantz Fanon","/works/OL221216W":"Frantz Fanon","/works/OL25750896W":"Frantz Fanon\u0027s Psychotherapeutic Approaches to Clinical Work","/works/OL646373W":"Frantz Fanon.","/works/OL21147541W":"Frantz Fanon, Postcolonialism and the Ethics of Difference","/works/OL1828947W":"Fanon","/works/OL24466657W":"Fanon, Phenomenology and Psychology","/works/OL25208444W":"Analysis of Frantz Fanon\u0027s","/works/OL21728315W":"Fanon","/works/OL17509415W":"Frantz Fanon","/works/OL3843564W":"Frantz Fanon","/works/OL21574155W":"Frantz Fanon","/works/OL26742428W":"Frantz Fanon","/works/OL1323775W":"FANON READER; ED. BY AZZEDINE HADDOUR."}};
  // and the second call in its earlier form (no typed words: key:(...) language:eng), as the code at eac3709 makes it,
  // captured the same day: the English edition Open Library picked per work.
  const B1LIVE_EN_PLAIN = {"/works/OL1323771W":"Black skin white masks","/works/OL30585691W":"Tattoo Coloring Book for Adults","/works/OL30941617W":"Tatto Coloring Book for Adult","/works/OL7869005W":"The ugly-girl papers","/works/OL16028709W":"Making Face, Making Soul/Haciendo Caras","/works/OL24321078W":"Identitti","/works/OL16148464W":"Plantation Memories","/works/OL18447495W":"Frantz Fanon\u0027s Black skin, white masks","/works/OL16162031W":"African Identity in Post-Apartheid Public Architecture","/works/OL3750058W":"White skins/Black masks","/works/OL25240003W":"White Skins/Black Masks","/works/OL25189470W":"Black Skin, White Masks","/works/OL18007170W":"Contested terrains and constructed categories","/works/OL36841144W":"Get Political","/works/OL16797282W":"Complete Photo Manual","/works/OL29322659W":"Analysis of Frantz Fanon\u0027s Black Skin, White Masks","/works/OL8091509W":"White Skin/Black Masks","/works/OL40211844W":"Organic All-Natural Skin Products to Make at Home for Healthy Glowing Skin","/works/OL20830762W":"Peter Watts is an Angry Sentient Tumor","/works/OL8376594W":"Frantz Fanon\u0027s \u0027Black Skin, White Masks\u0027 (Texts in Culture)","/works/OL28575824W":"Study Guide for Frantz Fanon\u0027s Black Skin, White Masks","/works/OL29666529W":"Barack OBAMA","/works/OL26327804W":"Frantz Fanon\u0027s \u0027Black Skin, White Masks\u0027","/works/OL15443636W":"The handbook of race and adult education","/works/OL15520257W":"The handbook of race and adult education","/works/OL16596128W":"Kissing the mask","/works/OL16162032W":"African identity in post-apartheid public architecture","/works/OL17043988W":"Your Change is coming","/works/OL32548386W":"The Platypus review reader","/works/OL22925032W":"Viewpoints","/works/OL21044320W":"Frantz Fanon\u0027s Black Skin White Masks","/works/OL32078754W":"Littérature, sciences sociales et didactique des langues","/works/OL19979961W":"Francophone cultures through film","/works/OL98130W":"Thus spake Zarathustra","/works/OL98160W":"The portable Nietzsche","/works/OL30880017W":"Thus Spoke Zarathustra","/works/OL27530178W":"Thus Spoke Zarathustra (Illustarted)","/works/OL19890850W":"Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL32501765W":"Thus Spoke Zarathustra","/works/OL29597837W":"Thus Spoke Zarathustra with Jordan B Peterson Lecture Foreword","/works/OL18623203W":"Nietzsche\u0027s Thus spoke Zarathustra","/works/OL3752015W":"Nietzsche\u0027s teaching","/works/OL17420199W":"Thus Spoke Zarathustra A Book For Everyone And No One","/works/OL370329W":"Zarathustra, the laughing prophet","/works/OL20227403W":"Leo Strauss on Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL30708821W":"Thus Spoke Zarathustra","/works/OL28084215W":"Thus Spoke Zarathustra by Friedrich Nietzsche","/works/OL26347869W":"Nietzsche\u0027s \u0027Thus Spoke Zarathustra\u0027","/works/OL35850845W":"Ethical Dimension of Love in Friedrich Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL13664806W":"Nietzsche\u0027s Epic of the Soul","/works/OL25224624W":"Routledge Guidebook to Nietzsche\u0027s Thus Spoke Zarathustra","/works/OL40410485W":"Thus Spoke Zarathustra","/works/OL40968978W":"Thus Spoke Zarathustra","/works/OL21336001W":"Unpublished Fragments from the Period of Thus Spoke Zarathustra","/works/OL15899842W":"Nietzsche\u0027s Thus spoke Zarathustra","/works/OL29134480W":"Thus Spoke Zarathustra","/works/OL39836418W":"Thus Spoke Zarathustra","/works/OL38151299W":"Thus Spoke Zarathustra","/works/OL28077741W":"Thus Spoke Zarathustra(classics Illustrated)","/works/OL37873756W":"Thus Spoke Zarathustra","/works/OL36028092W":"Nietzsche\u0027s \u0027Thus Spoke Zarathustra\u0027","/works/OL12728001W":"FLESH OF BEING: ON NIETZSCHE\u0027S THUS SPOKE ZARATHUSTRA.","/works/OL40338967W":"Thus Spoke Zarathustra","/works/OL40023595W":"Thus Spoke Zarathustra","/works/OL40890743W":"Thus Spoke Zarathustra","/works/OL41832033W":"Thus Spoke Zarathustra","/works/OL30353747W":"Thus Spoke Zarathustra","/works/OL41783989W":"Thus Spoke Zarathustra","/works/OL1209288W":"All Quiet on the Western Front","/works/OL38898913W":"All Quiet on the Western Front","/works/OL24208506W":"All quiet on the western front and related readings","/works/OL185403W":"Remarque\u0027s All quiet on the western front","/works/OL29058805W":"All Quiet on the Western Front","/works/OL19441715W":"Erich Maria Remarque\u0027s All quiet on the western front","/works/OL17741737W":"All Quiet on the Western Front SparkNotes Literature Guide","/works/OL15597652W":"All quiet on the western front","/works/OL3904439W":"All quiet on the western front","/works/OL42975781W":"all quiet on the western front","/works/OL17727227W":"CliffsNotes Remarque\u0027s All quiet on the Western Front","/works/OL2175505W":"\u0027All Quiet On the Western Front\u0027","/works/OL16055017W":"Erich Maria Remarque\u0027s All quiet on the western front","/works/OL3596546W":"All quiet on the western front notes.","/works/OL21788177W":"CliffsNotes on Remarque\u0027s All Quiet on the Western Front","/works/OL21185797W":"The story behind Erich Maria Remarque\u0027s All quiet on the Western Front","/works/OL8605542W":"All Quiet on the Western Front (Pacemaker Classics)","/works/OL43239072W":"All Quiet on the Western Front","/works/OL43044753W":"All Quiet on the Western Front ","/works/OL37887588W":"All Quiet on the Western Front - Unabridged","/works/OL9682058W":"All Quiet on the Western Front","/works/OL36071124W":"All Quiet on the Western Front : Erich Maria Remarque, and Job","/works/OL14941888W":"All Quiet on the Western Front","/works/OL14941889W":"All Quiet on the Western Front","/works/OL14942110W":"Erich Maria Remarque\u0027s All quiet on the western front","/works/OL19637805W":"Readings on All quiet on the western front","/works/OL24685555W":"Erich Maria Remarque\u0027s All Quiet on the Western Front","/works/OL37933474W":"All Quiet on the Western Front","/works/OL38181356W":"All Quiet on the Western Front","/works/OL15218993W":"All quiet on the western front","/works/OL39984105W":"All Quiet on the Western Front","/works/OL42452152W":"All Quiet on the Western Front","/works/OL43116413W":"All Quiet on the western FRont","/works/OL8960002W":"All Quiet on the Western Front","/works/OL14860424W":"Hopscotch","/works/OL25041787W":"Hopscotch, Blow-up, We Love Glenda So Much","/works/OL20052252W":"Literature class","/works/OL14942303W":"Julio Cortázar","/works/OL14944330W":"New World /New Words","/works/OL13578590W":"Paris in hopscotch","/works/OL37176351W":"\"Play in the cemetery of the language\"","/works/OL27420W":"Blindness","/works/OL21885963W":"Study Guide","/works/OL2201127W":"Short stories for students","/works/OL7922559W":"Blindness (Harvest Book)","/works/OL25681676W":"Blindness","/works/OL27360642W":"Blindness","/works/OL18636146W":"At the crossroads of art and religion","/works/OL20031317W":"Rio noir","/works/OL7922556W":"Year of the Death of Ricardo Reis - The Gospel According to Jesus Christ - Blindness [3 Books in One]","/works/OL29319956W":"Blindness (film Tie-In)","/works/OL23330833W":"Cegueira, um ensaio","/works/OL16577487W":"Seeing politics otherwise","/works/OL33048214W":"Blanco","/works/OL21039938W":"Saramago\u0027s Labyrinths","/works/OL2172356W":"Blade runner","/works/OL2172507W":"Four novels of the 1960s","/works/OL20262345W":"Do Androids Dream of Electric Sheep Omnibus","/works/OL28816518W":"Do Androids Dream of Electric Sheep?","/works/OL20046779W":"Literary wonderlands","/works/OL9353974W":"Philip K. Dick","/works/OL8564740W":"Retrofitting Blade Runner","/works/OL15729472W":"Do Androids Dream of Electric Sheep? Vol. 2","/works/OL26573105W":"The Human Future?","/works/OL31146497W":"Do Androids Dream of Electric Sheep?","/works/OL15201539W":"I think I am","/works/OL17102097W":"The Philip K. Dick Collection","/works/OL16134253W":"The twisted worlds of Philip K. Dick","/works/OL39974269W":"Do Androids Dream of Electric Sheep?","/works/OL19616559W":"Novels for Students","/works/OL19948147W":"Do Androids Dream of Electric Sheep","/works/OL20027264W":"Environments in Science Fiction","/works/OL28560511W":"Study Guide for Philip K. Dick\u0027s Do Androids Dream of Electric Sheep?","/works/OL34059769W":"E.I. #39 - Earth Invasion","/works/OL36680442W":"Dreams of Lost Humanity? a Marxist Analysis of Do Androids Dream of Electric Sheep? by Philip K. Dick","/works/OL36573332W":"Science Fiction Analysis Philip K. Dick\u0027s Do Androids Dream of Electric Sheep?","/works/OL15729482W":"Do Androids Dream of Electric Sheep? Vol. 4","/works/OL15729483W":"Do Androids Dream of Electric Sheep? Vol. 5","/works/OL43174829W":"Dystopian States of America","/works/OL1870556W":"Pedagogy of the Oppressed","/works/OL1870518W":"Pedagogy of the Oppressed","/works/OL17903397W":"The redemption of Darius Sterne","/works/OL1870486W":"Education for critical consciousness","/works/OL1870547W":"Pedagogy of Freedom","/works/OL1870548W":"Pedagogy of hope","/works/OL1870552W":"The politics of education","/works/OL1870553W":"Cultural action for freedom","/works/OL1870539W":"Literacy","/works/OL1870538W":"Learning to question","/works/OL566718W":"Paulo Freire.","/works/OL21131979W":"Paulo Freire","/works/OL1844351W":"Radical heroes","/works/OL15042678W":"We Make the Road by Walking","/works/OL21081090W":"Pedagogy of the Heart","/works/OL1870554W":"Pedagogy in process","/works/OL21296006W":"Paulo Freire and the Curriculum","/works/OL3506725W":"Paulo Freire","/works/OL1927586W":"Gramsci, Freire, and adult education","/works/OL16132250W":"Paulo Freire","/works/OL3418426W":"Reinventing Paulo Freire","/works/OL2669730W":"The texts of Paulo Freire","/works/OL27558388W":"Bell Hooks \u0026 Paulo Freire","/works/OL20175854W":"Student Guide to Freire\u0027s \u0027Pedagogy of the Oppressed\u0027","/works/OL27805771W":"Paulo Freire","/works/OL17516145W":"Paulo Freire Encyclopedia","/works/OL21251804W":"Freire and Education","/works/OL18284643W":"Paulo Freire.","/works/OL21096495W":"Paulo Freire","/works/OL31677379W":"The wretched of the earth","/works/OL1323770W":"Dying Colonialism","/works/OL1323777W":"Toward the African revolution","/works/OL3936742W":"Frantz Fanon","/works/OL5839745W":"Frantz Fanon","/works/OL20807525W":"Decolonizing Madness","/works/OL37535550W":"Rebel\u0027s Clinic","/works/OL7308550W":"Fanon.","/works/OL3296390W":"Frantz Fanon","/works/OL4284331W":"The Fact of Blackness","/works/OL42832949W":"A Dying Colonialism : Written by Frantz Fanon, 1965 Edition, Publisher","/works/OL25208444W":"Wretched of the Earth","/works/OL25750896W":"Frantz Fanon\u0027s Psychotherapeutic Approaches to Clinical Work","/works/OL15090630W":"Forms of Fanonism","/works/OL8094690W":"Frantz Fanon","/works/OL7319119W":"Frantz Fanon","/works/OL21147541W":"Frantz Fanon, Postcolonialism and the Ethics of Difference","/works/OL646386W":"Fanon","/works/OL3389672W":"Fanon","/works/OL25755327W":"Arendt, Fanon and Political Violence in Islam","/works/OL8853938W":"Fanon","/works/OL5955170W":"Fanon","/works/OL646373W":"Frantz Fanon.","/works/OL5955169W":"Rethinking Fanon","/works/OL221216W":"Frantz Fanon","/works/OL20308293W":"Frantz Fanon","/works/OL16694831W":"Frantz Fanon","/works/OL24466657W":"Fanon, Phenomenology and Psychology","/works/OL1323775W":"FANON READER; ED. BY AZZEDINE HADDOUR.","/works/OL3843564W":"Frantz Fanon","/works/OL21574155W":"Frantz Fanon","/works/OL1828947W":"Fanon","/works/OL17509415W":"Frantz Fanon","/works/OL26742428W":"Frantz Fanon","/works/OL21728315W":"Fanon"};
  // the editions the real openLibraryEditions reads for two works (editions.json shape): English ones first by the app
  const B1EDS = {
    '/works/OL907W': [
      { publish_date: '2000', publishers: ['Continuum'], languages: [{ key: '/languages/eng' }], number_of_pages: 183, isbn_13: ['9780826412768'], title: 'Pedagogy of the Oppressed: 30th Anniversary Edition' },
      { publish_date: '1974', publishers: ['Paz e Terra'], languages: [{ key: '/languages/por' }], number_of_pages: 218, title: 'Pedagogia do oprimido' }
    ],
    '/works/OL930W': [
      { publish_date: '2004', publishers: ['Grove Press'], languages: [{ key: '/languages/eng' }], number_of_pages: 251, title: 'The Wretched of the Earth' },
      { publish_date: '1961', publishers: ['François Maspero'], languages: [{ key: '/languages/fre' }], edition_name: 'First edition, in French', title: 'Les Damnés de la terre' }
    ]
  };
  const B1FAKE = '(function(){ if (window.__b1Faked) { return "again"; } window.__b1Faked = true;' +
    'var OL = ' + JSON.stringify(B1OL) + ', EN = ' + JSON.stringify(B1EN) + ', LOL = ' + JSON.stringify(B1LIVE_OL) + ', LEN = ' + JSON.stringify(B1LIVE_EN) + ', EDS = ' + JSON.stringify(B1EDS) + ', PLAIN = ' + JSON.stringify(B1LIVE_EN_PLAIN) + ';' +
    'window.__b1 = { d: "ok", dDelay: 80, sDelay: 80, urls: [], title: 0, isbn: 0 };' +
    'function mk(d){ return { ok: true, status: 200, json: function(){ return Promise.resolve(d); } }; }' +
    'var f0 = window.fetch;' +
    'window.fetch = function(u){ u = String(u);' +
    '  var ed = /^https:\\/\\/openlibrary\\.org(\\/works\\/OL[0-9]+W)\\/editions\\.json/.exec(u);' +
    '  if (ed) { __b1.urls.push(u); return new Promise(function(res){ setTimeout(function(){ var e = EDS[ed[1]] || []; res(mk({ size: e.length, entries: e })); }, 60); }); }' +
    '  if (u.indexOf("https://openlibrary.org/search.json?") !== 0) { return f0.apply(this, arguments); }' +
    '  __b1.urls.push(u); var q = decodeURIComponent(u.split("q=")[1].split("&")[0]), lim = +((/[?&]limit=([0-9]+)/.exec(u) || [0, 100])[1]), isD = q.indexOf("key:(") === 0;' +
    '  return new Promise(function(res){ setTimeout(function(){' +
    '    if (isD) { if (__b1.d === "fail") { res({ ok: false, status: 500, json: function(){ return Promise.resolve({}); } }); return; }' +
    '      var w = (/ AND \\(([^)]*)\\)$/.exec(q) || [0, ""])[1], lw = w ? (LEN[w] || {}) : PLAIN;' +
    '      var ks = q.match(/\\/works\\/OL[0-9]+[WM]/g) || [], docs = []; ks.forEach(function(k){ var t = lw[k] || EN[k]; if (t) { docs.push({ key: k, editions: { numFound: 1, docs: [{ key: "/books/OL1M", title: t, language: ["eng"] }] } }); } });' +
    '      res(mk({ numFound: docs.length, docs: docs })); return; }' +
    '    var p = q.toLowerCase().replace(/\\s+/g, " ").trim();' +
    '    res(mk({ numFound: 0, docs: (OL[p] || LOL[p] || []).slice(0, lim) }));' +
    '  }, isD ? __b1.dDelay : __b1.sDelay); }); };' +
    'window.openLibrarySearch = window.__r2RealOLS;' +
    'window.openLibraryEditions = window.__r2RealOLE;' +   // B1 fix (P13): the real editions lookup, over the faked editions.json
    // spies on the two cover lookups an add can start (no network: each only counts)
    'window.fetchAndApplyCoverByTitle = function(){ __b1.title++; };' +
    'window.fetchAndApplyCover = function(){ __b1.isbn++; };' +
    'return "faked"; })()';
  const b1Set = (d, m) => ev(d, 'var k, m = ' + J(m) + '; for (k in m) { window.__b1[k] = m[k]; } return true;');
  // a fresh visit of the panel (any arrival at the Shelf from elsewhere is a new visit), then the words typed
  const freshFind = async (d, words, ms) => { await go(d, '#home'); await go(d, '#books'); await click(d, '.shelf.sh3 .sh3-add'); await type(d, '#fb-q', words, ms === undefined ? 1000 : ms); };
  const sheetInfo = (d) => ev(d, 'var f = document.getElementById("fb"); if (!f) { return null; } var r = f.getBoundingClientRect(), cs = getComputedStyle(f);' +
    ' return { position: cs.position, top: Math.round(r.top), inHost: f.parentNode && f.parentNode.id === "shelf-editor-host", head: f.querySelector(".fb-h") ? f.querySelector(".fb-h").textContent : null, done: !!f.querySelector(".fb-done"),' +
    ' htmlOverflow: getComputedStyle(document.documentElement).overflowY, bodyOverflow: getComputedStyle(document.body).overflowY };');
  // every scrollable box inside the panel, and the page, scrolled to its end
  const scrollAllDown = (d) => ev(d, 'var l = document.querySelectorAll("#fb, #fb *"), i; for (i = 0; i < l.length; i++) { if (l[i].scrollHeight > l[i].clientHeight + 1) { l[i].scrollTop = 1e7; } } window.scrollTo(0, 1e7); return window.pageYOffset;');
  // the edition rows' boxes against their row's card: under 760 the rows share the list's card, from 760 each row is its own
  const openEds = async (d) => { const r = await ev(d, 'var e = document.querySelector("#fb-body .fb-row .fb-eds"); if (e) { e.click(); } return !!e;'); await d.wait(500); return r; };
  const edBounds = (d) => ev(d, 'var o = document.querySelector("#fb-body .fb-eds[aria-expanded=true]"), row = o && o.closest(".fb-row"); if (!row) { return "no open editions"; } var eds = row.querySelectorAll(".fb-ed"); if (!eds.length) { return "no editions"; }' +
    ' var card = window.innerWidth >= 760 ? row : row.closest(".fb-list"), c = card.getBoundingClientRect(), w = row.getBoundingClientRect(), bad = [], i, e;' +
    ' for (i = 0; i < eds.length; i++) { e = eds[i].getBoundingClientRect();' +
    '   if (!(e.left > c.left + 1 && e.right < c.right - 1 && e.top >= w.top && e.bottom <= w.bottom && e.bottom < c.bottom - 1)) { bad.push(i + ": " + Math.round(e.left - c.left) + "/" + Math.round(c.right - e.right) + "/" + Math.round(c.bottom - e.bottom)); } }' +
    ' return bad.length ? bad.join(", ") : "inside";');

  await stage('B1-setup', 'a second reader, on the tablet (390 wide): Teaching Community and twelve more books; fetch faked for Open Library');
  const T = await (await rig.device('tablet').open()).sign_in('r2-b1');
  await T.waitFor(LATCHES_OPEN, 40000); await T.wait(800);
  await stub(T);
  check('B1-setup the shipped lookup is back and fetch is faked', await T.ev(B1FAKE), 'faked');
  // a reader with books has passed the first-run journey: closed through its own Skip, as a reader closes it
  await click(T, '#ij-skip');
  check('B1-setup the first-run journey closed by its Skip', await ev(T, 'return document.querySelectorAll(".intro-journey").length;'), 0);
  await T.ev("__r2Book('Teaching Community', 'bell hooks', '', 'read')");
  for (let i = 1; i <= 12; i++) { await T.ev("__r2Book('Shelf Book " + i + "', 'Filler Author', '', 'reading')"); }
  await T.wait(800);
  // B1 fix (P14 ruling): was [... 'Pedagogy of the Heart', 'Critical Pedagogy Primer', '=Teaching Community', 'Notes on Teaching'];
  // 'Notes on Teaching' (author 'The Pedagogy Collective', 2 editions) is an author match now: the top group, below the four
  const ORDER = ['Pedagogy of the Oppressed', 'Pedagogy of Freedom', 'Pedagogy of Hope', 'Pedagogy of the Heart', 'Notes on Teaching', 'Critical Pedagogy Primer', '=Teaching Community'];

  await stage('P2', 'the order: title starts with the words, then contains them, then a subtitle match, then an author match; more editions first; no tier, not drawn');
  await freshFind(T, 'pedagogy');
  check('P2 "pedagogy": the tiers in order, a best match from place 11 drawn, nothing outside a tier', await rows(T), ORDER);
  check('P2 Open Library was asked for 40', await ev(T, 'var i, u; for (i = 0; i < __b1.urls.length; i++) { u = __b1.urls[i]; if (u.indexOf("q=pedagogy&") !== -1) { return (/[?&]limit=([0-9]+)/.exec(u) || [0, "none"])[1]; } } return "not asked";'), '40');
  check('P2 above the list: "Best matches" and the owned count', await ev(T, 'var h = document.querySelector("#fb-body .fb-sum"); return h ? h.textContent : null;'), 'Best matches1 already on your shelf');
  check('P2 the subtitle match shows its subtitle, the word marked', await ev(T, rowOf('Teaching Community') + ' var s = row && row.querySelector(".fb-sub"); return s ? [s.textContent, s.querySelector("mark") ? s.querySelector("mark").textContent : null] : null;'), ['A Pedagogy of Hope', 'Pedagogy']);

  await freshFind(T, 'the trial kafka');
  check('P2 guard (the red-team\'s BLOCK): "the trial kafka" finds The Trial; a title with only "kafka" in it is not drawn', await rows(T), ['The Trial']);

  await stage('P3', 'one row per book');
  await freshFind(T, 'outlaw culture');
  check('P3 two candidates, one folded title and first author: one row (the 6-edition work, "Outlaw culture")', await rows(T), ['Outlaw culture']);
  await ev(T, rowOf('Outlaw culture') + ' var e = row && row.querySelector(".fb-eds"); if (e) { e.click(); } return true;');
  await T.wait(400);
  check('P3 the row kept is the one with more editions (its work asked for editions)', await ev(T, 'var i, u; for (i = __b1.urls.length - 1; i >= 0; i--) { u = __b1.urls[i]; if (u.indexOf("/editions.json") !== -1) { return u.split("openlibrary.org")[1].split("/editions")[0]; } } return null;'), '/works/OL951W');   // B1 fix: the real editions lookup now, so its URL

  await stage('P10', 'the English-title call failing or late: the list is not empty, the tiered rows first');
  await b1Set(T, { d: 'fail' });
  await freshFind(T, 'pedagogy');
  const r10 = await rows(T);
  check('P10 D failing: ten rows, the seven tiered first (Pedagogy of the Oppressed is the 9-edition work: Pedagogia keeps its own title)', [r10.length, r10.slice(0, 7)], [10, ORDER]);
  check('P10 D failing: Open Library rows in no tier at the end, in the lookup\'s order', r10.slice(7), ['Schooling in Capitalist America', 'Deschooling Society', 'Pedagogia do Oprimido']);
  await b1Set(T, { d: 'ok', dDelay: 9000 });
  await go(T, '#home'); await go(T, '#books'); await click(T, '.shelf.sh3 .sh3-add'); await type(T, '#fb-q', 'pedagogy', 400);
  await T.wait(6400);
  const r10b = await rows(T);
  check('P10 D late (9 s): at the 6 s deadline the same ten rows, tiered first', [r10b.length, r10b.slice(0, 7)], [10, ORDER]);
  await T.wait(3000);
  await b1Set(T, { dDelay: 80 });
  // the red-team's FIX 3: a late answer is drawn but not kept, so the same words ask again and get the English titles
  const n10 = await ev(T, 'return __b1.urls.length;');
  await type(T, '#fb-q', 'pedagog', 500); await type(T, '#fb-q', 'pedagogy', 1000);
  check('P10 after a late answer the same words are asked again, and now drawn with the English titles', [(await ev(T, 'return __b1.urls.length;')) - n10 >= 2, (await rows(T)).slice(0, 7)], [true, ORDER]);

  await stage('P8', 'Editions open: the edition rows inside their row\'s card');
  await freshFind(T, 'damnes de la terre');
  check('P8 the row offers Editions and they open', await openEds(T), true);
  check('P8 at 390: every edition row inside the card, inset from its border', await edBounds(T), 'inside');
  T.frame.style.width = '1360px'; T.frame.style.height = '900px';
  await T.wait(600);
  check('P8 at 1360: every edition row inside the row\'s own card, inset from its border', await edBounds(T), 'inside');
  T.frame.style.width = ''; T.frame.style.height = '';
  await T.wait(600);

  await stage('P1', 'a work filed under its original-language title shows under its English title when the English words are typed; typed in its own language it keeps its own title and is owned through its English one');
  await freshFind(T, 'pedagogia do oprimido');
  // B1 fix (ruling 3): was 'P1 typed in Portuguese: the row is the English title' -> 'Pedagogy of the Oppressed'
  check('P1 typed in Portuguese: the row keeps its own title (the words find it by that title)', (await rows(T))[0], 'Pedagogia do Oprimido');
  // P13 (H2): an English edition whose own title is longer is saved under the ROW's title, so a later visit finds it owned.
  // (This replaces the __r2Book seeding that stood here: the book on the shelf now comes from this pick.)
  await freshFind(T, 'pedagogy of the oppressed');
  await openEds(T);
  await ev(T, 'var l = document.querySelectorAll("#fb-body .fb-ed"), i; for (i = 0; i < l.length; i++) { if (/2000/.test(l[i].textContent)) { l[i].querySelector(".fb-hit").click(); } } return l.length;');
  await T.wait(800);
  check('P13 the 2000 English edition ("Pedagogy of the Oppressed: 30th Anniversary Edition") picked: saved under the row\'s title, with its year and ISBN', await ev(T, 'var k, b, o = []; for (k in state.books) { b = state.books[k]; if (b && b.author === "Paulo Freire") { o.push(b.title + " | " + b.year + " | " + b.isbn); } } return o;'), ['Pedagogy of the Oppressed | 2000 | 9780826412768']);
  await freshFind(T, 'pedagogy of the oppressed');
  check('P1 with it on the shelf: the row is owned, no plus (and P3: three candidates that are this one shelf book, one owned row)', await rows(T), ['=Pedagogy of the Oppressed']);
  check('P1 the owned row offers no plus', ((await rowInfo(T, 'Pedagogy of the Oppressed')) || { plus: 'no row' }).plus, false);
  check('P13 in a new visit the row is owned', ((await rowInfo(T, 'Pedagogy of the Oppressed')) || { cls: 'no row' }).cls, 'fb-row is-owned');
  await freshFind(T, 'pedagogia do oprimido');
  // B1 fix (ruling 3, then amendment 4): was 'P1 typed in Portuguese again: owned' -> '=Pedagogy of the Oppressed'. With ask-some (the speed
  // bar), a work the words find by its own title is not asked about, so it has no unseen English title and is not matched to it.
  check('P1 typed in Portuguese again: its own title, not matched to the English book on the shelf (ask-some, a logged residual)', (await rows(T))[0], 'Pedagogia do Oprimido');
  await freshFind(T, 'damnes de la terre');
  // B1 fix (ruling 3): was 'P1 Fanon: the row is the English title' -> 'The Wretched of the Earth'
  check('P1 Fanon typed in French: the row keeps its own title', (await rows(T))[0], 'Damnés de la terre');
  await openEds(T);
  await ev(T, 'var l = document.querySelectorAll("#fb-body .fb-ed"), i; for (i = 0; i < l.length; i++) { if (/1961/.test(l[i].textContent)) { l[i].querySelector(".fb-hit").click(); } } return l.length;');
  await T.wait(800);
  check('P1 the 1961 Maspero edition picked: saved under that edition\'s own title', await ev(T, 'var k, b, o = []; for (k in state.books) { b = state.books[k]; if (b && b.author === "Frantz Fanon") { o.push(b.title + " | " + b.year); } } return o;'), ['Les Damnés de la terre | 1961']);

  await stage('P4', 'Open Library empty, Google Books only unrelated books: No book matches');
  await mode(T, { gb: 'unrelated' });
  await freshFind(T, 'zzqx lathe');
  check('P4 the No book matches card, not rows', [await rows(T), (await card(T)) && (await card(T)).title], [[], 'No book matches “zzqx lathe”']);
  await mode(T, { gb: 'ok' });

  await stage('P5', 'Add it by hand from the bottom of ten rows: the Title field in view, holding the focus');
  await freshFind(T, 'essays');
  check('P5 ten rows', (await rows(T)).length, 10);
  await scrollAllDown(T);
  await click(T, '#fb-body .fb-hand');
  await T.wait(500);
  check('P5 Title inside the viewport, on top, focused', await ev(T, 'var t = document.getElementById("fb-ht"); if (!t) { return "no field"; } var r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);' +
    ' return { inView: r.top >= 0 && r.bottom <= window.innerHeight && r.height > 0, onTop: !!(h && (h === t || t.contains(h) || (h.htmlFor === "fb-ht"))), focus: document.activeElement === t };'), { inView: true, onTop: true, focus: true });

  await stage('P6', 'by hand, no ISBN: no cover-by-title lookup; with an ISBN the ISBN lookup still runs');
  await b1Set(T, { title: 0, isbn: 0 });
  await type(T, '#fb-ht', 'Hand Made Book', 200);
  await click(T, '#fb-hsave');
  await T.wait(600);
  check('P6 no ISBN: fetchAndApplyCoverByTitle not called; coverUrl empty', [await ev(T, 'return __b1.title;'), await ev(T, 'var k, b; for (k in state.books) { b = state.books[k]; if (b && b.title === "Hand Made Book") { return b.coverUrl ? b.coverUrl : "empty"; } } return "not saved";')], [0, 'empty']);
  await type(T, '#fb-q', 'zzqx none', 900);
  await clickText(T, '#fb-body .fb-btn', 'Add it by hand');
  await type(T, '#fb-ht', 'Hand Made Two', 200); await type(T, '#fb-hi', '9780000000019', 200);
  await click(T, '#fb-hsave');
  await T.wait(600);
  check('P6 with an ISBN: the ISBN lookup ran once; no title lookup', [await ev(T, 'return __b1.isbn;'), await ev(T, 'return __b1.title;')], [1, 0]);

  await stage('P7', 'under 760 the panel is a sheet; the empty shelf and 1360 keep their place');
  await go(T, '#home'); await go(T, '#books');
  const y7 = await ev(T, 'window.scrollTo(0, 300); return window.pageYOffset;');
  await click(T, '.shelf.sh3 .sh3-add');
  check('P7 at 390: fixed, its top 54 px down, the page behind locked', await sheetInfo(T), { position: 'fixed', top: 54, inHost: true, head: 'Find a book', done: true, htmlOverflow: 'hidden', bodyOverflow: 'hidden' });
  check('P7 the sheet is on top: the dimmed strip above it, its Done, and its foot, not the app bar or the tab bar', await ev(T, 'var f = document.getElementById("fb"), d = f && f.querySelector(".fb-done"), r = d ? d.getBoundingClientRect() : null; function w(x, y) { var e = document.elementFromPoint(x, y); return !!(f && e && (e === f || f.contains(e))); }' +
    ' return { strip: w(200, 20), done: r ? w(r.left + 4, r.top + 4) : false, foot: w(100, window.innerHeight - 12) };'), { strip: true, done: true, foot: true });
  await type(T, '#fb-q', 'essays', 1000);
  const s7 = await ev(T, 'var f = document.getElementById("fb-q").getBoundingClientRect().top, sc = document.querySelector("#fb .fb-scroll"); if (!sc) { return "no scroller"; } sc.scrollTop = 200; var g = document.getElementById("fb-q").getBoundingClientRect().top; return { scrolled: sc.scrollTop > 0, fieldStays: Math.round(f) === Math.round(g), page: window.pageYOffset };');
  check('P7 the sheet scrolls inside itself: the field stays at its top, the page does not move', s7, { scrolled: true, fieldStays: true, page: y7 });
  await ev(T, 'renderShelf(); return true;');
  check('P7 a Shelf redraw keeps the sheet\'s scroll and the lock', await ev(T, 'var sc = document.querySelector("#fb .fb-scroll"); return [sc ? sc.scrollTop : null, getComputedStyle(document.body).overflowY];'), [200, 'hidden']);
  await clickText(T, '.shelf.sh3 .fb-done', 'Done');
  check('P7 Done closes it, gives the focus to the add button, frees the page', await ev(T, 'return [!!document.getElementById("fb"), document.activeElement && document.activeElement.className, getComputedStyle(document.body).overflowY];'), [false, 'sh3-add', 'visible']);
  T.frame.style.width = '1360px'; T.frame.style.height = '900px';
  await T.wait(600);
  await go(T, '#home'); await go(T, '#books'); await click(T, '.shelf.sh3 .sh3-add'); await type(T, '#fb-q', 'pedagogy', 1000);
  check('P7 at 1360: not a sheet, in its place, the rows two across', await ev(T, 'var f = document.getElementById("fb"), l = document.querySelector("#fb-body .fb-list"), cs = getComputedStyle(f); return { position: cs.position, inHost: f.parentNode.id === "shelf-editor-host", cols: l ? getComputedStyle(l).gridTemplateColumns.split(" ").length : 0, lock: getComputedStyle(document.body).overflowY };'), { position: 'static', inHost: true, cols: 2, lock: 'visible' });
  T.frame.style.width = ''; T.frame.style.height = '';
  await T.wait(600);
  const S = await (await rig.device('spare').open()).sign_in('r2-b1-empty');
  await S.waitFor(LATCHES_OPEN, 40000); await S.wait(800); await stub(S);
  await go(S, '#books');
  const e7 = await sheetInfo(S);
  check('P7 an EMPTY shelf at 390: inline, headed "Find your first book", no Done, the page free', e7 && { position: e7.position, inHost: e7.inHost, head: e7.head, done: e7.done, lock: e7.bodyOverflow },
    { position: 'static', inHost: true, head: 'Find your first book', done: false, lock: 'visible' });
  S.close();

  await stage('P9', 'Search\'s All books side at 390: inline rows, in the P2 order, no sheet');
  await go(T, '#search');
  await clickText(T, '.r1-search .r1-side-b', 'All books');
  await type(T, '#r1-q', 'pedagogy', 1000);
  check('P9 the rows in the P2 order (Pedagogy of the Oppressed now owned)', await rows(T), ['=Pedagogy of the Oppressed', 'Pedagogy of Freedom', 'Pedagogy of Hope', 'Pedagogy of the Heart', 'Notes on Teaching', 'Critical Pedagogy Primer', '=Teaching Community']);   // B1 fix (P14 ruling): Notes on Teaching moved up, as in ORDER
  check('P9 inline in Search, no sheet drawn', await ev(T, 'var l = document.querySelector("#r1-res .fb-list"), f = document.querySelectorAll(".fb.is-sheet").length, fx = false, n = l; while (n) { if (n.nodeType === 1 && getComputedStyle(n).position === "fixed") { fx = true; } n = n.parentNode; } return { inSearch: !!l, sheets: f, fixedAncestor: fx, lock: getComputedStyle(document.body).overflowY };'), { inSearch: true, sheets: 0, fixedAncestor: false, lock: 'visible' });

  // ================================================================ B1 fix (P11, P12, P14): the live answers of 28 Nov
  // The visit's own kept answer (r2Shelf / r2Search .cache) says, for a work key: its shown title, its own title when
  // renamed, whether its row is drawn, and how many drawn rows share its folded title and first author.
  const b1Item = (d, phrase, key, room) => ev(d, 'var c = ' + (room === 'search' ? 'r2Search' : 'r2Shelf') + ', e = c && c.cache["k:" + ' + J(phrase) + '], it = null, i, n = 0, drawn = [];' +
    ' if (!e) { return "no answer kept"; } for (i = 0; i < e.items.length; i++) { if (e.items[i].workKey === ' + J(key) + ') { it = e.items[i]; } if (e.items[i]._row && document.body.contains(e.items[i]._row)) { drawn.push(e.items[i]); } }' +
    ' if (!it) { return "not a candidate"; } function k(x) { return r2Bare(x.title) + "|" + r1Fold(String(x.author || "").split(/[,;]/)[0]); }' +
    ' for (i = 0; i < drawn.length; i++) { if (k(drawn[i]) === k(it)) { n++; } }' +
    ' return { title: it.title, own: it.origTitle || "", drawn: drawn.indexOf(it) !== -1, sameRows: n };');
  const P11 = [
    ['black skin white masks', '/works/OL1323771W', 'Peau Noire, Masques Blancs', 'Black skin white masks'],
    ['thus spoke zarathustra', '/works/OL98130W', 'Also sprach Zarathustra', 'Thus Spoke Zarathustra'],
    ['all quiet on the western front', '/works/OL1209288W', 'Im Westen nichts Neues', 'All Quiet on the Western Front'],
    ['hopscotch cortazar', '/works/OL14860424W', 'Rayuela', 'Hopscotch'],
    ['blindness saramago', '/works/OL27420W', 'Ensaio Sobre a Cegueira', 'Blindness']
  ];
  await stage('P11', 'typed in English, a main work filed under its own language is drawn under its English title, its own kept, one row');
  for (const p of P11) {
    await freshFind(T, p[0], 1200);
    check('P11 "' + p[0] + '": ' + p[2] + ' drawn as "' + p[3] + '", one row', await b1Item(T, p[0], p[1]), { title: p[3], own: p[2], drawn: true, sameRows: 1 });
  }
  await go(T, '#search');
  await clickText(T, '.r1-search .r1-side-b', 'All books');
  await type(T, '#r1-q', 'hopscotch cortazar', 1200);
  check('P11 on Search\'s All books side, "hopscotch cortazar": Rayuela drawn as "Hopscotch", one row', await b1Item(T, 'hopscotch cortazar', '/works/OL14860424W', 'search'), { title: 'Hopscotch', own: 'Rayuela', drawn: true, sameRows: 1 });

  await stage('P12', 'a work the words find by its own title keeps it: no "Blade runner"');
  await freshFind(T, 'do androids dream of electric sheep', 1200);
  check('P12 row 1 is "Do Androids Dream of Electric Sheep?"', (await rows(T))[0], 'Do Androids Dream of Electric Sheep?');
  await ev(T, 'var h = document.querySelector("#fb-body .fb-row:not(.is-way):not(.is-wait) > .fb-hit"); if (h) { h.click(); } return !!h;');
  await T.wait(900);
  check('P12 saved from row 1: the book\'s title is the same', await ev(T, 'var k, b, o = []; for (k in state.books) { b = state.books[k]; if (b && /Philip K\. Dick/.test(b.author || "")) { o.push(b.title); } } return o;'), ['Do Androids Dream of Electric Sheep?']);

  await stage('P14', 'typed by author only: the author\'s own books first (author matches rank with tier 0); renamed by the word list; a work it does not flag is drawn and owned through its English title');
  await freshFind(T, 'freire', 1200);
  // B1 fix (P14 as re-ruled 28 Nov): within the first three rows, every row above it a book whose first author is Paulo Freire
  check('P14 "freire": "Pedagogy of the Oppressed" [Pedagogia do Oprimido] in the first three rows, every row above it by Paulo Freire first', await ev(T, 'var e = r2Shelf && r2Shelf.cache["k:freire"], d = [], i, at = -1, above = [];' +
    ' if (!e) { return "no answer kept"; } for (i = 0; i < e.items.length; i++) { if (e.items[i]._row && document.body.contains(e.items[i]._row)) { d.push(e.items[i]); } }' +
    ' for (i = 0; i < d.length; i++) { if (d[i].workKey === "/works/OL1870556W") { at = i; } }' +
    ' for (i = 0; i < at; i++) { above.push(String(d[i].author || "").split(/[,;]/)[0]); }' +
    ' return { row: at + 1, title: at >= 0 ? d[at].title : null, own: at >= 0 ? d[at].origTitle : null, inFirstThree: at >= 0 && at < 3, aboveAllFreire: above.every(function (a) { return a === "Paulo Freire"; }) };'),
    { row: 2, title: 'Pedagogy of the Oppressed', own: 'Pedagogia do Oprimido', inFirstThree: true, aboveAllFreire: true });
  // B1 fix (option 3): an author match tests the FIRST-listed author only. "The Redemption of Darius Sterne" (first author Carole
  // Mortimer, a Freire further along its author field) is not in the top group; Jurandir Freire Costa, a first author, still is.
  check('P14 guard "freire": "The Redemption of Darius Sterne" not in the top group; "Ordem medica e norma familiar" (Jurandir Freire Costa) is', await ev(T, 'var e = r2Shelf && r2Shelf.cache["k:freire"], i, o = {};' +
    ' if (!e) { return "no answer kept"; } for (i = 0; i < e.items.length; i++) { if (/Darius Sterne/.test(e.items[i].title)) { o.darius = e.items[i]._tier === 0; } if (/^Ordem m/.test(e.items[i].title)) { o.costa = e.items[i]._tier === 0; } } return o;'), { darius: false, costa: true });
  check('P14 "freire": Pedagogia do Oprimido drawn as "Pedagogy of the Oppressed", one row', await b1Item(T, 'freire', '/works/OL1870556W'), { title: 'Pedagogy of the Oppressed', own: 'Pedagogia do Oprimido', drawn: true, sameRows: 1 });
  await freshFind(T, 'fanon', 1200);
  check('P14 "fanon": Peau Noire, Masques Blancs drawn under its own title', await b1Item(T, 'fanon', '/works/OL1323771W'), { title: 'Peau Noire, Masques Blancs', own: '', drawn: true, sameRows: 1 });
  await T.ev("__r2Book('Black Skin, White Masks', 'Frantz Fanon', '', 'reading')");
  await T.wait(600);
  await freshFind(T, 'fanon', 1200);
  check('P14 "fanon" with "Black Skin, White Masks" by Frantz Fanon on the shelf: that row is owned', ((await rowInfo(T, 'Peau Noire, Masques Blancs')) || { cls: 'no row' }).cls, 'fb-row is-owned');

  // ---------------------------------------------------------------- 12
  await stage('12', 'no page errors on any device');

  check('12 page errors, every device', { phone: P.errors, laptop: L.errors, newphone: E.errors, tablet: T.errors, spare: S.errors }, { phone: [], laptop: [], newphone: [], tablet: [], spare: [] });
});
