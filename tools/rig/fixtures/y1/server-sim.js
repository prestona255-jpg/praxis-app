// Praxis rig -- Y1a server simulator (Y1b: W.responder, W.failConfirms, W.hangConfirms), loaded into a device by the y1a suite. It runs the REAL Netlify function
// files of the tree under test (claude-proxy.js, deep-read-background.js, deep-read-sweep.mjs, lib/deep-read.js,
// lib/deep-read-core.js), fetched from the device's own origin byte for byte, inside this page. What is fake is only
// what sits at the network's edge and the ceiling (its own harness proves it):
//   - require('./lib/ceiling.js'): enforce() counts calls (the daily count) and can answer a refusal; the token
//     verifier reads 'tok:<uid>' (and the app's own 'rig-token' as W.clientUid); the service account is a stub.
//   - require('crypto'): a stand-in HMAC (deterministic, key-dependent), timingSafeEqual and randomBytes.
//   - fetch(): Anthropic (a scripted streamed reply, or an HTTP error), Firestore REST (an in-memory store with the
//     commit preconditions Firestore applies), and the background function's URL (202 at once, run after).
// A missing file (the tree before Y1a) is loaded as null; require() of it throws, so the proofs fail, not crash.
// Rig code, not app code: the app's ES3 rule does not bind it.
(function () {
  'use strict';
  const W = {
    env: {}, store: {}, upd: 0, writes: [], anthropicCalls: [], anthropicScript: [], enforceCalls: 0, enforceAnswer: null,
    bgInvocations: [], bgOutcomes: [], bgHold: null, clientUid: '', files: {}, missing: [], loaded: false
  };
  const enc = new TextEncoder();
  const PROJECT = 'rigproj';
  const DOCS = 'projects/' + PROJECT + '/databases/(default)/documents';

  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('00000000' + h.toString(16)).slice(-8); }
  let rnd = 0;
  const fakeCrypto = {
    createHmac(alg, key) { let s = ''; return { update(x) { s = s + x; return this; }, digest() { return 'hmac' + hash(alg + '|' + key + '|' + s) + hash(s + '|' + key); } }; },
    timingSafeEqual(a, b) { if (a.length !== b.length) { throw new Error('length'); } let d = 0; for (let i = 0; i < a.length; i++) { d |= a[i] ^ b[i]; } return d === 0; },
    randomBytes(n) { rnd++; const hex = ('0'.repeat(32) + (Date.now().toString(16) + rnd.toString(16))).slice(-2 * n); return { toString() { return hex; } }; }
  };
  const FakeBuffer = {
    byteLength(s, e) { if (e === 'base64') { return Math.floor(s.length * 3 / 4); } return enc.encode(String(s)).length; },
    from(s) { return enc.encode(String(s)); }
  };
  const fakeCeiling = {
    loadServiceAccount() { return W.env.PRAXIS_SA_KEY ? { project_id: PROJECT, client_email: 'sa@rig', private_key: 'PK-' + W.env.PRAXIS_SA_KEY } : null; },
    bearer(event) { const h = (event.headers && (event.headers.authorization || event.headers.Authorization)) || ''; const m = /^Bearer\s+(.+)$/i.exec(h); return m ? m[1] : null; },
    async verifyClaims(tok) { if (tok === 'rig-token' && W.clientUid) { return { sub: W.clientUid }; } if (typeof tok === 'string' && tok.indexOf('tok:') === 0) { return { sub: tok.slice(4) }; } return null; },
    async enforce() { W.enforceCalls++; return W.enforceAnswer; },
    async saAccessToken() { return 'sa-token'; }
  };

  // ---- the Firestore REST store ----
  function fsDocJson(name) { const d = W.store[name]; return { name: name, fields: d.fields, updateTime: d.updateTime }; }
  function fsCommit(writes) {
    for (const w of writes) {   // preconditions first: the commit is atomic
      const name = w.update ? w.update.name : (w.delete || '');
      const cur = W.store[name];
      const pre = w.currentDocument;
      if (pre && pre.exists === false && cur) { return [409, 'ALREADY_EXISTS'] ; }
      if (pre && pre.exists === true && !cur) { return [404, 'NOT_FOUND']; }
      if (pre && pre.updateTime && (!cur || cur.updateTime !== pre.updateTime)) { return [400, 'FAILED_PRECONDITION'] ; }
    }
    for (const w of writes) {
      if (w.delete) { W.writes.push(['delete', w.delete]); delete W.store[w.delete]; continue; }
      const name = w.update.name;
      W.writes.push(['update', name, Object.keys(w.update.fields || {}).sort()]);
      W.upd++;
      const ut = 'ut' + W.upd;
      if (w.updateMask) {
        const cur = W.store[name] || { fields: {} };
        const f = Object.assign({}, cur.fields);
        for (const p of w.updateMask.fieldPaths) { if (w.update.fields[p] !== undefined) { f[p] = w.update.fields[p]; } else { delete f[p]; } }
        W.store[name] = { fields: f, updateTime: ut };
      } else {
        W.store[name] = { fields: Object.assign({}, w.update.fields), updateTime: ut };
      }
    }
    if (W.noTimes) { return [200, '{}']; }   // Y4b: an answer that does not say when
    return [200, JSON.stringify({ writeResults: writes.map((w) => (w.delete ? {} : { updateTime: W.store[w.update.name].updateTime })) })];   // as Firestore answers
  }
  function fsQuery(q) {
    const sq = q.structuredQuery, col = sq.from[0].collectionId, ff = sq.where.fieldFilter;
    const lim = +ff.value.integerValue, out = [];
    for (const name of Object.keys(W.store)) {
      if (!name.startsWith(DOCS + '/' + col + '/')) { continue; }
      const v = W.store[name].fields[ff.field.fieldPath];
      if (v && v.integerValue !== undefined && (+v.integerValue) < lim) { out.push({ document: fsDocJson(name) }); }
    }
    return out.length ? out.slice(0, sq.limit || 100) : [{ readTime: 'now' }];
  }

  // ---- Anthropic: a scripted streamed reply ----
  function sse(ev) { return 'event: ' + ev.type + '\ndata: ' + JSON.stringify(ev) + '\n\n'; }
  function streamText(script) {
    const evs = [];
    evs.push({ type: 'message_start', message: { id: 'msg_rig', usage: { input_tokens: script.inTok || 1000, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } });
    evs.push({ type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '' } });
    evs.push({ type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: '' } });
    evs.push({ type: 'content_block_stop', index: 0 });
    evs.push({ type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } });
    const t = script.text || '', parts = [t.slice(0, Math.floor(t.length / 3)), t.slice(Math.floor(t.length / 3))];
    for (const p of parts) { evs.push({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: p } }); }
    evs.push({ type: 'content_block_stop', index: 1 });
    if (script.broken) { return evs.map(sse).join(''); }
    evs.push({ type: 'message_delta', delta: { stop_reason: script.stop || 'end_turn' }, usage: { output_tokens: script.outTok || 500 } });
    evs.push({ type: 'message_stop' });
    return evs.map(sse).join('');
  }
  function anthropicResponse(script) {
    if (script.http) { return new Response(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'rig' } }), { status: script.http }); }
    const text = streamText(script), cut = [];
    for (let i = 0; i < text.length; i += 37) { cut.push(text.slice(i, i + 37)); }   // split mid-line, mid-event
    const hold = W.bgHold;
    return new Response(new ReadableStream({
      async start(c) {
        if (hold) { await hold.promise; }
        for (const ch of cut) { c.enqueue(enc.encode(ch)); }
        c.close();
      }
    }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
  }

  // ---- the network edge ----
  async function fakeFetch(url, opts) {
    opts = opts || {};
    url = String(url);
    if (url === 'https://api.anthropic.com/v1/messages') {
      W.anthropicCalls.push({ headers: opts.headers, body: JSON.parse(opts.body) });
      // Y1b: W.responder(body) answers by what was asked (steps run three at a time, so a queue cannot); else the queue.
      const script = (typeof W.responder === 'function') ? W.responder(JSON.parse(opts.body)) : (W.anthropicScript.length ? W.anthropicScript.shift() : { text: '{"ok":true}' });
      if (script.ordinary) { return new Response(JSON.stringify(script.ordinary), { status: 200, headers: { 'content-type': 'application/json' } }); }
      return anthropicResponse(script);
    }
    if (url.indexOf('https://firestore.googleapis.com/v1/') === 0) {
      const path = url.slice('https://firestore.googleapis.com/v1/'.length);
      if (path === DOCS + ':commit') { const r = fsCommit(JSON.parse(opts.body).writes); return new Response(r[1], { status: r[0] }); }
      if (path === DOCS + ':runQuery') { return new Response(JSON.stringify(fsQuery(JSON.parse(opts.body))), { status: 200 }); }
      const name = decodeURIComponent(path);
      if (!opts.method || opts.method === 'GET') {
        if (!W.store[name]) { return new Response('{"error":{"code":404}}', { status: 404 }); }
        return new Response(JSON.stringify(fsDocJson(name)), { status: 200 });
      }
      W.writes.push(['other', opts.method, name]);
      return new Response('{}', { status: 400 });
    }
    if (/\/\.netlify\/functions\/deep-read-background$/.test(url)) {
      if (W.failBg > 0) { W.failBg--; W.bgRefused++; return new Response('', { status: 500 }); }   // lost-send: the background call refused
      W.bgInvocations.push({ url: url, body: opts.body });
      const body = opts.body;
      if (typeof W.bgWait === 'function' && W.bgWait(W.bgInvocations.length)) { W.bgWaiting.push(body); return new Response('', { status: 202 }); }   // Y4b: it runs later, perhaps after the app was closed
      setTimeout(() => { W.runBackground(body); }, 0);
      return new Response('', { status: 202 });
    }
    W.writes.push(['unexpected-fetch', url]);
    throw new Error('rig: no network for ' + url);
  }

  // ---- loading the tree's function files ----
  const MOD = {};
  function makeRequire(fromDir) {
    return function (name) {
      if (name === 'crypto') { return fakeCrypto; }
      if (name === './ceiling.js' || name === './lib/ceiling.js') { return fakeCeiling; }
      const key = name.replace(/^\.\//, fromDir);
      if (MOD[key]) { return MOD[key].exports; }
      const src = W.files[key];
      if (typeof src !== 'string') { throw new Error('rig: missing module ' + key); }
      const module = { exports: {} };
      MOD[key] = module;
      const dir = key.indexOf('/') !== -1 ? key.slice(0, key.lastIndexOf('/') + 1) : '';
      const fn = new Function('require', 'module', 'exports', 'process', 'Buffer', 'fetch', 'console', src);
      fn(makeRequire(dir), module, module.exports, { env: W.env }, FakeBuffer, fakeFetch, W.console);
      return module.exports;
    };
  }
  W.console = { log() {}, error() {}, warn() {} };
  const FILES = ['claude-proxy.js', 'deep-read-background.js', 'deep-read-sweep.mjs', 'lib/deep-read.js', 'lib/deep-read-core.js'];
  W.init = async function () {
    for (const f of FILES) {
      const r = await fetch('/netlify/functions/' + f, { cache: 'no-store' });
      if (r.ok) { W.files[f] = await r.text(); } else { W.missing.push(f); }
    }
    if (typeof W.files['deep-read-sweep.mjs'] === 'string') {   // the one ES-module file: run it as CommonJS here
      W.files['deep-read-sweep.js'] = W.files['deep-read-sweep.mjs']
        .replace(/^import (\w+) from '([^']+)';$/m, 'var $1 = require(\'$2\');')
        .replace(/^export default async function/m, 'module.exports.default = async function');
    }
    W.loaded = true;
    return { missing: W.missing };
  };
  W.mod = function (f) { return makeRequire('')('./' + f); };
  // lost-send: the jobs that still hold something: from v3.362 a confirmed job leaves an empty marker (a status and a clock value)
  W.held = function () { return W.jobs().filter((id) => { const d = W.job(id); return !(d && d.status && d.status.stringValue === 'confirmed' && Object.keys(d).length === 2); }); };
  // lost-send: a broken copy of one server file (every part must be there exactly once); W.unpatch() puts the tree's own back
  const OWN = {};
  W.patch = function (f, from, to) {
    const t = String(W.files[f] || '').replace(/\r\n/g, '\n').split(from);
    if (t.length !== 2) { return 'the part is there ' + (t.length - 1) + ' times'; }
    if (OWN[f] === undefined) { OWN[f] = W.files[f]; }
    W.files[f] = t.join(to); Object.keys(MOD).forEach((k) => { delete MOD[k]; });
    return 'broken';
  };
  W.unpatch = function () { Object.keys(OWN).forEach((f) => { W.files[f] = OWN[f]; delete OWN[f]; }); Object.keys(MOD).forEach((k) => { delete MOD[k]; }); };
  W.env.PRAXIS_CLIENT_KEY = 'rig-client-key';
  W.env.PRAXIS_SA_KEY = 'rig-sa';
  W.env.ANTHROPIC_API_KEY = 'rig-anthropic';

  // claude-proxy, as Netlify would call it. uid '' = no token.
  W.proxy = async function (bodyObjOrString, uid, extraHeaders) {
    const h = Object.assign({ 'x-praxis-key': W.env.PRAXIS_CLIENT_KEY, host: 'rig.test' }, extraHeaders || {});
    if (uid) { h.authorization = 'Bearer tok:' + uid; }
    const body = (typeof bodyObjOrString === 'string') ? bodyObjOrString : JSON.stringify(bodyObjOrString);
    const res = await W.mod('claude-proxy.js').handler({ httpMethod: 'POST', headers: h, body: body, isBase64Encoded: false });
    let json = null; try { json = JSON.parse(res.body); } catch (e) { json = null; }
    return { status: res.statusCode, json: json };
  };
  W.runBackground = async function (body) {
    const res = await W.mod('deep-read-background.js').handler({ httpMethod: 'POST', headers: {}, body: body });
    W.bgOutcomes.push(res && res.statusCode);
    return res;
  };
  W.runJob = function (body) { return W.mod('lib/deep-read.js').runJob({ body: body }, Date.now()); };
  W.sweepFn = function () { return W.mod('deep-read-sweep.js').default(); };
  W.jobs = function () { return Object.keys(W.store).filter((n) => n.indexOf(DOCS + '/deepReadJobs/') === 0).map((n) => n.slice((DOCS + '/deepReadJobs/').length)); };
  W.job = function (id) { const d = W.store[DOCS + '/deepReadJobs/' + id]; return d ? d.fields : null; };
  W.putJob = function (id, fields) { W.upd++; W.store[DOCS + '/deepReadJobs/' + id] = { fields: fields, updateTime: 'ut' + W.upd }; };
  W.hold = function () { let r; const p = new Promise((res) => { r = res; }); W.bgHold = { promise: p, release: r }; return W.bgHold; };
  W.settle = async function (ms) { await new Promise((r) => setTimeout(r, ms || 30)); };

  // the device's own fetch: claude-proxy goes to the simulated proxy, as the signed-in client.
  const realFetch = window.fetch.bind(window);
  W.clientCalls = [];
  // lost-send: W.onStart(parsed, n) says what happens to the n-th start the device sends: 'fail' (it never leaves the
  // phone: WebKit's own words), 'drop' (the server gets it, the answer is lost), 'hang' (the server gets it, no answer ever
  // comes), 'off' (it never arrives and never answers); anything else goes through. W.starts counts them.
  // Y4b: the server outlives the page. W.pack() is what it holds; W.unpack(x) puts that into the page that opens next.
  W.bgWait = null; W.bgWaiting = [];
  W.pack = function () { return JSON.parse(JSON.stringify({ store: W.store, upd: W.upd, waiting: W.bgWaiting })); };
  W.unpack = function (p) { W.store = p.store; W.upd = p.upd + 1000; W.bgWaiting = p.waiting; };
  W.finish = async function () { const l = W.bgWaiting; W.bgWaiting = []; W.bgWait = null; for (const b of l) { await W.runBackground(b); } return l.length; };
  W.onStart = null; W.starts = 0; W.failBg = 0; W.bgRefused = 0;
  W.routeClient = function (on) {
    window.fetch = !on ? realFetch : async function (url, opts) {
      if (/\/\.netlify\/functions\/claude-proxy$/.test(String(url))) {
        const hdr = {}; const src = (opts && opts.headers) || {};
        Object.keys(src).forEach((k) => { hdr[k.toLowerCase()] = src[k]; });
        hdr.host = 'rig.test';
        const parsed = JSON.parse(opts.body);
        W.clientCalls.push(parsed);
        const start = !!(parsed.praxis_deep_read && parsed.praxis_deep_read.op === 'start');
        const fate = start && typeof W.onStart === 'function' ? W.onStart(parsed, ++W.starts) : '';
        if (fate === 'fail') { throw new TypeError('Load failed'); }
        if (fate === 'off') { return new Promise(function () {}); }
        if (fate === 'drop' || fate === 'hang') {
          await W.mod('claude-proxy.js').handler({ httpMethod: 'POST', headers: hdr, body: opts.body, isBase64Encoded: false });
          if (fate === 'hang') { return new Promise(function () {}); }
          throw new TypeError('Load failed');
        }
        if (W.failPickups > 0 && parsed.praxis_deep_read && parsed.praxis_deep_read.op === 'pickup') {   // a passing 503
          W.failPickups--;
          return new Response(JSON.stringify({ code: 'deep_read_unavailable' }), { status: 503 });
        }
        if (W.failConfirms > 0 && parsed.praxis_deep_read && parsed.praxis_deep_read.op === 'confirm') {   // Y1b: a lost confirm
          W.failConfirms--;
          throw new TypeError('rig: confirm dropped');
        }
        if (W.hangConfirms && parsed.praxis_deep_read && parsed.praxis_deep_read.op === 'confirm') { return new Promise(function () {}); }   // Y1b: a confirm that never answers
        const res = await W.mod('claude-proxy.js').handler({ httpMethod: 'POST', headers: hdr, body: opts.body, isBase64Encoded: false });
        return new Response(res.body, { status: res.statusCode, headers: res.headers });
      }
      return realFetch(url, opts);
    };
  };
  window.__y1 = W;
})();
