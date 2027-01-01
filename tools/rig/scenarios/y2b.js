// Praxis rig -- suite y2b: KEEP THE READING (Y2b, v3.357; docs/checkpoints/y2b-keep-the-reading.md).
// The real app runs in each device; the real Netlify function files run inside it through tools/rig/fixtures/y1/server-sim.js
// (as in y1a and y1b); Yumi's replies come from tools/rig/fixtures/y2b/y2b-fixtures.js, at the lengths the instruction texts
// allow. Reads are started from the #deepread page's own Run button. No paid call is made.
//   K0  a 144-book shelf and three notes written through the app's own writers; the latches open
//   K1  a full read keeps Yumi's map, each book's known or thin with its title and author, the three answers byte for byte,
//       every kept lens with shown or held, and the counts the copied report carries; the cloud holds the same reading; no
//       array inside an array and no undefined or NaN (Firestore refuses both)
//   K2  a reload returns the same reading and #deepread shows it with its date; a second device of the same reader loads it
//   K3  a second reader and a signed-out visitor see none of it; the rules for /userLensOffers are unchanged
//   K4  a second read is kept beside the first (the first byte for byte); a sixth drops only the oldest, the other four byte
//       for byte; the lens-offers document with five readings, measured
//   K5  a failed read and a stopped read (closed mid-read; signed out mid-read) keep nothing
//   K6  each way a note is saved stamps its own way (nine ways, with the ruled cases); an old note stays unmarked; the field
//       survives an edit and a sync
//   K7  a field-by-field compare: no book changed, no note changed beyond the new field
//   K8  the page in the back: it asks at once on return; time in the back alone does not trip the 6-minute limit (a step
//       in the back is bounded by the server's own limits (Y4b), which then shows as the pause below); a reply
//       the server no longer holds pauses the read (no model call by itself), Run again finishes it, End the read keeps
//       nothing; the screen lock asked for at the start and let go at the end, on failure and on a pause; no lock is no error;
//       two step-2 replies gone at once (only those two sent again, on the tap); a throw inside the keep still ends the
//       read; a reading dated before the five kept (a clock behind) is not kept, and the page says so (red-team N1, N3, N5)
//   K9 what the deep read sends to the model is byte for byte what v3.356 sent
//   K10 an older app's save drops the readings field: the device that kept them puts every one back, byte for byte
//   K11 a removed book: the reading is byte for byte, and #deepread marks the book "no longer on your shelf"
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y2b -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

// What v3.356 (6c4c3c6) sends for the K1 read, every request body sorted and joined: its length and FNV-1a hash, measured
// by this suite on a git archive of 6c4c3c6 (docs/checkpoints/y2b-keep-the-reading.md, the failing-first run).
const SEND_EXPECT = '183986:2436120815';

const RULES_BLOCK = 'match /userLensOffers/{uid} {\n' +
  '      allow read, create, update: if onList()\n' +
  '                                  && request.auth.uid == uid;\n' +
  '      allow delete: if request.auth != null && request.auth.uid == uid;   // L3.2 ruling: never list-gated\n' +
  '    }';

// In a device: the page's visibility under the suite's hand, and a stand-in screen lock that counts what the page asks.
const VIS_WL = "window.__vis = 'visible'; " +
  "Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return window.__vis; } }); " +
  "Object.defineProperty(document, 'hidden', { configurable: true, get: function () { return window.__vis === 'hidden'; } }); " +
  "window.__wl = { req: 0, rel: 0, auto: 0, live: 0, cur: null, refuse: false }; " +
  "window.__wlOn = function () { Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: function () { __wl.req++; " +
  "  if (__wl.refuse) { return Promise.reject(new Error('NotAllowedError')); } var s = new EventTarget(); s.released = false; " +
  "  s.release = function () { if (!s.released) { s.released = true; __wl.rel++; __wl.live--; s.dispatchEvent(new Event('release')); } return Promise.resolve(); }; " +
  "  __wl.live++; __wl.cur = s; return Promise.resolve(s); } } }); }; " +
  "window.__wlOff = function () { Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: undefined }); }; __wlOn(); " +
  "window.__setVis = function (v) { window.__vis = v; if (v === 'hidden' && __wl.cur && !__wl.cur.released) { __wl.cur.released = true; __wl.auto++; __wl.live--; __wl.cur.dispatchEvent(new Event('release')); } " +
  "  document.dispatchEvent(new Event('visibilitychange')); }; __setVis('visible'); " +
  "window.__bad = function bad(v, inArr) { if (v === undefined) { return 'undefined'; } if (typeof v === 'number' && !isFinite(v)) { return 'NaN'; } " +
  "  if (Array.isArray(v)) { if (inArr) { return 'an array inside an array'; } for (const x of v) { const r = bad(x, true); if (r) { return r; } } return ''; } " +
  "  if (v && typeof v === 'object') { for (const k of Object.keys(v)) { const r = bad(v[k], false); if (r) { return r + ' at ' + k; } } } return ''; }; " +
  "window.__fnv = function (t) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return t.length + ':' + h; }; " +
  "var k = ['home', 'shelf', 'notebook', 'yumi', 'sees', 'memory', 'lenses', 'profile', 'about', 'field', 'search', 'commons', 'scan', 'arcs', 'book', 'deepread'], i; " +
  "for (i = 0; i < k.length; i++) { localStorage.setItem('praxis_intro_' + k[i], 'true'); } " +
  "var p = document.querySelector('.intro-panel-wrap'); if (p && p.parentNode) { p.parentNode.removeChild(p); } 1;";

rigSuite(async function () {
  const A = 'y2breader', B = 'y2bother';
  print('== Y2b KEEP THE READING, on ' + LABEL + ' ==');

  // the server files and the fixtures, loaded into a device (again after each reload)
  const SERVER_JS = "(async function(){ for (const f of ['/__rig/fixtures/y1/server-sim.js', '/__rig/fixtures/y1/y1b-fixtures.js', '/__rig/fixtures/y2b/y2b-fixtures.js']) { (0, eval)(await (await fetch(f, { cache: 'no-store' })).text()); } " +
    "const r = await __y1.init(); __y1.env.PRAXIS_CLIENT_KEY = (typeof PRAXIS_CLIENT_KEY === 'string') ? PRAXIS_CLIENT_KEY : 'k'; " +
    "__y1.env.PRAXIS_DEEP_READ_UIDS = " + J(A + ',' + B) + "; __y1.clientUid = getCurrentUser().uid; __y1.routeClient(true); __y2b.reset(); return r.missing; })()";
  // ---- a device, signed in, with the page's visibility and the screen lock under the suite's hand
  async function dev(name, uid, server) {
    const d = await (await rig.device(name).open()).sign_in(uid);
    d.run = async (js) => { try { return await d.ev('(async function(){ try { ' + js + ' } catch (e) { return { __err: String(e && e.message || e) }; } })()'); } catch (e) { return { __err: String(e.message || e) }; } };
    d.W = (expr) => d.run('return ' + expr + ';');
    await d.ev(VIS_WL);
    if (server) { d.serverMissing = await d.ev(SERVER_JS); }
    return d;
  }
  const readings = (D, uid) => D.W('JSON.stringify((state.userLensOffers && state.userLensOffers[' + J(uid) + '] && state.userLensOffers[' + J(uid) + '].readings) || [])');
  const cloudReadings = (uid) => J((rig.cloud.docs['userLensOffers/' + uid] || {}).readings || []);
  async function toPage(D) {
    await D.run("location.hash = '#deepread'; return 1;");
    await D.waitFor("document.querySelector('.deepread-run')", 15000);
  }
  // start a read from the page's own Run button (answers typed into its three boxes)
  async function startRead(D, cfg, pollMs, hold) {
    await toPage(D);
    return D.run('__y2b.reset(' + J(cfg || {}) + '); ' + (hold ? '__y1.hold(); ' : '') + 'DEEP_READ_POLL_MS = ' + (pollMs || 30) + '; ' +
      "const ta = document.querySelectorAll('textarea.deepread-a'); __y2b.answers.forEach((a, i) => { ta[i].value = a; ta[i].dispatchEvent(new Event('input')); }); " +
      "document.querySelector('.deepread-run').click(); return 1;");
  }
  const readDone = (D, ms) => D.waitFor("!deepReadPage.busy && (deepReadPage.report || '').indexOf('Result:') !== -1", ms || 60000).then(() => true, () => false);
  async function fullRead(D, cfg) { await startRead(D, cfg); await readDone(D); await D.wait(300); return D.W('[deepReadPage.report, deepReadPage.status]'); }
  const starts = (D) => D.W('__y1.clientCalls.filter((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start").length');
  const pickups = (D) => D.W('__y1.clientCalls.filter((c) => c.praxis_deep_read && c.praxis_deep_read.op === "pickup").length');

  // ======================================================================== K0
  await stage('K0', 'a 144-book shelf and its notes, written through the app\'s own writers');
  const P = await dev('phone', A, true);
  check('K0 every function file is in the tree', P.serverMissing, []);
  await P.run('setProfile(getCurrentUser().uid, { yumiYes: "granted", dictationAsked: "granted" }); return 1;');
  await P.wait(900);
  const seeded = await P.W('__y2b.seed()');
  await P.W('__fx.lensNames()');
  await P.wait(1500);
  check('K0 the shelf holds 144 books; the four load latches are open', [seeded, await P.W('__fx.latches()')], [144, [true, true, true, true]]);
  const booksBefore = await P.W('JSON.stringify(state.books)');
  const NID = await P.W('__y2b.ids');
  const oldNotes = await P.W('JSON.stringify([__y2b.ids.n1, __y2b.ids.n2, __y2b.ids.n3].map((k) => state.notebookEntries[k]))');

  // ======================================================================== K1
  await stage('K1', 'a full read is kept: the map, known or thin, the answers byte for byte, the lenses shown or held, the counts');
  const r1 = await fullRead(P);
  // Y3 (23 Dec 2026) changed step 3's text in four ruled places and nothing else that is sent. They are undone here, each
  // found exactly once in the step 3 body and in no other, so what is compared is still v3.356's bytes.
  const Y3_UNDO = [['- x: three to five sentences, at most 600 characters, in your own voice, on what these books do together and why they sit beside what the reader said. For a lens from the books alone, say that the reader did not speak about it. It explains the idea the books hold. It never states or implies a fact about the reader, and it follows every rule below.\n', ''],
    ['The name, the tie, the question and x still name an idea', 'The name and the tie still name an idea'], ['into tie, q or x', 'into tie or q'], ['"tie":"...","x":"...","q"', '"tie":"...","q"'],
    // lost-send (v3.362): the two lines that tell Yumi where an id goes
    ['what they said by putting its id in said', 'what they said, by id'], [' Their ids go in said and notes and nowhere else: never write an id such as a1.2 or n3 in the name, tie, q or x.', ' Cite ids instead.']];
  const undone = await P.W('(function () { const u = ' + JSON.stringify(Y3_UNDO) + ', n = u.map(() => 0); const t = __fx.bodies().map((b) => { let s = JSON.stringify(b); u.forEach((p, i) => { const a = JSON.stringify(p[0]).slice(1, -1), z = JSON.stringify(p[1]).slice(1, -1), c = s.split(a); n[i] += c.length - 1; s = c.join(z); }); return s; }).sort().join("\\n"); return { n: n, hash: __fnv(t) }; })()');
  check('K1 Y3\'s four changes and lost-send\'s two are in what was sent, once each', undone.n, [1, 1, 1, 1, 1, 1]);
  const send1 = undone.hash;
  print('K1 report head: ' + J(r1[0].split('\n').slice(0, 4)) + ' · status: ' + J(r1[1]));
  print('K1 what was sent (all request bodies, sorted): ' + send1);
  const rec1s = await readings(P, A);
  const R1 = JSON.parse(rec1s);
  check('K1 the read ended OK and exactly one reading is kept', [r1[0].indexOf('Result: OK') !== -1, R1.length], [true, 1]);
  const k1 = R1[0] || { books: [], map: { groups: [] }, answers: [], lenses: [], counts: {} };
  const exp1 = await P.W('JSON.parse(__y2b.step1(__fx.ofStep(1)[0].messages[0].content).text)');
  check('K1 the answers are kept exactly as typed (a trailing space, line breaks, a curly quote, a misspelling, an emoji)',
    k1.answers.map((a) => a.text), await P.W('__y2b.answers'));
  check('K1 each answer keeps its question and its way', k1.answers.map((a) => [a.q, a.how]), await P.W('DEEP_READ_QUESTIONS.map((q) => [q, "typed"])'));
  check('K1 Yumi\'s map: every group (id, working name, what it asks, its books), the books alone, the movement, the weight, the open questions',
    [k1.map.groups.map((g) => [g.id, g.name, g.asks, g.books]), k1.map.alone, k1.map.movement, k1.map.weight, k1.map.open],
    [exp1.groups.map((g) => [g.id, g.working_name, g.asks, g.books]), exp1.alone, exp1.movement, exp1.weight, exp1.open]);
  const shelf1 = await P.W('state.userBooks[getCurrentUser().uid].bookIds.map((id) => [id, state.books[id].title, state.books[id].author])');
  check('K1 every book, in the order sent, with its title and author as they were and its known or thin',
    [k1.books.length, k1.books.map((b) => [b.id, b.title, b.author]), k1.books.map((b) => b.know).join(',')],
    [144, shelf1, exp1.books.map((b) => b.know).join(',')]);
  check('K1 the eight kept lenses in order, five shown and three held, each with its source, books, tie and question',
    [k1.lenses.length, k1.lenses.map((l) => l.name), k1.lenses.map((l) => l.shown), k1.lenses.every((l) => l.books.length >= 2 && l.tie.length > 150 && l.tie.length <= 160 && /\?$/.test(l.q))],
    [8, [1, 2, 3, 4, 5, 6, 7, 8].map((k) => 'Fixture lens number ' + k + ' of nine'), [true, true, true, true, true, false, false, false], true]);
  check('K1 the lenses match the copied report line for line ([shown] / [held])',
    k1.lenses.map((l, i) => r1[0].indexOf((i + 1) + '. [' + (l.shown ? 'shown' : 'held') + '] ' + l.name + '   (source: ' + l.source + ')') !== -1), [true, true, true, true, true, true, true, true]);
  check('K1 a cited note is kept by the note\'s own id', k1.lenses[0] ? k1.lenses[0].notes : null, [NID.n1]);
  const cl = /Books: (\d+) · thin: (\d+) · groups: (\d+) · alone: (\d+) · in any lens: (\d+)/.exec(r1[0]) || [];
  const cl2 = /Notes sent: (\d+) · linked by step 2: (\d+) · most requests at once: (\d+)/.exec(r1[0]) || [];
  check('K1 the counts are the copied report\'s', [k1.counts.books, k1.counts.thin, k1.counts.groups, k1.counts.alone, k1.counts.inLens, k1.counts.notesSent, k1.counts.linked, k1.counts.mostAtOnce],
    [cl[1], cl[2], cl[3], cl[4], cl[5], cl2[1], cl2[2], cl2[3]].map(Number));
  await P.wait(800);
  check('K1 the cloud\'s lens-offers document holds the same reading, byte for byte', cloudReadings(A), rec1s);
  check('K1 no array inside an array, no undefined, no NaN in the kept reading (Firestore refuses them)',
    await P.W('__bad(state.userLensOffers[getCurrentUser().uid].readings, false)'), '');
  check('K1 the page says it was kept, and so does the copied report', [r1[1].indexOf('Kept on your account') !== -1, r1[0].indexOf('Kept on your account: this reading (1 of 5 kept).') !== -1], [true, true]);
  check('K1 the offers beside it are untouched', await P.W('Object.keys(state.userLensOffers[getCurrentUser().uid].offers).sort()'), ['o1', 'o2', 'o3']);

  // ======================================================================== K2
  await stage('K2', 'a reload returns the same reading; #deepread shows it with its date; a second device of the same reader');
  const when1 = await P.W('(function (ms) { const d = new Date(ms), p = (n) => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()); })(' + (k1.ranAt || 0) + ')');
  P.close(); await P.open(); await P.ev(VIS_WL); await P.wait(1500);
  await toPage(P);
  const kept2 = await P.W('[document.querySelector(".deepread-kept") ? document.querySelector(".deepread-kept").value : "", getComputedStyle(document.querySelector(".deepread-kept") || document.body).display]');
  check('K2 after the reload the device holds the same reading, byte for byte', await readings(P, A), rec1s);
  check('K2 #deepread shows the last kept reading with its date and time', [kept2[0].split('\n')[0], kept2[1] !== 'none'], ['Last kept reading: ' + when1 + ' (1 of 5 kept)', true]);
  check('K2 the shown reading carries the answers as typed and the lenses with shown or held',
    [kept2[0].indexOf(R1.length ? k1.answers[1].text : '?') !== -1, kept2[0].indexOf('6. [held] Fixture lens number 6 of nine') !== -1, kept2[0].indexOf('1. [shown] Fixture lens number 1 of nine') !== -1], [true, true, true]);
  const T = await dev('tablet', A, false); await T.wait(1500);
  check('K2 a second device of the same reader loads the same reading from the cloud, byte for byte', await readings(T, A), rec1s);

  // ======================================================================== K3
  await stage('K3', 'a second reader and a signed-out visitor see none of it');
  const L = await dev('laptop', B, false); await L.wait(1500);
  await toPage(L);
  check('K3 a second reader: no reading in their account, none shown, none of the first reader\'s words anywhere in their app',
    [await readings(L, B), await L.W('document.querySelector(".deepread-kept") ? document.querySelector(".deepread-kept").value : ""'),
     await L.W('JSON.stringify(state).indexOf("teh feeling") !== -1'), J(rig.cloud.docs['userLensOffers/' + B] || {}).indexOf('teh feeling') !== -1], ['[]', '', false, false]);
  await L.run('await firebase.auth().signOut(); return 1;'); await L.wait(800);
  await toPage(L);
  check('K3 a signed-out visitor: #deepread says sign in first and shows no reading',
    [await L.W('document.querySelector(".deepread-line").textContent'), await L.W('document.querySelector(".deepread-kept") ? document.querySelector(".deepread-kept").value : ""')], ['Sign in first.', '']);
  const rules = await L.run("return (await (await fetch('/firestore.rules', { cache: 'no-store' })).text()).replace(/\\r\\n/g, '\\n');");
  check('K3 the rules for /userLensOffers are unchanged: read and write only by the owner on the list, delete only by the owner',
    [typeof rules === 'string' && rules.indexOf(RULES_BLOCK) !== -1, typeof rules === 'string' && (rules.match(/userLensOffers/g) || []).length], [true, 1]);
  L.close();

  // ======================================================================== K4
  await stage('K4', 'a second read is kept beside the first; a sixth drops only the oldest');
  await P.ev(SERVER_JS);
  await P.wait(300);
  const r2 = await fullRead(P);
  const R2 = JSON.parse(await readings(P, A));
  check('K4 a second read: two kept, the first byte for byte, the second after it', [r2[0].indexOf('Result: OK') !== -1, R2.length, J(R2[0]), R2[1] && R2[1].id !== k1.id], [true, 2, J(k1), true]);
  for (let n = 3; n <= 5; n++) { await fullRead(P); }
  const R5 = JSON.parse(await readings(P, A));
  check('K4 five reads, five kept', R5.length, 5);
  await P.wait(800);
  const doc5 = rig.cloud.docs['userLensOffers/' + A] || {};
  const doc5Bytes = new TextEncoder().encode(J(doc5)).length;
  print('K4 the lens-offers document with five readings on the 144-book shelf: ' + doc5Bytes + ' B (JSON, UTF-8); Firestore\'s limit 1,048,576 B: ' +
    (1048576 - doc5Bytes) + ' B under it (' + (100 * doc5Bytes / 1048576).toFixed(1) + '% used); one reading ' + new TextEncoder().encode(J(R5[4] || {})).length + ' B');
  check('K4 the document with five readings sits well under the 700 KB line and Firestore\'s 1 MiB', [(doc5.readings || []).length, doc5Bytes < 716800], [5, true]);
  const r6 = await fullRead(P);
  const R6 = JSON.parse(await readings(P, A));
  check('K4 a sixth read: still five; the oldest (the first) gone; the other four byte for byte; the sixth last',
    [r6[0].indexOf('Result: OK') !== -1, R6.length, R6.map((r) => r.id).indexOf(k1.id), J(R6.slice(0, 4)), R6[4] && R5.map((r) => r.id).indexOf(R6[4].id) === -1, r6[0].indexOf('(5 of 5 kept)') !== -1],
    [true, 5, -1, J(R5.slice(1)), true, true]);
  await P.wait(800);
  check('K4 the cloud agrees, byte for byte', cloudReadings(A), J(R6));

  // ======================================================================== K5
  await stage('K5', 'a failed read and a stopped read keep nothing');
  const before5 = await readings(P, A);
  const rf = await fullRead(P, { s3bad: true });
  check('K5 a failed read (step 3 twice not JSON): its named error, nothing kept, and the page says so',
    [rf[0].indexOf('Result: ERROR deep_read_step3_bad_reply') !== -1, await readings(P, A) === before5, rf[1].indexOf('Nothing was kept.') !== -1], [true, true, true]);
  await startRead(P, {}, 30, true);
  await P.waitFor('__y1.clientCalls.some((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start") && deepReadPage.busy', 10000);
  P.close(); await P.open(); await P.ev(VIS_WL); await P.wait(1500);
  check('K5 a read closed mid-read (the page reloaded): nothing kept', await readings(P, A), before5);
  await P.ev(SERVER_JS);
  await startRead(P, {}, 30, true);
  await P.waitFor('__y1.clientCalls.some((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start") && deepReadPage.busy', 10000);
  await P.run('await firebase.auth().signOut(); __y1.bgHold.release(); return 1;');
  await readDone(P, 30000); await P.wait(300);
  const so = [await P.W('deepReadPage.report.split("\\n")[1]'), J((rig.cloud.docs['userLensOffers/' + A] || {}).readings)];
  await P.run('__rigSignIn(' + J(A) + '); return 1;'); await P.wait(1500);
  check('K5 a read whose reader signed out before the end: it ends in an error; nothing kept, for anyone (cloud and device)',
    [String(so[0]).indexOf('Result: ERROR') === 0, so[1], await readings(P, A), J((rig.cloud.docs['userLensOffers/' + B] || {}).readings || [])], [true, before5, before5, '[]']);

  // ======================================================================== K6
  await stage('K6', 'each way a note is saved stamps its own way');
  await P.run("location.hash = '#notebook'; return 1;"); await P.wait(500);
  await P.ev("window.__spoken = 'Words spoken into the phone.'; ImportCapture.canRecord = function () { return true; }; " +
    "ImportCapture.recordAndTranscribe = function (o) { setTimeout(function () { if (o.onStart) { o.onStart(); } o.onResult(window.__spoken); }, 5); return { stop: function () {} }; }; " +
    "window.__seg = function () { return Promise.resolve([{ text: 'The first part of the note.', type: 'note' }, { text: 'The second part of the note.', type: 'note' }]); }; ImportCapture.segmentDoc = function (b) { return window.__seg(b); }; " +
    "window.__notes = function () { return Object.keys(state.notebookEntries); }; " +
    "window.__new = function (before) { return Object.keys(state.notebookEntries).filter(function (k) { return before.indexOf(k) === -1; }); }; " +
    "window.__type = function (t) { var f = capEl('capField'); f.value = t; f.dispatchEvent(new Event('input')); }; " +
    "window.__more = function (t) { var f = capEl('capField'); f.value = f.value + t; f.dispatchEvent(new Event('input')); }; 1;");
  const way = {};
  // 1 the Note way, typed
  way.typed = await P.run("const b = __notes(); openCaptureDoor({ type: true }); __type('Typed into the Note way.'); capCommit(); const n = __new(b); return n.length === 1 ? state.notebookEntries[n[0]].how : n.length;");
  // 2 the Voice way
  way.spoken = await P.run("const b = __notes(); capSetMode('voice'); document.getElementById('capMic').click(); await new Promise((r) => setTimeout(r, 60)); const v = capEl('capField').value; capCommit(); const n = __new(b); window.__spokenId = n[0]; return [v, n.length === 1 ? state.notebookEntries[n[0]].how : n.length];");
  // 2b dictated, then switched to Note, then typed on: spoken
  way.switched = await P.run("const b = __notes(); capSetMode('voice'); document.getElementById('capMic').click(); await new Promise((r) => setTimeout(r, 60)); capSetMode('note'); __more(' And typed after.'); capCommit(); const n = __new(b); window.__switchedId = n[0]; return n.length === 1 ? [state.notebookEntries[n[0]].body, state.notebookEntries[n[0]].how] : n.length;");
  // 2c typed first, then dictation appended: typed (the words first arrived typed)
  way.typedFirst = await P.run("const b = __notes(); capSetMode('note'); __type('Typed first.'); capSetMode('voice'); document.getElementById('capMic').click(); await new Promise((r) => setTimeout(r, 60)); capCommit(); const n = __new(b); return n.length === 1 ? [state.notebookEntries[n[0]].body, state.notebookEntries[n[0]].how] : n.length;");
  // 3 the Photo way
  way.photo = await P.run("const b = __notes(); capSetMode('photo'); const c = document.createElement('canvas'); c.width = 8; c.height = 8; const blob = await new Promise((r) => c.toBlob(r, 'image/png')); " +
    "capAddStagedPhoto(new File([blob], 'p.png', { type: 'image/png' })); for (let i = 0; i < 50 && !capStagedImages.length; i++) { await new Promise((r) => setTimeout(r, 50)); } " +
    "__type('A note with a photo.'); capCommit(); for (let i = 0; i < 60 && !__new(b).length; i++) { await new Promise((r) => setTimeout(r, 50)); } const n = __new(b); return n.length === 1 ? [state.notebookEntries[n[0]].images.length, state.notebookEntries[n[0]].how] : n.length;");
  // 4 shared from another app
  way.shared = await P.run("const b = __notes(); capSetMode('note'); history.replaceState(null, '', location.pathname + '?text=' + encodeURIComponent('Shared from another app.') + location.hash); capHandleShareTarget(); " +
    "const v = capEl('capField').value; capCommit(); const n = __new(b); return [v, n.length === 1 ? state.notebookEntries[n[0]].how : n.length];");
  // the single-note Undo puts the words back; filed again they keep their way
  way.undo = await P.run("capSetMode('voice'); document.getElementById('capMic').click(); await new Promise((r) => setTimeout(r, 60)); capCommit(); const b = __notes(); capUndo(); const back = capEl('capField').value; capCommit(); const n = __new(b); return [back, n.length === 1 ? state.notebookEntries[n[0]].how : n.length];");
  // 5 and 6 a split keeps its original's way, and so does its undo
  way.split = await P.run("const pid = window.__spokenId; const b = __notes(); capOfferSplit(pid); for (let i = 0; i < 60 && !(capSplitState && capSplitState.phase === 'review'); i++) { await new Promise((r) => setTimeout(r, 30)); } " +
    "capAcceptSplit(); const kids = __new(b); const kh = kids.map((k) => state.notebookEntries[k] && state.notebookEntries[k].how); const b2 = __notes(); capUndoSplit(); const back = __new(b2); return [kids.length, kh, back.length, back.map((k) => state.notebookEntries[k].how)];");
  way.splitOld = await P.run("const pid = " + J(NID.n3) + "; const b = __notes(); capOfferSplit(pid); for (let i = 0; i < 60 && !(capSplitState && capSplitState.phase === 'review'); i++) { await new Promise((r) => setTimeout(r, 30)); } " +
    "capAcceptSplit(); const kids = __new(b); const r = [kids.length, kids.map((k) => state.notebookEntries[k] && ('how' in state.notebookEntries[k]))]; capUndoSplit(); return r;");
  const spokenId = await P.W('window.__switchedId');
  // a restored draft keeps its way (dictated, the sheet closed, the app reloaded)
  await P.run("capSetMode('voice'); window.__spoken = 'Spoken, then left as a draft.'; document.getElementById('capMic').click(); await new Promise((r) => setTimeout(r, 60)); capClose(); return 1;");
  const draftLs = await P.W('JSON.stringify(nbDraftLoad(getCurrentUser().uid, CAP_DRAFT_KEY))');
  P.close(); await P.open(); await P.ev(VIS_WL); await P.wait(1500);
  await P.run("location.hash = '#notebook'; return 1;"); await P.wait(500);
  way.draft = await P.run("const b = Object.keys(state.notebookEntries); openCaptureDoor({}); const v = capEl('capField').value; capCommit(); const n = Object.keys(state.notebookEntries).filter((k) => b.indexOf(k) === -1); return [v, n.length === 1 ? state.notebookEntries[n[0]].how : n.length];");
  // 7 the book page's Add marginalia
  await P.run("location.hash = '#book/bk_y2b_2'; return 1;"); await P.wait(800);
  const mb = await P.W('Object.keys(state.notebookEntries)');
  await P.run("openMarginaliaEditor('bk_y2b_2'); const ed = document.querySelector('.wc-input'); if (!ed) { return 'no canvas'; } ed.focus(); ed.textContent = 'A margin note typed on the book page.'; ed.dispatchEvent(new Event('input', { bubbles: true })); return 1;");
  await P.wait(1600);
  way.marg = await P.W('Object.keys(state.notebookEntries).filter((k) => ' + J(mb) + '.indexOf(k) === -1).map((k) => [state.notebookEntries[k].body, state.notebookEntries[k].how])');
  // 8 the first-run note
  way.intro = await P.run("const b = Object.keys(state.notebookEntries); Intros.startJourney(); for (let i = 0; i < 10 && !document.getElementById('ij-noteta'); i++) { document.getElementById('ij-next').click(); await new Promise((r) => setTimeout(r, 30)); } " +
    "const ta = document.getElementById('ij-noteta'); if (!ta) { return 'no note step'; } ta.value = 'One honest sentence, on the first run.'; document.getElementById('ij-keepnote').click(); " +
    "const n = Object.keys(state.notebookEntries).filter((k) => b.indexOf(k) === -1); Intros.closeJourney(); return n.map((k) => [state.notebookEntries[k].body, state.notebookEntries[k].how]);");
  // 9 the journal editor (no caller in the app today; driven through its own host)
  way.journal = await P.run("const b = Object.keys(state.notebookEntries); let h = document.getElementById('notebook-editor-host'); if (!h) { h = document.createElement('div'); h.id = 'notebook-editor-host'; document.body.appendChild(h); } " +
    "views.openJournalEditor(); const t = document.querySelector('.notebook-editor-body'); if (!t) { return 'no editor'; } t.value = 'A journal entry, typed.'; t.dispatchEvent(new Event('input')); document.querySelector('.notebook-editor-save').click(); " +
    "const n = Object.keys(state.notebookEntries).filter((k) => b.indexOf(k) === -1); return n.map((k) => [state.notebookEntries[k].body, state.notebookEntries[k].how]);");
  print('K6 the ways: ' + J(way));
  check('K6 (1) the Note way: typed', way.typed, 'typed');
  check('K6 (2) the Voice way: spoken', way.spoken, ['Words spoken into the phone.', 'spoken']);
  check('K6 (2) dictated, switched to Note, typed on: still spoken (the words first arrived spoken)', way.switched, ['Words spoken into the phone. And typed after.', 'spoken']);
  check('K6 (2) typed first, dictation added after: typed', way.typedFirst, ['Typed first. Words spoken into the phone.', 'typed']);
  check('K6 (3) the Photo way: photo, with its photo', way.photo, [1, 'photo']);
  check('K6 (4) shared from another app: shared', way.shared, ['Shared from another app.', 'shared']);
  check('K6 the single-note Undo puts the words back; filed again, still spoken', way.undo, ['Words spoken into the phone.', 'spoken']);
  check('K6 (5) a split keeps its original\'s way; (6) so does its undo', way.split, [2, ['spoken', 'spoken'], 1, ['spoken']]);
  check('K6 a split of an old unmarked note: the parts stay unmarked (never guessed)', way.splitOld, [2, [false, false]]);
  check('K6 a restored draft keeps its way (the draft holds it; filed after a reload: spoken)', [JSON.parse(draftLs || 'null') && JSON.parse(draftLs).how, way.draft], ['spoken', ['Spoken, then left as a draft.', 'spoken']]);
  check('K6 (7) the book page\'s Add marginalia: typed', way.marg, [['A margin note typed on the book page.', 'typed']]);
  check('K6 (8) the first-run note: typed', way.intro, [['One honest sentence, on the first run.', 'typed']]);
  check('K6 (9) the journal editor: typed', way.journal, [['A journal entry, typed.', 'typed']]);
  check('K6 the three notes saved before stay unmarked', await P.W('[' + J(NID.n1) + ', ' + J(NID.n2) + '].map((k) => "how" in state.notebookEntries[k])'), [false, false]);
  const edited =await P.run('updateNotebookEntryBody(' + J(spokenId) + ', "Edited later by typing."); return [state.notebookEntries[' + J(spokenId) + '].body, state.notebookEntries[' + J(spokenId) + '].how];');
  await P.wait(1000);
  check('K6 an edit by typing keeps the stamp', edited, ['Edited later by typing.', 'spoken']);
  const cloudNb = (rig.cloud.docs['userNotebook/' + A] || {}).notebookEntries || {};
  check('K6 the cloud copy carries the field', [get(cloudNb[spokenId] || {}, 'how'), get(cloudNb[spokenId] || {}, 'body')], ['spoken', 'Edited later by typing.']);
  T.close(); const T2 = await dev('tablet', A, false); await T2.wait(1500);
  check('K6 a sync round trip: a second device loads the stamp unchanged', await T2.W('[state.notebookEntries[' + J(spokenId) + '] && state.notebookEntries[' + J(spokenId) + '].how, "how" in (state.notebookEntries[' + J(NID.n1) + '] || { how: 1 })]'), ['spoken', false]);
  T2.close();

  // ======================================================================== K7
  await stage('K7', 'a field-by-field compare: no book changed, no note changed beyond the new field');
  const booksNow = await P.W('JSON.stringify(state.books)');
  check('K7 every book is field for field what it was before the reads and the notes', booksNow === booksBefore, true);
  const oldNow = await P.W('JSON.stringify([' + J(NID.n1) + ', ' + J(NID.n2) + '].map((k) => state.notebookEntries[k]))');
  check('K7 the notes saved before are field for field unchanged', oldNow, J(JSON.parse(oldNotes).slice(0, 2)));
  const keys = await P.W('Object.keys(state.notebookEntries).filter((k) => state.notebookEntries[k].userId === getCurrentUser().uid && "how" in state.notebookEntries[k]).map((k) => Object.keys(state.notebookEntries[k]).sort().join(",")).filter((v, i, a) => a.indexOf(v) === i)');
  check('K7 every new note carries exactly the fields a note had before, plus how', keys, ['arcIds,body,bookIds,createdAt,filed,how,id,images,isPrivate,register,updatedAt,userId']);

  // ======================================================================== K8
  await stage('K8', 'the page in the back: the at-once ask, time in the back, a reply the server no longer holds, the screen lock');
  await P.ev(SERVER_JS);
  // a: hidden mid-step, then shown: it asks at once
  await P.run('__wl.req = 0; __wl.rel = 0; __wl.auto = 0; return 1;');
  await startRead(P, {}, 20000, true);
  await P.waitFor('__y1.clientCalls.some((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start") && deepReadPage.busy && deepReadAway.waiters.length === 1', 10000);
  const wl0 = await P.W('[__wl.req, __wl.live]');
  await P.run("__setVis('hidden'); __y1.bgHold.release(); return 1;");
  await P.wait(500);
  const pk0 = await pickups(P);
  await P.run("DEEP_READ_POLL_MS = 30; __setVis('visible'); return 1;");
  await P.wait(300);
  const pk1 = await pickups(P);
  check('K8 the screen lock is asked for when the read starts, and the browser lets go of it when the page goes to the back', [wl0, await P.W('__wl.auto')], [[1, 1], 1]);
  check('K8 hidden while the reply waits: no pickup until shown (the next was 20 s away), then one at once', [pk0, pk1 >= 1], [0, true]);
  await readDone(P); await P.wait(300);
  check('K8 the read then runs to the end and is kept; the lock was asked for again on return and let go at the end',
    [await P.W('deepReadPage.report.indexOf("Result: OK") !== -1'), JSON.parse(await readings(P, A)).length, await P.W('[__wl.req >= 2, __wl.live, __wl.rel >= 1]'),
     await P.W('deepReadPage.report.indexOf("Screen kept on: yes") !== -1')], [true, 5, [true, 0, true], true]);
  // b: time in the back alone does not trip the 6-minute limit
  await startRead(P, {}, 30, true);
  await P.waitFor('__y1.clientCalls.some((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start") && deepReadPage.busy && deepReadAway.waiters.length === 1', 10000);
  await P.run("__setVis('hidden'); const g = Date.prototype.getTime; window.__g = g; window.__skew = 0; Date.prototype.getTime = function () { return g.call(this) + window.__skew; }; " +
    "setTimeout(() => { window.__skew = 7 * 60 * 1000; }, 100); return 1;");
  await P.wait(700);
  await P.run("__setVis('visible'); __y1.bgHold.release(); return 1;");
  await readDone(P); await P.wait(300);
  await P.run('Date.prototype.getTime = window.__g; return 1;');
  check('K8 seven minutes in the back while step 1 runs: no deep_read_timeout; the read finishes and is kept',
    [await P.W('deepReadPage.report.split("\\n")[1]'), await P.W('deepReadPage.report.indexOf("deep_read_timeout") === -1')], ['Result: OK', true]);
  // c: the reply is gone (the sweep deleted it) while the page was in the back
  await startRead(P, {}, 20000, true);
  await P.waitFor('__y1.clientCalls.some((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start") && deepReadPage.busy && deepReadAway.waiters.length === 1', 10000);
  await P.run("__setVis('hidden'); __y1.bgHold.release(); return 1;");
  await P.waitFor('__y1.jobs().length === 1 && __y1.job(__y1.jobs()[0]) && __y1.job(__y1.jobs()[0]).status && __y1.job(__y1.jobs()[0]).status.stringValue === "done"', 10000).catch(() => {});
  const paid0 = await P.W('__y1.anthropicCalls.length'), st0 = await starts(P);
  await P.run("for (const id of __y1.jobs()) { delete __y1.store[Object.keys(__y1.store).filter((n) => n.endsWith('/deepReadJobs/' + id))[0]]; } __setVis('visible'); return 1;");
  await P.waitFor('!!document.querySelector(".deepread-gone")', 10000).catch(() => {});
  await P.wait(800);
  const gone = await P.W('[document.querySelector(".deepread-gone") ? document.querySelector(".deepread-gone").textContent : "", ' +
    'Array.from(document.querySelectorAll(".deepread-again, .deepread-end")).map((b) => b.textContent), deepReadPage.busy, __wl.live]');
  check('K8 a reply the server no longer holds: the read pauses at step 1 and says so in plain words, naming deep_read_reply_gone',
    [gone[0].indexOf('for step 1 (map the shelf) is no longer on the server') !== -1, gone[0].indexOf('deep_read_reply_gone') !== -1, gone[0].indexOf('Nothing has been sent again.') !== -1, gone[1], gone[2]],
    [true, true, true, ['Run step 1 again', 'End the read'], true]);
  check('K8 nothing is sent to the model by itself while paused, and the screen lock is let go', [await P.W('__y1.anthropicCalls.length') - paid0, await starts(P) - st0, gone[3]], [0, 0, 0]);
  await P.run('DEEP_READ_POLL_MS = 30; document.querySelector(".deepread-again").click(); return 1;');
  await readDone(P); await P.wait(300);
  check('K8 Run step 1 again: one more request for step 1 alone, then the read finishes and is kept',
    [await starts(P) - st0 > 1, await P.W('__fx.calls.s1'), await P.W('deepReadPage.report.split("\\n")[1]'), await P.W('deepReadPage.report.indexOf("Step 1, map the shelf (sent again)") !== -1'), await P.W('deepReadPage.report.indexOf("Kept on your account") !== -1')],
    [true, 2, 'Result: OK', true, true]);
  // d: an expired reply (410), and End the read
  const before8 = await readings(P, A);
  await startRead(P, {}, 20000, true);
  await P.waitFor('__y1.clientCalls.some((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start") && deepReadPage.busy && deepReadAway.waiters.length === 1', 10000);
  await P.run("__setVis('hidden'); __y1.bgHold.release(); return 1;");
  await P.wait(600);
  const st1 = await starts(P), paid1 = await P.W('__y1.anthropicCalls.length');
  await P.run("for (const id of __y1.jobs()) { const f = __y1.job(id); f.createdAt = { integerValue: String(Date.now() - 24 * 60 * 60 * 1000 - 60000) }; } __setVis('visible'); return 1;");
  await P.waitFor('!!document.querySelector(".deepread-gone")', 10000).catch(() => {});
  const gone2 = await P.W('document.querySelector(".deepread-gone") ? document.querySelector(".deepread-gone").textContent : ""');
  check('K8 an expired reply (410): paused, and the words say how long the server keeps a reply', gone2.indexOf('The server keeps a finished reply for up to 24 hours from when the step was sent, and gives up on an unfinished one after 15 minutes') !== -1, true);
  await P.run('document.querySelector(".deepread-end").click(); return 1;');
  await readDone(P, 15000); await P.wait(300);
  check('K8 End the read: the read ends with deep_read_reply_gone, ended by the reader, nothing kept, nothing sent again',
    [await P.W('deepReadPage.report.split("\\n")[1]'), await readings(P, A) === before8, await starts(P) - st1, await P.W('__y1.anthropicCalls.length') - paid1, await P.W('deepReadPage.status')],
    ['Result: ERROR deep_read_reply_gone at step 1 (map the shelf) -- ended by the reader; nothing was kept', true, 0, 0, 'You ended the read. Nothing was kept.']);
  // e: the screen lock on a failure, refused, and absent
  await P.run('__wl.req = 0; __wl.rel = 0; return 1;');
  await fullRead(P, { s3bad: true });
  check('K8 on a failed read the screen lock is let go', await P.W('[__wl.req, __wl.live]'), [1, 0]);
  await P.run('__wl.refuse = true; return 1;');
  const rr = await fullRead(P);
  check('K8 a browser that refuses the lock: the read still runs and is kept; the report says so', [rr[0].split('\n')[1], rr[0].indexOf('Screen kept on: no (the browser refused)') !== -1], ['Result: OK', true]);
  await P.run('__wl.refuse = false; __wlOff(); return 1;');
  const ra = await fullRead(P);
  check('K8 a browser with no screen lock at all: the read runs and is kept; no error', [ra[0].split('\n')[1], ra[0].indexOf('Screen kept on: no (this browser does not offer it)') !== -1, P.errors.length], ['Result: OK', true, 0]);
  await P.run('__wlOn(); return 1;');
  // f (red-team N5): two step-2 replies gone at once while the other groups run on: the read waits for the tap,
  // sends nothing again by itself, and Run step 2 again re-sends those two and only those
  await startRead(P, {}, 20000, true);
  await P.waitFor('__y1.clientCalls.some((c) => c.praxis_deep_read && c.praxis_deep_read.op === "start") && deepReadPage.busy && __y1.anthropicCalls.length === 1 && deepReadAway.waiters.length === 1', 10000);
  await P.run('const h1 = __y1.bgHold; __y1.hold(); h1.release(); return 1;');
  await P.waitFor('__y1.jobs().some((id) => { const j = __y1.job(id); return j && j.status && j.status.stringValue === "done"; })', 10000).catch(() => {});
  await P.run("__setVis('hidden'); __setVis('visible'); return 1;");
  await P.waitFor('__fx.calls.s2 === 3 && deepReadAway.waiters.length === 3', 10000).catch(() => {});
  await P.run("__setVis('hidden'); __y1.bgHold.release(); return 1;");
  await P.waitFor('__y1.jobs().filter((id) => { const j = __y1.job(id); return j && j.status && j.status.stringValue === "done"; }).length === 3', 10000).catch(() => {});
  const s2paid = await P.W('__y1.anthropicCalls.length');
  await P.run("const done = __y1.jobs().filter((id) => { const j = __y1.job(id); return j && j.status && j.status.stringValue === 'done'; }).slice(0, 2); " +
    "for (const id of done) { delete __y1.store[Object.keys(__y1.store).filter((n) => n.endsWith('/deepReadJobs/' + id))[0]]; } DEEP_READ_POLL_MS = 30; __setVis('visible'); return done.length;");
  await P.waitFor('deepReadPage.gone && deepReadPage.gone.gone.length === 2 && deepReadPage.gone.active === 0', 20000).catch(() => {});
  await P.wait(500);
  const g2 = await P.W('[document.querySelector(".deepread-gone") ? document.querySelector(".deepread-gone").textContent : "", document.querySelector(".deepread-again") ? document.querySelector(".deepread-again").textContent : "", __fx.calls.s2, __fx.calls.s3, deepReadPage.busy]');
  check('K8 two step-2 replies gone: paused at step 2 for both; the other five groups ran; nothing sent again, step 3 not reached',
    [g2[0].indexOf('Yumi\'s reply to 2 requests of step 2 is no longer on the server') !== -1, g2[1], g2[2], g2[3], g2[4]], [true, 'Run step 2 again', 7, 0, true]);
  await P.run('document.querySelector(".deepread-again").click(); return 1;');
  await readDone(P); await P.wait(300);
  const g2r = await P.W('[deepReadPage.report.split("\\n")[1], __fx.calls.s2, (deepReadPage.report.split("RAW REPLIES")[0].match(/^Step 2, read group .*\\(sent again\\):/mg) || []).length]');
  check('K8 Run step 2 again: exactly those two are sent again, then step 3; the read finishes and is kept', [g2r[0], g2r[1], g2r[2], await P.W('__y1.anthropicCalls.length') - s2paid], ['Result: OK', 9, 2, 7]);
  // g (red-team N1): a throw inside the keep still ends the read: not busy, the screen lock let go, nothing changed
  const beforeG = await readings(P, A);
  await P.run('window.__d1 = d1aUtf8; d1aUtf8 = function () { throw new Error("rig: the keep failed"); }; __wl.req = 0; __wl.rel = 0; return 1;');
  const rg = await fullRead(P);
  await P.run('d1aUtf8 = window.__d1; return 1;');
  check('K8 a throw inside the keep: the read still ends (not busy, lock let go), the page says Not kept, and nothing changed',
    [rg[0].split('\n')[1], rg[1].indexOf('Not kept: rig: the keep failed.') !== -1, await P.W('[deepReadPage.busy, __wl.live]'), await readings(P, A) === beforeG], ['Result: OK', true, [false, 0], true]);
  // h (red-team N3): a reading dated before the five kept (a device clock behind) is not kept, and the page says so
  const beforeH = await readings(P, A);
  await P.run('const g = Date.prototype.getTime; window.__g2 = g; Date.prototype.getTime = function () { return g.call(this) - 400 * 86400000; }; return 1;');
  const rh = await fullRead(P);
  await P.run('Date.prototype.getTime = window.__g2; return 1;');
  check('K8 a clock 400 days behind: the read finishes, is not kept, the five stay byte for byte, and the page says why',
    [rh[0].split('\n')[1], rh[1].indexOf('Not kept: this reading is dated before the five already kept') !== -1, await readings(P, A) === beforeH], ['Result: OK', true, true]);

  // ======================================================================== K9
  await stage('K9', 'what the deep read sends to the model is unchanged, byte for byte');
  check('K9 every request body of the K1 read is v3.356\'s, byte for byte, but for Y3\'s four and lost-send\'s two changes in step 3 (undone; sorted bodies: length and hash)', send1, SEND_EXPECT);

  // ======================================================================== K10
  await stage('K10', 'an older app\'s save drops the readings field; the device that kept them puts every one back');
  await P.wait(800);
  const keptNow = cloudReadings(A);
  const d0 = rig.cloud.docs['userLensOffers/' + A] || {};
  rig.cloud.docs['userLensOffers/' + A] = { schemaVersion: d0.schemaVersion, offers: d0.offers, lastReadAt: d0.lastReadAt, lastReadBookCount: d0.lastReadBookCount, updatedAt: d0.updatedAt };
  print('K10 the cloud document as an older app (v3.356, buildUserLensOffersDoc without readings) saves it: keys ' + J(Object.keys(rig.cloud.docs['userLensOffers/' + A]).sort()));
  P.close(); await P.open(); await P.ev(VIS_WL); await P.wait(2000);
  check('K10 the device that kept them loads and puts every reading back, byte for byte', [cloudReadings(A), await readings(P, A)], [keptNow, keptNow]);

  // ======================================================================== K11
  await stage('K11', 'a removed book: the reading stays byte for byte; #deepread marks it');
  const lastR = JSON.parse(keptNow).slice(-1)[0] || { lenses: [{ books: [1, 2] }], books: [{ id: 'bk_y2b_0', title: '?', author: '?', know: 'known' }, { id: 'bk_y2b_1', title: '?' }] };
  const n0 = lastR.lenses[0].books[0], gonebk = lastR.books[n0 - 1];
  const beforeRm = await readings(P, A);
  await P.run('deleteBook(getCurrentUser().uid, ' + J(gonebk.id) + '); return 1;');
  await P.wait(600);
  await toPage(P);
  const kt = String(await P.W('document.querySelector(".deepread-kept").value'));
  check('K11 the reading is byte for byte after the book is removed', await readings(P, A), beforeRm);
  check('K11 #deepread shows the removed book with its title and author, marked no longer on your shelf',
    kt.indexOf('   book ' + n0 + '. ' + gonebk.title + ' -- ' + gonebk.author + (gonebk.know === 'known' ? '' : ' (thin)') + ' (no longer on your shelf)') !== -1, true);
  check('K11 a book still on the shelf is not marked', kt.indexOf('   book ' + lastR.lenses[0].books[1] + '. ' + lastR.books[lastR.lenses[0].books[1] - 1].title + ' -- ') !== -1 &&
    kt.split('\n').filter((l) => l.indexOf('(no longer on your shelf)') !== -1).every((l) => l.indexOf(gonebk.title + ' --') !== -1), true);

  await stage('Z', 'no page errors on any device');
  check('Z no page errors on the phone', P.errors, []);
});
