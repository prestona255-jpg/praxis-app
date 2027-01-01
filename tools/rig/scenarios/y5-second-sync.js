// Praxis rig -- suite y5-second-sync: THE SECOND ROUND ON TWO DEVICES (Y5a, v3.367; docs/checkpoints/y5a-second-round.md). Both hold three
// lenses undecided and lose the signal; each decides by its own cards; then they come back, either one first. PROOF rows fail on 31eec42.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y5-second-sync -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-return.js', { cache: 'no-store' })).text());
  (0, eval)(await (await fetch('/__rig/fixtures/y3/second-round.js', { cache: 'no-store' })).text());
  const S = await SecondRound(), R = S.R, K = S.K, U = K.U, P = await rig.device('phone').open(600), L = await rig.device('laptop').open(600);
  const off = (d) => rig.cloud.offline.add(d.name), on = (d) => rig.cloud.offline.delete(d.name);
  const back = async (A, B) => { P.close(); L.close(); on(A); await A.open(600); await K.ready(A); await A.wait(700); on(B); await B.open(600); await K.ready(B); await B.wait(700); await K.reload(A); };
  const cloud = () => K.newest(U).lenses.slice(5).map((l) => l.d ? l.d.st : '');
  const stands = (d) => K.ev(d, "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id; return [5, 6, 7].map(function (i) { return (lensDeepTheme(u, r, i) ? 'lens' : '') + (lensDeepOfferOf(u, r, i) ? 'offer' : ''); });");
  print('== THE SECOND ROUND ON TWO DEVICES, on ' + LABEL + ' ==');
  await K.shelf(P, U); await L.sign_in(U, 600); await K.ready(L);
  for (const first of ['phone', 'laptop']) {
    await stage(first, 'the ' + first + ' comes back first');
    await S.fresh(P); await P.wait(300); await K.reload(L);
    check('HOLD ' + first + ' nothing decided yet, on both', [await S.st(P), await S.st(L)], [['', '', ''], ['', '', '']]);
    off(P); off(L);
    // the laptop: Not this on the first, Later on the second. Later, the phone: Keep it, Not this, and Done with the third left
    await K.go(L, '#lenses'); const a = await S.see(L); await R.press(L, 'Not this'); await R.press(L, 'Later'); await S.out(L, 'Done');
    await K.go(P, '#lenses'); const b = await S.see(P); await R.press(P, 'Keep it'); await R.press(P, 'Not this'); await S.out(P, 'Done');
    check('PROOF ' + first + ' each decided alone, by its own cards', [a, b, await S.st(L), await S.st(P)], ['ok', 'ok', ['declined', 'later', ''], ['kept', 'declined', '']]);
    await back(first === 'phone' ? P : L, first === 'phone' ? L : P);
    check('PROOF ' + first + ' after both sync: the kept lens stays, the newer word wins, the third still waits, on both and in the cloud', [await S.st(P), await S.st(L), cloud()], [['kept', 'declined', ''], ['kept', 'declined', ''], ['kept', 'declined', '']]);
    check('PROOF ' + first + ' one lens stands for the kept one and nothing beside it; the refusal is remembered', [await stands(P), await stands(L)], [['lens', 'offer', ''], ['lens', 'offer', '']]);
    await K.go(P, '#lenses'); await K.go(L, '#lenses');
    check('PROOF ' + first + ' both pages say one more', [(await S.held(P) || [])[0], (await S.held(L) || [])[0]], ['I found one more.', 'I found one more.']);
  }
  await stage('decided', 'a finished round and a device that has not heard');
  await K.decide(P, [[7, 'later']]); await P.wait(700); await K.reload(L); await K.go(L, '#lenses');
  check('PROOF decided on the phone: the laptop\'s card is gone after it loads', [await S.held(L), await S.st(L), (await K.says(L))[1]], [null, ['kept', 'declined', 'later'], true]);
  check('no page error', [P.errors, L.errors], [[], []]);
});
