// Praxis rig -- suite _template: the smallest suite that works, on the standard test library
// (tools/rig/fixtures/library/library.js; LIB, 15 Dec 2026). Copy this file to tools/rig/scenarios/<your-build>.js and
// run it with -Suite <your-build>. A suite that needs a reader's shelf loads the library (T1); one that needs nothing
// starts from the empty account (T0).
// Everything core.js declares is in scope here: rig, check, stage, fail_user_reads, get, sorted, J, sleep, print.
// The page helpers a device carries (T.addBook, T.note, T.latches, ...) are in tools/rig/helpers.js.
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());   // PraxisLibrary, here
  const LIB = PraxisLibrary, U = LIB.uid, E = LIB.emptyUid;
  const LATCHES_OPEN = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true';

  await stage('T0', 'the empty account is empty before its first run');
  check('T0 the cloud holds nothing for the empty account before it signs in', rig.cloud.user_docs(E), []);
  const N = await (await rig.device('laptop').open()).sign_in(E);
  await N.waitFor(LATCHES_OPEN, 40000);
  check('T0 signed in: no book, no lens, no note, the first run not yet seen', await N.ev("(function () { var " +
    "u = getCurrentUser().uid, ub = state.userBooks[u], n = 0, l = 0, k; " +
    "for (k in state.notebookEntries) { if (state.notebookEntries[k] && state.notebookEntries[k].userId === u) { n++; } } " +
    "for (k in state.userThemes) { if (state.userThemes[k] && state.userThemes[k].userId === u) { l++; } } " +
    "return { uid: u, books: ub ? ub.bookIds.length : 0, lenses: l, notes: n, onboardingSeen: getProfile(u).onboardingSeen === true }; })()"),
    { uid: E, books: 0, lenses: 0, notes: 0, onboardingSeen: false });

  await stage('T1', 'one device signs in and loads the library');
  const P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES_OPEN, 40000);
  const lib = await P.ev(LIB.LOAD);
  print('  library hash ' + lib.hash + ' (' + lib.chars + ' chars) on ' + lib.uid);
  print('  library counts ' + J(lib.counts));
  check('T1 the library, by its hash', lib.hash, lib.want);
  check('T1 the library holds what section D lists', lib.counts, lib.wantCounts);
  for (let i = 0; i < 300 && rig.cloud.books(U).length < 150; i++) { await sleep(100); }
  await P.wait(1500);
  check('T1 the cloud holds its 150 books, 6 lenses and 30 notes',
    [rig.cloud.books(U).length, Object.keys(rig.cloud.lens_names(U)).length, Object.keys(rig.cloud.notes(U)).length], [150, 6, 30]);

  await stage('T2', 'the device adds a book');
  const b = await P.ev("T.addBook('A book for the template')"); await P.wait();
  check('T2 the book reaches the cloud, beside the library', [rig.cloud.books(U).length, rig.cloud.books(U).includes(b)], [151, true]);

  await stage('T9', 'no page errors');
  check('T9 no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
