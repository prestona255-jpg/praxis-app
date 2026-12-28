// Praxis rig -- suite lost-send: THE LOST SEND AND THE ANSWER CODES (v3.362; docs/checkpoints/lost-send-recon.md).
// Issues #64 and #90. The real app runs in a device; the real Netlify function files run inside it through
// tools/rig/fixtures/y1/server-sim.js; Yumi's replies come from the y2b and y3 fixtures. No paid call is made.
//   THE PROOF TABLE (each row FAILS on 2b2f34b): L1 a failed send at step 2, L2 a failed send at step 3, L3 a lost reply at
//      step 2 and at step 3. The read ends OK and is kept; paid calls and counts both equal the nine requests.
//   L4 every answer dropped, then Try again: one paid call for that request   L5 every send dropped, then Try again
//   L6 a send that hangs   L7 the background call refused, then sent again   L8 two copies crossing, one of them refused
//   L9 a copy landing after the confirm   L10 ten minutes on: only the free ask   L11 the page in the back
//   L12 three failed asks for the reply   L13 six minutes without an answer: Keep waiting   L14 End the read from a pause
//   L15 another account signed in, a bad key, an older page without a key   L16 what is sent is the same but for the key
//   Eight broken copies: a new key on Try again, sending on after the end or a refusal, a count before the look, the key ignored, a second start that only answers, a
//   delete instead of the marker, a send whatever the time, no code helper. The other guards are shown working, not broken.
//   B1 the words that replace a code, case by case; text without one untouched   B2 the check on a new reading
//   B3 a reading already saved with codes: none on any surface, none sent to the talk-back, the saved bytes unchanged
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite lost-send -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const A = 'ls-reader', REQ = 9;   // step 1, seven groups, step 3
  print('== LOST SEND AND ANSWER CODES, on ' + LABEL + ' ==');
  const FILES = ['y1/server-sim.js', 'y1/y1b-fixtures.js', 'y2b/y2b-fixtures.js'];
  const P = await (await rig.device('phone').open()).sign_in(A);
  const run = async (js, d) => { try { return await (d || P).ev('(async function(){ try { ' + js + ' } catch (e) { return { __err: String(e && e.message || e) }; } })()'); } catch (e) { return { __err: String(e.message || e) }; } };
  const W = (x) => run('return ' + x + ';');
  await run("var k = ['home','shelf','notebook','yumi','sees','memory','lenses','profile','about','field','search','book','deepread'], i; for (i = 0; i < k.length; i++) { localStorage.setItem('praxis_intro_' + k[i], 'true'); } return 1;");
  const missing = await run('for (const f of ' + J(FILES) + ") { (0, eval)(await (await fetch('/__rig/fixtures/' + f, { cache: 'no-store' })).text()); } const r = await __y1.init(); " +
    "__y1.env.PRAXIS_CLIENT_KEY = (typeof PRAXIS_CLIENT_KEY === 'string') ? PRAXIS_CLIENT_KEY : 'k'; __y1.env.PRAXIS_DEEP_READ_UIDS = " + J(A + ',ls-other') +
    "; __y1.clientUid = getCurrentUser().uid; __y1.routeClient(true); __y2b.reset(); setProfile(getCurrentUser().uid, { yumiYes: 'granted', onboardingSeen: true }); " +
    // the page's visibility, and quick tries, under the suite's hand
    "window.__vis = 'visible'; Object.defineProperty(document, 'visibilityState', { configurable: true, get: function () { return window.__vis; } }); " +
    "window.__setVis = function (v) { window.__vis = v; document.dispatchEvent(new Event('visibilitychange')); }; __setVis('visible'); " +
    "window.__skew = 0; window.__g = Date.prototype.getTime; Date.prototype.getTime = function () { return window.__g.call(this) + window.__skew; }; " +
    "window.__step = function (p) { return p.system === DEEP_READ_STEP1 ? 1 : (p.system === DEEP_READ_STEP2 ? 2 : 3); }; return r.missing;");
  await P.wait(700);
  await run('return __y2b.seed();'); await P.wait(1200);

  // One read from the page's own Run button. fate: the body of W.onStart(p, n), with step(p) and seen (starts of that step so far).
  async function begin(fate, more) {
    await run("location.hash = '#deepread'; return 1;"); await P.waitFor("document.querySelector('.deepread-run')", 15000);
    return run("__y2b.reset(); __skew = 0; __setVis('visible'); DEEP_READ_POLL_MS = 25; DEEP_READ_WAIT_MS = 360000; window.DEEP_READ_RESEND_MS = [40, 40, 40, 40]; window.DEEP_READ_START_MS = 30000; " +
      "__y1.starts = 0; __y1.failBg = 0; __y1.bgRefused = 0; __y1.failPickups = 0; __y1.clientCalls = []; var by = {}; " +
      "__y1.onStart = function (p, n) { var step = __step(p); by[step] = (by[step] || 0) + 1; return (function (step, seen) { " + (fate || '') + " return ''; })(step, by[step]); }; " + (more || '') +
      "window.__n0 = lensOffersDoc(getCurrentUser().uid).readings.map(function (r) { return r.id; }); var ta = document.querySelectorAll('textarea.deepread-a'); __y2b.answers.forEach(function (a, i) { ta[i].value = a; ta[i].dispatchEvent(new Event('input')); }); " +
      "document.querySelector('.deepread-run').click(); return 1;");
  }
  const over = (ms) => P.waitFor("!deepReadPage.busy && (deepReadPage.report || '').indexOf('Result:') !== -1", ms || 30000).then(() => true, () => false);
  const paused = (ms) => P.waitFor("!!document.querySelector('.deepread-gone')", ms || 12000).then(() => true, () => false);
  // [how it ended, a new reading kept, paid calls, counts, replies still held]
  const HELD = "__y1.jobs().filter(function (id) { return __y1.job(id).reply; }).length";
  const NEWKEPT = "lensOffersDoc(getCurrentUser().uid).readings.filter(function (r) { return __n0.indexOf(r.id) === -1; }).length";
  const result = async () => { await over(); await P.wait(150); return W("[deepReadPage.report.split('\\n')[1], " + NEWKEPT + ', __y1.anthropicCalls.length, __y1.enforceCalls, ' + HELD + ']'); };
  const GOOD = ['Result: OK', 1, REQ, REQ, 0];
  const pause = () => W("[document.querySelector('.deepread-gone') ? document.querySelector('.deepread-gone').textContent : '', [].map.call(document.querySelectorAll('.deepread-again, .deepread-end'), function (b) { return b.textContent; })]");
  const press = (c) => run("var b = document.querySelector('.deepread-" + c + "'); if (!b) { return 'none'; } b.click(); return 'ok';");
  // a read that a scenario left standing is ended before the next
  const clear = async () => { await run("__y1.onStart = null; if (__y1.bgHold) { __y1.bgHold.release(); } if (deepReadPage.gone) { var b = document.querySelector('.deepread-end'); if (b) { b.click(); } } return 1;"); await over(8000); if (await W('deepReadPage.busy')) { await run('deepReadPage.busy = false; deepReadPage.gone = null; return 1;'); } };
  async function brokenFn(fn, from, to, test) {
    const ok = await run('var s = String(window[' + J(fn) + ']).replace(/\\r\\n/g, "\\n"), t = s.split(' + J(from) + '); if (t.length !== 2) { return "the part is there " + (t.length - 1) + " times"; } window.__was = window[' + J(fn) + ']; window[' + J(fn) + '] = (0, eval)("(" + t.join(' + J(to) + ') + ")"); return "broken";');
    const r = ok === 'broken' ? await test() : ok;
    await run('if (window.__was) { window[' + J(fn) + '] = window.__was; window.__was = null; } return 1;'); return r;
  }
  async function brokenSrv(f, from, to, test) { const ok = await run('return __y1.patch(' + J(f) + ', ' + J(from) + ', ' + J(to) + ');'), r = ok === 'broken' ? await test() : ok; await run('__y1.unpatch(); return 1;'); return r; }

  await stage('L0', 'the server files; a read with no failure');
  check('L0 every function file is in the tree', missing, []);
  await begin(); check('L0 no failure: kept; nine requests, nine paid calls, nine counts, nothing held', await result(), GOOD);

  await stage('L1', 'PROOF 1: a failed send at step 2');
  await begin("if (step === 2 && seen === 2) { return 'fail'; }"); check('L1 PROOF a failed send at step 2: the read finishes and is kept; nine paid calls, nine counts', await result(), GOOD); await clear();

  await stage('L2', 'PROOF 2: a failed send at step 3');
  await begin("if (step === 3 && seen === 1) { return 'fail'; }"); check('L2 PROOF a failed send at step 3: the read finishes and is kept; nine paid calls, nine counts', await result(), GOOD); await clear();

  await stage('L3', 'PROOF 3: a lost reply (the server got it, its answer never came back)');
  await begin("if (step === 3 && seen === 1) { return 'drop'; }"); check('L3 PROOF a lost reply at step 3: the read finishes and is kept; nine paid calls, nine counts', await result(), GOOD); await clear();
  await begin("if (step === 2 && seen === 2) { return 'drop'; }"); check('L3 PROOF a lost reply at step 2: the read finishes and is kept; nine paid calls, nine counts', await result(), GOOD); await clear();

  await stage('L4', 'every answer dropped, then Try again');
  const all = async () => { await begin("if (step === 3 && seen <= 5) { return 'drop'; }"); const p = await paused(), w = await pause(), n = await W('[__y1.starts, __y1.anthropicCalls.length, __y1.enforceCalls]'), t = await press('again'); const r = await result(); await clear(); return { p: p, w: w, n: n, t: t, r: r }; };
  const a4 = await all();
  check('L4 five sends, then the read pauses with its finished steps; one paid call already', [a4.p, a4.n], [true, [13, REQ, REQ]]);
  check('L4 the words and the two buttons', a4.w, ['The connection dropped at step 3, so this page could not reach the server. The steps already done are kept while this page stays open. ' +
    'Try again does not pay twice: if Yumi has already answered, the page picks that answer up. "End the read" ends it and keeps nothing.', ['Try again', 'End the read']]);
  check('L4 PROOF every answer dropped, then Try again: kept; still one paid call for that request, nine in all', [a4.t, a4.r], ['ok', GOOD]);
  check('L4 a copy that makes a new key on Try again is caught (it pays twice)', (await brokenFn('deepReadAsk', 'was ? was.hold : deepReadHold(run.uid)', 'deepReadHold(run.uid)', all)).r, ['Result: OK', 1, REQ + 1, REQ + 1, 1]);
  const one = async () => { await begin("if (step === 3 && seen === 1) { return 'drop'; }"); const r = await result(); await clear(); return r; };
  check('L4 a server copy that counts before it looks is caught', (await brokenSrv('lib/deep-read.js', '  if (keyed) {                                              // looked up BEFORE the count', '  await ceiling.enforce(event, nowMs);\n  if (keyed) {', one))[3], 2 * REQ + 1);
  check('L4 a server copy that ignores the key is caught (it pays twice)', (await brokenSrv('lib/deep-read.js', 'keyed ? key : _random()', '_random()', one))[2], REQ + 1);

  await stage('L5', 'every send dropped before it left, then Try again, at step 2 with its sisters running');
  await begin("if (step === 2 && seen >= 3 && !window.__ok && p.messages[0].content.indexOf('Group g3,') !== -1) { return 'fail'; }", 'window.__ok = false; ');
  const a5 = [await paused()]; await P.waitFor('__fx.calls.s2 === 6', 8000).catch(() => {}); a5.push(await W('__fx.calls.s2'), (await pause())[1][0]); await run('window.__ok = true; return 1;'); a5.push(await press('again'), await result()); await clear();
  check('L5 it pauses, the other six groups finish, and Try again sends that one: nine paid calls', a5, [true, 6, 'Try again', 'ok', GOOD]);

  await stage('L6', 'a send that hangs');
  await begin("if (step === 3 && seen === 1) { return 'hang'; }", 'window.DEEP_READ_START_MS = 200; '); check('L6 the server got it, no answer ever: sent again; nine paid calls', await result(), GOOD); await clear();
  await begin("if (step === 3 && seen === 1) { return 'off'; }", 'window.DEEP_READ_START_MS = 200; '); check('L6 it never arrived and never failed: sent again; nine paid calls', await result(), GOOD); await clear();
  check('L6 the app waits 30 s for an answer to a send, then tries after 2, 5, 10 and 20 s, and never sends a key again after ten minutes',
    await run("var t = await (await fetch('/js/deep-read.js', { cache: 'no-store' })).text(); return [/var DEEP_READ_START_MS  = 30000;/.test(t), /var DEEP_READ_RESEND_MS = \\[ 2000, 5000, 10000, 20000 \\];/.test(t), typeof DEEP_READ_RESEND_TO === 'number' ? DEEP_READ_RESEND_TO : null];"), [true, true, 600000]);

  await stage('L7', 'the background call refused');
  await begin("if (step === 3 && seen === 1) { __y1.failBg = 1; }"); check('L7 refused once: sent again, started; nine paid calls, nine counts', [await result(), await W('__y1.bgRefused')], [GOOD, 1]); await clear();

  // ---- the server alone, asked directly
  const KEY = 'K'.repeat(32), ask = (over) => 'Object.assign({ praxis_deep_read: { op: "start", key: ' + J(KEY) + ' }, model: "claude-opus-5-5", max_tokens: 1000, system: "s", messages: [{ role: "user", content: "u" }] }, ' + (over || '{}') + ')';
  await stage('L8', 'two copies of one start crossing on the server');
  const cross = "__fx.reset(); __y1.onStart = null; __y1.failBg = 1; const b = " + ask() + "; const r = await Promise.all([__y1.proxy(b, " + J(A) + "), __y1.proxy(b, " + J(A) + ")]); await __y1.settle(80); return [r.map(function (x) { return x.status; }).sort(), __y1.anthropicCalls.length, __y1.jobs().length];";
  check('L8 the first copy\'s background call is refused; the second still starts the job: one model call, one job', await run(cross), [[202, 502], 1, 1]);
  check('L8 a copy whose second start only answers is caught (nothing ever runs)', await brokenSrv('lib/deep-read.js', "if (what === 'wake' && !(await _wake(event, sa, jobId, request, requestJson))) { return _notStarted(); }", '', () => run(cross)), [[202, 502], 0, 1]);
  check('L8 three copies in a row while the job waits: one model call, one count', await run("__fx.reset(); __y1.hold(); const b = " + ask() + ", s = []; for (let i = 0; i < 3; i++) { s.push((await __y1.proxy(b, " + J(A) + ")).status); await __y1.settle(20); } __y1.bgHold.release(); await __y1.settle(80); return [s, __y1.anthropicCalls.length, __y1.enforceCalls];"), [[202, 202, 202], 1, 1]);

  await stage('L9', 'a copy that lands after the reply was picked up and confirmed');
  const late = "__fx.reset(); const b = " + ask() + ", j = (await __y1.proxy(b, " + J(A) + ")).json.job; await __y1.settle(80); const op = function (o) { return __y1.proxy({ praxis_deep_read: { op: o, job: j } }, " + J(A) + "); }; const p1 = await op('pickup'), c1 = await op('confirm'), p2 = await op('pickup'), c2 = await op('confirm'), doc = __y1.job(j), l = await __y1.proxy(b, " + J(A) + "); await __y1.settle(80); " +
    "return [p1.json.status, c1.status, p2.status, c2.status, doc ? Object.keys(doc).sort().map(function (k) { return k + (k === 'status' ? '=' + doc[k].stringValue : ''); }) : null, l.status, l.json.code, __y1.anthropicCalls.length, __y1.enforceCalls];";
  check('L9 the confirm leaves an empty marker (a status and a clock value); a second pickup and confirm leave it; the late copy makes no call and no count', await run(late), ['done', 200, 404, 200, ['createdAt', 'status=confirmed'], 410, 'deep_read_expired', 1, 1]);
  const LL = await brokenSrv('lib/deep-read-core.js', "body: { status: 'confirmed' }, del: false, mark: true }", "body: { status: 'confirmed' }, del: true }", () => run(late));
  check('L9 a copy that deletes instead is caught (the late one is paid)', LL && LL.slice ? LL.slice(-2) : LL, [2, 2]);
  check('L9 the sweep takes the marker at 24 hours', await run("__y1.putJob(" + J(A + '__' + 'm'.repeat(32)) + ", { status: { stringValue: 'confirmed' }, createdAt: { integerValue: String(Date.now() - 24 * 3600000 - 60000) } }); await __y1.sweepFn(); return __y1.jobs().filter(function (i) { return i.indexOf('mmmm') !== -1; }).length;"), 0);

  await stage('L10', 'ten minutes after the first send');
  const TEN = "window.DEEP_READ_RESEND_MS = [400, 40, 40, 40]; ";
  await begin("if (step === 3) { window.__skew = 11 * 60000; return 'drop'; }", TEN); check('L10 its answer is there: picked up, nothing sent again', [await result(), await W('__y1.starts')], [GOOD, REQ]); await clear();
  await begin("if (step === 3 && seen === 1) { window.__skew = 11 * 60000; return 'fail'; }", TEN);
  const a10 = [await paused(), await W('[__y1.starts, __y1.anthropicCalls.length]'), await pause()];
  check('L10 nothing there: no send by itself; it pauses and says a new request may be paid', a10, [true, [REQ, REQ - 1], ['The connection dropped at step 3, and the server holds no answer to it now (deep_read_reply_gone). The steps already done are kept while this page stays open. ' +
    '"Run step 3 again" sends the request once more, which may be a new paid request. "End the read" ends it and keeps nothing.', ['Run step 3 again', 'End the read']]]);
  await press('again'); check('L10 Run step 3 again: a new request; the read finishes with nine paid calls', await result(), GOOD); await clear();
  check('L10 a copy that sends whatever the time is caught', await brokenFn('deepReadStart', 'Math.abs(now - H.first) >= DEEP_READ_RESEND_TO', 'false', async () => { await begin("if (step === 3 && seen === 1) { window.__skew = 11 * 60000; return 'drop'; }", TEN); await result(); const n = await W('__y1.starts'); await clear(); return n; }), REQ + 1);

  await stage('L11', 'the page in the back');
  await begin("if (step === 3 && seen === 1) { __setVis('hidden'); return 'fail'; }"); await P.waitFor('__y1.starts === 9', 15000).catch(() => {}); await P.wait(500);
  const h0 = await W('__y1.starts'); await run("__setVis('visible'); return 1;"); check('L11 nothing is sent from the back; on return it is sent at once and the read finishes', [h0, await result(), await W('__y1.starts')], [REQ, GOOD, REQ + 1]); await clear();

  await stage('L12', 'three asks for the reply fail in a row');
  await begin("if (step === 3) { setTimeout(function () { __y1.failPickups = 3; }, 0); }");
  const a12 = [await paused(), (await pause())[1][0], await press('again'), await result()]; await clear();
  check('L12 it pauses; Try again picks the same answer up: nine paid calls, nine sends', [a12, await W('__y1.starts')], [[true, 'Try again', 'ok', GOOD], REQ]);

  await stage('L13', 'six minutes without an answer');
  await begin("if (step === 3) { __y1.hold(); setTimeout(function () { window.__skew = 7 * 60000; }, 60); }");
  const a13 = [await paused(), await pause()]; await run('window.__hold = __y1.bgHold; return 1;'); a13.push(await press('again')); await P.wait(200); await run('__hold.release(); return 1;'); a13.push(await result(), await W('__y1.starts')); await clear();
  check('L13 it pauses and offers Keep waiting; the same answer is picked up: nine paid calls, nine sends', a13, [true, ['Yumi has not answered step 3 after 6 minutes. The steps already done are kept while this page stays open. ' +
    '"Keep waiting" goes on waiting for the same answer and pays nothing new. "End the read" ends it and keeps nothing.', ['Keep waiting', 'End the read']], 'ok', GOOD, REQ]);

  await stage('L14', 'End the read from a pause');
  await begin("if (step === 3) { return 'fail'; }"); await paused(); const n14 = await W('__y1.starts'); await press('end'); await over(8000); await P.wait(300);
  check('L14 it ends, keeps nothing, sends nothing more, and says so', await W("[deepReadPage.report.split('\\n')[1], deepReadPage.status, " + NEWKEPT + ', __y1.starts - ' + n14 + ']'),
    ['Result: ERROR deep_read_no_connection at step 3 (propose lenses) -- ended by the reader; nothing was kept', 'You ended the read. Nothing was kept.', 0, 0]); await clear();

  // group 3 is dropped and waits three seconds to send again, while group 4 pauses (its reply expired) and the reader ends the read
  const G = (n) => "p.messages[0].content.indexOf('Group g" + n + ",') !== -1", SLOW = 'window.DEEP_READ_RESEND_MS = [3000, 3000, 3000, 3000]; ';
  const OLD = "var id = getCurrentUser().uid + '__' + p.praxis_deep_read.key, k = 0, t = setInterval(function () { __y1.putJob(id, { status: { stringValue: 'done' }, createdAt: { integerValue: '1' } }); if (++k > 60) { clearInterval(t); } }, 5);";
  const ended = async () => { await begin("if (step === 2 && " + G(3) + ") { return 'fail'; } if (step === 2 && " + G(4) + ") { " + OLD + " }", SLOW); const p = await paused(2500); await press('end'); const s = await W('__y1.starts'); await P.wait(3500); const r = [p, await W('deepReadPage.busy'), await W('__y1.starts - ' + s)]; await clear(); return r; };
  check('L14 ended while another request waits to send again: it is over, and nothing more is sent', await ended(), [true, false, 0]);
  const refused = async () => { await begin("if (step === 2 && " + G(3) + ") { return 'fail'; } if (step === 2 && " + G(4) + ") { __y1.enforceAnswer = { statusCode: 403, headers: {}, body: JSON.stringify({ code: 'not_listed' }) }; }", SLOW); await P.waitFor('__y1.enforceAnswer', 8000).catch(() => {}); await P.wait(1000); await run('__y1.enforceAnswer = null; return 1;'); const s = await W('__y1.starts'); await P.wait(3000); await over(3000); const r = [String(await W("(deepReadPage.report || '').split('\\n')[1]")).indexOf('not_listed') !== -1, await W('__y1.starts - ' + s)]; await clear(); return r; };
  check('L14 a refusal ends the read while another waits to send again: nothing more is sent', await refused(), [true, 0]);
  const deaf = (test) => brokenFn('deepReadAsk', 'return !!(run.failed || run.ended);', 'return false;', test);
  check('L14 a copy that goes on sending after the end, or after a refusal, is caught', [(await deaf(ended))[2] > 0, (await deaf(refused))[1] > 0], [true, true]);
  // both kinds in one pause: the paid words and the paid button win
  check('L14 a pause of both kinds names the paid one', await run("const g = { gone: [{ step: 2, label: 'a', kind: 'lost', err: {} }, { step: 2, label: 'b', kind: 'gone', err: { server: 'deep_read_no_job' } }] }; const l = deepReadGoneLine(g); return [deepReadGoLabel(g), l.indexOf('Yumi\\'s reply for step 2 (b)') === 0, l.indexOf('without a new payment') !== -1];"), ['Run step 2 again', true, true]);

  await stage('L15', 'who may send, and what the server refuses');
  const STEP = '{ system: "s", user: "u", maxTokens: 100, effort: "low" }';
  check('L15 another account is signed in than the one the read began with: nothing is sent', await run("__fx.reset(); __y1.starts = 0; __y1.onStart = function () { return ''; }; let c = 'sent'; try { await deepReadSendStep(" + STEP + ", { hold: deepReadHold('someone-else'), pollMs: 20 }); } catch (e) { c = e.code; } return [c, __y1.starts];"), ['deep_read_uid_mismatch', 0]);
  check('L15 a key of the wrong shape: refused, no count, no call', await run("__fx.reset(); const o = []; for (const k of ['', 'short', 'a/../../b' + 'x'.repeat(20), 7, 'x'.repeat(65)]) { const r = await __y1.proxy(Object.assign(" + ask() + ", { praxis_deep_read: { op: 'start', key: k } }), " + J(A) + "); o.push(r.status); } return [o, __y1.enforceCalls, __y1.jobs().length];"), [[400, 400, 400, 400, 400], 0, 0]);
  check('L15 the same key from another account is that account\'s own job', await run("__fx.reset(); const b = " + ask() + ", x = await __y1.proxy(b, " + J(A) + "), y = await __y1.proxy(b, 'ls-other'); await __y1.settle(60); return [x.json.job !== y.json.job, y.json.job.indexOf('ls-other__'), __y1.anthropicCalls.length];"), [true, 0, 2]);
  check('L15 an older page sends no key: a job of its own each time, as before', await run("__fx.reset(); const b = Object.assign(" + ask() + ", { praxis_deep_read: { op: 'start' } }), x = await __y1.proxy(b, " + J(A) + "), y = await __y1.proxy(b, " + J(A) + "); return [x.status, y.status, x.json.job !== y.json.job];"), [202, 202, true]);
  check('L15 another account signed in between two sends: nothing more is sent', await run("__fx.reset(); __y1.starts = 0; const U = window.deepReadFbUid; window.DEEP_READ_RESEND_MS = [60, 60, 60, 60]; __y1.onStart = function () { window.deepReadFbUid = function () { return 'someone-else'; }; return 'fail'; }; let c = ''; try { await deepReadSendStep(" + STEP + ", { pollMs: 20 }); } catch (e) { c = e.code; } window.deepReadFbUid = U; __y1.onStart = function () { return ''; }; return [c, __y1.starts];"), ['deep_read_uid_mismatch', 1]);
  check('L15 signed out between two sends: nothing more reaches the server', await run("__fx.reset(); __y1.starts = 0; const u = firebase.auth, real = window.aiProxyRequest; window.DEEP_READ_RESEND_MS = [60, 60, 60, 60]; __y1.onStart = function () { const me = u(); window.firebase.auth = function () { return Object.assign(Object.create(me), { currentUser: null }); }; return 'fail'; }; let c = ''; try { await deepReadSendStep(" + STEP + ", { pollMs: 20 }); } catch (e) { c = e.code; } window.firebase.auth = u; __y1.onStart = function () { return ''; }; return [c, __y1.starts];"), ['sign_in_required', 1]);
  check('L15 a start whose job is already confirmed says the reply is gone', await run("__fx.reset(); const h = deepReadHold(getCurrentUser().uid); await deepReadSendStep(" + STEP + ", { hold: h, pollMs: 20 }); h.job = ''; let c = ''; try { await deepReadSendStep(" + STEP + ", { hold: h, pollMs: 20 }); } catch (e) { c = e.code; } return [c, __y1.anthropicCalls.length];"), ['deep_read_reply_gone', 1]);
  check('L15 an ask for the reply that never answers is cut at the 30 s limit and asked again', await run("__fx.reset(); const was = window.aiProxyRequest; let hung = 0; window.DEEP_READ_START_MS = 150; window.aiProxyRequest = function (u, b) { if (b.praxis_deep_read && b.praxis_deep_read.op === 'pickup' && !hung) { hung = 1; return new Promise(function () {}); } return was(u, b); }; let r = null; try { r = await Promise.race([deepReadSendStep(" + STEP + ", { pollMs: 20 }), new Promise(function (z) { setTimeout(function () { z({ stop: 'stuck' }); }, 5000); })]); } catch (e) { r = { stop: e.code }; } window.aiProxyRequest = was; window.DEEP_READ_START_MS = 30000; return [hung, r.stop, __y1.anthropicCalls.length];"), [1, 'end_turn', 1]);
  check('L15 a refusal is not tried again', await run("__fx.reset(); __y1.starts = 0; __y1.onStart = function () { return ''; }; __y1.enforceAnswer = { statusCode: 429, headers: {}, body: JSON.stringify({ code: 'daily_limit' }) }; let c = ''; try { await deepReadSendStep(" + STEP + ", { pollMs: 20 }); } catch (e) { c = e.code; } __y1.enforceAnswer = null; return [c, __y1.starts];"), ['daily_limit', 1]);

  // Y4a (#103): the daily count's own short failure. It is answered before any job is made, so nothing was paid for.
  const CEIL = (n) => "__fx.reset(); __y1.starts = 0; let k = 0; __y1.onStart = function () { k++; __y1.enforceAnswer = (k <= " + n + ") ? { statusCode: 503, headers: {}, body: JSON.stringify({ code: 'ceiling_unavailable' }) } : null; return ''; }; let c = 'started'; try { await deepReadSendStep(" + STEP + ", { pollMs: 20 }); } catch (e) { c = e.code; } __y1.enforceAnswer = null; __y1.onStart = null; return [c, __y1.starts, __y1.jobs().length];";
  check('L15b the count\'s own 503, once: the start is sent again by itself', await run(CEIL(1)), ['started', 2, 1]);
  check('L15b the count\'s 503 every time: out of tries it pauses as a lost connection, with no job made', (await run(CEIL(99))).slice(0, 1).concat([(await W('__y1.jobs().length'))]), ['deep_read_no_connection', 0]);
  check('L15b BROKEN the 503 not tried again is caught', await brokenFn('deepReadPassing', " || code === 'ceiling_unavailable'", '', () => run(CEIL(1))), ['ceiling_unavailable', 1, 0]);

  await stage('L16', 'what is sent');
  await begin(); await result();
  check('L16 nine sends with nine keys of their own; without the key each is what v3.361 sent', await W("(function () { var k = {}, ok = true, s = __y1.clientCalls.filter(function (c) { return c.praxis_deep_read && c.praxis_deep_read.op === 'start'; }); s.forEach(function (c) { k[c.praxis_deep_read.key] = 1; ok = ok && Object.keys(c).join() === 'praxis_deep_read,model,max_tokens,system,messages,thinking,output_config' && Object.keys(c.praxis_deep_read).join() === 'op,key'; }); return [s.length, Object.keys(k).length, ok]; })()"), [9, 9, true]);
  check('L16 no key in what reaches the model', await W("__fx.bodies().some(function (b) { return JSON.stringify(b).indexOf('praxis_deep_read') !== -1; })"), false);
  await run('Date.prototype.getTime = window.__g; __y1.onStart = null; return 1;');

  // ======================================================================== B
  await stage('B1', 'the words that take a code\'s place');
  const T = [
    ['They sit beside a3.5.', 'They sit beside your answer.'],   // nothing else would be left
    ['One idea holds them. They sit beside a3.5.', 'One idea holds them.'],
    ['One idea holds them. They sit beside a2.2 and a2.3.', 'One idea holds them.'],
    ['They sit beside a2.2, a2.3 and a3.1. One idea holds them.', 'One idea holds them.'],
    ['One idea. These books stand next to a1.1. See a2.1. It holds.', 'One idea. It holds.'],
    ['Together they treat a polished surface as a made thing, which places them beside a3.2.', 'Together they treat a polished surface as a made thing, which places them beside your answer.'],
    ['These books name the terrain a3.5 names.', 'These books name the terrain your answer names.'],
    ['a2.1 asks who gets to speak.', 'Your answer asks who gets to speak.'],
    ['It opens. A2.1 asks who gets to speak.', 'It opens. Your answer asks who gets to speak.'],
    ['Freire answers a2.1 most directly.', 'Freire answers your answer most directly.'],
    ['They meet a1.1 and a3.2 halfway.', 'They meet your answer halfway.'],
    ['They meet a1.1 and n3 halfway.', 'They meet your answer and your note halfway.'],
    ['They hold n2 and n7 up.', 'They hold your note up.'],
    ['They start where you did (a2.1), and go on.', 'They start where you did (your answer), and go on.'],
    ['They take a2.1\'s side.', 'They take your answer\'s side.'],
    ['They return to your answer a2.1 twice.', 'They return to your answer twice.'],
    ['They sit beside your words on where brilliance starts.', 'They sit beside your words on where brilliance starts.'],
    ['An A4 page, a 3.5 inch disk, B1.2, a4.1 and n alone.', 'An A4 page, a 3.5 inch disk, B1.2, a4.1 and n alone.'],
    ['  Two  spaces kept. ', '  Two  spaces kept. '],
    ['They answer A2.1 directly, beside A2.1 and a3.2.', 'They answer your answer directly, beside your answer.'],
    ['You told me: “Hm. See a2.1. ” One idea. They sit beside a3.5.', 'You told me: “Hm. See a2.1. ” One idea.'],
    ['You told me: “my n64 and a2.1. See a2.1.” They meet a3.5.', 'You told me: “my n64 and a2.1. See a2.1.” They meet your answer.']];
  check('B1 ' + T.length + ' sentences, each as ruled', await W(J(T.map((t) => t[0])) + '.map(function (t) { return lensCodeFree(t); })'), T.map((t) => t[1]));
  check('B1 a lens that is not from a deep read is drawn as it is', await W('[lensHers({ lead: 1 }, "my n64"), lensHers({ deep: {} }, "my n64")]'), ['my n64', 'my your note']);
  check('B1 not text: handed back as it is', await W('[lensCodeFree(""), lensCodeFree(null), lensCodeFree(undefined) === undefined]'), ['', null, true]);

  await stage('B2', 'a new reading with a slip');
  (0, eval)(await (await fetch('/__rig/fixtures/library/library.js', { cache: 'no-store' })).text());
  const Q = await (await rig.device('laptop').open()).sign_in(PraxisLibrary.uid), q = (js) => run(js, Q);
  const LATCH = 'booksLoaded === true && themesLoaded === true && notebookLoaded === true && lensOffersLoaded === true';
  await Q.waitFor(LATCH, 40000); await Q.ev(PraxisLibrary.LOAD);
  await q("setProfile(getCurrentUser().uid, { yumiYes: 'granted', onboardingSeen: true }); return 1;"); await Q.ev(motion('on'));
  const IN = "(0, eval)(await (await fetch('/__rig/fixtures/y3/y3-fixtures.js', { cache: 'no-store' })).text()); __y3.seen(); window.__sent = []; YumiBrain.generateLensNames = YumiBrain.generateLensReading = YumiBrain.generateLenses = function () { return new Promise(function () {}); }; " +
    "YumiBrain.generateLensReReading = function (m, l, v) { __sent.push(JSON.stringify(l)); return new Promise(function () {}); }; window.startCoverBackfill = function () {}; var s = document.getElementById('ij-skip'); if (s) { s.click(); } var p = document.querySelector('.intro-panel-wrap'); if (p) { p.remove(); } return 1;";
  await q(IN); Q.frame.style.width = '390px'; Q.frame.style.height = '844px'; await Q.wait(900);
  const CX = ' They sit beside a3.5.', TIE = 'These books put in words the terrain a3.5 names.';
  check('B2 kept, not dropped; the code taken out of what is stored; the report says where', await q("var r = __y3.run({ change: function (raw) { raw[0].x = raw[0].x.replace(/ Read together/, " + J(CX) + " + ' Read together'); raw[0].tie = " + J(TIE) + "; raw[0].q = 'What does a1.1 leave out?'; } }), l = r.lenses[0]; r.answers = []; r.thoughts = []; r.calls = []; return [r.lenses.length, /[aA][1-3]\\.\\d/.test(JSON.stringify([l.x, l.tie, l.q, l.ideas])), l.tie, l.q, l.coded, deepReadResultText(r, null).indexOf('an answer code was taken out of the tie, the explanation, the question') !== -1];"),
    [6, false, 'These books put in words the terrain your answer names.', 'What does your answer leave out?', ['the tie', 'the explanation', 'the question'], true]);
  check('B2 an idea with a note\'s code is judged as step 2 wrote it, then cleaned', await q("var r = __y3.run({ change: function (raw) { raw[2].ideas[0].idea = 'what book ' + raw[2].ideas[0].i + ' asks of the one who tells it'; } }); return r.lenses[2].coded;"), []);
  check('B2 the instruction no longer asks for ids there', await q("return [DEEP_READ_STEP3.indexOf('Cite ids instead') === -1, DEEP_READ_STEP3.indexOf('never write an id such as a1.2 or n3 in the name, tie, q or x') !== -1, DEEP_READ_STEP3.indexOf('by putting its id in said') !== -1];"), [true, true, true]);

  await stage('B3', 'a reading already saved with codes, on every surface');
  // the saved reading as v3.361 kept it: codes in x, tie, q and the ideas; then one lens kept, one set aside, by the app's own hands
  const seed = await q("var k = __y3.keep(), u = getCurrentUser().uid, r = lensOffersDoc(u).readings, L; r = r[r.length - 1]; r.lenses.forEach(function (l, i) { l.x = l.x + " + J(CX) + "; l.tie = " + J(TIE) + "; l.q = 'What does a1.1 leave out?'; l.ideas.forEach(function (d) { d.idea = d.idea + ', as n3 asks'; }); }); " +
    "r.lenses[2].x = 'Each book looks twice. None looks away. Together they treat a polished surface as a made thing, which places them beside a3.2.'; markLensOffersDirty(); saveState(); var t = lensDeepDecide(u, r.id, 0, 'kept'); lensDeepDecide(u, r.id, 1, 'later'); return [k.ok, t.id, r.id];");
  const cloud = () => J([rig.cloud.docs['userLensOffers/' + PraxisLibrary.uid], rig.cloud.docs['userThemes/' + PraxisLibrary.uid]]);
  // the seed's own save has landed: the cloud holds the codes and has been still for two seconds
  for (let still = 0, was = '', i = 0; i < 200 && still < 20; i++) { await Q.wait(100); const now = cloud(); still = (now === was && now.indexOf('a3.5') !== -1 && now.indexOf(seed[1]) !== -1) ? still + 1 : 0; was = now; }
  const saved = () => q("var u = getCurrentUser().uid; return JSON.stringify([lensOffersDoc(u), state.userThemes]);"), S0 = await saved(), C0 = cloud();
  const moved = (a, b) => { if (a === b) { return 'same'; } let i = 0; while (a[i] === b[i]) { i++; } return 'at ' + i + ': ' + a.slice(Math.max(0, i - 80), i + 60) + ' >>> ' + b.slice(Math.max(0, i - 80), i + 60); };
  check('B3 the saved copy holds codes (the test is a real one)', [seed && seed[0], (S0.match(/a3\.5/g) || []).length > 6], [true, true]);
  const CODE = '/(^|[^A-Za-z0-9])([aA][1-3]\\.\\d|n\\d+)/';
  // what a surface draws: codes in it, and the ruled words in it
  const look = (sel) => q("var e = document.querySelectorAll(" + J(sel) + "), t = [].map.call(e, function (x) { return x.textContent; }).join(' | '); return [e.length > 0, (t.match(" + CODE + ") || [''])[0], t.indexOf('your answer') !== -1, t.indexOf('They sit beside') !== -1];");
  const CLEAN = [true, '', true, false], go = async (h) => { await q("location.hash = " + J(h) + "; renderRoute(); return 1;"); await Q.wait(600); };
  const up = () => Q.waitFor("(function () { var c = document.querySelector('.kit-card:not(.kit-going)'); return !!c && c.getBoundingClientRect().top < innerHeight - 100; })()", 8000).then(() => Q.wait(250), () => 0);
  await go('#lenses');
  check('B3 the Lenses page: the rows of the kept and the set-aside lens', await look('.lx-lrow small'), [true, '', true, false]);
  await q("[].filter.call(document.querySelectorAll('.lx-lrow'), function (b) { return b.textContent.indexOf('The house that will not empty') !== -1; })[0].click(); return 1;"); await up();
  check('B3 the set-aside lens\'s card, whole, with What this rests on', await look('.kit-card:not(.kit-going)'), CLEAN);
  check('B3 ... its tie and its ideas', await q("var c = document.querySelector('.kit-card:not(.kit-going)'); return [c.querySelector('.dc-tie').textContent, c.querySelector('.dc-in').textContent.indexOf(', as your note asks') !== -1];"), ['These books put in words the terrain your answer names.', true]);
  await go('#lenses'); await go('#lenses/sky'); await up();   // v3.366: the set-aside lens above opened in the sky; out, then in to the waiting ones
  check('B3 the sky-room card: the mid-sentence code, the question, the tie, the ideas', [await look('.kit-card:not(.kit-going)'), await q("return document.querySelector('.kit-card:not(.kit-going) .dc-x').textContent;")],
    [CLEAN, 'Each book looks twice. None looks away. Together they treat a polished surface as a made thing, which places them beside your answer.']);
  await go('#lenses'); await q("openLensSheet(" + J(seed[1]) + "); return 1;"); await Q.wait(700);
  check('B3 the kept lens\'s pop-up: her reading, her question, what it rests on', [await look('.lx-sheet, .kit-card:not(.kit-going)'), await q("return !!document.querySelector('.lx-read') && document.querySelector('.lx-read').textContent.indexOf('knows the plot.') !== -1;")], [CLEAN, true]);
  await q("var b = [].filter.call(document.querySelectorAll('button'), function (x) { return x.classList.contains('kit-done') || x.textContent === 'Done' || x.getAttribute('aria-label') === 'Close'; })[0]; if (b) { b.click(); } return 1;"); await Q.wait(400);
  await go('#lens/' + seed[1]); check('B3 the lens\'s own page', await look('.ol-passage, .ol-q, .dc-rests'), CLEAN);
  await q('window.__free = window.lensCodeFree; window.lensCodeFree = function (t) { return t; }; return 1;'); await go('#lens/' + seed[1]);
  check('B3 a copy without the helper is caught', (await look('.ol-passage, .ol-q, .dc-rests'))[1] !== '', true);
  await q('window.lensCodeFree = window.__free; return 1;'); await go('#lens/' + seed[1]);
  await q("openLensSayBack({ kind: 'theme', uid: getCurrentUser().uid, id: " + J(seed[1]) + " }); return 1;"); await Q.wait(400);
  check('B3 the talk-back panel\'s first reading', await q("var e = document.querySelector('.lx-first'); return [!!e, " + CODE + ".test(e.textContent), e.textContent.indexOf('They sit beside') !== -1];"), [true, false, false]);
  await q("sayBackSend('It is about who gets to tell it.'); return 1;");
  check('B3 what the talk-back sends to Yumi holds no code', await q("return [__sent.length, " + CODE + ".test(__sent[0]), __sent[0].indexOf('What does your answer leave out?') !== -1];"), [1, false, true]);
  await q('closeYumiPanel(); return 1;');
  check('B3 nothing saved has changed, on the device or in the cloud, byte for byte', [moved(S0, await saved()), moved(C0, cloud())], ['same', 'same']);
  // a talk changed "Her reading": the first explanation shows in the fold (this one does change the saved lens)
  await q("state.userThemes[" + J(seed[1]) + "].lead = 'Said another way.'; return 1;"); await go('#lens/' + seed[1]);
  check('B3 "What Yumi first wrote", after a talk', await q("var e = document.querySelector('.dc-xp'); return [!!e, e && " + CODE + ".test(e.textContent), e && e.textContent.indexOf('They sit beside') !== -1];"), [true, false, false]);
  await go('#deepread'); await Q.wait(400);
  check('B3 #deepread: her sentences without codes; the label beside the reader\'s own words stays', await q("var t = document.querySelector('.deepread-kept').value.split('\\n'), her = t.filter(function (l) { return /^   (tie|explanation|question): /.test(l); }), own = t.filter(function (l) { return /^   the reader: /.test(l); }); return [her.length, her.some(function (l) { return " + CODE + ".test(l); }), own.length > 0 && own.every(function (l) { return /^   the reader: a[1-3]\\.\\d+ /.test(l); })];"), [18, false, true]);

  await stage('Z', 'no page error');
  check('Z no page errors', rig.devs.map((d) => d.errors.join(' | ')), rig.devs.map(() => ''));
});
