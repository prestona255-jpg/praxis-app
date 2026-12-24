// Praxis rig -- lens-merge.js: the two-device bodies of the lost-send build 2 suites, each suite one part, so the parts can
// run side by side: forgotten-merge-phone / -laptop (which device comes back first), forgotten-stale, forgotten-clock-ahead /
// -behind. On 0b4bc34 the PROOF rows fail. Loaded into the driver page after lens-kit.js.
// Rig code, not app code: the app's ES3 rule does not bind it.

// LensMerge and LensStale: A FORGOTTEN LENS AND A SECOND DEVICE (lost-send build 2, v3.363;
// docs/checkpoints/lost-send-recon.md, C). Both devices know the five refusals; with no signal the phone forgets, and the
// laptop is stale or decides for itself. Then each comes back, in both orders, and with either document last to arrive.
//   lens 0  forgotten; the laptop only stale          -> undecided: the old refusal does not come back
//   lens 1  forgotten two hours ago; set aside now     -> set aside (the newer)
//   lens 2  forgotten now; set aside an hour ago       -> undecided (the newer); the laptop's waiting offer is taken out
//   lens 3  forgotten now; kept five days ago          -> kept (a kept lens beats every other mark)
//   lens 4  forgotten, then refused again              -> refused
//   S  a stale tab saves its whole document over a refusal (BR-04): the refusal stands
//   X  broken copies: the mark deleted in place of 'open'; an old offer left standing
// On 0b4bc34 the PROOF rows fail.
window.LensMerge = async function (part) {
  'use strict';
  const K = await LensKit(), P = await rig.device('phone').open(600), L = await rig.device('laptop').open(600), U = K.U, H = 3600000, D = 24 * H;
  await K.shelf(P, U); await L.sign_in(U, 600); await K.ready(L);
  const off = (d) => rig.cloud.offline.add(d.name), on = (d) => rig.cloud.offline.delete(d.name);
  const ALL = [0, 1, 2, 3, 4].map((i) => [i, 'declined', -10 * D]);
  // both devices hold the same reading and the same refusals
  const both = async (list) => { await K.fresh(P, U); await K.decide(P, list); await P.wait(500); await K.reload(L); };
  // both back, the first one twice: it sees what the second brought
  const back = async (A, B) => { P.close(); L.close(); on(A); await A.open(600); await K.ready(A); await A.wait(700); on(B); await B.open(600); await K.ready(B); await B.wait(700); await K.reload(A); };
  const WANT = ['', 'later', '', 'kept', 'declined'];
  for (const first of [part]) {
    for (const last of ['userThemes', 'userLensOffers']) {
      const T = first + ' first, ' + (last === 'userThemes' ? 'the kept lenses' : 'the offers') + ' last to arrive: ';
      await stage(first + '/' + last, 'both devices come back');
      K.late.phone = K.late.laptop = null; await both(ALL);
      check(T + 'both hold the five refusals', [await K.st(P), await K.st(L)], [Array(5).fill('declined'), Array(5).fill('declined')]);
      off(P); off(L); K.late.phone = K.late.laptop = last;
      await K.decide(P, [[0, 'open'], [1, 'open', -2 * H], [2, 'open'], [3, 'open'], [4, 'open', -H], [4, 'declined']]);
      await K.decide(L, [[1, 'later'], [2, 'later', -H], [3, 'kept', -5 * D]]);
      await P.wait(300);
      await back(first === 'phone' ? P : L, first === 'phone' ? L : P);
      check('PROOF ' + T + 'on both', [await K.st(P), await K.st(L)], [WANT, WANT]);
      check('PROOF ' + T + 'in the cloud, no old offer', [K.stood(U), Object.values(K.themes(U)).filter((t) => t.deep).map((t) => t.deep.i)], [['1later', '4declined'], [3]]);
      const n = rig.cloud.sets('phone', 'userLensOffers').length + rig.cloud.sets('laptop', 'userLensOffers').length;
      await Promise.all([K.reload(P), K.reload(L)]);
      check(T + 'settled: two more loads write nothing', rig.cloud.sets('phone', 'userLensOffers').length + rig.cloud.sets('laptop', 'userLensOffers').length - n, 0);
    }
  }
  check('no page error', [P.errors, L.errors], [[], []]);
};
window.LensStale = async function () {
  'use strict';
  const K = await LensKit(), P = await rig.device('phone').open(600), L = await rig.device('laptop').open(600), U = K.U, H = 3600000, D = 24 * H;
  await K.shelf(P, U); await L.sign_in(U, 600); await K.ready(L);
  const off = (d) => rig.cloud.offline.add(d.name), on = (d) => rig.cloud.offline.delete(d.name);
  const ALL = [0, 1, 2, 3, 4].map((i) => [i, 'declined', -10 * D]);
  // both devices hold the same reading and the same refusals
  const both = async (list) => { await K.fresh(P, U); await K.decide(P, list); await P.wait(500); await K.reload(L); };
  // both back, the first one twice: it sees what the second brought
  const back = async (A, B) => { P.close(); L.close(); on(A); await A.open(600); await K.ready(A); await A.wait(700); on(B); await B.open(600); await K.ready(B); await B.wait(700); await K.reload(A); };
  await stage('S', 'a stale tab saves its whole document');
  await both([]); await K.decide(P, [[0, 'declined']]); await P.wait(500);
  await K.decide(L, [[1, 'later']]); await L.wait(500);          // the laptop never saw the refusal; its save drops it from the cloud
  check('S the refusal is gone from the cloud (BR-04, open: D1c)', [K.marks(U)[0], K.stood(U)], ['', ['1later']]);
  await K.reload(P);
  check('PROOF S the phone brings it back, refused, with its offer', [(await K.st(P)).slice(0, 2), K.stood(U)], [['declined', 'later'], ['0declined', '1later']]);
  await K.reload(L);
  check('S and the laptop agrees', (await K.st(L)).slice(0, 2), ['declined', 'later']);

  await stage('X', 'broken copies');
  await both(ALL);
  check('X the copy that deletes the mark is made', await K.breakIt(P, 'lensDeepForget', "lensDeepMark(uid, o.deep.reading, o.deep.i, 'open');", 'delete lensDeepLens(uid, o.deep.reading, o.deep.i).d; markLensOffersDirty();'), 'broken');
  await K.decide(P, [[0, 'open']]); await P.wait(500);
  check('X on its own device it looks right', (await K.st(P))[0], '');
  await K.reload(L); await K.reload(P);
  check('X and it is caught: the stale laptop brings the old refusal back', (await K.st(P))[0], 'declined');
  check('X no page error', [P.errors, L.errors], [[], []]);
  await both(ALL);
  const SET = "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id; lensDeepLens(u, r, 0).d = { st: 'open', at: Date.now() }; lensDeepSettle(u); return !!lensOfferById(u, 'loff_d_' + r + '_0');";
  check('PROOF X an old offer under a newer open mark is taken out', await K.ev(P, SET), false);
  check('X the copy that leaves it is made', await K.breakIt(L, 'lensDeepSettle', "m.st === 'kept' || m.st === 'open'", "m.st === 'kept'"), 'broken');
  check('X and it is caught', await K.ev(L, SET), true);

  // v says a refusal was made (or seen with its offer) by this build. Lost on the way, the refusal would read as forgotten.
  const V = "var R = function (d) { return { lenses: [{ name: 'a', d: d }] }; }, go = function (c, l) { var A = R(c); lensMarksJoin(A, R(l)); return A.lenses[0].d; }; " +
    "return [go({ st: 'later', at: 1 }, { st: 'declined', at: 2, v: 2 }), go({ st: 'declined', at: 2 }, { st: 'declined', at: 2, v: 2 }), go({ st: 'open', at: 3 }, { st: 'declined', at: 2, v: 2 })];";
  const VW = [{ st: 'declined', at: 2, v: 2 }, { st: 'declined', at: 2, v: 2 }, { st: 'open', at: 3 }];
  check('PROOF V the join carries v: a newer refusal, the same refusal, never onto a newer open mark', await K.ev(P, V), VW);
  check('V the copy that drops it is made', await K.breakIt(P, 'lensMarksJoin', 'if (b.v) { A[i].d.v = b.v; }', ''), 'broken');
  check('V and it is caught', (await K.ev(P, V))[0], { st: 'declined', at: 2 });
};

// LensClock: A FORGOTTEN LENS AND A WRONG CLOCK (lost-send build 2, v3.363;
// docs/checkpoints/lost-send-recon.md, C, "A wrong clock"). The laptop's clock is a day ahead, then a day behind; the phone's
// is right. The dates decide, so a wrong clock can win or lose out of turn: each row says what wins, and the table in the
// checkpoint says whether a reader would expect it. Both orders of coming back.
//   lens 0  refused on the laptop, seen by the phone, forgotten on the phone   -> undecided, whatever the laptop's clock says
//   lens 1  the laptop forgets, an hour later the phone sets it aside (neither has seen the other)
//   lens 2  the laptop sets it aside, an hour later the phone forgets it
//   lens 3  the phone sets it aside, an hour later the laptop forgets it
//   lens 4  the phone keeps it, an hour later the laptop forgets it             -> kept, always
//   then    the phone refuses one and the laptop, having seen that, forgets it  -> undecided, whatever its clock says
window.LensClock = async function (part) {
  'use strict';
  const K = await LensKit(), P = await rig.device('phone').open(600), L = await rig.device('laptop').open(600), U = K.U, H = 3600000, D = 24 * H;
  await K.shelf(P, U); await L.sign_in(U, 600); await K.ready(L);
  const off = (d) => rig.cloud.offline.add(d.name), on = (d) => rig.cloud.offline.delete(d.name);
  // [what the laptop's clock is off by, what wins for lenses 0 to 4]
  const CASES = { ahead: [D, ['', '', 'later', '', 'kept']], behind: [-D, ['', 'later', '', 'later', 'kept']] };
  for (const c of [part]) {
    const by = CASES[c][0], want = CASES[c][1];
    for (const first of ['phone', 'laptop']) {
      const T = 'the laptop a day ' + c + ', the ' + first + ' back first: ';
      await stage(c + '/' + first, T);
      await K.fresh(P, U); await K.decide(P, [[1, 'declined', -10 * D], [2, 'declined', -10 * D], [3, 'declined', -10 * D], [4, 'declined', -10 * D]]); await P.wait(400);
      await K.reload(L); await K.decide(L, [[0, 'declined', by]]); await L.wait(400); await K.reload(P);
      check(T + 'both hold the five refusals', [await K.st(P), await K.st(L)], [Array(5).fill('declined'), Array(5).fill('declined')]);
      off(P); off(L);
      await K.decide(P, [[0, 'open'], [1, 'later'], [2, 'open'], [3, 'later', -H], [4, 'kept', -H]]);
      await K.decide(L, [[1, 'open', by - H], [2, 'later', by - H], [3, 'open', by], [4, 'open', by]]);
      await P.wait(300); P.close(); L.close();
      const A = first === 'phone' ? P : L, B = first === 'phone' ? L : P;
      on(A); await A.open(600); await K.ready(A); await A.wait(700); on(B); await B.open(600); await K.ready(B); await B.wait(700); await K.reload(A);
      check('PROOF ' + T + 'what wins, on both', [await K.st(P), await K.st(L)], [want, want]);
      // one device has seen the other: its own decision is the later one, whatever its clock says
      await K.decide(P, [[1, 'declined']]); await P.wait(400); await K.reload(L);
      await K.decide(L, [[1, 'open', by]]); await L.wait(400); await K.reload(P);
      check('PROOF ' + T + 'a refusal the laptop has seen and then forgets stays forgotten', [(await K.st(P))[1], (await K.st(L))[1]], ['', '']);
    }
  }
  check('no page error', [P.errors, L.errors], [[], []]);
};
