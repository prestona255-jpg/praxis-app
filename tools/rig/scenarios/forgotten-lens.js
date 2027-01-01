// Praxis rig -- suite forgotten-lens: "LET HER FORGET THIS" ON A LENS OF THE NEWEST READING (lost-send build 2, v3.363;
// docs/checkpoints/lost-send-recon.md, C). One device, by hand on the page. Its companions: forgotten-merge-* and forgotten-stale (two devices)
// and forgotten-clock-* (a wrong clock).
//   A  forgotten: back as a card in the sky room; the page's line, the ready card, "See them" and the toast are true
//   B  Undo: forget, Undo | forget, Not this, Undo | forget, keep, Undo | Undo while the room is open on that very card
//   C  a lens of an older reading stays gone; the fold's last line is there only when it is true
//   D  C7: a lens forgotten under v3.362 is a card again; a refusal of this build whose offer was lost stays refused
//   E  a refused lens whose books leave the shelf stays refused
// On 0b4bc34 the PROOF rows fail.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite forgotten-lens -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  (0, eval)(await (await fetch('/__rig/fixtures/y3/lens-kit.js', { cache: 'no-store' })).text());
  const K = await LensKit(), P = await rig.device('phone').open(600), U = K.U, N = K.NAMES;
  print('== THE FORGOTTEN LENS, on ' + LABEL + ' ==');
  const lib = await K.shelf(P, U);
  check('the library, by its hash', lib.hash, lib.want);
  const REST = [[1, 'later'], [2, 'later'], [3, 'later'], [4, 'later']];
  const setup = async () => { await K.fresh(P, U); await K.decide(P, [[0, 'declined']].concat(REST)); await P.wait(400); };
  const one = () => K.ev(P, "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id; return [lensKeptThemes(u).filter(function (t) { return t.deep && t.deep.reading === r && t.deep.i === 0; }).length, !!lensOfferById(u, 'loff_d_' + r + '_0')];");

  await stage('A', 'forgotten, and back among the cards');
  await setup();
  // Y5a (v3.367): the reading's sixth lens is held, so its card stands where "Nothing new from me." stood
  check('A before: refused, none of the first five waiting, and the page offers the one held', [(await K.st(P))[0], await K.says(P), await K.ev(P, "var h = document.querySelector('.dc-held h3'); return h && h.textContent;")], ['declined', [false, false], 'I found one more.']);
  const sets = () => rig.cloud.sets('phone', 'userLensOffers').length, s0 = sets();
  const by = await K.forgetByHand(P, N[0]);
  check('PROOF A the fold says "Forgetting lets her.", and the button is pressed', by, [true, 'ok']);
  check('PROOF A the toast says where it went', await K.toast(P), 'Forgotten. It is back among your lenses to decide.');
  await P.wait(500);
  check('A one save', sets() - s0, 1);
  check('PROOF A undecided again, the ready card is there, "Nothing new from me" is not', [(await K.st(P))[0], await K.says(P)], ['', [true, false]]);
  check('PROOF A in the cloud: the mark says open, no offer of it, the others as they were', [K.marks(U), K.stood(U)], [['open', 'later', 'later', 'later', 'later'], ['1later', '2later', '3later', '4later']]);
  check('PROOF A "See them" opens the room on that card, in sight', [await K.press(P, 'See them'), await K.cardUp(P), await K.cardName(P), await K.ev(P, "var c = document.querySelector('.kit-card:not(.kit-going)'), r = c && c.querySelector('.dc-name h3').getBoundingClientRect(); return !!r && r.height > 10 && r.top > 0 && r.bottom < innerHeight;")], ['ok', true, N[0], true]);
  await K.reload(P);
  check('PROOF A after a reload: the same', [(await K.st(P))[0], await K.says(P)], ['', [true, false]]);
  const w0 = sets(); await K.reload(P);
  check('A a second reload writes nothing more', sets() - w0, 0);

  await stage('B', 'Undo');
  await setup(); await K.forgetByHand(P, N[0]);
  check('B forget, Undo: refused again, its offer back, here and in the cloud', [await K.toastUndo(P), (await K.st(P))[0], await one(), await (async () => { await P.wait(500); return [K.marks(U)[0], K.stood(U)[0]]; })()], ['ok', 'declined', [0, true], ['declined', '0declined']]);
  await K.reload(P);
  check('B and after a reload', (await K.st(P))[0], 'declined');
  await K.forgetByHand(P, N[0]); await K.press(P, 'See them'); await K.cardUp(P);
  check('PROOF B forget, Not this: refused', [await K.press(P, 'Not this'), (await K.st(P))[0]], ['ok', 'declined']);
  await K.cardUp(P); await P.wait(500);
  // Y5a (v3.367, #111): the first toast no longer comes along into the room, so a finger meets the room's own Undo
  check('PROOF B the first toast is gone, and nothing has changed', [await K.toastUndo(P), (await K.st(P))[0]], ['no toast', 'declined']);
  check('PROOF B then the room\'s Undo: undecided, with its own dated mark and no offer', [await K.press(P, 'Undo'), await K.cardUp(P), await K.cardName(P), (await K.st(P))[0], await one()], ['ok', true, N[0], '', [0, false]]);
  await K.ev(P, "var b = document.querySelector('#lx-toast .lx-toast-b'); if (b && b.onclick) { b.onclick(); } return 1;"); await P.wait(500);
  check('PROOF B and the first toast\'s Undo, pressed after that, changes nothing: undecided still, here and in the cloud', [(await K.st(P))[0], await one(), K.marks(U)[0], K.stood(U).length], ['', [0, false], 'open', 4]);
  await setup(); await K.forgetByHand(P, N[0]); await K.press(P, 'See them'); await K.cardUp(P);
  check('PROOF B forget, Keep it', [await K.press(P, 'Keep it'), (await K.st(P))[0], await one()], ['ok', 'kept', [1, false]]);
  const old = await K.toastUndo(P); await P.wait(500);
  check('PROOF B then the old toast\'s Undo (' + old + ') does nothing: one kept lens, no offer', [(await K.st(P))[0], await one(), K.marks(U)[0]], ['kept', [1, false], 'kept']);
  // the same Undo called directly, so the row stands whether or not the toast can still be reached in the room
  await setup();
  const late = await K.ev(P, "var u = getCurrentUser().uid, id = 'loff_d_' + lensDeepCards(u).reading.id + '_0'; if (typeof lensDeepForget !== 'function') { return 'none'; } var s = lensDeepForget(u, id), r; lensDeepDecide(u, s.offer.deep.reading, 0, 'kept'); r = lensDeepUnforget(u, s); return [r, lensDeepState(u, s.offer.deep.reading, 0), !!lensOfferById(u, id)];");
  check('PROOF B forget, keep, Undo, at the writer: nothing done', late, [false, 'kept', false]);
  await setup(); await K.forgetByHand(P, N[0]); await K.press(P, 'See them'); await K.cardUp(P);
  await K.ev(P, "document.querySelector('#lx-toast .lx-toast-b').click(); return 1;"); await P.wait(700);
  check('PROOF B Undo while the room is open on that very card: refused again, and the room closes on its last page', [(await K.st(P))[0], await K.ev(P, "return [].map.call(document.querySelectorAll('.kit-card:not(.kit-going) h2'), function (h) { return h.textContent; });")], ['declined', ['Nothing kept this time.']]);

  await stage('C', 'an older reading');
  await K.fresh(P, U, '{ at: Date.now() - 900000 }');
  const RID0 = await K.ev(P, 'return lensDeepCards(getCurrentUser().uid).reading.id;');
  await K.decide(P, [[0, 'declined'], [1, 'declined']]);
  await K.ev(P, 'return __y3.keep();'); await P.wait(400);
  check('C the older reading\'s refusals are listed, and the fold promises nothing', [await K.ev(P, "return lensOfferList(getCurrentUser().uid, 'declined').length;"), await K.fold(P)], [2, false]);
  check('C forgotten: "Forgotten.", and only that', [await K.forgetByHand(P, N[0]), await K.toast(P)], [[false, 'ok'], 'Forgotten.']);
  await P.wait(500); await K.reload(P);
  check('C it stays gone after a reload, and the newest reading\'s five are as they were', [await K.ev(P, "var u = getCurrentUser().uid; return [!!lensOfferById(u, 'loff_d_' + " + J(RID0) + " + '_0'), lensOfferList(u, 'declined').length];"), await K.st(P)], [[false, 1], ['', '', '', '', '']]);
  await K.decide(P, [[2, 'declined']]);
  check('C one old and one new in the fold: still no promise', await K.fold(P), false);
  await K.forgetByHand(P, N[1]); check('PROOF C only the new one left: the promise is true, and there', await K.fold(P), true);

  await stage('D', 'forgotten before this build, and a refusal that lost its offer');
  await setup();
  // as v3.362 left it: the app's own refusal, without this build's v, and its offer removed; on a device with an empty store
  const asOld = async (keepV) => {
    const c = K.offers(U), l = c.readings[c.readings.length - 1].lenses[0], id = Object.keys(c.offers).filter((k) => /_0$/.test(k))[0], at = l.d.at;
    delete c.offers[id]; if (!keepV) { delete l.d.v; }
    await K.ev(P, "localStorage.clear(); return 1;"); P.close(); await P.open(600); await P.sign_in(U, 600); await K.ready(P); await P.wait(900);
    return at;
  };
  const at0 = await asOld(false);
  check('PROOF D C7: a lens forgotten under v3.362 is a card again, the page true', [(await K.st(P))[0], await K.says(P)], ['', [true, false]]);
  check('PROOF D its new mark is one past the old one, so every device writes the same', [K.newest(U).lenses[0].d.st, K.newest(U).lenses[0].d.at - at0], ['open', 1]);
  const w1 = sets(); await K.reload(P); check('D and it is written once', [sets() - w1, (await K.st(P))[0]], [0, await K.ev(P, "return typeof lensDeepForget === 'function' ? '' : 'declined';")]);
  await setup(); await asOld(true);
  check('PROOF D a refusal made on this build whose offer was lost: still refused, its offer whole again', [(await K.st(P))[0], await K.ev(P, "var u = getCurrentUser().uid, o = lensOfferById(u, 'loff_d_' + lensDeepCards(u).reading.id + '_0'); return o ? [o.state, o.bookIds.length, o.lead === __y3.X[0]] : null;")], ['declined', ['declined', 4, true]]);

  await stage('E', 'the books leave the shelf');
  await setup();
  const PRUNE = "var u = getCurrentUser().uid, r = lensDeepCards(u).reading.id, b = state.userBooks[u].bookIds, o = lensOfferById(u, 'loff_d_' + r + '_0'), out; state.userBooks[u].bookIds = b.filter(function (x) { return o.bookIds.indexOf(x) === -1; }); pruneDeclinedOffers(u); lensDeepSettle(u); out = [!!lensOfferById(u, 'loff_d_' + r + '_0')]; state.userBooks[u].bookIds = b; lensDeepSettle(u); out.push(lensDeepState(u, r, 0)); return out;";
  check('PROOF E a refused lens whose books all left keeps its offer, and is refused when they are back', await K.ev(P, PRUNE), [true, 'declined']);
  check('no page error', P.errors, []);
});
