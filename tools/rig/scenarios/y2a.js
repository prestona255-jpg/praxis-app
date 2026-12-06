// Praxis rig -- suite y2a: BOOK DESCRIPTIONS KEPT ON EVERY BOOK (Y2a, v3.356; docs/checkpoints/y2a-book-descriptions.md).
// The real app runs in each device. Google Books and Open Library are simulated at the network edge: the device's
// fetch answers the google-books-proxy POST and openlibrary.org GETs from a small catalogue, so the app's own
// googleBooksSearch (its retries, its breaker, its statuses) and the engine's Open Library requests are the shipped code.
//   A   the fill on a 21-book shelf: fills what the catalogue has, marks what it has not, leaves an existing description
//       byte for byte, never asks for a book with no author and no ISBN, saves every 10, no other field and no other
//       reader touched; a second run asks nothing; plain text, 600, a sentence end; the deep read counts more
//       descriptions and the copied report carries the "Will send" line; the cloud document's size before and after
//   M   the match rule: sibling volumes (subtitles sharing no real word) save nothing without an ISBN and save with one;
//       a subtitle against none matches; a wrong author saves nothing
//   B   stops: a ceiling (429, 403), a network failure (Google, Open Library), the per-book deadline, during the fill:
//       the book in hand unmarked, never "none", the block names the stop and its status; Look up carries on where it
//       stopped; a 400 skips one book and the run goes on
//   C   each add path: Find a book (a Google Books row, an Open Library row, by hand), the ISBN entry box, the barcode
//       card, Shelve N, bulk add (through the engine, one lookup at a time), the typed form; a picked record with a
//       description makes no further request; an add with the catalogue failing or at its ceiling still saves its book,
//       unmarked
//   R   the room guard: a shelf just under 650 KB: the fill stops before the description that would cross it, makes no
//       further request, marks nothing; an add still saves its book
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y2a -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

// The simulated catalogue, put into a device. Answers by what is asked; records every request; counts requests in flight.
const Y2A_CAT = `(function () {
  if (window.__cat) { return; }
  const C = window.__cat = { calls: [], gb: 'ok', ol: 'ok', failOn: {}, vols: [], works: {}, inflight: 0, maxInflight: 0 };
  const f0 = window.fetch;
  const fold = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const resp = (status, body) => Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status: status, headers: { 'Content-Type': 'application/json' } }));
  const track = (p) => { C.inflight++; C.maxInflight = Math.max(C.maxInflight, C.inflight); return p.then((r) => { C.inflight--; return r; }, (e) => { C.inflight--; throw e; }); };
  const bad = (mode) => {
    if (mode === 'hang') { return new Promise(() => {}); }
    if (mode === 'slow') { return track(new Promise((r) => setTimeout(r, 2000)).then(() => resp(200, { totalItems: 0, docs: [] }))); }   // answers, empty, late
    if (mode === 'down') { return track(Promise.reject(new TypeError('Failed to fetch'))); }
    return track(resp(+mode, { error: { code: +mode, message: 'simulated' } }));
  };
  const gbItem = (v) => ({ volumeInfo: { title: v.title, subtitle: v.subtitle, authors: v.authors, description: v.description,
    industryIdentifiers: (v.isbns || []).map((x) => ({ type: x.length === 13 ? 'ISBN_13' : 'ISBN_10', identifier: x })) } });
  window.fetch = function (url, opts) {
    url = String(url);
    if (url.indexOf('/.netlify/functions/google-books-proxy') !== -1) {
      const q = JSON.parse((opts && opts.body) || '{}').q || '';
      C.calls.push('gb ' + q);
      const m = C.failOn[q] || (C.gb !== 'ok' ? C.gb : '');
      if (m) { return bad(m); }
      let items;
      if (q.indexOf('isbn:') === 0) { const k = q.slice(5); items = C.vols.filter((v) => (v.isbns || []).indexOf(k) !== -1); }
      else {
        const p = /^intitle:(.*?)(?:\\+inauthor:(.*))?$/.exec(q) || [], t = fold(p[1]);
        items = C.vols.filter((v) => t && (fold(v.title).indexOf(t) !== -1 || t.indexOf(fold(v.title)) !== -1));
      }
      return track(resp(200, items.length ? { totalItems: items.length, items: items.map(gbItem) } : { totalItems: 0 }));
    }
    if (url.indexOf('https://openlibrary.org/') === 0) {
      const path = url.slice('https://openlibrary.org'.length);
      C.calls.push('ol ' + decodeURIComponent(path));
      const m = C.failOn['ol ' + decodeURIComponent(path)] || (C.ol !== 'ok' ? C.ol : '');
      if (m) { return bad(m); }
      const w = /^(\\/works\\/OL[0-9]+W)\\.json/.exec(path);
      if (w) { const x = C.works[w[1]]; return track(x ? resp(200, { key: w[1], title: x.title, description: x.description }) : resp(404, { error: 'notfound' })); }
      if (path.indexOf('/search.json') === 0) {
        const u = new URL(url), q = u.searchParams.get('q') || '', title = u.searchParams.get('title');
        let docs = Object.keys(C.works).map((k) => Object.assign({ key: k }, C.works[k]));
        if (q.indexOf('isbn:') === 0) { docs = docs.filter((d) => (d.isbn || []).indexOf(q.slice(5)) !== -1); }
        else if (title !== null) { const t = fold(title); docs = docs.filter((d) => t && (fold(d.title).indexOf(t) !== -1 || t.indexOf(fold(d.title)) !== -1)); }
        else { docs = []; }
        return track(resp(200, { docs: docs.map((d) => ({ key: d.key, title: d.title, subtitle: d.subtitle, author_name: d.author_name, isbn: d.isbn })) }));
      }
      if (path.indexOf('/api/books') === 0) { return track(resp(200, {})); }   // the cover backfill's ISBN lookup: nothing known
      return track(resp(404, { error: 'notfound' }));
    }
    return f0.apply(this, arguments);
  };
})(); 1;`;

rigSuite(async function () {
  const A = 'y2areader', O = 'y2aother', CU = 'y2aadder', DU = 'y2aroom';
  print('== Y2a BOOK DESCRIPTIONS, on ' + LABEL + ' ==');
  const ok = (r) => (r && typeof r === 'object' && r.__err) ? null : r;

  // ---- a device, signed in, with the catalogue and the helpers this suite keeps to itself
  async function dev(name, uid) {
    const d = await (await rig.device(name).open()).sign_in(uid);
    await d.ev(Y2A_CAT);
    d.run = async (js) => { try { return await d.ev('(async function(){ try { ' + js + ' } catch (e) { return { __err: String(e && e.message || e) }; } })()'); } catch (e) { return { __err: String(e.message || e) }; } };
    d.W = (expr) => d.run('return ' + expr + ';');
    // a book written as the add sites write one (create, the schema chokepoint, the shelf list, pending, dirty, save)
    d.put = (books, save) => d.run('const u = getCurrentUser().uid; ensureUser(u); const B = ' + J(books) + '; ' +
      'B.forEach((x) => { state.books[x.id] = Object.assign({ addedAt: Date.now(), status: "reading", genre: "", coverUrl: null }, x); ensureBookFields(state.books[x.id]); ' +
      'state.userBooks[u].bookIds.push(x.id); markBookPending(u, x.id); }); ' + (save === false ? '' : 'markBooksDirty(); saveState(); ') + 'return B.length;');
    // wait until the description engine is idle (or is not there at all: then at once)
    d.idle = async (ms) => {
      const end = Date.now() + (ms || 20000);
      for (;;) {
        const r = await d.W('(typeof descEng === "undefined") || (!descEng.busy && !descEng.timer && !descEng.q.length)');
        if (r === true || Date.now() > end) { return r === true; }
        await sleep(100);
      }
    };
    d.book = (id) => d.W('state.books[' + J(id) + '] ? JSON.parse(JSON.stringify(state.books[' + J(id) + '])) : null');
    return d;
  }
  const gbVol = (title, subtitle, authors, isbns, description) => ({ title, subtitle, authors, isbns, description });
  const TAGS = '<p>A book about <b>freedom</b> &amp; hope &mdash; and &#8220;practice&#8221;. It&#39;s &lt;b&gt;plain&lt;/b&gt; now, read&nbsp;aloud.</p><br/>';
  const TAGS_PLAIN = 'A book about freedom & hope ' + String.fromCharCode(8212) + ' and ' + String.fromCharCode(8220) + 'practice' + String.fromCharCode(8221) + '. It\'s plain now, read aloud.';
  const SENT = 'This sentence belongs to a long description and keeps on going. ';   // 64 characters
  const LONG_SENT = SENT.repeat(14).trim();                                            // 895, a sentence end every 64
  const LONG_WORDS = 'word '.repeat(170).trim();                                       // 849, no sentence end
  const KEPT = 'Existing words, kept byte for byte: <i>as they were</i> &amp; untouched.';
  const FILL_DESC = (n) => 'Filler description number ' + n + ', long enough to be kept as a real description of the book.';

  // ================================================================ A: THE FILL
  await stage('A0', 'the fill shelf: 21 books, written as the add sites write them; another reader\'s books beside them');
  const P = await dev('phone', A);
  const vols = [
    gbVol('Pedagogy of the Oppressed', '', ['Paulo Freire'], ['9780826412768'], TAGS),
    gbVol('A Long Book', '', ['Ann Long'], ['9780000000028'], LONG_SENT),
    gbVol('A Wordy Book', '', ['Bo Word'], ['9780000000035'], LONG_WORDS),
    gbVol('Teaching to Transgress', 'Education as the Practice of Freedom', ['bell hooks'], ['9780415908085'], 'hooks writes of teaching as the practice of freedom, against the classroom as a site of control.'),
    gbVol('Pedagogy of Hope', '', ['Paulo Freire'], ['9780826477903'], 'Freire returns to Pedagogy of the Oppressed and asks what hope asks of a teacher today.'),
    gbVol('The History of Sexuality', 'The Use of Pleasure', ['Michel Foucault'], ['9780394751221'], 'VOLUME TWO: the use of pleasure in classical Greek thought, a different book from the introduction.'),
    gbVol('Already Described', '', ['Kept Author'], ['9780000000042'], 'A DIFFERENT catalogue description that must never replace the kept one.'),
    gbVol('Short Blurb', '', ['Sam Short'], ['9780000000059'], 'Short.')
  ];
  for (let n = 1; n <= 8; n++) { vols.push(gbVol('Filler ' + n, '', ['Fil Author'], ['97800000001' + (10 + n)], FILL_DESC(n))); }
  const works = {
    '/works/OL202W': { title: 'The History of Sexuality', subtitle: 'The Use of Pleasure', author_name: ['Michel Foucault'], isbn: ['9780394751221'], description: 'OL VOLUME TWO: the use of pleasure, not the introduction.' },
    '/works/OL300W': { title: 'Only In Open Library', subtitle: '', author_name: ['Jane Roe'], isbn: [], description: { type: '/type/text', value: 'An Open Library work description, given as an object with a value, about a book only it knows.' } }
  };
  await P.W('(__cat.vols = ' + J(vols) + ', __cat.works = ' + J(works) + ', 1)');
  const shelf = [
    { id: 'F01', title: 'Pedagogy of the Oppressed', author: 'Paulo Freire', isbn: '9780826412768' },
    { id: 'F02', title: 'A Long Book', author: 'Ann Long', isbn: '9780000000028' },
    { id: 'F03', title: 'A Wordy Book', author: 'Bo Word', isbn: '9780000000035' },
    { id: 'F04', title: 'Teaching to Transgress', author: 'bell hooks', isbn: '' },
    { id: 'F05', title: 'Pedagogy of Hope: Reliving Pedagogy of the Oppressed', author: 'Paulo Freire', isbn: '' },
    { id: 'F06', title: 'The History of Sexuality: An Introduction', author: 'Michel Foucault', isbn: '' },
    { id: 'F07', title: 'The History of Sexuality: An Introduction', author: 'Michel Foucault', isbn: '9780394751221' },
    { id: 'F08', title: 'Only In Open Library', author: 'Jane Roe', isbn: '' },
    { id: 'F09', title: 'Nowhere Book', author: 'Nobody Known', isbn: '' },
    { id: 'F10', title: 'Already Described', author: 'Kept Author', isbn: '9780000000042', description: KEPT },
    { id: 'F11', title: 'Title Only Book', author: '', isbn: '' },
    { id: 'F12', title: 'Teaching to Transgress', author: 'John Smith', isbn: '' },
    { id: 'F13', title: 'Short Blurb', author: 'Sam Short', isbn: '9780000000059' }
  ];
  for (let n = 1; n <= 8; n++) { shelf.push({ id: 'F' + (13 + n), title: 'Filler ' + n, author: 'Fil Author', isbn: '97800000001' + (10 + n) }); }
  await P.put(shelf);
  // another reader: in this device's state (a second account on the same device) and in the cloud
  await P.run('state.userBooks[' + J(O) + '] = { bookIds: ["OX1"] }; state.books.OX1 = { id: "OX1", title: "Pedagogy of the Oppressed", author: "Paulo Freire", isbn: "9780826412768", description: "", addedAt: 1, status: "read" }; ensureBookFields(state.books.OX1); saveState(); return 1;');
  rig.cloud.docs['userBooks/' + O] = { schemaVersion: 'x', bookIds: ['OX1'], books: { OX1: { id: 'OX1', title: 'Pedagogy of the Oppressed', author: 'Paulo Freire', isbn: '9780826412768', description: '' } } };
  await P.wait(800);
  const otherLocal0 = J(await P.W('state.books.OX1')), otherCloud0 = J(rig.cloud.docs['userBooks/' + O]);
  const cloud0 = JSON.parse(J(rig.cloud.docs['userBooks/' + A] || {}));
  check('A0 the shelf is in the cloud: 21 books, one with a description', [Object.keys(cloud0.books || {}).length, ((cloud0.books || {}).F10 || {}).description], [21, KEPT]);
  const g0 = ok(await P.W('deepReadGather(getCurrentUser().uid).withDesc'));
  const bytes0 = new TextEncoder().encode(J(rig.cloud.docs['userBooks/' + A])).length;

  await stage('A1', 'Look up descriptions on #deepread: the first run');
  await P.run('location.hash = "#deepread"; return 1;');
  await P.wait(900);
  const blockBefore = await P.W('document.querySelector(".deepread-desc-counts") && document.querySelector(".deepread-desc-counts").textContent');
  check('A1 the block counts the shelf before the fill',
    blockBefore, 'Book descriptions: 21 books · 1 with a description · 0 looked up, none found · 19 not yet looked up · 1 can\'t be matched (no author and no ISBN).');
  const setsBefore = rig.cloud.log.length;
  await P.W('(__cat.calls = [], DESC_GAP_MS = 20, document.querySelector(".deepread-desc-look").click(), 1)');
  await P.idle(60000);
  await P.wait(800);
  const calls1 = (await P.W('__cat.calls')) || [];
  const sets1 = rig.cloud.log.slice(setsBefore).filter((e) => e[1] === 'set');
  const cloud1 = JSON.parse(J(rig.cloud.docs['userBooks/' + A] || {}));
  const B1 = cloud1.books || {};
  const from = (id) => (B1[id] || {}).descFrom || null;
  check('A1 found by Google Books: the ISBN books, the title-and-author books, the ISBN sibling (F07), the fillers',
    ['F01', 'F02', 'F03', 'F04', 'F05', 'F07', 'F14', 'F15', 'F16', 'F17', 'F18', 'F19', 'F20', 'F21'].map(from), new Array(14).fill('google'));
  check('A1 found by Open Library: a work description given as {type, value}', [from('F08'), (B1.F08 || {}).description],
    ['openlibrary', 'An Open Library work description, given as an object with a value, about a book only it knows.']);
  check('A1 marked "none" (looked up, none found): nowhere (F09), the sibling with no ISBN (F06), a wrong author (F12), a too-short blurb (F13)',
    ['F06', 'F09', 'F12', 'F13'].map((id) => [from(id), (B1[id] || {}).description]), [['none', ''], ['none', ''], ['none', ''], ['none', '']]);
  check('A1 every mark carries its time; a book never looked up carries neither mark',
    [['F01', 'F06', 'F08'].every((id) => typeof (B1[id] || {}).descAt === 'number'), 'descFrom' in (B1.F10 || {}), 'descAt' in (B1.F10 || {}), 'descFrom' in (B1.F11 || {})],
    [true, false, false, false]);
  check('A1 an existing description is left byte for byte, and its book is never asked about', [(B1.F10 || {}).description, calls1.some((c) => c.indexOf('Already Described') !== -1 || c.indexOf('9780000000042') !== -1)], [KEPT, false]);
  check('A1 a book with no author and no ISBN is not looked up and not marked', [calls1.some((c) => c.indexOf('Title Only Book') !== -1), (B1.F11 || {}).descFrom || null], [false, null]);
  check('A1 plain text: tags stripped, entities decoded (named, numeric, the five), a tag spelled by entities stripped too', (B1.F01 || {}).description, TAGS_PLAIN);
  const d2 = (B1.F02 || {}).description || '', d3 = (B1.F03 || {}).description || '';
  check('A1 a long description with sentences: at most 600, cut at the last sentence end inside 600',
    [d2.length <= 600, d2 === SENT.repeat(9).trim(), d2.slice(-1)], [true, true, '.']);
  check('A1 a long description with no sentence end: at most 600, cut at a word, an ellipsis',
    [d3.length <= 600, d3.slice(-1) === String.fromCharCode(8230), / wor?$/.test(d3.slice(0, -1)) === false, d3.slice(0, -1).split(' ').every((w) => w === 'word')], [true, true, true, true]);
  check('A1 a lookup sends only the title, author and ISBN (every request names one of the shelf\'s own)',
    calls1.every((c) => /^gb (isbn:[0-9X]+|intitle:.+\+inauthor:.+)$/.test(c) || /^ol \/search\.json\?(q=isbn:[0-9X]+|title=.+&author=.+)&fields=/.test(c) || /^ol \/works\/OL[0-9]+W\.json$/.test(c)), true);
  check('A1 saved every 10 books written: 19 written, two saves of the shelf, nothing else written',
    [sets1.length, sets1.every((e) => e[2] === 'userBooks/' + A)], [2, true]);
  check('A1 one request at a time', await P.W('__cat.maxInflight'), 1);
  // field-by-field: only description, descFrom and descAt may differ, and description only where it was blank
  const diffs = [];
  Object.keys(cloud0.books || {}).forEach((id) => {
    const a = cloud0.books[id], b = B1[id] || {};
    Object.keys(Object.assign({}, a, b)).forEach((k) => {
      if (k === 'descFrom' || k === 'descAt') { return; }
      if (k === 'description' && a.description === '' ) { return; }
      if (J(a[k]) !== J(b[k])) { diffs.push(id + '.' + k); }
    });
  });
  check('A1 field by field: no other field of any book changed', diffs, []);
  check('A1 no other reader\'s data touched (their records on this device; their cloud document)',
    [J(await P.W('state.books.OX1')) === otherLocal0, J(rig.cloud.docs['userBooks/' + O]) === otherCloud0], [true, true]);
  const bytes1 = new TextEncoder().encode(J(rig.cloud.docs['userBooks/' + A])).length;
  const written = Object.keys(B1).filter((id) => B1[id].descFrom === 'google' || B1[id].descFrom === 'openlibrary').length;
  print('A1 cloud document: ' + bytes0 + ' B before, ' + bytes1 + ' B after; ' + written + ' descriptions added, ' +
    Math.round((bytes1 - bytes0) / written) + ' B a described book on average (marks included); ' + Math.round((bytes1 - bytes0) / 19) + ' B across all 19 looked up');
  const runLine1 = await P.W('document.querySelector(".deepread-desc-run").textContent');
  check('A1 the block says what was done', runLine1, 'Done: 19 looked up · 15 found · 4 none found.');

  await stage('A2', 'a second run asks nothing; the deep read counts more descriptions; the copied report carries the "Will send" line');
  await P.W('(__cat.calls = [], document.querySelector(".deepread-desc-look").click(), 1)');
  await P.idle(10000);
  check('A2 the second run: no catalogue request, "Nothing to look up."', [await P.W('__cat.calls.length'), await P.W('document.querySelector(".deepread-desc-run").textContent')], [0, 'Nothing to look up.']);
  const g1 = ok(await P.W('deepReadGather(getCurrentUser().uid).withDesc'));
  check('A2 the deep read\'s gather: books with a description, before the fill and after', [g0, g1], [1, 16]);
  const rep = ok(await P.W('deepReadResultText({ g: deepReadGather(getCurrentUser().uid), thoughts: [], lenses: [], drops: [], known: {}, map: null, linkedNotes: [], maxActive: 0, calls: [], ms: 0 }, null)'));
  const line = ok(await P.W('deepReadSendLine(deepReadGather(getCurrentUser().uid))'));
  check('A2 the copied report carries the "Will send" line, after the result',
    [typeof rep === 'string' && rep.split('\n')[2] === line, /^Will send: 21 books \(16 with a description\)/.test(line || '')], [true, true]);
  check('A2 the block counts the shelf after', await P.W('document.querySelector(".deepread-desc-counts").textContent'),
    'Book descriptions: 21 books · 16 with a description · 4 looked up, none found · 0 not yet looked up · 1 can\'t be matched (no author and no ISBN).');

  // ================================================================ M: THE MATCH RULE (the rule itself, on its own)
  await stage('M', 'the match rule: siblings, a subtitle against none, a wrong author, the ISBN');
  const rec = (title, subtitle, authors, isbns) => ({ title, subtitle, authors, isbns });
  const mt = async (book, r) => P.W('descMatches(' + J(book) + ', ' + J(r) + ')');
  check('M two sibling volumes, no ISBN (same main title, same author, subtitles sharing no real word): doubtful',
    await mt({ title: 'The History of Sexuality: An Introduction', author: 'Michel Foucault', isbn: '' }, rec('The History of Sexuality', 'The Use of Pleasure', ['Michel Foucault'], [])), false);
  check('M the same pair with a matching ISBN: a match (as the ISBN-10 form too)',
    [await mt({ title: 'The History of Sexuality: An Introduction', author: 'Michel Foucault', isbn: '9780394751221' }, rec('The History of Sexuality', 'The Use of Pleasure', ['Michel Foucault'], ['9780394751221'])),
     await mt({ title: 'The History of Sexuality: An Introduction', author: 'Michel Foucault', isbn: '0394751221' }, rec('The History of Sexuality', 'The Use of Pleasure', ['Michel Foucault'], ['9780394751221']))], [true, true]);
  check('M a subtitle against none matches; none against a subtitle matches; subtitles sharing a real word match',
    [await mt({ title: 'Pedagogy of Hope: Reliving Pedagogy of the Oppressed', author: 'Paulo Freire' }, rec('Pedagogy of Hope', '', ['Paulo Freire'], [])),
     await mt({ title: 'Teaching to Transgress', author: 'bell hooks' }, rec('Teaching to Transgress', 'Education as the Practice of Freedom', ['bell hooks'], [])),
     await mt({ title: 'Teaching to Transgress: Education as Freedom', author: 'bell hooks' }, rec('Teaching to Transgress', 'Education as the Practice of Freedom', ['bell hooks'], []))], [true, true, true]);
  check('M "real words": stop words and words under three letters do not count ("Volume 1" against "Volume 2"; "A Novel" against "A Novel" does)',
    [await mt({ title: 'Collected Works: Volume 1', author: 'Ann Bee' }, rec('Collected Works', 'Volume 2', ['Ann Bee'], [])),
     await mt({ title: 'Dune: A Novel', author: 'Frank Herbert' }, rec('Dune', 'A Novel', ['Frank Herbert'], []))], [false, true]);
  check('M a wrong author, a different main title, no author at all: doubtful; a leading article and accents do not matter',
    [await mt({ title: 'Teaching to Transgress', author: 'John Smith' }, rec('Teaching to Transgress', '', ['bell hooks'], [])),
     await mt({ title: 'Teaching Community', author: 'bell hooks' }, rec('Teaching to Transgress', '', ['bell hooks'], [])),
     await mt({ title: 'Teaching to Transgress', author: '' }, rec('Teaching to Transgress', '', ['bell hooks'], [])),
     await mt({ title: 'The Pedagogía', author: 'Paulo Freire' }, rec('Pedagogia', '', ['Freire, Paulo'], []))], [false, false, false, true]);
  check('M as ruled, only one side with a subtitle is not tested: "Capital" against "Capital: Volume 2" matches (residual R4)',
    await mt({ title: 'Capital', author: 'Karl Marx' }, rec('Capital', 'Volume 2', ['Karl Marx'], [])), true);

  await stage('M2', 'the cut and the cleaner on their own (red-team F1 and F5)');
  const cutDr = await P.W('descText("Dr. " + "word ".repeat(150))'), cutNovel = await P.W('descText("A novel. " + "word ".repeat(150))');
  check('M2 an early sentence end ("Dr.", "A novel.") is not a cut: the word cut instead, at most 600, an ellipsis',
    [typeof cutDr === 'string' && cutDr.length > 300 && cutDr.length <= 600 && cutDr.slice(-1) === String.fromCharCode(8230),
     typeof cutNovel === 'string' && cutNovel.length > 300 && cutNovel.length <= 600 && cutNovel.slice(-1) === String.fromCharCode(8230)], [true, true]);
  const cutLate = await P.W('descText("word ".repeat(70) + "End of the first part. " + "word ".repeat(100))');
  check('M2 a sentence end in the second half is the cut', [typeof cutLate === 'string' && /End of the first part\.$/.test(cutLate), (cutLate || '').length], [true, 372]);
  check('M2 a numeric entity in the surrogate range becomes a space, never a lone surrogate', await P.W('descPlain("a &#55357; b &#xD83D; c")'), 'a b c');

  // ================================================================ B: STOPS DURING THE FILL
  await stage('B0', 'six more books, each with a catalogue description');
  const G = [];
  for (let n = 1; n <= 10; n++) { G.push({ id: 'G' + n, title: 'Second Batch ' + n, author: 'Gee Author', isbn: '97800000002' + (10 + n) }); }
  await P.W('(__cat.vols = __cat.vols.concat(' + J(G.map((g) => gbVol(g.title, '', ['Gee Author'], [g.isbn], 'Second batch description ' + g.id + ', long enough to be kept as the book\'s own.'))) + '), 1)');
  await P.put(G);
  await P.wait(500);
  const gFrom = async () => P.W('["G1","G2","G3","G4","G5","G6","G7","G8","G9","G10"].map((id) => state.books[id].descFrom || null)');
  const look = async () => { await P.W('(__cat.calls = [], gbBreakerUntil = 0, document.querySelector(".deepread-desc-look").click(), 1)'); await P.idle(30000); await P.wait(300); };
  const runLine = async () => String((await P.W('document.querySelector(".deepread-desc-run").textContent')) || '');

  await stage('B1', 'a ceiling at Google Books (429) during the fill');
  await P.W('(__cat.failOn = { "isbn:9780000000212": "429" }, 1)');
  await look();
  const b1 = await gFrom(), b1l = await runLine();
  check('B1 the book before it is filled; the book in hand and every later one unmarked; "none" never written', b1, ['google', null, null, null, null, null, null, null, null, null]);
  check('B1 the block names the stop and its status', [/^Stopped: the ceiling\. Google Books answered status 429/.test(b1l), b1l.indexOf('Nothing was marked for the book in hand') !== -1], [true, true]);
  check('B1 the 429 was asked again by the app\'s own retry, then the run stopped: no request for a later book', (await P.W('__cat.calls')).filter((c) => c.indexOf('97800000002') !== -1), ['gb isbn:9780000000211', 'gb isbn:9780000000212', 'gb isbn:9780000000212', 'gb isbn:9780000000212']);

  await stage('B2', 'Look up carries on where it stopped; then a Google network failure');
  await P.W('(__cat.failOn = { "isbn:9780000000213": "down" }, 1)');
  await look();
  check('B2 carries on at the book in hand (no request for G1 or any earlier book); G2 filled; a network failure at G3 stops, unmarked',
    [(await P.W('__cat.calls')).some((c) => c.indexOf('9780000000211') !== -1 || c.indexOf('9780826412768') !== -1), await gFrom()],
    [false, ['google', 'google', null, null, null, null, null, null, null, null]]);
  check('B2 the block: a failure at Google Books, no answer', /^Stopped: a failure at Google Books \(no answer\)\./.test(await runLine()), true);

  await stage('B3', 'a Google 403 (the ceiling, or a refused key) and an Open Library failure');
  await P.W('(__cat.failOn = { "isbn:9780000000213": "403" }, 1)');
  await look();
  check('B3 a 403 stops as the ceiling and shows 403; G3 unmarked', [/^Stopped: the ceiling\. Google Books answered status 403 \(its daily limit; a 403 can also be a refused key\)/.test(await runLine()), (await gFrom())[2]], [true, null]);
  // G3: Google has nothing for it now; Open Library fails -> a failure, never "none"
  await P.W('(__cat.failOn = {}, __cat.vols = __cat.vols.filter((v) => v.isbns[0] !== "9780000000213"), __cat.ol = "down", 1)');
  await look();
  check('B3 Google answers nothing, Open Library fails: stopped as a failure at Open Library, G3 unmarked, never "none"',
    [/^Stopped: a failure at Open Library/.test(await runLine()), (await gFrom())[2]], [true, null]);
  await P.W('(__cat.ol = "ok", __cat.vols = __cat.vols.concat([' + J(gbVol('Second Batch 3', '', ['Gee Author'], ['9780000000213'], 'Second batch description G3, long enough to be kept as the book\'s own.')) + ']), __cat.failOn = {}, 1)');

  await stage('B4', 'the per-book deadline; a 400 skips one book and the run goes on');
  await P.W('(DESC_WAIT_MS = 1500, __cat.failOn = { "isbn:9780000000213": "hang" }, 1)');
  await look();
  check('B4 a request that never answers: stopped at the per-book limit, G3 unmarked',
    [await runLine(), (await gFrom())[2]], ['Stopped: a failure at the 1.5 s limit for one book (no answer). 0 looked up · 0 found · 0 none found. Nothing was marked for the book in hand. Look up carries on where it stopped.', null]);
  check('B4 the deadline is 60 s in the app', await P.W('(DESC_WAIT_MS = 60000, DESC_WAIT_MS)'), 60000);
  await P.W('(__cat.failOn = { "isbn:9780000000214": "400" }, 1)');
  await look();
  check('B4 a 400 for G4: skipped, unmarked, the run goes on to the end', [await gFrom(), await runLine()],
    [['google', 'google', 'google', null, 'google', 'google', 'google', 'google', 'google', 'google'],
     'Done: 7 looked up · 7 found · 0 none found · 1 skipped (a query Google Books refused).']);
  await P.W('(__cat.failOn = {}, 1)');
  await look();
  check('B4 then G4 alone is asked, and filled', [(await P.W('__cat.calls')), (await gFrom())[3]], [['gb isbn:9780000000214'], 'google']);
  await stage('B5', 'after the per-book deadline, that book\'s lookup asks nothing more (red-team F3)');
  await P.put([{ id: 'H1', title: 'Slow Book', author: 'Sl Ow', isbn: '9780000000601' }]);
  await P.W('(DESC_WAIT_MS = 1000, __cat.failOn = { "isbn:9780000000601": "slow" }, 1)');
  await look();
  await P.wait(3500);
  check('B5 the slow answer comes after the deadline: no title-and-author or Open Library request follows; H1 unmarked',
    [await P.W('__cat.calls'), await P.W('state.books.H1.descFrom || null'), /^Stopped: a failure at the 1 s limit for one book/.test(await runLine())], [['gb isbn:9780000000601'], null, true]);
  await P.W('(DESC_WAIT_MS = 60000, __cat.failOn = {}, 1)');
  const noneB = await P.W('Object.keys(state.books).filter((k) => /^G/.test(k) && state.books[k].descFrom === "none").length');
  check('B no stop ever wrote "none"', noneB, 0);

  // ================================================================ C: EACH ADD PATH
  await stage('C0', 'a reader adding books (tablet)');
  const T = await dev('tablet', CU);
  const cvols = [
    gbVol('Hand Added Book', '', ['Hana Hand'], [], 'A description found by title and author for a book added by hand.'),
    gbVol('Door Book', '', ['Dee Door'], ['9780000000301'], 'The ISBN entry box\'s book, described by its own catalogue record.'),
    gbVol('Bulk One', '', ['Bea Bulk'], ['9780000000401'], 'Bulk one description, long enough to be kept as the book\'s own.'),
    gbVol('Bulk Two', '', ['Bea Bulk'], ['9780000000402'], 'Bulk two description, long enough to be kept as the book\'s own.'),
    gbVol('Bulk Three', '', ['Bea Bulk'], ['9780000000403'], 'Bulk three description, long enough to be kept as the book\'s own.'),
    gbVol('Bulk Four', '', ['Bea Bulk'], ['9780000000404'], 'Bulk four description, long enough to be kept as the book\'s own.'),
    gbVol('Bulk Isbn Book', '', ['Ivy Isbn'], ['9780000000405'], 'The ISBN line\'s book, described once its title and author are known.'),
    gbVol('Typed Form Book', '', ['Tia Typed'], [], 'The typed form\'s book, described by title and author.')
  ];
  await T.W('(__cat.vols = ' + J(cvols) + ', __cat.works = ' + J({ '/works/OL400W': { title: 'Picked Open Library Row', subtitle: '', author_name: ['Ola Row'], isbn: [], description: 'The picked Open Library work\'s own description, read from its work record.' } }) + ', DESC_GAP_MS = 20, 1)');
  const cid = async (title) => T.W('(state.userBooks[getCurrentUser().uid].bookIds.filter((id) => state.books[id] && state.books[id].title === ' + J(title) + ')[0]) || null');
  const ctx = '{ uid: getCurrentUser().uid, created: {}, adds: [], room: "panel" }';

  await stage('C1', 'Find a book: a Google Books row the reader picked, carrying its description');
  await T.W('(__cat.calls = [], 1)');
  const pickedGb = { title: 'Picked Google Row', author: 'Gia Row', isbn: '9780000000302', year: null, publisher: '', pageCount: null, rawCategories: [], workKey: '', editionCount: 0,
    coverUrl: 'https://covers.openlibrary.org/b/id/1-M.jpg', coverCandidates: [], description: '<p>' + SENT.repeat(12) + '</p>' };
  await T.W('r2Save(' + ctx + ', ' + J(pickedGb) + ', null, "will-read")');
  await T.idle(); await T.wait(1500);
  const c1 = await T.book(await cid('Picked Google Row'));
  check('C1 the book holds the row\'s own description, plain, cut to 600 at a sentence end; descFrom google',
    [c1 && c1.description === SENT.repeat(9).trim(), c1 && c1.descFrom], [true, 'google']);
  check('C1 no further catalogue request', await T.W('__cat.calls'), []);

  await stage('C2', 'Find a book: an Open Library row the reader picked: its own work record, no Google Books request');
  await T.W('(__cat.calls = [], 1)');
  await T.W('r2Save(' + ctx + ', ' + J({ title: 'Picked Open Library Row', author: 'Ola Row', isbn: '', year: null, publisher: '', pageCount: null, rawCategories: [], workKey: '/works/OL400W', editionCount: 1,
    coverUrl: 'https://covers.openlibrary.org/b/id/2-M.jpg', coverCandidates: [], description: '' }) + ', null, "will-read")');
  await T.idle(); await T.wait(500);
  const c2 = await T.book(await cid('Picked Open Library Row'));
  check('C2 its work\'s description, from Open Library, by one request to that work', [c2 && c2.description, c2 && c2.descFrom, await T.W('__cat.calls')],
    ['The picked Open Library work\'s own description, read from its work record.', 'openlibrary', ['ol /works/OL400W.json']]);

  await stage('C3', 'Find a book: Add by hand (F5): the lookup under the match rule');
  await T.W('(__cat.calls = [], 1)');
  await T.W('r2Save(' + ctx + ', ' + J({ title: 'Hand Added Book', author: 'Hana Hand', year: null, isbn: '', coverUrl: null, coverCandidates: [], publisher: '', pageCount: null, description: '', rawCategories: [], workKey: '', editionCount: 0, _hand: true }) + ', null, "will-read")');
  await T.idle(); await T.wait(500);
  const c3 = await T.book(await cid('Hand Added Book'));
  check('C3 found by title and author', [c3 && c3.description, c3 && c3.descFrom, (await T.W('__cat.calls'))[0]],
    ['A description found by title and author for a book added by hand.', 'google', 'gb intitle:Hand Added Book+inauthor:Hana Hand']);

  await stage('C4', 'the scan\'s ISBN entry box: the record it confirms carries its description');
  await T.W('(__cat.calls = [], (function () { const h = document.createElement("div"); h.style.display = "none"; h.innerHTML = \'<input id="y2a-isbn"><button id="y2a-isbn-add"></button><p id="y2a-isbn-st"></p>\'; document.body.appendChild(h); scanWireIsbnDoor("y2a-isbn", "y2a-isbn-add", "y2a-isbn-st"); document.getElementById("y2a-isbn").value = "9780000000301"; document.getElementById("y2a-isbn-add").click(); })(), 1)');
  await T.idle(); await T.wait(1200);
  const c4 = await T.book(await cid('Door Book'));
  check('C4 kept from the resolved record; one request (the box\'s own lookup), none after it', [c4 && c4.description, c4 && c4.descFrom, await T.W('__cat.calls')],
    ['The ISBN entry box\'s book, described by its own catalogue record.', 'google', ['gb isbn:9780000000301']]);

  await stage('C5', 'the barcode card: Add to shelf keeps the confirmed match\'s description');
  await T.W('(__cat.calls = [], (function () { const h = document.createElement("div"); h.style.display = "none"; ["scan-verdict","scan-vd-cov","scan-vd-context","scan-vd-context-txt","scan-vd-title","scan-vd-author","scan-vd-add","scan-vd-dismiss"].forEach((id) => { const e = document.createElement(id.indexOf("add") !== -1 || id.indexOf("dismiss") !== -1 ? "button" : "div"); e.id = id; h.appendChild(e); }); document.body.appendChild(h); })(), scanMode = "shelf", 1)');
  await T.W('(scanShowVerdict({ status: "strong", book: { title: "Barcode Book", author: "Bar Code", isbn: "9780000000303", coverUrl: "https://covers.openlibrary.org/b/id/3-M.jpg", coverCandidates: [], description: "The barcode card\'s confirmed match, with its own description from the catalogue." } }, "9780000000303"), scanVerdictAdd(), 1)');
  await T.idle(); await T.wait(800);
  const c5 = await T.book(await cid('Barcode Book'));
  check('C5 kept, no request', [c5 && c5.description, c5 && c5.descFrom, await T.W('__cat.calls')], ['The barcode card\'s confirmed match, with its own description from the catalogue.', 'google', []]);

  await stage('C6', 'Shelve N: a confirmed scan match carries its description (and its ISBN: the known limit carried to B4b)');
  await T.W('(__cat.calls = [], (function () { const g = document.createElement("div"); g.id = "scan-shelf-glyph"; document.body.appendChild(g); })(), ' +
    'scanResult = { confident: [{ title: "Shelf Scan Book", author: "Sha Scan", isbn: "9780000000304", cover: "https://covers.openlibrary.org/b/id/4-M.jpg", coverCandidates: [], ' +
    'resolved: { status: "strong", book: { title: "Shelf Scan Book", author: "Sha Scan", isbn: "9780000000304", description: "The shelf scan\'s confirmed match, described by that record." } } }], exceptions: [], found: 1, rec: {} }, scanShelve(), 1)');
  await T.idle(); await T.wait(1200);
  const c6 = await T.book(await cid('Shelf Scan Book'));
  check('C6 kept, no request', [c6 && c6.description, c6 && c6.descFrom, await T.W('__cat.calls')], ['The shelf scan\'s confirmed match, described by that record.', 'google', []]);

  await stage('C7', 'bulk add of many books: every lookup through the engine, one at a time');
  await T.W('(__cat.calls = [], __cat.maxInflight = 0, window.__asks = 0, window.__askMax = 0, window.__askNow = 0, window.__y2aAsk = descAsk, ' +
    'descAsk = function (b, h, cb) { __asks++; __askNow++; __askMax = Math.max(__askMax, __askNow); __y2aAsk(b, h, function (r) { __askNow--; cb(r); }); }, 1)');
  await T.W('(processBulkLines("Bulk One by Bea Bulk\\nBulk Two by Bea Bulk\\nBulk Three by Bea Bulk\\nBulk Four by Bea Bulk\\n9780000000405"), 1)');
  for (let i = 0; i < 60; i++) { if ((await T.W('__asks')) >= 5 && await T.idle(500)) { break; } await T.wait(250); }
  await T.idle(); await T.wait(500);
  const bulk = [];
  for (const t of ['Bulk One', 'Bulk Two', 'Bulk Three', 'Bulk Four', 'Bulk Isbn Book']) { const b = await T.book(await cid(t)); bulk.push(b ? [b.descFrom || null, (b.description || '').slice(0, 9)] : null); }
  check('C7 every bulk book holds its description', bulk, [['google', 'Bulk one '], ['google', 'Bulk two '], ['google', 'Bulk thre'], ['google', 'Bulk four'], ['google', 'The ISBN ']]);
  check('C7 through the engine: five lookups, never two at once', [await T.W('__asks'), await T.W('__askMax')], [5, 1]);
  await T.W('(descAsk = __y2aAsk, 1)');

  await stage('C8', 'the typed Add a book form (openShelfEditor)');
  await T.W('(location.hash = "#books", 1)');
  await T.wait(1500);
  await T.W('(__cat.calls = [], 1)');
  const typed = await T.run('openShelfEditor(); const ins = document.querySelectorAll("#shelf-editor-host input[type=text], #shelf-editor-host input:not([type])"); ' +
    'if (ins.length < 2) { return "no form"; } ins[0].value = "Typed Form Book"; ins[0].dispatchEvent(new Event("input")); ins[1].value = "Tia Typed"; ' +
    'const btn = Array.from(document.querySelectorAll("#shelf-editor-host button")).filter((b) => /save/i.test(b.textContent) || /add/i.test(b.textContent))[0]; if (!btn) { return "no save"; } btn.click(); return "saved";');
  await T.wait(1500); await T.idle(); await T.wait(500);
  const c8 = await T.book(await cid('Typed Form Book'));
  check('C8 the typed form\'s book is described after its own backfill', [typed, c8 && c8.descFrom, c8 && c8.description],
    ['saved', 'google', 'The typed form\'s book, described by title and author.']);

  await stage('C9', 'an add with the catalogue failing, then at its ceiling: the book is saved, unmarked, never "none"');
  await T.W('(__cat.gb = "down", __cat.ol = "down", __cat.calls = [], gbBreakerUntil = 0, 1)');
  const c9id = await T.W('r2Save(' + ctx + ', ' + J({ title: 'Offline Added Book', author: 'Off Line', isbn: '', coverUrl: null, coverCandidates: [], description: '', rawCategories: [], workKey: '', editionCount: 0, _hand: true }) + ', null, "will-read")');
  await T.idle(); await T.wait(800);
  await T.W('(__cat.gb = "429", __cat.ol = "ok", gbBreakerUntil = 0, 1)');
  const c10id = await T.W('r2Save(' + ctx + ', ' + J({ title: 'Ceiling Added Book', author: 'Cei Ling', isbn: '', coverUrl: null, coverCandidates: [], description: '', rawCategories: [], workKey: '', editionCount: 0, _hand: true }) + ', null, "will-read")');
  await T.idle(10000); await T.wait(1200);
  const tcloud = rig.cloud.docs['userBooks/' + CU] || { books: {} };
  check('C9 both books saved (on the device and in the cloud), unmarked, no description',
    [c9id && !!tcloud.books[c9id], c10id && !!tcloud.books[c10id], [c9id, c10id].map((id) => [(tcloud.books[id] || {}).descFrom || null, (tcloud.books[id] || {}).description])],
    [true, true, [[null, ''], [null, '']]]);
  await T.W('(__cat.gb = "ok", gbBreakerUntil = 0, 1)');

  // ================================================================ R: THE ROOM GUARD
  await stage('R0', 'a shelf just under the line: its cloud document measured by the app\'s own meter');
  const D = await dev('spare', DU);
  await D.W('(__cat.vols = ' + J([gbVol('Room One', '', ['Roo Room'], ['9780000000501'], 'R'.repeat(299) + '.'), gbVol('Room Two', '', ['Roo Room'], ['9780000000502'], 'Room two description, which must never be asked for.'),
    gbVol('Room Add', '', ['Roo Room'], ['9780000000503'], 'Room add description.')]) + ', DESC_GAP_MS = 20, 1)');
  await D.put([{ id: 'RPAD', title: 'Room Pad', author: 'Pad Der', isbn: '', description: 'p', descFrom: 'google', descAt: 1 },
    { id: 'R1', title: 'Room One', author: 'Roo Room', isbn: '9780000000501' }, { id: 'R2', title: 'Room Two', author: 'Roo Room', isbn: '9780000000502' }]);
  const target = await D.W('DESC_ROOM - DESC_NEED - 100');
  // described books (a full 600-character description each), added in steps until the document is just under the target
  let m0 = await D.W('descDocBytes(getCurrentUser().uid)'), nf = 0;
  for (let step = 100; step >= 1 && typeof m0 === 'number';) {
    const per = 1100 * step;
    if (m0 + per > target - 300) { step = Math.floor(step / 4); continue; }
    const chunk = [];
    for (let k = 0; k < step; k++, nf++) { chunk.push({ id: 'RF' + nf, title: 'Room Filler ' + nf, author: 'Fill Er', isbn: '', description: 'x'.repeat(600), descFrom: 'google', descAt: 1 }); }
    await D.put(chunk);
    m0 = await D.W('descDocBytes(getCurrentUser().uid)');
  }
  print('R0 ' + nf + ' described books added; the document measures ' + m0 + ' B before the pad');
  await D.W('(state.books.RPAD.description = "p".repeat(1 + ' + J(target) + ' - ' + J(m0) + '), markBooksDirty(), saveState(), 1)');
  const m1 = await D.W('descDocBytes(getCurrentUser().uid)');
  await D.wait(800);
  check('R0 the document is just under the line (measured by d1aSend, the meter behind the 700 KB warning)', [m1, typeof target === 'number' && m1 === target], [target, true]);

  await stage('R1', 'the fill stops before the description that would cross 650 KB, asks nothing more, marks nothing');
  await D.W('(location.hash = "#deepread", 1)');
  await D.wait(900);
  await D.W('(__cat.calls = [], document.querySelector(".deepread-desc-look").click(), 1)');
  await D.idle(30000); await D.wait(500);
  const r1 = [await D.W('state.books.R1.descFrom || null'), await D.W('state.books.R2.descFrom || null'), await D.W('state.books.R2.description')];
  check('R1 Room One filled (there was room for one); Room Two neither asked about nor marked', [r1, await D.W('__cat.calls')], [['google', null, ''], ['gb isbn:9780000000501']]);
  const rl = await D.W('document.querySelector(".deepread-desc-run").textContent');
  check('R1 the block: "Stopped: no room", the bytes, and the counts', [/^Stopped: no room\. The shelf's cloud document is \d+ bytes; no description is looked up past 665600 bytes \(650 KB\)\. 1 looked up · 1 found · 0 none found\.$/.test(rl)], [true]);
  await D.W('(__cat.calls = [], 1)');
  const rAdd = await D.W('r2Save({ uid: getCurrentUser().uid, created: {}, adds: [], room: "panel" }, ' + J({ title: 'Room Add', author: 'Roo Room', isbn: '9780000000503', coverUrl: 'https://covers.openlibrary.org/b/id/5-M.jpg', coverCandidates: [], description: 'A picked description that has no room to be kept on this shelf.', rawCategories: [], workKey: '', editionCount: 0 }) + ', null, "will-read")');
  await D.idle(); await D.wait(1200);
  const rcloud = rig.cloud.docs['userBooks/' + DU] || { books: {} };
  check('R1 an add still saves its book (device and cloud), with no description, unmarked, and no request',
    [!!rAdd && !!rcloud.books[rAdd], (rcloud.books[rAdd] || {}).description, (rcloud.books[rAdd] || {}).descFrom || null, await D.W('__cat.calls')], [true, '', null, []]);

  // ================================================================ S: SIZE AND THE MOST GOOGLE BOOKS REQUESTS, 144 books
  await stage('S1', 'a 144-book shelf shaped as the add paths save it, every catalogue blurb long: the document before and after');
  const S = await dev('laptop', 'y2asize');
  const sv = [], sb = [];
  for (let k = 0; k < 144; k++) {
    const isbn = '97810000' + String(10000 + k);
    let blurb = '';
    for (let s = 0; blurb.length < 1200; s++) { blurb += 'Sentence ' + (s + 1) + ' of the catalogue blurb for book ' + (k + 1) + (s % 2 ? ', which runs on the way real blurbs do' : '') + '. '; }
    sv.push(gbVol('Sized Book ' + k, '', ['Size Author'], [isbn], blurb));
    sb.push({ id: 'S' + k, title: 'Sized Book ' + k, author: 'Size Author', isbn: isbn, publisher: 'A Publisher', pageCount: 240, year: '2001', category: 'Philosophy', rawCategories: ['Philosophy / General'],
      coverUrl: 'https://covers.openlibrary.org/b/isbn/' + isbn + '-L.jpg?default=false',
      coverCandidates: ['https://covers.openlibrary.org/b/isbn/' + isbn + '-L.jpg?default=false', 'https://books.google.com/books/content?id=AbCdEfGhIjK' + k + '&printsec=frontcover&img=1&zoom=1&source=gbs_api'] });
  }
  await S.W('(__cat.vols = ' + J(sv) + ', DESC_GAP_MS = 0, 1)');
  await S.put(sb);
  await S.wait(800);
  const sb0 = new TextEncoder().encode(J(rig.cloud.docs['userBooks/y2asize'])).length, sm0 = await S.W('descDocBytes(getCurrentUser().uid)');
  await S.W('(location.hash = "#deepread", 1)'); await S.wait(900);
  await S.W('(__cat.calls = [], document.querySelector(".deepread-desc-look").click(), 1)');
  await S.idle(120000); await S.wait(800);
  const sb1 = new TextEncoder().encode(J(rig.cloud.docs['userBooks/y2asize'])).length, sm1 = await S.W('descDocBytes(getCurrentUser().uid)');
  const sLens = await S.W('Object.keys(state.books).filter((k) => /^S[0-9]+$/.test(k)).map((k) => state.books[k].description.length)');
  print('S1 144 books: cloud document ' + sb0 + ' B before, ' + sb1 + ' B after (+' + (sb1 - sb0) + ' B, ' + Math.round((sb1 - sb0) / 144) + ' B a book); ' +
    'the app\'s meter (d1aSend) ' + sm0 + ' -> ' + sm1 + ' B; descriptions ' + Math.min.apply(null, sLens) + ' to ' + Math.max.apply(null, sLens) + ' characters');
  check('S1 all 144 described, each 600 characters or fewer, ending at a sentence end; one Google Books request a book',
    [sLens.length, sLens.every((n) => n > 500 && n <= 600), await S.W('Object.keys(state.books).filter((k) => /^S[0-9]+$/.test(k)).every((k) => /\\.$/.test(state.books[k].description))'),
     (await S.W('__cat.calls')).filter((c) => c.indexOf('gb ') === 0).length], [144, true, true, 144]);

  await stage('S2', 'the most Google Books requests one fill of a 144-book shelf can make: every book has an ISBN and an author, none matches');
  const nb = [];
  for (let k = 0; k < 144; k++) { nb.push({ id: 'N' + k, title: 'Unfound Book ' + k, author: 'Nemo Author', isbn: '97820000' + String(10000 + k) }); }
  await S.put(nb);
  await S.W('(__cat.calls = [], document.querySelector(".deepread-desc-look").click(), 1)');
  await S.idle(120000); await S.wait(500);
  const s2 = await S.W('__cat.calls');
  check('S2 two Google Books queries a book at most (by ISBN, then by title and author): 288; every book marked none',
    [s2.filter((c) => c.indexOf('gb ') === 0).length, await S.W('Object.keys(state.books).filter((k) => /^N[0-9]+$/.test(k) && state.books[k].descFrom === "none").length')], [288, 144]);
  print('S2 Open Library requests in the same fill: ' + s2.filter((c) => c.indexOf('ol ') === 0).length);

  // ================================================================ the end
  await stage('Z', 'no page errors on any device');
  check('Z no page errors', [P.errors, T.errors, D.errors, S.errors], [[], [], [], []]);
});
