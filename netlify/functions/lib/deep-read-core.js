// deep-read-core.js -- Y1a: the DECISION CORE of the deep read's long-step path.
// PURE and ES3-CLEAN, like ceiling-core.js: no async, no fetch, no process, no
// clock of its own (every time is passed in). The Node glue is ./deep-read.js.
//
// What lives here, and nothing else:
//   - who may ask for a deep read (PRAXIS_DEEP_READ_UIDS, fail closed);
//   - what a deep-read request may contain (Opus 5.5 only, max_tokens <= 32,000);
//   - the held job: its id (uid + '__' + random), who may pick it up, when it is
//     stale (Y4b: a finished reply after 24 hours, an unfinished job after 15
//     minutes), the ONLY fields it may hold;
//   - Y1b: a reply is handed over at pickup and LEFT in place; it is deleted only
//     when the app confirms it has it (op 'confirm') or no longer wants it (Y4b, op
//     'discard'), or at 24 hours;
//   - reading Anthropic's streamed reply (server-sent events) into text, usage
//     and a stop reason, and the named error when the stream did not finish.
//
// var/function only, string concat, no reserved-word method names.

var DR_MODEL             = 'claude-opus-5-5';
var DR_MAX_OUTPUT        = 32000;
// Netlify's background-function payload cap is 256 KB (262,144 B). The proxy hands
// the background function { job, sig, request }; 240,000 B of request leaves room
// for the wrapper. A larger request is refused BEFORE any count or call.
var DR_MAX_REQUEST_BYTES = 240000;
// Y4b (ruled 25 Dec 2026, replacing the 15 minutes of 4 Dec): a reply nobody has collected is held 24 hours. An
// UNFINISHED job is given up after 15 minutes, as before: no background function lives longer.
var DR_STALE_MS          = 15 * 60 * 1000;
var DR_HOLD_MS           = 24 * 60 * 60 * 1000;
var DR_EFFORTS           = { low: true, medium: true, high: true, xhigh: true, max: true };
var DR_COLLECTION        = 'deepReadJobs';

// The UTF-8 byte length of a string (ES3: no TextEncoder). A surrogate pair is 4.
function drUtf8Bytes(s) {
  var n = 0, i, c;
  s = (typeof s === 'string') ? s : '';
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    if (c < 0x80) { n += 1; }
    else if (c < 0x800) { n += 2; }
    else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
      var d = s.charCodeAt(i + 1);
      if (d >= 0xDC00 && d <= 0xDFFF) { n += 4; i++; } else { n += 3; }
    }
    else { n += 3; }
  }
  return n;
}

// PRAXIS_DEEP_READ_UIDS: "uid1,uid2". Whitespace tolerated, empties skipped.
function drParseUids(str) {
  var out = {}, parts, i, p;
  if (typeof str !== 'string') { return out; }
  parts = str.split(',');
  for (i = 0; i < parts.length; i++) {
    p = parts[i].replace(/^\s+|\s+$/g, '');
    if (p.length > 0) { out['u:' + p] = true; }
  }
  return out;
}

// 'unconfigured' (unset or no uid in it) | 'listed' | 'not_listed'. Fail closed.
function drListed(uid, envStr) {
  var set = drParseUids(envStr), k, any = false;
  for (k in set) { if (set.hasOwnProperty(k)) { any = true; break; } }
  if (!any) { return 'unconfigured'; }
  if (typeof uid !== 'string' || uid === '') { return 'not_listed'; }
  return set.hasOwnProperty('u:' + uid) ? 'listed' : 'not_listed';
}

function drIsArray(a) { return Object.prototype.toString.call(a) === '[object Array]'; }

// The deep-read mark: a TOP-LEVEL praxis_deep_read object with op 'start',
// 'pickup', (Y1b) 'confirm' or (Y4b) 'discard'. Anything else is not a deep read (the
// ordinary path answers it).
function drMarkOf(body) {
  if (!body || typeof body !== 'object' || drIsArray(body)) { return null; }
  var m = body.praxis_deep_read;
  if (!m || typeof m !== 'object' || drIsArray(m)) { return null; }
  if (m.op === 'start') { return (m.key === undefined) ? { op: 'start' } : { op: 'start', key: (typeof m.key === 'string') ? m.key : '' }; }
  if (m.op === 'pickup') { return { op: 'pickup', job: (typeof m.job === 'string') ? m.job : '' }; }
  if (m.op === 'confirm') { return { op: 'confirm', job: (typeof m.job === 'string') ? m.job : '' }; }
  if (m.op === 'discard') { return { op: 'discard', job: (typeof m.job === 'string') ? m.job : '' }; }
  return null;
}

// What a deep-read START may ask for. Returns { ok: true, request } -- the cleaned
// request that is signed and forwarded (the mark removed) -- or { ok: false, code }.
// Only these keys: model, max_tokens, system, messages, thinking, output_config.
function drCheckRequest(body) {
  var allowed = { model: 1, max_tokens: 1, system: 1, messages: 1, thinking: 1, output_config: 1, praxis_deep_read: 1 };
  var k, i, m;
  if (!body || typeof body !== 'object' || drIsArray(body)) { return { ok: false, code: 'deep_read_bad_request' }; }
  for (k in body) { if (body.hasOwnProperty(k) && !allowed.hasOwnProperty(k)) { return { ok: false, code: 'deep_read_bad_request' }; } }
  if (body.model !== DR_MODEL) { return { ok: false, code: 'model_not_allowed' }; }
  if (typeof body.max_tokens !== 'number' || body.max_tokens < 1 || body.max_tokens > DR_MAX_OUTPUT ||
      Math.floor(body.max_tokens) !== body.max_tokens) { return { ok: false, code: 'deep_read_bad_tokens' }; }
  if (typeof body.system !== 'string' || body.system === '') { return { ok: false, code: 'deep_read_bad_request' }; }
  if (!drIsArray(body.messages) || body.messages.length === 0) { return { ok: false, code: 'deep_read_bad_request' }; }
  for (i = 0; i < body.messages.length; i++) {
    m = body.messages[i];
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
      return { ok: false, code: 'deep_read_bad_request' };
    }
    for (k in m) { if (m.hasOwnProperty(k) && k !== 'role' && k !== 'content') { return { ok: false, code: 'deep_read_bad_request' }; } }
  }
  if (body.thinking !== undefined) {
    if (!body.thinking || body.thinking.type !== 'adaptive') { return { ok: false, code: 'deep_read_bad_request' }; }
    for (k in body.thinking) { if (body.thinking.hasOwnProperty(k) && k !== 'type') { return { ok: false, code: 'deep_read_bad_request' }; } }
  }
  if (body.output_config !== undefined) {
    if (!body.output_config || typeof body.output_config !== 'object') { return { ok: false, code: 'deep_read_bad_request' }; }
    for (k in body.output_config) { if (body.output_config.hasOwnProperty(k) && k !== 'effort') { return { ok: false, code: 'deep_read_bad_request' }; } }
    if (!DR_EFFORTS.hasOwnProperty(body.output_config.effort)) { return { ok: false, code: 'deep_read_bad_request' }; }
  }
  var req = { model: DR_MODEL, max_tokens: body.max_tokens, system: body.system, messages: [] };
  for (i = 0; i < body.messages.length; i++) { req.messages.push({ role: body.messages[i].role, content: body.messages[i].content }); }
  if (body.thinking !== undefined) { req.thinking = { type: 'adaptive' }; }
  if (body.output_config !== undefined) { req.output_config = { effort: body.output_config.effort }; }
  return { ok: true, request: req };
}

// A held job's id: the uid, two underscores, a random part. Firestore ids may not
// hold '/', and the random part is [A-Za-z0-9]; a uid is [A-Za-z0-9] in Firebase.
function drJobId(uid, rand) { return uid + '__' + rand; }
// lost-send (v3.362): the app may name the random part itself (the request's key), so a send whose answer was lost can
// be sent again and find the same job. The same shape as the server's own.
function drValidKey(key) { return typeof key === 'string' && /^[A-Za-z0-9]{16,64}$/.test(key); }
// What a start with a key does when its job is already there: 'gone' (stale, or already picked up and confirmed),
// 'wake' (still queued: the background call is made again; its claim allows one paid call) or 'held' (running or finished).
function drAgain(doc, nowMs) {
  if (doc.status === 'confirmed' || drIsOver(doc, nowMs)) { return 'gone'; }
  return doc.status === 'queued' ? 'wake' : 'held';
}
function drValidJobId(jobId) {
  return (typeof jobId === 'string') && /^[A-Za-z0-9_-]{1,128}__[A-Za-z0-9]{16,64}$/.test(jobId);
}
// Only the uid the job was made for may pick it up.
// The part after uid + '__' must be the random part EXACTLY, so uid 'a' can never
// claim the job of uid 'a_' ('a___<random>' leaves '_<random>', which fails).
function drOwns(uid, jobId) {
  return drValidJobId(jobId) && typeof uid === 'string' && uid !== '' && jobId.indexOf(uid + '__') === 0 &&
         /^[A-Za-z0-9]{16,64}$/.test(jobId.substring(uid.length + 2));
}
function drIsStale(createdAt, nowMs) {
  return typeof createdAt !== 'number' || nowMs - createdAt >= DR_STALE_MS;
}
// Y4b: is this held job past its own limit? 15 minutes for one not finished, 24 hours for a reply (or a marker).
function drIsOver(doc, nowMs) {
  if (doc.status === 'queued' || doc.status === 'running') { return drIsStale(doc.createdAt, nowMs); }
  return typeof doc.createdAt !== 'number' || nowMs - doc.createdAt >= DR_HOLD_MS;
}

// THE PICKUP DECISION. doc = { status, createdAt, ... } or null. Returns
// { http, body, del } -- del: delete the held doc (stale only).
// Y1b: a done or error reply is handed over and LEFT in place (del: false); the app
// confirms it has it and the confirm deletes it (drConfirm). An unconfirmed reply
// can be picked up again, the same reply, until it is 24 hours old (Y4b).
// The caller has ALREADY established that uid owns jobId (drOwns).
function drPickup(doc, nowMs) {
  if (!doc) { return { http: 404, body: { error: 'no such job', code: 'deep_read_no_job' }, del: false }; }
  if (doc.status === 'confirmed') { return { http: 404, body: { error: 'no such job', code: 'deep_read_no_job' }, del: false }; }   // the empty marker (drConfirm)
  if (drIsOver(doc, nowMs)) { return { http: 410, body: { error: 'job expired', code: 'deep_read_expired' }, del: true }; }
  if (doc.status === 'queued' || doc.status === 'running') { return { http: 200, body: { status: doc.status }, del: false }; }
  if (doc.status === 'done') {
    return { http: 200, del: false, body: { status: 'done', reply: doc.reply || '', stop: doc.stop || '',
      usage: { input: doc.inTok || 0, output: doc.outTok || 0, cacheRead: doc.cacheRead || 0, cacheWrite: doc.cacheWrite || 0 },
      ms: doc.ms || 0 } };
  }
  if (doc.status === 'error') {
    return { http: 200, del: false, body: { status: 'error', code: doc.code || 'deep_read_failed',
      usage: { input: doc.inTok || 0, output: doc.outTok || 0, cacheRead: doc.cacheRead || 0, cacheWrite: doc.cacheWrite || 0 },
      ms: doc.ms || 0 } };
  }
  return { http: 200, del: true, body: { status: 'error', code: 'deep_read_failed' } };
}

// Y1b THE CONFIRM DECISION: the app says it has the reply. Same owner rule as a
// pickup (the caller has ALREADY checked drOwns) and, like a pickup, never counted.
// Only a finished job (done or error) is emptied by a confirm: a queued or running
// job is refused untouched, so a confirm can never cut a model call short.
// lost-send (v3.362): mark: true -- the doc is replaced by an empty marker { status: 'confirmed', createdAt }, with no
// reply and no numbers, so a copy of the start that lands late cannot make a second paid call. The sweep takes the
// marker at 24 hours.
function drConfirm(doc, nowMs) {
  if (!doc) { return { http: 404, body: { error: 'no such job', code: 'deep_read_no_job' }, del: false }; }
  if (drIsOver(doc, nowMs)) { return { http: 410, body: { error: 'job expired', code: 'deep_read_expired' }, del: true }; }
  if (doc.status === 'queued' || doc.status === 'running') {
    return { http: 409, body: { error: 'not finished', code: 'deep_read_not_finished' }, del: false };
  }
  if (doc.status === 'confirmed') { return { http: 200, body: { status: 'confirmed' }, del: false }; }
  return { http: 200, body: { status: 'confirmed' }, del: false, mark: true };
}

// Y4b THE DISCARD (ruled 25 Dec 2026): the reader stopped the read, took back the yes or is deleting the account, so the
// reply is not wanted, finished or not. The job becomes the empty marker at once, whatever it held; runJob's last write
// then finds it changed and keeps nothing. With no job there the marker is made all the same: a start still on its way
// then finds it and pays for nothing. Same owner rule as a pickup; never counted.
function drDiscard(doc, nowMs) {
  return { http: 200, body: { status: 'confirmed' }, del: false, mark: true, at: (doc && typeof doc.createdAt === 'number') ? doc.createdAt : nowMs };
}

// The ONLY fields a held job may carry (ruling 1: Yumi's reply, the API's usage
// numbers and a status -- plus the two clock values the two limits need).
// Never the request, the notes or the answers.
var DR_DOC_FIELDS = { status: 's', code: 's', reply: 's', stop: 's', inTok: 'i', outTok: 'i',
                      cacheRead: 'i', cacheWrite: 'i', ms: 'i', createdAt: 'i', startedAt: 'i' };
// Keep only those fields, typed; anything else is dropped.
function drDocFields(obj) {
  var out = {}, k;
  if (!obj || typeof obj !== 'object') { return out; }
  for (k in obj) {
    if (!obj.hasOwnProperty(k) || !DR_DOC_FIELDS.hasOwnProperty(k)) { continue; }
    if (DR_DOC_FIELDS[k] === 's' && typeof obj[k] === 'string') { out[k] = obj[k]; }
    if (DR_DOC_FIELDS[k] === 'i' && typeof obj[k] === 'number' && isFinite(obj[k])) { out[k] = Math.floor(obj[k]); }
  }
  return out;
}

// What the signature covers: the job id and the exact request the proxy checked.
function drSigInput(jobId, requestJson) { return 'praxis-deep-read-v1\n' + jobId + '\n' + requestJson; }

// ---- the streamed reply ----------------------------------------------------------
// state = drSseStart(); drSseFeed(state, chunk) for every chunk (any split);
// drSseResult(state) when the stream ends.
function drSseStart() {
  return { buf: '', text: '', stop: '', inTok: 0, outTok: 0, cacheRead: 0, cacheWrite: 0,
           started: false, ended: false, error: '' };
}
function drSseEvent(st, data) {
  var ev;
  try { ev = JSON.parse(data); } catch (e) { return; }
  if (!ev || typeof ev !== 'object') { return; }
  var u;
  if (ev.type === 'message_start' && ev.message) {
    st.started = true;
    u = ev.message.usage || {};
    if (typeof u.input_tokens === 'number') { st.inTok = u.input_tokens; }
    if (typeof u.cache_read_input_tokens === 'number') { st.cacheRead = u.cache_read_input_tokens; }
    if (typeof u.cache_creation_input_tokens === 'number') { st.cacheWrite = u.cache_creation_input_tokens; }
    if (typeof u.output_tokens === 'number') { st.outTok = u.output_tokens; }
  } else if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta' && typeof ev.delta.text === 'string') {
    st.text = st.text + ev.delta.text;
  } else if (ev.type === 'message_delta') {
    if (ev.delta && typeof ev.delta.stop_reason === 'string') { st.stop = ev.delta.stop_reason; }
    u = ev.usage || {};
    if (typeof u.output_tokens === 'number') { st.outTok = u.output_tokens; }
    if (typeof u.input_tokens === 'number') { st.inTok = u.input_tokens; }
  } else if (ev.type === 'message_stop') {
    st.ended = true;
  } else if (ev.type === 'error') {
    st.error = (ev.error && typeof ev.error.type === 'string') ? ev.error.type : 'error';
  }
}
function drSseFeed(st, chunk) {
  var lines, i, line;
  st.buf = st.buf + String(chunk || '').replace(/\r\n/g, '\n');
  lines = st.buf.split('\n');
  st.buf = lines.pop();
  for (i = 0; i < lines.length; i++) {
    line = lines[i];
    if (line.indexOf('data:') === 0) { drSseEvent(st, line.substring(5).replace(/^\s+/, '')); }
  }
}
// { status: 'done', reply, stop, usage } or { status: 'error', code, usage }.
// A stream that ended without message_stop is a named error, never an empty reply.
function drSseResult(st) {
  if (st.buf && st.buf.indexOf('data:') === 0) { drSseEvent(st, st.buf.substring(5).replace(/^\s+/, '')); st.buf = ''; }
  var usage = { inTok: st.inTok, outTok: st.outTok, cacheRead: st.cacheRead, cacheWrite: st.cacheWrite };
  if (st.error) { return { status: 'error', code: 'deep_read_upstream_' + st.error.replace(/[^a-z_]/g, ''), usage: usage }; }
  if (!st.started || !st.ended || st.stop === '') { return { status: 'error', code: 'deep_read_stream_broken', usage: usage }; }
  return { status: 'done', reply: st.text, stop: st.stop, usage: usage };
}

if (typeof module === 'object' && module && module.exports) {
  module.exports = {
    MODEL: DR_MODEL, MAX_OUTPUT: DR_MAX_OUTPUT, MAX_REQUEST_BYTES: DR_MAX_REQUEST_BYTES,
    STALE_MS: DR_STALE_MS, HOLD_MS: DR_HOLD_MS, COLLECTION: DR_COLLECTION,
    utf8Bytes: drUtf8Bytes, parseUids: drParseUids, listed: drListed, markOf: drMarkOf,
    checkRequest: drCheckRequest, jobId: drJobId, validJobId: drValidJobId, owns: drOwns,
    validKey: drValidKey, again: drAgain, isStale: drIsStale, pickup: drPickup, confirm: drConfirm, discard: drDiscard, docFields: drDocFields, sigInput: drSigInput,
    sseStart: drSseStart, sseFeed: drSseFeed, sseResult: drSseResult
  };
}
