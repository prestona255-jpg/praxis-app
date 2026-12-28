// Praxis rig -- THE STANDARD TEST LIBRARY (LIB, 15 Dec 2026; docs/gate-design-note.md section D;
// docs/checkpoints/lib-test-library.md). One made-up reader's library that any suite can load: 150 books, 6 lenses,
// 30 notes, and one empty account that nothing writes. ALL MADE UP (Preston's ruling of 15 Dec 2026): nothing here is
// copied from Preston's account or any reader's account; no real shelf, no real note, no real lens.
//
// Load it in a suite (two lines; the suite's device signed in, its load latches open, its shelf empty):
//   (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());  // here: PraxisLibrary
//   const lib = await P.ev(PraxisLibrary.LOAD);   // in the device: written, then { hash, want, counts, wantCounts, ids }
//   check('... the library, by its hash', lib.hash, lib.want); check('... its counts', lib.counts, lib.wantCounts);
//
// Written through the app's own writers, never by setting state directly: each book as the scan confirm site writes
// one (js/views.js, the state.books[id] = {...} record, ensureBookFields, the shelf's bookIds, markBookPending,
// markBooksDirty, saveState); setProfile; captureNote (with its sixth argument, how); setRegisterDefault (for the one
// private margin, then put back); createUserTheme, assignBookToTheme, lensSetWhy, lensKeepExchange.
//
// The same every run: books have fixed ids; every date comes from T0; no clock and no random source is read. The
// app's own id makers (genThemeId, genEntryId) read the clock and the random source, so while the library writes, the
// device's clock answers the time this file gives each write and its random source is a fixed sequence restarted at
// each write; both are put back when the writing ends, even on a throw. It hashes what it wrote (every book on the
// shelf, the shelf's order, every lens and every note of the account, the profile, the note defaults and what waits to
// be sent (the pending sets); the
// account's id written as <uid>, so any account gives the same hash) and the suite checks that hash against HASH.
// When a build changes what the app's writers write ON PURPOSE, the hash moves: that build puts the new one here and
// says so in its report.
//
// Rig code, not app code: the app's ES3 rule does not bind it. ASCII only: other scripts are built from code points.
'use strict';
(function () {
  var L = {};
  L.uid = 'lib-reader';                 // the library's own account (a suite may load it into its own instead)
  L.emptyUid = 'lib-empty';             // the empty account: nothing in this file ever writes it
  L.T0 = 1767225600000;                 // 2026-01-01T00:00:00Z: the one constant every date comes from
  L.HASH = 'sha256:9f5896b7792ed0b588da597006e48cf6';   // measured 15 Dec 2026 on fb62a20 (praxis-v3.357), two runs alike
  L.URL = '/__rig/fixtures/library/library.js';
  L.LOAD = "(async function () { (0, eval)(await (await fetch('" + L.URL + "', { cache: 'no-store' })).text()); return PraxisLibrary.write(); })()";
  var HOUR = 3600000, MIN = 60000;

  // ------------------------------------------------------------------ what section D lists, as counts
  L.WANT = {
    books: 150, ids: 150, records: 150,
    status: { reading: 60, 'will-read': 30, read: 40, want: 10, finished: 10 },
    statusShown: { reading: 60, 'will-read': 40, read: 50 },
    categories: { named: 17, uncategorized: 6, blank: 6, largest: 26, largestName: 'Literary Fiction' },
    covers: { '2:3': 72, '3:4': 18, '1:1': 12, '3:2': 10, '1:2': 8, none: 15, missing: 15 },
    titles: { length120: 1, repeated: 1, noAuthor: 1, scripts: { cyrillic: 1, greek: 1, arabic: 1, hebrew: 1, devanagari: 1, cjk: 1 } },
    lenses: 6,
    lensBooks: [40, 4, 1, 5, 5, 6],
    lensGoneIds: 2, lensWhy: 1, lensSaid: 1, lensNameChars: 85,
    notes: 30,
    register: { marginalia: 27, question: 2, journal: 1, unknown: 0 },
    marginsOnBooks: 20, marginsMostOnOneBook: 5, inbox: 3, privateNotes: 2, overlong: 1,
    how: { typed: 6, spoken: 6, photo: 6, shared: 6, unmarked: 6 },
    profile: { onboardingSeen: true, displayNameOverride: 'Lib Reader' },
    pending: { books: 150, lenses: 6, notes: 30 }   // every record written still waits to be sent when the load answers
  };

  // ------------------------------------------------------------------ the made-up words
  var NOUNS = ['Salt', 'Lanterns', 'Small Rooms', 'Orchards', 'Ferries', 'Quiet Hours', 'Paper Birds', 'Low Tide',
    'Borrowed Light', 'Iron Gardens', 'the Northern Road', 'Cold Kitchens', 'Moths', 'Weather', 'Harbour Bells', 'Clay',
    'Long Grass', 'Glass Houses', 'Night Trains', 'Old Maps', 'Bridges', 'Unsent Letters', 'Copper', 'Fog', 'Thresholds',
    'Wells', 'Hollow Hills', 'Rain Cellars', 'Margins', 'Signal Fires'];
  var FORMS = [function (n) { return n; }, function (n) { return 'The Book of ' + n; }, function (n) { return n + ' at Dusk'; },
    function (n) { return 'Notes on ' + n; }, function (n) { return 'After ' + n; }];
  var FIRST = ['Ada', 'Bram', 'Cleo', 'Dov', 'Edda', 'Fen', 'Greer', 'Hal', 'Ines', 'Jory', 'Kai', 'Lute', 'Mira', 'Nils',
    'Oona', 'Pell', 'Quin', 'Rhea', 'Sol', 'Tamsin', 'Ula', 'Vero', 'Wren'];
  var LAST = ['Varnell', 'Quillon', 'Merrowby', 'Tasket', 'Brisk', 'Coldwater', 'Pennick', 'Ravensholt', 'Ilford', 'Yarrow',
    'Dunmere', 'Cask', 'Thorncastle', 'Abernook', 'Fennimore', 'Lisle', 'Marrable', 'Orrin', 'Sallow', 'Wickery'];
  var PRESSES = ['Lantern House', 'Northfold Press', 'Small Orchard Books', 'Quayside', 'Ferrous and Daughters', 'Blue Wick'];
  var CATS17 = ['Literary Fiction', 'Genre Fiction', 'Theory & Philosophy', 'Social & Political Thought', 'Race & Identity',
    'Education', 'History', 'Memoir & Biography', 'Psychology & Mind', 'Science & Nature', 'Technology & Society',
    'Religion & Spirituality', 'Poetry', 'Essays & Criticism', 'Arts & Culture', 'Business & Economics', 'Health & Living'];
  function cp(list) { return String.fromCharCode.apply(null, list); }
  var SCRIPT_TITLES = [   // made-up titles in six other scripts, written as code points (ASCII file)
    ['cyrillic', cp([0x0422, 0x0438, 0x0445, 0x0438, 0x0439, 0x20, 0x0431, 0x0435, 0x0440, 0x0435, 0x0433])],
    ['greek', cp([0x0397, 0x20, 0x03C3, 0x03B9, 0x03C9, 0x03C0, 0x03AE, 0x20, 0x03C4, 0x03BF, 0x03C5, 0x20, 0x03BD, 0x03B5, 0x03C1, 0x03BF, 0x03CD])],
    ['arabic', cp([0x0638, 0x0644, 0x20, 0x0627, 0x0644, 0x0646, 0x0647, 0x0631])],
    ['hebrew', cp([0x05D1, 0x05D9, 0x05EA, 0x20, 0x05D4, 0x05D0, 0x05D5, 0x05E8])],
    ['devanagari', cp([0x0928, 0x0926, 0x0940, 0x20, 0x0915, 0x093E, 0x20, 0x0917, 0x0940, 0x0924])],
    ['cjk', cp([0x9759, 0x304B, 0x306A, 0x5DDD, 0x306E, 0x672C])]];
  function rng(pairs) { var s = '[', i; for (i = 0; i < pairs.length; i += 2) { s += cp([pairs[i]]) + '-' + cp([pairs[i + 1]]); } return new RegExp(s + ']'); }
  var SCRIPT_RE = { cyrillic: rng([0x0400, 0x04FF]), greek: rng([0x0370, 0x03FF]), arabic: rng([0x0600, 0x06FF]), hebrew: rng([0x0590, 0x05FF]),
    devanagari: rng([0x0900, 0x097F]), cjk: rng([0x3040, 0x30FF, 0x4E00, 0x9FFF]) };
  var TITLE_120 = 'A Long and Patient History of the Small Rooms Where People Wait for News, with Notes on Weather, Lanterns, and the Tides';
  var LONG_LENS = 'What the quiet ones at the back of the room kept trying to tell us about leaving home';
  var SENT_A = ['She keeps the letter in the coat for a whole winter.', 'The ferry scene is the hinge of the book.',
    'I do not believe the narrator here.', 'This is the third time the bridge comes back.', 'Underlined twice: the kitchen is cold.',
    'Why does everyone wait for the post?', 'The map is wrong on purpose, I think.', 'A whole chapter with no one speaking.',
    'The weather is a character now.', 'Compare with the orchard chapter.', 'He never says what was in the well.',
    'The ending arrives too politely.'];
  var SENT_B = ['Come back to this.', 'Read it aloud.', 'Ask about it.', 'Same as before.', 'Not sure yet.', 'Mark the page.', 'Keep.'];

  // ------------------------------------------------------------------ the 150 books
  function fill(n, parts) { var out = [], i, j; for (i = 0; i < parts.length; i++) { for (j = 0; j < parts[i][1]; j++) { out.push(parts[i][0]); } } if (out.length !== n) { throw new Error('library: a table holds ' + out.length + ', not ' + n); } return out; }
  var CAT_POOL = (function () { var p = [['Literary Fiction', 26]], i; for (i = 1; i < 17; i++) { p.push([CATS17[i], 7]); } p.push(['Uncategorized', 6]); p.push(['', 6]); return fill(150, p); })();
  var STATUS_POOL = fill(150, [['reading', 60], ['will-read', 30], ['read', 40], ['want', 10], ['finished', 10]]);
  var COVER_POOL = fill(150, [['2:3', 72], ['3:4', 18], ['1:1', 12], ['3:2', 10], ['1:2', 8], ['none', 15], ['missing', 15]]);
  var SIZES = { '2:3': [200, 300], '3:4': [240, 320], '1:1': [240, 240], '3:2': [300, 200], '1:2': [160, 320] };
  function pad3(i) { return (i < 10 ? '00' : (i < 100 ? '0' : '')) + i; }
  function bookId(i) { return 'book_lib_' + pad3(i + 1); }
  function coverFor(i, kind) {
    if (kind === 'none') { return null; }
    if (kind === 'missing') { return '/lib-missing-cover/' + bookId(i) + '.jpg'; }   // same origin, never served: a 404
    var w = SIZES[kind][0], h = SIZES[kind][1], hue = (i * 37) % 360;
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "' viewBox='0 0 " + w + ' ' + h + "'>" +
      "<rect width='" + w + "' height='" + h + "' fill='hsl(" + hue + ",38%,42%)'/>" +
      "<rect x='12' y='12' width='" + (w - 24) + "' height='" + (h - 24) + "' fill='none' stroke='hsl(" + hue + ",30%,80%)' stroke-width='3'/></svg>";
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  function bookSpec(i) {
    var title = FORMS[Math.floor(i / 30)](NOUNS[i % 30]);
    var author = FIRST[i % 23] + ' ' + LAST[(i * 7) % 20];
    if (i === 7) { title = TITLE_120; }
    if (i === 12 || i === 13) { title = 'Collected Poems'; }       // one title, two books (two authors)
    if (i === 20) { author = ''; }                                  // no author
    if (i >= 30 && i < 36) { title = SCRIPT_TITLES[i - 30][1]; }
    var kind = COVER_POOL[(i * 77) % 150], cov = coverFor(i, kind);
    return {
      id: bookId(i), title: title, author: author, isbn: '', addedAt: L.T0 + i * HOUR,
      status: STATUS_POOL[(i * 47) % 150], genre: '', coverUrl: cov, coverCandidates: cov ? [cov] : [],
      pageCount: (i % 4) ? 120 + (i * 37) % 480 : null, publisher: (i % 2) ? PRESSES[i % 6] : '',
      year: (i % 3) ? String(1950 + (i * 13) % 75) : null, description: '', rating: null, dateRead: null,
      category: CAT_POOL[(i * 61) % 150]
    };
  }

  // ------------------------------------------------------------------ the clock, pinned only while writing
  var saved = null, NOW = 0, SEED = 0;
  function rand() { SEED = (SEED + 0x6D2B79F5) | 0; var t = SEED; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function pin() { saved = { now: Date.now, random: Math.random }; Date.now = function () { return NOW; }; Math.random = rand; }
  function unpin() { if (saved) { Date.now = saved.now; Math.random = saved.random; saved = null; } }
  function at(t) { NOW = t; SEED = t % 2147483647; }

  // ------------------------------------------------------------------ the writing
  function writeAll(uid) {
    var i, b, s;
    at(L.T0);
    setProfile(uid, { displayNameOverride: 'Lib Reader', onboardingSeen: true });
    for (i = 0; i < 150; i++) {                    // the scan confirm site's statements, one book at a time
      s = bookSpec(i);
      at(s.addedAt);
      state.books[s.id] = s;
      ensureBookFields(state.books[s.id]);
      ensureUser(uid);
      state.userBooks[uid].bookIds.push(s.id);
      markBookPending(uid, s.id);
      markBooksDirty();
      saveState();
    }
    var t = L.T0 + 160 * HOUR, lens = [];
    function newLens(name) { t = t + 10 * MIN; at(t); var th = createUserTheme(name); if (!th) { throw new Error('library: createUserTheme refused ' + name); } lens.push(th.id); return th.id; }
    function put(id, bid) { t = t + MIN; at(t); assignBookToTheme(id, bid); }
    var l1 = newLens('Rivers and the People Who Wait by Them');
    for (i = 0; i < 40; i++) { put(l1, bookId((i * 7) % 150)); }
    var l2 = newLens(LONG_LENS);
    for (i = 0; i < 4; i++) { put(l2, bookId(60 + i)); }
    var l3 = newLens('The One Book');
    put(l3, bookId(70));
    var l4 = newLens('Books That Have Gone');
    for (i = 0; i < 3; i++) { put(l4, bookId(80 + i)); }
    put(l4, 'book_lib_gone_1'); put(l4, 'book_lib_gone_2');       // ids no longer on the shelf (deleted on another device)
    var l5 = newLens('Small Rooms');
    for (i = 0; i < 5; i++) { put(l5, bookId(90 + i)); }
    t = t + MIN; at(t);
    lensSetWhy(l5, 'Because each of these happens almost entirely indoors, and I want to know why that comforts me.');
    var l6 = newLens('Night Trains and Other Departures');
    for (i = 0; i < 6; i++) { put(l6, bookId(100 + i)); }
    t = t + MIN; at(t);
    lensKeepExchange('theme', uid, l6, [{ t: 'I think it is less about leaving than about being allowed to.', at: t, name: '', lead: '', close: '', q: '' }], '');

    var k = 0, HOWS = ['typed', 'spoken', 'photo', 'shared', null];
    t = L.T0 + 200 * HOUR;
    function note(register, key, body) { t = t + 10 * MIN; at(t); var how = HOWS[k % 5]; k = k + 1; captureNote(register, body, key, [], true, how || undefined); }
    function body() { return SENT_A[k % 12] + ' ' + SENT_B[k % 7]; }
    for (i = 0; i < 5; i++) { note('marginalia', bookId(3), body()); }                  // five margins on one book
    for (i = 0; i < 19; i++) { note('marginalia', bookId(10 + i * 7), body()); }        // one margin on each of nineteen more
    note('question', bookId(40), 'What is the narrator refusing to name, and why does it matter that it is a well?');
    note('journal', 'journal', 'Read on the train again. The book made the carriage feel like a room I had lived in.');
    note('marginalia', 'inbox', 'A line to file later: the light under the door.');
    note('question', 'inbox', 'Is every book on this shelf secretly about weather?');    // a question on no book
    var longText = [], j;
    for (j = 0; j < 40; j++) { longText.push(SENT_A[j % 12] + ' ' + SENT_B[j % 7]); }
    note('marginalia', 'inbox', longText.join(' '));                                     // overlong, in the inbox
    t = t + MIN; at(t); setRegisterDefault('marginalia', true);                          // one private margin, then the default put back
    note('marginalia', bookId(17), 'Only for me: this is the book my brother lent me.');
    t = t + MIN; at(t); setRegisterDefault('marginalia', false);
    return lens;
  }

  // ------------------------------------------------------------------ counting and hashing what is there
  function ownedBy(map, uid) { var out = [], key; for (key in map) { if (map[key] && map[key].userId === uid) { out.push(map[key]); } } out.sort(function (a, c) { return a.id < c.id ? -1 : (a.id > c.id ? 1 : 0); }); return out; }
  function tally(list, f) { var o = {}, i, v; for (i = 0; i < list.length; i++) { v = f(list[i]); o[v] = (o[v] || 0) + 1; } return o; }
  function coverKind(b) {
    if (!b.coverUrl) { return 'none'; }
    if (b.coverUrl.indexOf('/lib-missing-cover/') === 0) { return 'missing'; }
    var m = /width%3D'(\d+)'%20height%3D'(\d+)'|width='(\d+)' height='(\d+)'/.exec(b.coverUrl);
    var w = m ? +(m[1] || m[3]) : 0, h = m ? +(m[2] || m[4]) : 0, key;
    for (key in SIZES) { if (SIZES[key][0] === w && SIZES[key][1] === h) { return key; } }
    return 'other';
  }
  L.count = function (uid) {
    var ids = (state.userBooks[uid] && state.userBooks[uid].bookIds) ? state.userBooks[uid].bookIds : [];
    var books = [], i, seen = {};
    for (i = 0; i < ids.length; i++) { seen[ids[i]] = true; if (state.books[ids[i]]) { books.push(state.books[ids[i]]); } }
    var cats = tally(books, function (b) { return b.category; }), named = 0, largest = 0, largestName = '', c;
    for (c in cats) { if (CATS17.indexOf(c) !== -1) { named++; if (cats[c] > largest) { largest = cats[c]; largestName = c; } } }
    var titles = tally(books, function (b) { return b.title; }), rep = 0, scripts = {}, sk;
    for (c in titles) { if (titles[c] > 1) { rep++; } }
    for (sk in SCRIPT_RE) { scripts[sk] = books.filter(function (b) { return SCRIPT_RE[sk].test(b.title); }).length; }
    var lenses = ownedBy(state.userThemes || {}, uid);
    lenses.sort(function (a, b) { return (a.createdAt - b.createdAt) || (a.id < b.id ? -1 : 1); });
    var notes = ownedBy(state.notebookEntries || {}, uid);
    var margins = notes.filter(function (n) { return n.register === 'marginalia' && n.bookIds && n.bookIds.length; });
    var perBook = tally(margins, function (n) { return n.bookIds[0]; }), most = 0;
    for (c in perBook) { if (perBook[c] > most) { most = perBook[c]; } }
    var prof = (state.users[uid] && state.users[uid].profile) ? state.users[uid].profile : {};
    var reg = tally(notes, function (n) { return n.register; });
    return {
      books: books.length, ids: Object.keys(seen).length, records: books.length,
      status: tally(books, function (b) { return b.status; }),
      statusShown: tally(books, function (b) { return normalizeStatus(b.status); }),
      categories: { named: named, uncategorized: cats.Uncategorized || 0, blank: cats[''] || 0, largest: largest, largestName: largestName },
      covers: tally(books, coverKind),
      titles: { length120: books.filter(function (b) { return b.title.length === 120; }).length, repeated: rep,
        noAuthor: books.filter(function (b) { return !b.author; }).length, scripts: scripts },
      lenses: lenses.length,
      lensBooks: lenses.map(function (t) { return t.bookIds.length; }),
      lensGoneIds: lenses.reduce(function (n, t) { return n + t.bookIds.filter(function (x) { return !state.books[x] || ids.indexOf(x) === -1; }).length; }, 0),
      lensWhy: lenses.filter(function (t) { return !!t.why; }).length,
      lensSaid: lenses.reduce(function (n, t) { return n + (t.said ? t.said.length : 0); }, 0),
      lensNameChars: lenses.reduce(function (m, t) { return Math.max(m, t.name.length); }, 0),
      notes: notes.length,
      register: { marginalia: reg.marginalia || 0, question: reg.question || 0, journal: reg.journal || 0,
        unknown: notes.length - (reg.marginalia || 0) - (reg.question || 0) - (reg.journal || 0) },
      marginsOnBooks: Object.keys(perBook).length, marginsMostOnOneBook: most,
      inbox: notes.filter(function (n) { return !n.filed; }).length,
      privateNotes: notes.filter(function (n) { return n.isPrivate === true; }).length,
      overlong: notes.filter(function (n) { return typeof n.body === 'string' && n.body.length > 2000; }).length,
      how: (function (h) { return { typed: h.typed || 0, spoken: h.spoken || 0, photo: h.photo || 0, shared: h.shared || 0, unmarked: h.unmarked || 0 }; })(tally(notes, function (n) { return n.how || 'unmarked'; })),
      profile: { onboardingSeen: prof.onboardingSeen === true, displayNameOverride: prof.displayNameOverride || '' },
      pending: (function (p) { return { books: p.books.length, lenses: p.lenses.length, notes: p.notes.length }; })(pendingOf(uid))
    };
  };
  function canon(v, uid) {
    if (v === undefined || v === null) { return 'null'; }
    if (typeof v === 'string') { return JSON.stringify(v === uid ? '<uid>' : v); }
    if (Array.isArray(v)) { return '[' + v.map(function (x) { return canon(x, uid); }).join(',') + ']'; }
    if (typeof v === 'object') { return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k], uid); }).join(',') + '}'; }
    return JSON.stringify(v);
  }
  // What the writers marked as waiting to be sent (FX-1's pending sets), read in the same moment as the rest: no save
  // has been confirmed yet, so every book, lens and note written is still in its set. Hashed and counted, so a copy
  // that drops markBookPending (or any writer's own pending mark) fails by its own line too (red-team, 15 Dec).
  function pendingOf(uid) {
    return { books: getPendingBookSync(uid).slice().sort(), lenses: getPendingSync('themes', uid).slice().sort(),
      notes: getPendingSync('notebook', uid).slice().sort() };
  }
  L.snapshot = function (uid) {
    var ids = state.userBooks[uid].bookIds.slice(), books = ids.map(function (id) { return state.books[id] || null; });
    var u = state.users[uid] || {};
    return canon({ bookIds: ids, books: books, lenses: ownedBy(state.userThemes || {}, uid), notes: ownedBy(state.notebookEntries || {}, uid),
      profile: u.profile || null, registerDefaults: u.registerDefaults || null, pending: pendingOf(uid) }, uid);
  };
  async function sha(text) {
    var d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)), a = new Uint8Array(d), s = '', i;
    for (i = 0; i < 16; i++) { s += (a[i] < 16 ? '0' : '') + a[i].toString(16); }
    return 'sha256:' + s;
  }

  // In a device, signed in, its latches open, its shelf empty: write the library into the signed-in account.
  L.write = async function () {
    var me = getCurrentUser(), uid = me && me.uid;
    if (!uid) { throw new Error('library: no one is signed in'); }
    if (!(booksLoaded && themesLoaded && notebookLoaded)) { throw new Error('library: the load latches are not open yet'); }
    ensureUser(uid);
    if (state.userBooks[uid].bookIds.length || ownedBy(state.notebookEntries || {}, uid).length || ownedBy(state.userThemes || {}, uid).length) {
      throw new Error('library: the account ' + uid + ' is not empty');
    }
    if (TITLE_120.length !== 120 || LONG_LENS.length !== 85) { throw new Error('library: a fixed length moved'); }
    var lens, text;
    pin();
    try { lens = writeAll(uid); text = L.snapshot(uid); } finally { unpin(); }
    var counts = L.count(uid);
    return { uid: uid, hash: await sha(text), want: L.HASH, chars: text.length, counts: counts, wantCounts: L.WANT,
      lenses: lens, books: state.userBooks[uid].bookIds.slice(0, 3) };
  };
  L.bookId = bookId;
  window.PraxisLibrary = L;
})();
