// Praxis rig -- suite y4-hold: THE SERVER'S 24 HOURS (Y4b, v3.365; docs/checkpoints/y4b-resume-read.md). The real function files, run in
// a device; no paid call.
//   A  a reply is erased as soon as it is collected
//   B  one nobody collects is held 24 hours and then gone; an unfinished job is still given up after 15 minutes
//   C  only the account that asked can collect, confirm or discard
//   D  discard: a reply that is not wanted is never kept, finished or not, and never counted
// Proven here only: deep reads are off on previews (Issues #117), so this server code has not run for real.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y4-hold -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const A = 'hold-reader', B = 'hold-other', H = 3600000, K32 = (c) => c.repeat(32);
  const P = await rig.device('phone').open(600); await P.sign_in(A, 600);
  const ev = async (js) => { try { return await P.ev('(async function () { ' + js + ' })()'); } catch (e) { return { threw: String(e.message || e).split('\n')[0] }; } };
  await ev("(0, eval)(await (await fetch('/__rig/fixtures/y1/server-sim.js', { cache: 'no-store' })).text()); await __y1.init(); __y1.env.PRAXIS_DEEP_READ_UIDS = " + J(A + ',' + B) + "; " +
    "window.__req = function (key) { return { praxis_deep_read: { op: 'start', key: key }, model: DEEP_READ_MODEL, max_tokens: 100, system: 's', messages: [{ role: 'user', content: 'u' }], thinking: { type: 'adaptive' }, output_config: { effort: 'medium' } }; }; " +
    "window.__op = async function (op, job, uid) { var r = await __y1.proxy({ praxis_deep_read: { op: op, job: job } }, uid); return [r.status, r.json && (r.json.status || r.json.code), r.json && r.json.reply]; }; " +
    "window.__new = function () { __y1.store = {}; __y1.writes = []; __y1.anthropicCalls.length = 0; __y1.enforceCalls = 0; __y1.enforceAnswer = null; __y1.bgWaiting = []; __y1.bgWait = null; __y1.responder = function () { return { text: 'HER REPLY', stop: 'end_turn' }; }; }; __new(); " +
    "window.__age = function (job, ms) { __y1.job(job).createdAt = { integerValue: String(Date.now() - ms) }; }; return 1;");
  const job = (c, u) => (u || A) + '__' + K32(c);
  const start = (c, u) => ev('var r = await __y1.proxy(__req(' + J(K32(c)) + '), ' + J(u || A) + '); await __y1.settle(80); return [r.status, r.json && r.json.job];');
  const op = (o, c, by) => ev('return await __op(' + J(o) + ', ' + J(job(c)) + ', ' + J(by || A) + ');');
  const text = () => ev("return JSON.stringify(__y1.store).indexOf('HER REPLY') !== -1;");
  const sweep = () => ev('await __y1.sweepFn(); return __y1.jobs().length;');

  await stage('A', 'erased once collected');
  await ev('__new(); return 1;');
  check('A the reply is held, handed over and still held until it is confirmed', [await start('a'), await text(), await op('pickup', 'a'), await text()], [[202, job('a')], true, [200, 'done', 'HER REPLY'], true]);
  check('A confirmed: erased at once; only a status and a clock value are left', [await op('confirm', 'a'), await text(), await ev('return Object.keys(__y1.job(' + J(job('a')) + ')).sort();')], [[200, 'confirmed', null], false, ['createdAt', 'status']]);

  await stage('B', '24 hours');
  const at = async (ms) => { await ev('__new(); return 1;'); await start('b'); await ev('__age(' + J(job('b')) + ', ' + ms + '); return 1;'); const left = await sweep(); return [left, await op('pickup', 'b')]; };
  check('B a reply 16 minutes old is still there', await at(16 * 60000), [1, [200, 'done', 'HER REPLY']]);
  check('B a reply 23 hours and 59 minutes old is still there', await at(24 * H - 60000), [1, [200, 'done', 'HER REPLY']]);
  check('B a reply 24 hours old is gone: the sweep has deleted it', await at(24 * H + 1000), [0, [404, 'deep_read_no_job', null]]);
  check('B 24 hours old and not yet swept: not handed over, and deleted', await (async () => { await ev('__new(); return 1;'); await start('b'); await ev('__age(' + J(job('b')) + ', ' + (24 * H + 1000) + '); return 1;'); return [await op('pickup', 'b'), await text()]; })(), [[410, 'deep_read_expired', null], false]);
  const stuck = async (ms) => { await ev('__new(); __y1.putJob(' + J(job('c')) + ", { uid: { stringValue: " + J(A) + " }, status: { stringValue: 'running' }, createdAt: { integerValue: String(Date.now() - " + ms + ') } }); return 1;'); return op('pickup', 'c'); };
  check('B an unfinished job: still waited for at 14 minutes, given up at 15', [await stuck(14 * 60000), await stuck(15 * 60000 + 1000)], [[200, 'running', null], [410, 'deep_read_expired', null]]);
  check('B the same start sent again while the reply is held pays nothing and counts nothing', await (async () => { await ev('__new(); return 1;'); await start('b'); await ev('__age(' + J(job('b')) + ', ' + 5 * H + '); return 1;'); const again = await start('b'); return [again[0], await ev('return [__y1.anthropicCalls.length, __y1.enforceCalls];')]; })(), [202, [1, 1]]);
  const HOLD = 'var DR_HOLD_MS           = 24 * 60 * 60 * 1000;';
  const srv = async (f, a, b, fn) => { const ok = await ev('return __y1.patch(' + J(f) + ', ' + J(a) + ', ' + J(b) + ');'); const r = ok === 'broken' ? await fn() : ok; await ev('__y1.unpatch(); return 1;'); return r; };
  check('B BROKEN a hold of 15 minutes is caught', await srv('lib/deep-read-core.js', HOLD, 'var DR_HOLD_MS = 15 * 60 * 1000;', () => at(16 * 60000)), [0, [404, 'deep_read_no_job', null]]);
  check('B BROKEN a hold with no end is caught', await srv('lib/deep-read-core.js', HOLD, 'var DR_HOLD_MS = 1e15;', async () => (await at(24 * H + 1000))[0]), 1);

  await stage('C', 'whose it is');
  const theirs = async () => { await ev('__new(); return 1;'); await start('d'); const r = []; for (const o of ['pickup', 'confirm', 'discard']) { r.push(await op(o, 'd', B)); } return [r, await text()]; };
  check('C another account can neither collect, confirm nor discard it, and it stays', await theirs(), [[[403, 'deep_read_not_yours', null], [403, 'deep_read_not_yours', null], [403, 'deep_read_not_yours', null]], true]);
  check('C its own account collects it', await op('pickup', 'd'), [200, 'done', 'HER REPLY']);
  check('C BROKEN a server that does not look at whose it is is caught', await srv('lib/deep-read.js', '!core.owns(', 'false && !core.owns(', async () => (await theirs())[0][0][0]), 200);

  await stage('D', 'discard');
  check('D a finished reply: erased, answered 200, not counted', await (async () => { await ev('__new(); return 1;'); await start('e'); const n = await ev('return __y1.enforceCalls;'); return [await op('discard', 'e'), await text(), (await ev('return __y1.enforceCalls;')) - n, await op('pickup', 'e')]; })(), [[200, 'confirmed', null], false, 0, [404, 'deep_read_no_job', null]]);
  const running = async () => { await ev('__new(); __y1.hold(); return 1;'); await start('f'); const d = await op('discard', 'f'); await ev('__y1.bgHold.release(); __y1.bgHold = null; await __y1.settle(150); return 1;'); return [d[0], await text(), await ev('return __y1.held().length;')]; };
  check('D one still being written: her reply is never put back', await running(), [200, false, 0]);
  check('D BROKEN a last write that does not look first is caught', await srv('lib/deep-read.js', 'currentDocument: { updateTime: claim.at }', 'currentDocument: { exists: true }', async () => (await running())[1]), true);
  const noTimes = async (fn) => { await ev('__y1.noTimes = true; return 1;'); const r = await fn(); await ev('__y1.noTimes = false; return 1;'); return r; };
  check('D the same when the store’s answer does not say when; and an ordinary reply is still written', await noTimes(async () => { const r = await running(); await ev('__new(); return 1;'); await start('j'); return [r, await text()]; }), [[200, false, 0], true]);
  check('D BROKEN a last write that trusts a job it did not read again is caught', await srv('lib/deep-read.js', "still.doc.status !== 'running' ||", '', () => noTimes(async () => (await running())[1])), true);
  check('D one not begun: the model is never called', await (async () => { await ev('__new(); __y1.bgWait = function () { return true; }; return 1;'); await start('g'); const d = await op('discard', 'g'); await ev('await __y1.finish(); return 1;'); return [d[0], await ev('return __y1.anthropicCalls.length;')]; })(), [200, 0]);
  check('D discarded before its start arrived: the late start pays nothing', await (async () => { await ev('__new(); return 1;'); const d = await op('discard', 'h'), s = await start('h'); return [d[0], s[0], await ev('return [__y1.anthropicCalls.length, __y1.enforceCalls];')]; })(), [200, 410, [0, 0]]);
  check('D an ordinary read is unchanged: done, collected, confirmed', await (async () => { await ev('__new(); return 1;'); await start('i'); return [(await op('pickup', 'i'))[2], (await op('confirm', 'i'))[0], await text()]; })(), ['HER REPLY', 200, false]);

  await stage('Z', 'no page errors');
  check('Z no page errors on any device', rig.devs.map((d) => d.name + ': ' + d.errors.length), rig.devs.map((d) => d.name + ': 0'));
});
