// Praxis rig -- suite y1a: THE DEEP READ'S LONG-STEP PATH, DARK (Y1a, v3.354; docs/checkpoints/y1-deep-read-engine.md).
// The real function files of the tree run inside a device (tools/rig/fixtures/y1/server-sim.js): claude-proxy.js with
// its new deep-read door, deep-read-background.js, deep-read-sweep.mjs and lib/deep-read(-core).js. Only the network's
// edge is fake (Anthropic, Firestore REST, the background URL) and the ceiling (enforce counts calls; its own harness,
// tools/ceiling-core-test, proves the count itself). No paid call is made.
//   Y1  the proxy gate: an unlisted account refused, uncounted; the variable unset refused; a listed account allowed
//       (Opus 5.5, max_tokens up to 32,000, counted once); an ordinary request asking for Opus refused as today; an
//       ordinary request carrying the mark's text inside a message goes the ordinary way
//   Y2  today's lens call unchanged: the app's own generateLensNames through the real proxy -- the body reaching
//       Anthropic equals the body the app sent, Sonnet, 400 tokens, counted once, no held job
//   Y3  the long-step path: start -> background -> held reply -> pickup; the held doc holds only the reply, the usage
//       and a status (never the request); pickup by another uid refused (the doc untouched); Y1b: the reply still held
//       after pickup, a second pickup the same reply (the confirm itself is proved in suite y1b);
//       pickups never counted; a retried / duplicate invocation makes no second model call; a forged signature makes no
//       call; garbage never throws; only deepReadJobs is ever written
//   Y4  leftovers: the scheduled sweep deletes a job 24 hours old (Y4b; 15 minutes before) and keeps a younger one; a start sweeps too; a pickup
//       of a stale job answers expired and deletes it (Y5 picks up, then confirms: Y1b)
//   Y5  named errors: an upstream failure, a stream that breaks, a cut-off reply, a refusal, an over-size request (on the
//       server: 413 before any count or call; on the client: before any network)
//   Y6  the client's deepReadSendStep end to end through the real proxy and background function: the reply, its usage;
//       nothing written to the device's storage or the rig's cloud
//   Y7  the three instruction texts in js/deep-read.js equal the file's STEP 1, 2 and 3 (2,701 / 2,386 / 6,053; 5,560 until Y3's x, 5,940 until lost-send)
//   Y8  the hidden #deepread page (Y1b: the test page replaced the timing page; its full proof is suite y1b): no link to
//       it in any room; Run on screen; Show what would be sent makes no call; a shelf under five makes no call; an
//       unlisted account is told so
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite y1a -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const A = 'y1reader', B = 'y1other', C = 'y1unlisted';
  print('== Y1a THE DEEP READ\'S LONG-STEP PATH, on ' + LABEL + ' ==');
  const P = await (await rig.device('phone').open()).sign_in(A);
  const ev = (js) => P.ev('(async function(){ ' + js + ' })()');
  await ev('setProfile(getCurrentUser().uid, { yumiYes: "granted" }); return 1;');
  await P.wait(900);

  await stage('Y0', 'the server files load into the device');
  const loaded = await ev("const t = await (await fetch('/__rig/fixtures/y1/server-sim.js', { cache: 'no-store' })).text(); (0, eval)(t); " +
    "const r = await __y1.init(); __y1.env.PRAXIS_CLIENT_KEY = (typeof PRAXIS_CLIENT_KEY === 'string') ? PRAXIS_CLIENT_KEY : 'k'; return r;");
  check('Y0 every Y1a function file is in the tree', loaded.missing, []);

  const START = (over) => JSON.stringify(Object.assign({
    praxis_deep_read: { op: 'start' }, model: 'claude-opus-5-5', max_tokens: 32000, system: 'STEP SYSTEM',
    messages: [{ role: 'user', content: 'SHELF-TEXT-THAT-MUST-NEVER-BE-HELD' }], thinking: { type: 'adaptive' }, output_config: { effort: 'medium' }
  }, over || {}));
  const reset = "__y1.store = {}; __y1.writes = []; __y1.anthropicCalls = []; __y1.anthropicScript = []; __y1.enforceCalls = 0; __y1.enforceAnswer = null; __y1.bgInvocations = []; __y1.bgOutcomes = []; __y1.bgHold = null; ";
  const proxy = (body, uid) => ev('return await __y1.proxy(' + J(body) + ', ' + J(uid) + ');');
  const W = (expr) => ev('return ' + expr + ';');

  // ---------------------------------------------------------------- Y1 the gate
  await stage('Y1', 'the proxy gate');
  await ev(reset + "__y1.env.PRAXIS_DEEP_READ_UIDS = " + J(A + ', ' + B) + "; return 1;");
  let r = await proxy(START(), C);
  check('Y1 an unlisted account is refused with its own code', [r.status, r.json && r.json.code], [403, 'deep_read_not_listed']);
  check('Y1 ... not counted, no model call, no job', await W('[__y1.enforceCalls, __y1.anthropicCalls.length, __y1.jobs().length]'), [0, 0, 0]);
  await ev("delete __y1.env.PRAXIS_DEEP_READ_UIDS; return 1;");
  r = await proxy(START(), A);
  check('Y1 the variable unset: refused, fail closed', [r.status, r.json && r.json.code], [503, 'deep_read_unconfigured']);
  await ev("__y1.env.PRAXIS_DEEP_READ_UIDS = ' , '; return 1;");
  r = await proxy(START(), A);
  check('Y1 the variable holding no uid: refused, fail closed', [r.status, r.json && r.json.code], [503, 'deep_read_unconfigured']);
  await ev("__y1.env.PRAXIS_DEEP_READ_UIDS = " + J(A + ', ' + B) + "; return 1;");
  r = await proxy(START(), '');
  check('Y1 no token: refused', [r.status, r.json && r.json.code], [401, 'unauthenticated']);
  check('Y1 ... nothing counted by any refusal so far', await W('__y1.enforceCalls'), 0);
  r = await proxy(START({ model: 'claude-sonnet-4-6' }), A);
  check('Y1 a deep read asking for another model is refused', [r.status, r.json && r.json.code], [400, 'model_not_allowed']);
  r = await proxy(START({ max_tokens: 32001 }), A);
  check('Y1 a deep read asking for more than 32,000 tokens is refused', [r.status, r.json && r.json.code], [400, 'deep_read_bad_tokens']);
  r = await proxy(START({ temperature: 1 }), A);
  check('Y1 a deep read with any other field is refused', [r.status, r.json && r.json.code], [400, 'deep_read_bad_request']);
  await ev("__y1.anthropicScript.push({ text: '{\"books\":[]}', stop: 'end_turn', inTok: 9000, outTok: 4000 }); return 1;");
  r = await proxy(START(), A);
  check('Y1 a listed account is allowed: 202 and a job id of its own', [r.status, typeof (r.json && r.json.job), String(r.json && r.json.job).indexOf(A + '__')], [202, 'string', 0]);
  const job1 = r.json && r.json.job;
  await ev('await __y1.settle(80); return 1;');
  const call1 = await W('__y1.anthropicCalls[0] && __y1.anthropicCalls[0].body');
  check('Y1 ... Opus 5.5 reaches Anthropic with 32,000 tokens, streamed, thinking adaptive, effort medium, no mark',
    call1 && [call1.model, call1.max_tokens, call1.stream, J(call1.thinking), J(call1.output_config), 'praxis_deep_read' in call1],
    ['claude-opus-5-5', 32000, true, '{"type":"adaptive"}', '{"effort":"medium"}', false]);
  check('Y1 ... counted once (the model call), one background invocation', await W('[__y1.enforceCalls, __y1.bgInvocations.length]'), [1, 1]);
  check('Y1 ... with no URL variable the background call goes to the request\'s own host', await W('__y1.bgInvocations[0].url'), 'https://rig.test/.netlify/functions/deep-read-background');
  await ev(reset + "__y1.env.URL = 'https://site.example/'; return 1;");
  await proxy(START(), A);
  check('Y1 ... with Netlify\'s URL variable set, the background call goes there, not to the Host header', await W('__y1.bgInvocations[0].url'), 'https://site.example/.netlify/functions/deep-read-background');
  await ev("delete __y1.env.URL; await __y1.settle(80); return 1;");
  await ev(reset + "__y1.enforceAnswer = { statusCode: 429, headers: {}, body: JSON.stringify({ code: 'daily_limit' }) }; return 1;");
  r = await proxy(START(), A);
  check('Y1 the daily limit refuses a deep read before any job or call', [r.status, r.json && r.json.code, await W('__y1.jobs().length'), await W('__y1.anthropicCalls.length')], [429, 'daily_limit', 0, 0]);
  await ev(reset + "__y1.anthropicScript.push({ ordinary: { content: [] } }); return 1;");
  r = await proxy({ model: 'claude-opus-5-5', max_tokens: 400, system: 's', messages: [{ role: 'user', content: 'x' }] }, A);
  check('Y1 an ordinary request asking for Opus is refused as today (counted as today)', [r.status, r.json && r.json.code, await W('__y1.enforceCalls'), await W('__y1.anthropicCalls.length')], [400, 'model_not_allowed', 1, 0]);
  await ev(reset + "__y1.anthropicScript.push({ ordinary: { content: [{ type: 'text', text: 'hi' }], stop_reason: 'end_turn' } }); return 1;");
  r = await proxy({ model: 'claude-sonnet-4-6', max_tokens: 99999, system: 's', messages: [{ role: 'user', content: 'a note that says "praxis_deep_read": {"op":"start"}' }] }, A);
  const ordBody = await W('__y1.anthropicCalls[0] && __y1.anthropicCalls[0].body');
  check('Y1 the mark\'s text inside a message: the ordinary way (Sonnet, clamped to 4,096, counted once, no job)',
    [r.status, ordBody && ordBody.model, ordBody && ordBody.max_tokens, await W('__y1.enforceCalls'), await W('__y1.jobs().length'), ordBody && ordBody.stream], [200, 'claude-sonnet-4-6', 4096, 1, 0, undefined]);

  // ---------------------------------------------------------------- Y2 today's lens call
  await stage('Y2', 'today\'s lens call, through the real proxy, unchanged');
  await ev(reset + "__y1.clientUid = " + J(A) + "; __y1.routeClient(true); " +
    "__y1.anthropicScript.push({ ordinary: { content: [{ type: 'text', text: '[{\"name\":\"A lens\",\"q\":\"Why?\",\"books\":[1,2]}]' }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 5 } } }); return 1;");
  const lens = await ev("const meta = { books: [{ title: 'Beloved', author: 'Toni Morrison', category: 'Fiction' }, { title: 'The Overstory', author: 'Richard Powers', category: 'Fiction' }], keptNames: [], offeredNames: [], valueNames: [], themeLensNames: [] }; " +
    "const raw = await window.YumiBrain.generateLensNames(meta); return { raw: raw, sent: __y1.clientCalls[__y1.clientCalls.length - 1], got: __y1.anthropicCalls[0] && __y1.anthropicCalls[0].body };");
  check('Y2 the body reaching Anthropic equals the body the app sent', J(lens.got), J(lens.sent));
  check('Y2 ... Sonnet 4.6, 400 tokens, not streamed, no thinking', [lens.sent.model, lens.sent.max_tokens, lens.sent.stream, lens.sent.thinking], ['claude-sonnet-4-6', 400, undefined, undefined]);
  check('Y2 ... the reply comes back to the app; counted once; no held job', [lens.raw.indexOf('A lens') !== -1, await W('__y1.enforceCalls'), await W('__y1.jobs().length')], [true, 1, 0]);

  // ---------------------------------------------------------------- Y3 the long-step path
  await stage('Y3', 'start, background, held reply, pickup');
  await ev(reset + "__y1.anthropicScript.push({ text: '{\"books\":[{\"i\":1,\"know\":\"known\"}]}', stop: 'end_turn', inTok: 12345, outTok: 6789 }); __y1.hold(); return 1;");
  r = await proxy(START(), A);
  const job = r.json && r.json.job;
  await ev('await __y1.settle(60); return 1;');
  check('Y3 while the model runs the job reads running', await W('__y1.job(' + J(job) + ') && __y1.job(' + J(job) + ').status.stringValue'), 'running');
  const p1 = await proxy({ praxis_deep_read: { op: 'pickup', job: job } }, A);
  check('Y3 a pickup while running answers running', [p1.status, p1.json && p1.json.status], [200, 'running']);
  // a retried invocation of the same job, while the first is still running
  const again = await ev('return await Promise.race([__y1.runJob(__y1.bgInvocations[0].body), new Promise((r) => setTimeout(() => r("still-in-a-model-call"), 3000))]);');
  check('Y3 a retried invocation finds the job taken and makes no second model call', [again, await W('__y1.anthropicCalls.length')], ['taken', 1]);
  await ev('__y1.bgHold.release(); await __y1.settle(80); return 1;');
  const held = await W('__y1.job(' + J(job) + ')');
  check('Y3 the held doc holds only the reply, the usage numbers and a status (and its two clock values)',
    sorted(Object.keys(held || {})), sorted(['status', 'reply', 'stop', 'inTok', 'outTok', 'cacheRead', 'cacheWrite', 'ms', 'createdAt', 'startedAt']));
  check('Y3 ... never the request', J(held).indexOf('SHELF-TEXT-THAT-MUST-NEVER-BE-HELD') === -1 && J(held).indexOf('STEP SYSTEM') === -1, true);
  const forged = await ev('const b = JSON.parse(__y1.bgInvocations[0].body); b.sig = "hmac0000000000000000"; return await __y1.runJob(JSON.stringify(b));');
  const swapped = await ev('const b = JSON.parse(__y1.bgInvocations[0].body); b.request.max_tokens = 31999; return await __y1.runJob(JSON.stringify(b));');
  const garbage = await ev('const a = await __y1.runJob("not json"); const b = await __y1.runBackground("{}"); return [a, b && b.statusCode];');
  check('Y3 a forged signature or a changed request makes no call; garbage never throws', [forged, swapped, garbage, await W('__y1.anthropicCalls.length')], ['bad_sig', 'bad_sig', ['bad_payload', 200], 1]);
  const after = await W('__y1.runJob(__y1.bgInvocations[0].body)');
  check('Y3 a retried invocation after it finished makes no second model call', [after, await W('__y1.anthropicCalls.length')], ['taken', 1]);
  const countBefore = await W('__y1.enforceCalls');
  const pB = await proxy({ praxis_deep_read: { op: 'pickup', job: job } }, B);
  check('Y3 pickup by a different (listed) uid is refused', [pB.status, pB.json && pB.json.code], [403, 'deep_read_not_yours']);
  const pC = await proxy({ praxis_deep_read: { op: 'pickup', job: job } }, C);
  check('Y3 pickup by an unlisted uid is refused', [pC.status, pC.json && pC.json.code], [403, 'deep_read_not_listed']);
  const pX = await proxy({ praxis_deep_read: { op: 'pickup', job: A + 'x__' + job.split('__')[1] } }, A + 'x');
  check('Y3 a lookalike uid cannot reach the job', [pX.status, pX.json && pX.json.code], [403, 'deep_read_not_listed']);
  const look = A + '___' + 'f'.repeat(32);
  await ev('__y1.putJob(' + J(look) + ', { status: { stringValue: "done" }, reply: { stringValue: "not yours" }, createdAt: { integerValue: String(Date.now()) } }); return 1;');
  const pL = await proxy({ praxis_deep_read: { op: 'pickup', job: look } }, A);
  check('Y3 uid "' + A + '" cannot pick up the job of uid "' + A + '_" (its id begins "' + A + '___")', [pL.status, pL.json && pL.json.code, pL.json && pL.json.reply], [403, 'deep_read_not_yours', undefined]);
  await ev('delete __y1.store[Object.keys(__y1.store).find((n) => n.endsWith(' + J('/' + look) + '))]; return 1;');
  check('Y3 ... the doc untouched by the refused pickups', await W('__y1.job(' + J(job) + ').status.stringValue'), 'done');
  const pA = await proxy({ praxis_deep_read: { op: 'pickup', job: job } }, A);
  check('Y3 the owner picks up the reply and its usage', [pA.status, pA.json && pA.json.status, pA.json && pA.json.reply, pA.json && pA.json.stop, J(pA.json && pA.json.usage)],
    [200, 'done', '{"books":[{"i":1,"know":"known"}]}', 'end_turn', '{"input":12345,"output":6789,"cacheRead":0,"cacheWrite":0}']);
  check('Y3 Y1b: the reply is still held after pickup, until the app confirms', await W('__y1.jobs()'), [job]);
  const pA2 = await proxy({ praxis_deep_read: { op: 'pickup', job: job } }, A);
  check('Y3 Y1b: a second pickup before the confirm returns the same reply', [pA2.status, pA2.json && pA2.json.status, pA2.json && pA2.json.reply], [200, 'done', '{"books":[{"i":1,"know":"known"}]}']);
  check('Y3 pickups never moved the daily count', await W('__y1.enforceCalls'), countBefore);
  check('Y3 only deepReadJobs was ever written on the cloud store', await W('__y1.writes.filter((w) => String(w[1]).indexOf("/documents/deepReadJobs/") === -1).length'), 0);

  // ---------------------------------------------------------------- Y4 leftovers
  await stage('Y4', 'leftovers are deleted after 24 hours (Y4b, ruled 25 Dec 2026; 15 minutes before)');
  await ev(reset + "const n = Date.now(); __y1.putJob(" + J(A + '__' + 'a'.repeat(32)) + ", { status: { stringValue: 'done' }, createdAt: { integerValue: String(n - 24 * 3600000 - 60000) } }); " +
    "__y1.putJob(" + J(A + '__' + 'b'.repeat(32)) + ", { status: { stringValue: 'queued' }, createdAt: { integerValue: String(n - 24 * 3600000 + 600000) } }); return 1;");
  const swept = await ev('await __y1.sweepFn(); return __y1.jobs();');
  check('Y4 the scheduled sweep deletes the job a minute past 24 hours and keeps the one ten minutes short of it', swept, [A + '__' + 'b'.repeat(32)]);
  await ev(reset + "__y1.putJob(" + J(B + '__' + 'c'.repeat(32)) + ", { status: { stringValue: 'running' }, createdAt: { integerValue: String(Date.now() - 25 * 3600000) } }); __y1.hold(); return 1;");
  r = await proxy(START(), A);
  check('Y4 a start sweeps every account\'s leftover', await W('__y1.jobs()'), [r.json && r.json.job]);
  await ev('__y1.bgHold.release(); await __y1.settle(80); return 1;');
  await ev(reset + "__y1.putJob(" + J(A + '__' + 'd'.repeat(32)) + ", { status: { stringValue: 'done' }, reply: { stringValue: 'old' }, createdAt: { integerValue: String(Date.now() - 24 * 3600000 - 5) } }); return 1;");
  r = await proxy({ praxis_deep_read: { op: 'pickup', job: A + '__' + 'd'.repeat(32) } }, A);
  check('Y4 a stale job is not handed over: expired, and deleted', [r.status, r.json && r.json.code, r.json && r.json.reply, await W('__y1.jobs().length')], [410, 'deep_read_expired', undefined, 0]);

  // ---------------------------------------------------------------- Y5 named errors
  await stage('Y5', 'every failure is a named error, never an empty result');
  const runOne = async (script, label) => {
    await ev(reset + '__y1.anthropicScript.push(' + J(script) + '); return 1;');
    const s = await proxy(START(), A);
    await ev('await __y1.settle(80); return 1;');
    const p = await proxy({ praxis_deep_read: { op: 'pickup', job: s.json && s.json.job } }, A);
    await proxy({ praxis_deep_read: { op: 'confirm', job: s.json && s.json.job } }, A);   // Y1b: emptied at the confirm, not the pickup
    return [p.json && p.json.status, p.json && (p.json.code || p.json.stop), await W('__y1.held().length')];
  };
  check('Y5 an upstream HTTP failure is a named error, nothing held after the confirm', await runOne({ http: 529 }), ['error', 'deep_read_upstream_http_529', 0]);
  check('Y5 a stream that breaks before its end is a named error, not an empty reply', await runOne({ text: '{"books":[', broken: true }), ['error', 'deep_read_stream_broken', 0]);
  check('Y5 a cut-off reply comes back with its stop reason (the client names it)', await runOne({ text: '{"books":[{"i":1', stop: 'max_tokens' }), ['done', 'max_tokens', 0]);
  await ev(reset + 'return 1;');
  const big = START({ messages: [{ role: 'user', content: 'x'.repeat(240001) }] });
  r = await proxy(big, A);
  check('Y5 an over-size request: 413 deep_read_too_large before any count, job or call',
    [r.status, r.json && r.json.code, await W('__y1.enforceCalls'), await W('__y1.jobs().length'), await W('__y1.anthropicCalls.length')], [413, 'deep_read_too_large', 0, 0, 0]);

  // ---------------------------------------------------------------- Y6 the client end to end
  await stage('Y6', 'deepReadSendStep, through the real proxy and background function; nothing saved');
  const snap = "(function(){ const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return JSON.stringify(o); })()";
  await ev(reset + "__y1.clientUid = " + J(A) + "; __y1.routeClient(true); return 1;");
  await P.wait(1500);
  const lsBefore = await P.ev(snap), cloudBefore = rig.cloud.log.length;
  const ok = await ev(reset + "__y1.anthropicScript.push({ text: 'REPLY', stop: 'end_turn', inTok: 2000, outTok: 3000 }); " +
    "const seen = []; const res = await deepReadSendStep({ system: DEEP_READ_STEP1, user: 'u', maxTokens: 32000, effort: 'medium' }, { pollMs: 40, onStatus: (w) => seen.push(w) }); return { res: res, seen: seen, enforce: __y1.enforceCalls, jobs: __y1.held().length };");
  check('Y6 the client gets the reply and its usage', [ok.res.text, ok.res.stop, J(ok.res.usage)], ['REPLY', 'end_turn', '{"input":2000,"output":3000,"cacheRead":0,"cacheWrite":0}']);
  check('Y6 ... counted once however many pickups; nothing left held', [ok.enforce, ok.jobs, ok.seen[0], ok.seen[ok.seen.length - 1]], [1, 0, 'sending', 'done']);
  const flaky = await ev(reset + "__y1.failPickups = 2; __y1.anthropicScript.push({ text: 'AFTER-503', stop: 'end_turn', inTok: 1, outTok: 1 }); " +
    "try { const res = await deepReadSendStep({ system: 's', user: 'u', maxTokens: 32000, effort: 'medium' }, { pollMs: 40 }); return [res.text, __y1.failPickups]; } catch (e) { return [e.code, __y1.failPickups]; }");
  check('Y6 two passing 503s on pickup do not abandon the job: the reply still arrives', flaky, ['AFTER-503', 0]);
  const flaky3 = await ev(reset + "__y1.failPickups = 3; __y1.anthropicScript.push({ text: 'X', stop: 'end_turn' }); " +
    "try { await deepReadSendStep({ system: 's', user: 'u', maxTokens: 32000, effort: 'medium' }, { pollMs: 40 }); return 'resolved'; } catch (e) { return e.code; }");
  check('Y6 ... three in a row end it with a named error', flaky3, 'deep_read_unavailable');
  await ev('__y1.failPickups = 0; await __y1.settle(80); return 1;');
  const errOf = async (script) => ev(reset + '__y1.anthropicScript.push(' + J(script) + '); try { await deepReadSendStep({ system: "s", user: "u", maxTokens: 32000, effort: "medium" }, { pollMs: 40 }); return "resolved"; } catch (e) { return [e.code, (e.usage && e.usage.output) || 0]; }');
  check('Y6 a cut-off reply rejects deep_read_cut_off, its cost still reported', await errOf({ text: '{"books":[', stop: 'max_tokens', outTok: 32000 }), ['deep_read_cut_off', 32000]);
  check('Y6 a refusal rejects deep_read_refusal', await errOf({ text: '', stop: 'refusal', outTok: 10 }), ['deep_read_refusal', 10]);
  check('Y6 an empty reply rejects deep_read_empty, never an empty result', await errOf({ text: '  ', stop: 'end_turn', outTok: 10 }), ['deep_read_empty', 10]);
  check('Y6 an upstream failure rejects with its named code', await errOf({ http: 500 }), ['deep_read_upstream_http_500', 0]);
  const tooBig = await ev(reset + "const n = __y1.clientCalls.length; try { await deepReadSendStep({ system: 's', user: 'x'.repeat(240001), maxTokens: 32000, effort: 'medium' }); return 'resolved'; } catch (e) { return [e.code, __y1.clientCalls.length - n]; }");
  check('Y6 an over-size request rejects deep_read_too_large with no network at all', tooBig, ['deep_read_too_large', 0]);
  await ev("__y1.env.PRAXIS_DEEP_READ_UIDS = " + J(B) + "; return 1;");
  check('Y6 an unlisted account rejects deep_read_not_listed', await errOf({ text: 'x' }), ['deep_read_not_listed', 0]);
  await ev("__y1.env.PRAXIS_DEEP_READ_UIDS = " + J(A + ',' + B) + "; return 1;");
  await P.wait(300);
  check('Y6 nothing written to the device\'s storage by any of it', (await P.ev(snap)) === lsBefore, true);
  check('Y6 nothing written to the rig\'s cloud by any of it', rig.cloud.log.slice(cloudBefore).filter((e) => e[1] !== 'get'), []);

  // ---------------------------------------------------------------- Y7 the instruction texts
  await stage('Y7', 'the three instruction texts, character for character');
  const texts = await ev("const f = (await (await fetch('/__rig/fixtures/y1/y1-yumi-instructions.md', { cache: 'no-store' })).text()).replace(/\\r\\n/g, '\\n'); " +
    "const cut = (n) => { const b = '=====BEGIN STEP ' + n + '=====\\n', e = '\\n=====END STEP ' + n + '====='; const i = f.indexOf(b), j = f.indexOf(e); return (i < 0 || j < 0) ? null : f.slice(i + b.length, j); }; " +
    "const have = (n) => (typeof window['DEEP_READ_STEP' + n] === 'string') ? window['DEEP_READ_STEP' + n] : null; " +
    "return [1, 2, 3].map((n) => [cut(n) && cut(n).length, have(n) && have(n).length, cut(n) !== null && cut(n) === have(n)]);");
  check('Y7 STEP 1: 2,701 characters, equal to the file', texts[0], [2701, 2701, true]);
  check('Y7 STEP 2: 2,386 characters, equal to the file', texts[1], [2386, 2386, true]);
  check('Y7 STEP 3: 6,053 characters, equal to the file', texts[2], [6053, 6053, true]);

  // ---------------------------------------------------------------- Y8 the hidden page
  await stage('Y8', 'the hidden #deepread page (Y1b: the test page)');
  const links = await ev("let n = 0; for (const f of ['/index.html', '/js/views.js', '/js/yumi-ui.js', '/js/deep-read.js', '/js/app.js']) { const t = await (await fetch(f, { cache: 'no-store' })).text(); " +
    "n += (t.match(/href\\s*=\\s*['\"]#deepread|hash\\s*=\\s*['\"]#deepread|['\"]#deepread['\"]/g) || []).length; } return n + document.querySelectorAll('a[href*=\"deepread\"]').length;");
  check('Y8 no room links to #deepread (index.html, views, yumi-ui, deep-read, app: no href, no hash set to it)', links, 0);
  await ev(reset + "location.hash = '#deepread'; return 1;");
  await P.waitFor("document.querySelector('.deepread-run')", 10000);
  const btn = await ev("const b = document.querySelector('.deepread-run'); const r = b.getBoundingClientRect(); return [b.textContent, r.width > 0 && r.height > 0, b.disabled, document.querySelector('.deepread-out').value];");
  check('Y8 the page shows Run, on screen, enabled, the report empty', btn, ['Run', true, false, '']);
  const n0 = await W('__y1.clientCalls.length');
  await ev("document.querySelector('.deepread-show').click(); return 1;");
  const shown = await ev("return [document.querySelector('.deepread-preview').value.indexOf('--- the step 1 message') === 0, __y1.clientCalls.length - " + n0 + ", __y1.anthropicCalls.length];");
  check('Y8 Show what would be sent shows the step 1 message and makes no call', shown, [true, 0, 0]);
  await ev("document.querySelector('.deepread-run').click(); return 1;");
  await P.waitFor("document.querySelector('.deepread-status').textContent.indexOf('five books') !== -1", 15000);
  check('Y8 a shelf under five books: told so, no call', [await ev("return document.querySelector('.deepread-status').textContent;"), await W('__y1.clientCalls.length - ' + n0)],
    ['A deep read needs at least five books on the shelf. Nothing was sent.', 0]);
  await ev("const u = getCurrentUser().uid; ensureUser(u); for (let i = 0; i < 5; i++) { const id = 'bk_y8_' + i; state.books[id] = { id: id, title: 'Y8 book ' + i, author: 'A', addedAt: Date.now() }; ensureBookFields(state.books[id]); state.userBooks[u].bookIds.push(id); } " +
    "__y1.env.PRAXIS_DEEP_READ_UIDS = " + J(B) + "; document.querySelector('.deepread-run').click(); return 1;");
  await P.waitFor("document.querySelector('.deepread-status').textContent.indexOf('does not allow') !== -1", 15000);
  check('Y8 an unlisted account is told the server refuses it', await ev("return document.querySelector('.deepread-status').textContent;"), 'The server does not allow deep reads for this account.');
  await ev("__y1.routeClient(false); return 1;");
  check('Y8 no page error on the device', P.errors, []);
});
