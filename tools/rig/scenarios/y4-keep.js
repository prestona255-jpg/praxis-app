// Praxis rig -- suite y4-keep: WHAT IS KEPT, AND WHAT IS TAKEN AWAY (Y4b, v3.365; docs/checkpoints/y4b-resume-read.md).
//   P  a part that fails twice: Try again buys that part alone
//   K  what is on the phone: no note, no title, no answer; no room; seven days; Stop, the yes taken back, a deletion
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-keep -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  for (const f of ['talk-kit', 'resume-kit']) { (0, eval)(await (await fetch('/__rig/fixtures/y4/' + f + '.js', { cache: 'no-store' })).text()); }
  const A = 'keep-reader', R = await ResumeKit(A), K = R.K, T = ['I want to be surprised, mostly, by the quiet ones on my shelf.', 'That forgiveness isn’t weakness, whatever my father said about it.', 'I’m a nurse on nights and I read on my breaks, mostly poetry.'];
  const P = await K.open(rig.device('phone'), A, A);
  const NEW = await K.v(P, "typeof deepReadStoreLoad === 'function'"), until = (js, ms) => K.until(P, js, NEW ? ms : 2500);

  await stage('P', 'a part that fails');
  await R.fresh(P, A); await K.ev(P, '__reset({ s3bad: true }); return 1;'); await K.talk(P, T); await until("talkRead && talkRead.st === 'end'", 15000); await P.wait(200);
  check('P the last step failed twice: said, and the eight good parts are kept', [(await R.calls(P))[0], await K.buttons(P), await R.store(P)], [10, ['Back to Lenses', 'Try again'], { 1: 1, 2: 7 }]);
  await K.ev(P, 'var r = __y1.anthropicCalls.slice(); __reset(); __y1.anthropicCalls = r; return 1;');
  check('P Try again: that part alone is bought again', [await K.press(P, 'Try again', '.tk-room'), await R.sky(P), (await R.calls(P))[0], await K.kept(P)], ['ok', true, 11, 1]);

  await stage('K', 'what is on the phone');
  const KEY = "'praxis_read_' + getCurrentUser().uid";
  const half = async () => { await R.fresh(P, A); await K.begin(P); await K.answer(P, 0, T[0]); await until(R.HERE + ' === 8 && deepReadOwn === null', 9000); };
  await half();
  check('K beside her replies: no note, no title, no answer, only fingerprints', await K.ev(P, 'var S = JSON.parse(localStorage.getItem(' + KEY + ")), k, g = deepReadGather(getCurrentUser().uid), t; for (k in S.reqs) { delete S.reqs[k].text; } t = JSON.stringify(S); return [g.notes.length > 0, g.notes.concat(g.books.map(function (b) { return { text: b.title }; })).filter(function (n) { return n.text.length > 4 && t.indexOf(n.text) !== -1; }).length, t.indexOf('quiet ones')];"), [true, 0, -1]);
  check('K a deletion’s own list names it', await K.v(P, 'accountLocalKeysFor(getCurrentUser().uid).indexOf(' + KEY + ') !== -1'), true);
  // step 1 done, the groups on their way
  const back = async () => { await R.fresh(P, A); await K.ev(P, '__y1.bgWait = function (n) { return n >= 2; }; __y1.bgInvocations.length = 0; return 1;'); await K.begin(P); await K.answer(P, 0, T[0]); await until('__y1.bgWaiting.length >= 3', 9000); const n = await R.held(P); await K.ev(P, "yumiYesAnswer('not-now'); return 1;"); await P.wait(400); const r = [n, await R.store(P), await R.held(P)]; await K.ev(P, "yumiYesAnswer('granted'); return 1;"); return r; };
  check('K the yes taken back: gone from the phone, nothing held on the server', await back(), [3, null, 0]);
  check('K BROKEN a yes taken back that leaves them is caught', (await K.broken(P, 'yumiYesAnswer', "if (answer !== 'granted') { talkForget(u.uid); }", '', back)).slice(1), [null, 3]);   // the phone's copy goes by a second guard; the server's three stay
  await K.ev(P, "yumiYesAnswer('granted'); return 1;");
  const mid = async () => { await R.fresh(P, A); await K.ev(P, '__y1.bgWait = function () { return true; }; return 1;'); await K.begin(P); await until('__y1.bgWaiting.length === 1', 6000); };
  const settle = async () => { await K.ev(P, 'await __y1.finish(); await __y1.settle(100); return 1;'); return [await R.store(P), await R.held(P), (await R.calls(P))[0]]; };
  check('K an account deletion tells the server first: a step not begun is never run, none is kept', await (async () => { await mid(); await K.ev(P, 'await talkHalt(getCurrentUser().uid); return 1;'); return settle(); })(), [null, 0, 0]);
  check('K BROKEN a deletion that does not tell the server is caught', await K.broken(P, 'talkHalt', 'return talkForget(uid || deepReadFbUid());', 'return null;', async () => { await mid(); await K.ev(P, 'await talkHalt(getCurrentUser().uid); return 1;'); return (await settle())[1] > 0 || (await R.calls(P))[0] > 0; }), true);
  check('K the deletion waits for that before it clears the cloud', await K.v(P, "(function () { var s = String(deleteAccount), a = s.indexOf('talkHalt(uid)'), b = s.indexOf(\"phase('cloud')\"); return a > 0 && a < b; })()"), true);
  check('K "Stop the reading" while it is paused: nothing left anywhere, the answers stay', await (async () => { await R.fresh(P, A); await K.ev(P, 'window.__wm = DEEP_READ_WAIT_MS; DEEP_READ_WAIT_MS = 400; __y1.bgWait = function (n) { return n >= 9; }; __y1.bgInvocations.length = 0; return 1;'); await K.talk(P, T); await until("talkRead && talkRead.st === 'paused'", 12000); await P.wait(150); const s = await K.press(P, 'Stop the reading', '.tk-room'); await P.wait(300); await K.ev(P, 'DEEP_READ_WAIT_MS = __wm; return 1;'); const l = await settle(); return [s, l, (await K.door(P))[0]]; })(), ['ok', [null, 0, 8], 'Your answers are ready']);
  // stopped with no connection: the server is told later
  const DEAD = "window.__ap = window.__ap || aiProxyRequest; window.__rs = window.__rs || DEEP_READ_RESEND_MS; DEEP_READ_RESEND_MS = [50, 50]; window.aiProxyRequest = function (u, b) { if (b && b.praxis_deep_read && b.praxis_deep_read.op === 'discard') { return Promise.reject(new Error('offline')); } return __ap(u, b); };";
  const LEFT = "Object.keys(JSON.parse(localStorage.getItem('praxis_drop_' + getCurrentUser().uid) || '{}')).length";
  const cut = async () => { await R.fresh(P, A); await K.ev(P, '__y1.bgWait = function (n) { return n >= 2; }; __y1.bgInvocations.length = 0; return 1;'); await K.begin(P); await K.answer(P, 0, T[0]); await until('__y1.bgWaiting.length >= 3', 9000); await K.ev(P, DEAD + ' talkForget(getCurrentUser().uid); return 1;'); await P.wait(500); await K.ev(P, 'await __y1.finish(); return 1;'); return [await R.store(P), await K.v(P, LEFT), await R.held(P)]; };
  check('K stopped with no connection: gone from the phone, three still to be told', await cut(), [null, 3, 3]);
  check('K the app closed and opened again: the server is told, none is kept, nothing is sent', await (async () => { await R.close(P, A); await until(LEFT + ' === 0', 8000); return [await K.v(P, LEFT), await R.held(P), await K.v(P, R.HERE)]; })(), [0, 0, 0]);
  check('K the connection back while the app is open: the same', await (async () => { await cut(); await K.ev(P, "window.aiProxyRequest = __ap; DEEP_READ_RESEND_MS = __rs; window.dispatchEvent(new Event('online')); return 1;"); await until(LEFT + ' === 0', 5000); return [await K.v(P, LEFT), await R.held(P)]; })(), [0, 0]);
  check('K BROKEN a stop that forgets what it could not tell is caught', await K.broken(P, 'deepReadDiscard', 'deepReadDropPut(job, true);', '', async () => { await cut(); await K.ev(P, "window.aiProxyRequest = __ap; DEEP_READ_RESEND_MS = __rs; window.dispatchEvent(new Event('online')); return 1;"); await P.wait(800); return R.held(P); }), 3);
  // another account on the same phone, with a step of the first one's on its way
  const swap = async (u) => { await K.ev(P, '__y1.clientUid = ' + J(u) + '; __rigSignIn(' + J(u) + '); return 1;'); await K.long(P, 'getCurrentUser() && getCurrentUser().uid === ' + J(u) + ' && ' + K.LATCHES, 20000); await P.wait(500); await K.ev(P, "var s = document.getElementById('ij-skip'); if (s) { s.click(); } return 1;"); await P.wait(300); };
  const other = async () => { await R.fresh(P, A); await K.ev(P, '__y1.bgWait = function (n) { return n >= 2; }; __y1.bgInvocations.length = 0; return 1;'); await K.begin(P); await K.answer(P, 0, T[0]); await until('__y1.bgWaiting.length >= 3', 9000); const RAW = "localStorage.getItem('praxis_read_" + A + "')", was = await K.v(P, RAW); await swap('keep-other'); await K.ev(P, 'await __y1.finish(); return 1;'); await P.wait(600); const r = [!!was && was === await K.v(P, RAW), await K.v(P, "localStorage.getItem('praxis_read_keep-other')"), await R.held(P)]; await swap(A); return r; };
  check('K another account signs in meanwhile: the first one’s read is not touched, and none of it is under the other’s name', await other(), [true, null, 3]);
  await until("(function () { var S = deepReadStoreLoad(getCurrentUser().uid), j; for (j in S.reqs) { if (!S.reqs[j].conf) { return false; } } return true; })()", 6000);
  await K.toDoor(P); await K.press(P, 'Continue', '.tk-door'); await K.answer(P, 1, T[1]); await K.answer(P, 2, T[2]);
  check('K signed back in: Continue finishes it, nine paid calls', [await R.sky(P), await R.calls(P)], [true, [9, 9]]);
  // no room on the phone for the read
  const FULL = "window.__sv = window.__sv || sv; window.sv = function (k, v) { return k.indexOf('praxis_read_') === 0 ? false : __sv(k, v); };";
  const HINT = "document.querySelector('.tk-hint').textContent", OLD = 'You can use the rest of Praxis. Keep the app open until I finish.';
  await R.fresh(P, A); await K.ev(P, FULL + ' return 1;'); await K.begin(P); await K.answer(P, 0, T[0]); await K.answer(P, 1, T[1]); await K.ev(P, '__y1.hold(); return 1;'); await K.answer(P, 2, T[2]); await until("document.querySelector('.tk-hint') && !document.querySelector('.tk-field')", 6000);
  check('K no room: the words do not promise it, and the server’s copies wait', [await K.v(P, "document.querySelector('.tk-hint').textContent"), await R.held(P) > 0], ['You can use the rest of Praxis. Keep the app open until I finish.', true]);
  check('K BROKEN a promise made with no room is caught', (await K.broken(P, 'talkShowRead', 'kept = !!S && S !== deepReadMem;', 'kept = true;', async () => { await K.ev(P, 'talkShowRead(talkRoom); return 1;'); return K.v(P, HINT); })), 'You can use the rest of Praxis. If the app closes, I can go on from where I stopped when you come back.');
  await K.ev(P, '__y1.bgHold.release(); __y1.bgHold = null; return 1;');
  check('K it still finishes from memory, and then the server holds nothing', [await R.sky(P), await K.kept(P), (await P.wait(500), await R.held(P))], [true, 1, 0]);
  await K.ev(P, 'window.sv = __sv; return 1;');
  // seven days, any account's
  const aged = async (days) => { await half(); await K.ev(P, 'var S = JSON.parse(localStorage.getItem(' + KEY + ')) || { reqs: {} }; S.t0 = Date.now() - ' + days + " * 86400000; localStorage.setItem(" + KEY + ", JSON.stringify(S)); S.uid = 'someone-else'; localStorage.setItem('praxis_read_someone-else', JSON.stringify(S)); return 1;"); await R.close(P, A); return K.v(P, "Object.keys(localStorage).filter(function (k) { return k.indexOf('praxis_read_') === 0; }).length"); };
  check('K six days on it is still there; past seven it is gone when the app opens, every account’s', [await aged(6), await aged(7.01)], [2, 0]);
  await K.ev(P, "localStorage.removeItem('praxis_read_someone-else'); return 1;");

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
