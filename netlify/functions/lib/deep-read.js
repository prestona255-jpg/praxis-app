// deep-read.js -- Y1a: the deep read's long-step path (Node glue around
// ./deep-read-core.js, the pure decisions).
//
// WHY: a deep-read step on Opus 5.5 takes one to three minutes, and a synchronous
// function on this site is cut off at about 30 s (docs/checkpoints/l4.md: 504s at
// 30.09 / 30.22 / 30.58 s). So a step runs in a BACKGROUND function (up to 15 min)
// and its reply is held for pickup. Ruled by Preston, 4 Dec 2026 (Y1a ruling 1).
//
// THE FLOW
//   1. The client POSTs to claude-proxy with a top-level praxis_deep_read mark.
//      claude-proxy calls handle() BEFORE its own ceiling call; an unmarked
//      request returns null here and goes down today's path unchanged.
//   2. START: size (<= 240,000 B, else 413 before anything) -> the signed-in uid
//      (the same verifier the ceiling uses) -> PRAXIS_DEEP_READ_UIDS (unset 503,
//      not listed 403, neither counted) -> the request's shape (Opus 5.5 only,
//      max_tokens <= 32,000) -> ceiling.enforce (allowlist + the daily count:
//      the model call counts ONCE, here) -> the held doc
//      deepReadJobs/<uid>__<random> = { status: 'queued', createdAt } -> the
//      background function is invoked with { job, sig, request } -> 202 { job }.
//   3. The background function (runJob) checks the signature (an HMAC under the
//      service account's private key, so only this proxy can start a job), claims
//      the job queued -> running under an updateTime precondition (a retried or
//      duplicate invocation finds it taken and makes NO model call), streams the
//      reply from Anthropic, and writes ONLY the reply, the usage numbers and a
//      status. It never throws: every failure is a named status.
//   4. PICKUP: the same uid gate, NO ceiling call (pickups are never counted), the
//      job must belong to the caller (else 403, the doc untouched); done or error
//      is handed over and the doc LEFT in place (Y1b); queued / running says so.
//      CONFIRM (Y1b): the app says it has the reply; the same uid gate and owner
//      rule, never counted; a finished job is then emptied to a marker (lost-send:
//      { status: 'confirmed', createdAt }, nothing of the reply). An unconfirmed reply
//      can be picked up again (the same reply) until it is 24 hours old (Y4b, ruled 25 Dec 2026).
//      DISCARD (Y4b): the app no longer wants the reply (the read stopped, the yes taken back,
//      the account being deleted); the job is emptied to the marker at once, finished or not.
//   4b. SENT AGAIN (lost-send, v3.362): a start may carry a key, and the job's id is then
//      <uid>__<key>. The job is looked up BEFORE the count, so the same start sent twice
//      is one count and one model call. No key (an older page): a random id, as before.
//   5. A leftover is deleted once it is 24 hours old: by the sweep at every start, and
//      by the scheduled function deep-read-sweep (every 5 minutes). An unfinished job
//      is given up after 15 minutes (it holds no reply); its record goes the same way.
//
// The held doc is server-only: firestore.rules has no match for deepReadJobs, so
// every client read and write is denied; only the service account (REST) reaches it.

var crypto  = require('crypto');
var ceiling = require('./ceiling.js');
var core    = require('./deep-read-core.js');

var MARK = '"praxis_deep_read"';
var UPSTREAM_TIMEOUT_MS = 13 * 60 * 1000;   // inside the 15-minute background limit

function _json(status, obj) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(obj)
  };
}

// ---------------------------------------------------------------- the store
function _docsBase(projectId) {
  return 'https://firestore.googleapis.com/v1/projects/' + projectId + '/databases/(default)/documents';
}
function _docName(projectId, jobId) {
  return 'projects/' + projectId + '/databases/(default)/documents/' + core.COLLECTION + '/' + jobId;
}
function _toFields(obj) {
  var clean = core.docFields(obj), f = {}, k;
  for (k in clean) {
    if (!Object.prototype.hasOwnProperty.call(clean, k)) { continue; }
    if (typeof clean[k] === 'string') { f[k] = { stringValue: clean[k] }; }
    else { f[k] = { integerValue: String(clean[k]) }; }
  }
  return f;
}
function _fromFields(fields) {
  var out = {}, k, v;
  fields = fields || {};
  for (k in fields) {
    if (!Object.prototype.hasOwnProperty.call(fields, k)) { continue; }
    v = fields[k];
    if (v && typeof v.stringValue === 'string') { out[k] = v.stringValue; }
    else if (v && v.integerValue !== undefined) { out[k] = parseInt(v.integerValue, 10); }
  }
  return out;
}
// { doc, updateTime } or null when absent. Throws on any other answer.
async function _getJob(projectId, access, jobId) {
  var res = await fetch(_docsBase(projectId) + '/' + core.COLLECTION + '/' + encodeURIComponent(jobId), {
    headers: { 'Authorization': 'Bearer ' + access }
  });
  if (res.status === 404) { return null; }
  if (!res.ok) { throw new Error('job read ' + res.status); }
  var data = await res.json();
  return { doc: _fromFields(data && data.fields), updateTime: data && data.updateTime };
}
// One commit. Returns true on success (o.at: the last write's own updateTime), false on a failed precondition; throws otherwise.
async function _commit(projectId, access, writes, o) {
  var res = await fetch(_docsBase(projectId) + ':commit', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + access, 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: writes })
  });
  if (res.ok) {
    if (o) { try { var done = (await res.json()).writeResults; o.at = done[done.length - 1].updateTime || ''; } catch (e0) { o.at = ''; } }
    return true;
  }
  if (res.status === 409 || res.status === 400 || res.status === 404) {
    var t = '';
    try { t = await res.text(); } catch (e) { t = ''; }
    if (/FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND/.test(t) || res.status === 409 || res.status === 404) { return false; }
  }
  throw new Error('job write ' + res.status);
}
function _deleteWrite(projectId, jobId) { return { delete: _docName(projectId, jobId) }; }

// Delete every held job older than 24 hours (at most 100 a pass). Returns the
// number deleted. Throws on a store error (callers that only tidy catch it).
async function sweep(projectId, access, nowMs) {
  var res = await fetch(_docsBase(projectId) + ':runQuery', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + access, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: {
      from: [ { collectionId: core.COLLECTION } ],
      where: { fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'LESS_THAN',
                              value: { integerValue: String(nowMs - core.HOLD_MS) } } },
      limit: 100
    } })
  });
  if (!res.ok) { throw new Error('sweep query ' + res.status); }
  var rows = await res.json();
  var writes = [], i;
  rows = (rows && typeof rows.length === 'number') ? rows : [];
  for (i = 0; i < rows.length; i++) {
    if (rows[i] && rows[i].document && typeof rows[i].document.name === 'string') {
      writes.push({ delete: rows[i].document.name });
    }
  }
  if (writes.length) { await _commit(projectId, access, writes); }
  return writes.length;
}

function _sign(sa, jobId, requestJson) {
  return crypto.createHmac('sha256', sa.private_key).update(core.sigInput(jobId, requestJson)).digest('hex');
}
function _sameSig(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0) { return false; }
  var x = Buffer.from(a, 'utf8'), y = Buffer.from(b, 'utf8');
  if (x.length !== y.length) { return false; }   // timingSafeEqual throws on unequal byte lengths
  return crypto.timingSafeEqual(x, y);
}
function _random() { return crypto.randomBytes(16).toString('hex'); }

// The site's own address for the background call: Netlify's URL variable first, the
// request's Host header only when that is missing.
function _host(event) {
  if (process.env.URL) { return String(process.env.URL).replace(/\/+$/, ''); }
  var h = (event && event.headers) ? (event.headers.host || event.headers.Host || '') : '';
  return h ? ('https://' + h) : '';
}

// ---------------------------------------------------------------- the proxy's door
// null = not a deep read (today's path answers it). Otherwise the response.
async function handle(event, nowMs) {
  if (!event || event.isBase64Encoded || typeof event.body !== 'string' || event.body.indexOf(MARK) === -1) { return null; }
  var bytes = Buffer.byteLength(event.body, 'utf8');
  if (bytes > 1048576) { return null; }                     // today's path answers 413, as now
  var body;
  try { body = JSON.parse(event.body); } catch (e) { return null; }
  var mark = core.markOf(body);
  if (!mark) { return null; }
  if (mark.op === 'start' && bytes > core.MAX_REQUEST_BYTES) {
    return _json(413, { error: 'deep read too large', code: 'deep_read_too_large', limit: core.MAX_REQUEST_BYTES });
  }
  var sa = ceiling.loadServiceAccount();
  if (!sa) { return _json(503, { error: 'ceiling unconfigured', code: 'ceiling_unconfigured' }); }
  var claims = await ceiling.verifyClaims(ceiling.bearer(event), sa.project_id, nowMs);
  var uid = claims ? claims.sub : null;
  if (!uid) { return _json(401, { error: 'unauthenticated', code: 'unauthenticated' }); }
  var listed = core.listed(uid, process.env.PRAXIS_DEEP_READ_UIDS);
  if (listed === 'unconfigured') { return _json(503, { error: 'deep read unconfigured', code: 'deep_read_unconfigured' }); }
  if (listed !== 'listed') { return _json(403, { error: 'not a deep-read account', code: 'deep_read_not_listed' }); }
  if (mark.op === 'pickup') { return _held(sa, uid, mark.job, nowMs, core.pickup, 'pickup'); }
  if (mark.op === 'confirm') { return _held(sa, uid, mark.job, nowMs, core.confirm, 'confirm'); }
  if (mark.op === 'discard') { return _held(sa, uid, mark.job, nowMs, core.discard, 'discard'); }
  return _start(event, sa, uid, body, mark.key, nowMs);
}

// The background call. True when it was taken.
async function _wake(event, sa, jobId, request, requestJson) {
  try {
    var res = await fetch(_host(event) + '/.netlify/functions/deep-read-background', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job: jobId, sig: _sign(sa, jobId, requestJson), request: request })
    });
    return res.status === 202 || res.status === 200;
  } catch (e) { return false; }
}
function _notStarted() { return _json(502, { error: 'deep read did not start', code: 'deep_read_start_failed' }); }
// lost-send (v3.362): the same request sent again (its key names a job that is there): never counted, never a second
// paid call. A job still queued has its background call made again; the claim in runJob lets one of them through.
async function _again(event, sa, jobId, doc, request, requestJson, nowMs) {
  var what = core.again(doc, nowMs);
  if (what === 'gone') { return _json(410, { error: 'job expired', code: 'deep_read_expired' }); }
  if (what === 'wake' && !(await _wake(event, sa, jobId, request, requestJson))) { return _notStarted(); }
  return _json(202, { job: jobId });
}

async function _start(event, sa, uid, body, key, nowMs) {
  var chk = core.checkRequest(body);
  if (!chk.ok) { return _json(400, { error: 'deep read request refused', code: chk.code }); }
  var keyed = key !== undefined;
  if (keyed && !core.validKey(key)) { return _json(400, { error: 'deep read request refused', code: 'deep_read_bad_request' }); }
  var projectId = sa.project_id, access, got, jobId = core.jobId(uid, keyed ? key : _random());
  var requestJson = JSON.stringify(chk.request);
  if (keyed) {                                              // looked up BEFORE the count
    try {
      access = await ceiling.saAccessToken(sa, nowMs);
      got = await _getJob(projectId, access, jobId);
    } catch (e0) {
      console.error('deep-read: look', e0 && e0.message);
      return _json(503, { error: 'deep read unavailable', code: 'deep_read_unavailable' });
    }
    if (got) { return _again(event, sa, jobId, got.doc, chk.request, requestJson, nowMs); }
  }
  // The ONE count: the ceiling's allowlist, ghost-doc and daily limit, exactly as
  // every other call. Pickups never reach this line.
  var gate = await ceiling.enforce(event, nowMs);
  if (gate) { return gate; }
  try {
    access = await ceiling.saAccessToken(sa, nowMs);
    try { await sweep(projectId, access, nowMs); } catch (es) { console.error('deep-read: sweep', es && es.message); }
    var made = await _commit(projectId, access, [ {
      update: { name: _docName(projectId, jobId), fields: _toFields({ status: 'queued', createdAt: nowMs }) },
      currentDocument: { exists: false }
    } ]);
    if (!made) {
      got = keyed ? await _getJob(projectId, access, jobId) : null;   // two copies crossed: the other one made it
      if (got) { return _again(event, sa, jobId, got.doc, chk.request, requestJson, nowMs); }
      return _json(503, { error: 'deep read unavailable', code: 'deep_read_unavailable' });
    }
  } catch (e) {
    console.error('deep-read: start', e && e.message);
    return _json(503, { error: 'deep read unavailable', code: 'deep_read_unavailable' });
  }
  if (!(await _wake(event, sa, jobId, chk.request, requestJson))) {
    // with a key the job stays queued: the same request, sent again, starts it (the sweep takes one nobody comes back for)
    if (!keyed) { try { await _commit(projectId, access, [ _deleteWrite(projectId, jobId) ]); } catch (e3) {} }
    return _notStarted();
  }
  return _json(202, { job: jobId });
}

// A pickup, (Y1b) a confirm or (Y4b) a discard: the owner rule, then core.pickup / .confirm / .discard decides
// what is answered and whether the held doc is deleted or emptied. Never counted.
async function _held(sa, uid, jobId, nowMs, decide, what) {
  if (!core.owns(uid, jobId)) { return _json(403, { error: 'not your job', code: 'deep_read_not_yours' }); }
  var projectId = sa.project_id;
  try {
    var access = await ceiling.saAccessToken(sa, nowMs);
    var got = await _getJob(projectId, access, jobId);
    var d = decide(got ? got.doc : null, nowMs);
    if (d.del) { await _commit(projectId, access, [ _deleteWrite(projectId, jobId) ]); }
    if (d.mark) {                                           // no updateMask: every other field goes
      await _commit(projectId, access, [ {
        update: { name: _docName(projectId, jobId), fields: _toFields({ status: 'confirmed', createdAt: (typeof d.at === 'number') ? d.at : got.doc.createdAt }) },
        currentDocument: (typeof d.at === 'number') ? undefined : { exists: true }   // a discard also marks a job that is not there yet
      } ]);
    }
    return _json(d.http, d.body);
  } catch (e) {
    console.error('deep-read: ' + what, e && e.message);
    return _json(503, { error: 'deep read unavailable', code: 'deep_read_unavailable' });
  }
}

// ---------------------------------------------------------------- the background run
// Never throws. Returns a short word for the log and the proof: 'bad_payload',
// 'bad_sig', 'no_job', 'taken', 'stale', 'claim_lost', 'gone', 'done', 'error', 'unconfigured'.
async function runJob(event, nowMs) {
  var payload;
  try { payload = JSON.parse((event && event.body) || ''); } catch (e) { return 'bad_payload'; }
  if (!payload || typeof payload.job !== 'string' || typeof payload.sig !== 'string' || !payload.request) { return 'bad_payload'; }
  var sa = ceiling.loadServiceAccount();
  if (!sa) { return 'unconfigured'; }
  var chk = core.checkRequest(payload.request);
  if (!chk.ok || !core.validJobId(payload.job)) { return 'bad_payload'; }
  if (!_sameSig(payload.sig, _sign(sa, payload.job, JSON.stringify(payload.request)))) { return 'bad_sig'; }
  var projectId = sa.project_id, jobId = payload.job, access, got;
  try {
    access = await ceiling.saAccessToken(sa, nowMs);
    got = await _getJob(projectId, access, jobId);
  } catch (e1) { console.error('deep-read-background: read', e1 && e1.message); return 'error'; }
  if (!got) { return 'no_job'; }
  if (got.doc.status !== 'queued') { return 'taken'; }            // a retry, or a second invocation
  if (core.isStale(got.doc.createdAt, nowMs)) {
    try { await _commit(projectId, access, [ _deleteWrite(projectId, jobId) ]); } catch (e2) {}
    return 'stale';
  }
  var claimed = false, claim = { at: '' };
  try {
    claimed = await _commit(projectId, access, [ {
      update: { name: _docName(projectId, jobId), fields: _toFields({ status: 'running', startedAt: nowMs }) },
      updateMask: { fieldPaths: [ 'status', 'startedAt' ] },
      currentDocument: { updateTime: got.updateTime }
    } ], claim);
  } catch (e3) { claimed = false; }
  if (!claimed) { return 'claim_lost'; }

  var t0 = Date.now(), result;
  try { result = await _callUpstream(chk.request); }
  catch (e4) { result = { status: 'error', code: 'deep_read_internal', usage: {} }; }
  var u = result.usage || {};
  var rec = { status: result.status, inTok: u.inTok, outTok: u.outTok, cacheRead: u.cacheRead,
              cacheWrite: u.cacheWrite, ms: Date.now() - t0 };
  if (result.status === 'done') { rec.reply = result.reply; rec.stop = result.stop; }
  else { rec.code = result.code; }
  var fields = _toFields(rec), mask = [], k;
  for (k in fields) { if (Object.prototype.hasOwnProperty.call(fields, k)) { mask.push(k); } }
  try {
    // Only onto the job exactly as it was claimed (Y4b): one swept or discarded meanwhile is not brought back. If the claim's own
    // answer did not say when it was, the job is read again: still running, or nothing is written.
    if (!claim.at) {
      var still = await _getJob(projectId, access, jobId);
      if (!still || still.doc.status !== 'running' || !still.updateTime) { return 'gone'; }
      claim.at = still.updateTime;
    }
    await _commit(projectId, access, [ {
      update: { name: _docName(projectId, jobId), fields: fields },
      updateMask: { fieldPaths: mask },
      currentDocument: { updateTime: claim.at }
    } ]);
  } catch (e5) { console.error('deep-read-background: write', e5 && e5.message); }
  return result.status === 'done' ? 'done' : 'error';
}

// Stream the reply (a long reply would otherwise wait on a single response for
// minutes). Resolves { status, reply, stop, usage } or { status:'error', code, usage }.
async function _callUpstream(request) {
  var body = {}, k;
  for (k in request) { if (Object.prototype.hasOwnProperty.call(request, k)) { body[k] = request[k]; } }
  body.stream = true;
  var ctl = new AbortController();
  var timer = setTimeout(function () { ctl.abort(); }, UPSTREAM_TIMEOUT_MS);
  var st = core.sseStart();
  try {
    var res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(body),
      signal: ctl.signal
    });
    if (!res.ok || !res.body) {
      return { status: 'error', code: 'deep_read_upstream_http_' + res.status, usage: {} };
    }
    var reader = res.body.getReader(), dec = new TextDecoder('utf-8'), part;
    for (;;) {
      part = await reader.read();
      if (part.done) { break; }
      core.sseFeed(st, dec.decode(part.value, { stream: true }));
    }
    core.sseFeed(st, dec.decode());
    var out = core.sseResult(st);
    return { status: out.status, reply: out.reply, stop: out.stop, code: out.code, usage: out.usage };
  } catch (e) {
    var timedOut = ctl.signal.aborted;
    return { status: 'error', code: timedOut ? 'deep_read_upstream_timeout' : 'deep_read_stream_broken',
             usage: { inTok: st.inTok, outTok: st.outTok, cacheRead: st.cacheRead, cacheWrite: st.cacheWrite } };
  } finally {
    clearTimeout(timer);
  }
}

// The scheduled sweep's entry: never throws; returns the number deleted, or -1.
async function sweepNow(nowMs) {
  try {
    var sa = ceiling.loadServiceAccount();
    if (!sa) { return -1; }
    var access = await ceiling.saAccessToken(sa, nowMs);
    return await sweep(sa.project_id, access, nowMs);
  } catch (e) {
    console.error('deep-read-sweep', e && e.message);
    return -1;
  }
}

module.exports = { handle: handle, runJob: runJob, sweepNow: sweepNow };
