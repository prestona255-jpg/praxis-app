// =====================================================================
// integrations.js -- Praxis external integrations layer
//
// At 1.1: holds the Claude proxy URL constant only. Praxis routes
// Claude calls through a Netlify Function (HQ uses a Cloudflare
// Worker -- divergence is intentional). ISBN, Firebase, and other
// adapters land in later sub-stages.
// =====================================================================

'use strict';

var CLAUDE_PROXY_URL       = PRAXIS_API_BASE + '/.netlify/functions/claude-proxy';
var GOOGLE_BOOKS_PROXY_URL = PRAXIS_API_BASE + '/.netlify/functions/google-books-proxy';

// Soft shared gate for the three Netlify proxies -- ships in the public
// client bundle by design (NOT a secret; deters casual abuse). Proxies
// enforce it only when the Netlify env var PRAXIS_CLIENT_KEY is set.
var PRAXIS_CLIENT_KEY      = '25a123effd6138469e8ca7a1103528338b94fc6c6466c8c34f283da9779bcdd5';

var firebaseConfig = {
  apiKey:            "AIzaSyDegS-mT0hrBVuptm-I-ByrogeLmJis6rE",
  authDomain:        "praxis-b25d6.firebaseapp.com",
  projectId:         "praxis-b25d6",
  storageBucket:     "praxis-b25d6.firebasestorage.app",
  messagingSenderId: "1013316338014",
  appId:             "1:1013316338014:web:19e7e7673f94f6fcca8fcf"
};
firebase.initializeApp(firebaseConfig);

// =====================================================================
// F-DL1 -- load-resolved sync latches (OUTGOING clobber guard).
//
// Each collection whose sign-in load does a REPLACE-splat + full-doc
// .set() can, on a stale/empty-cache device, race a mutation-triggered
// write ahead of the load: the write builds its payload from the
// pre-load LOCAL subset and .set() overwrites the fuller remote doc,
// destroying remote-only records (F-DL1). These per-collection latches
// gate the OUTGOING write: false until that collection's load has
// SETTLED (found / absent; since FB-1a an ERROR no longer counts -- the latch
// stays shut and the load is retried, see the FB-1a block below). While a latch
// is false, saveXToFirestore does NOT write -- it re-marks the dirty
// flag (markXDirty) and returns, so the existing saveState retry re-runs
// once the latch opens and the payload is built from POST-merge state.
// Set true at the top of each load callback; the callback's tail (found
// already has a saveState; absent/error get one added) flushes any write
// deferred during the window. Books ALSO carries this outgoing latch
// (F-DL2) BESIDE its pendingBookSync guard -- orthogonal: the latch gates
// the OUTGOING .set, pendingBookSync guards the INCOMING 3-way merge, so
// the two never touch. profile/readerModel got the same OUTGOING latch in
// F-DL3/F-DL4 (shipped, 9914dd9/cfd168f). FX-1 now adds the INCOMING guard
// (pendingSync family, state.js) to arcs/subTheories/themes/artifacts — the R1
// residual this block's own history named; notebook's incoming guard is the
// named follow-up FX-1b (its creation sites span views.js/import-capture.js).
// =====================================================================
var arcsLoaded         = false;
var notebookLoaded     = false;
var subTheoriesLoaded  = false;
var themesLoaded       = false;
// L4 hotfix R4 (14 Nov 2026): true ONLY when this session's themes load SUCCEEDED
// (found or absent). Since FB-1a themesLoaded opens on those two only as well; the automatic
// look-save (state.js ensureLensLooks) waits on this instead, so a failed load
// can never let it .set() a partial local copy over the cloud doc.
var themesLoadOk       = false;
// L4.2 (lens-contract rule 4): the lens-offers latch opens ONLY on a found or
// absent load -- never on an error -- so a failed read can never let a .set() of
// a partial local copy overwrite the cloud doc (FB-1a: so does every other collection now).
var lensOffersLoaded   = false;
var lensOffersLoadFailed = false;   // L4c flip (F1): the last offers load ERRORED (views.js lxReadOffer)
var artifactsLoaded    = false;
var booksLoaded        = false;   // F-DL2: books' outgoing latch (beside pendingBookSync).
// F-DL3: profile + readerModel are single-doc writes fired DIRECTLY (no dirty flag), so
// besides the load-settled latch they need a WRITE-PENDING flag + a tail re-fire in the
// load callback -- the F-DL1 dirty-flag retry does not exist for them.
var profileLoaded            = false;
var readerModelLoaded        = false;
var profileWritePending      = false;
// L3.2 (j): null while the app may load; 'not-listed' | 'offline' | 'list-error' while
// the signed-in uid is held at the allowlist (views.renderRoute draws the gate screen).
var L3_LIST_GATE             = null;
// L3.2b (F-L3.2-c): re-asks the list for the held uid without a reload (the gate's
// Try again, and the 'online' event). Set per sign-in; null when signed out.
var L3_RECHECK               = null;
// L3.2b RT-R1: one number per sign-in (and per sign-out). A verdict from an earlier
// sign-in -- even of the SAME uid -- is stale and is dropped, so loaders never run twice.
var l3SignInSeq              = 0;
var readerModelWritePending  = false;

// =====================================================================
// FB-1a (audit BR-01, 22 Nov 2026) -- a FAILED load keeps the write latch shut.
//
// F-DL1/F-DL2 opened each latch once the sign-in load had SETTLED, and an
// errored read counted as settled. So a device whose copy was behind (or
// empty) could fail its read, open the latch, and .set() that copy over the
// fuller cloud doc. Now the six collection latches (books, arcs, subTheories,
// themes, artifacts, notebook) open on found or absent ONLY -- the rule the
// lens offers already keep (rule 4).
//
// A shut latch must not strand the reader's work, so three things go with it:
//  1. RETRY. fb1aLoad asks again -- when the device comes back online, when
//     the app comes back to the front, and on a slowing timer -- until the
//     read answers found or absent. Then the usual branch runs: merge, open
//     the latch, and its saveState flushes the deferred write.
//  2. WHAT CHANGED WHILE WAITING. As soon as the uid's state is in memory --
//     at start-up (app.js, straight after loadState) and again at the sign-in
//     event -- a print of each record is remembered (fb1aBegin -> fb1aBase).
//     Not at the first failure: a real offline read takes ten seconds or more
//     to give up, and an edit made in those seconds must count as changed.
//     When a read that FAILED at least once finally lands found, every record
//     created or changed since then is put back over the merge (fb1aReapply),
//     so that edit is not undone by the cloud copy; every untouched record
//     takes the cloud's version. Without this the shut latch would trade one
//     loss for another: before FB-1a such an edit reached the cloud inside the
//     whole-doc overwrite. A load whose FIRST answer is found or absent is
//     merged exactly as before FB-1a.
//     The print (fb1aPrint) is of what the READER authors, not of the whole
//     record: the app writes into records by itself -- the shelf classifier
//     stamps 'category', the cover backfill rewrites cover and bibliographic
//     fields, a lens gets its 'look' at render -- and a machine write must
//     not make this device's copy of an untouched record beat the cloud's.
//  3. A SEQUENCE CHECK. Every answer and every retry carries the sign-in
//     number (l3SignInSeq) it was started for; a stale one is dropped.
//
// In memory only: if the app closes before a retry succeeds, creates and
// deletes are still held by the pending sets (FX-1 / FX-1c, and from this
// build the notebook's too). An EDIT to a synced record is kept across a close
// from D1a on (audit BR-03): see the D1a block below.
// Profile and reader model keep their F-DL3 latches unchanged (BR-29, next build).
// =====================================================================
var fb1aBase    = {};     // kind -> { id: print } of the uid's records as they stood when their state was loaded
var fb1aBaseUid = null;   // whose records fb1aBase holds
var fb1aKept    = {};     // kind -> { id: record } changed since the failure; set just before a retried merge
var fb1aTries   = {};     // kind -> the ask() of a kind whose load has not succeeded yet
var fb1aBusy    = {};     // kind -> the sign-in number whose read is in flight (0 = none)
var fb1aStarted = {};     // kind -> the sign-in number its load was started for
var fb1aTimer   = null;
var fb1aStep    = 0;
var fb1aTold    = false;

function fb1aReset() {
  fb1aBase = {}; fb1aBaseUid = null; fb1aKept = {}; fb1aTries = {}; fb1aBusy = {}; fb1aStarted = {};
  if (fb1aTimer) { clearTimeout(fb1aTimer); fb1aTimer = null; }
  fb1aStep = 0;
  fb1aTold = false;
}

function fb1aMap(kind) {
  if (kind === 'arcs') { return state.arcs; }
  if (kind === 'subTheories') { return state.subTheories; }
  if (kind === 'themes') { return state.userThemes; }
  if (kind === 'artifacts') { return state.bookArtifacts; }
  if (kind === 'notebook') { return state.notebookEntries; }
  return null;
}

// This uid's records of one kind as { id: record }: the same ownership each
// buildUser<X>Doc uses (books by the uid's bookIds index, the rest by userId).
function fb1aOwned(kind, uid) {
  var out = {}, k, src, ids, i;
  if (kind === 'books') {
    ids = (state.userBooks && state.userBooks[uid] && state.userBooks[uid].bookIds) ? state.userBooks[uid].bookIds : [];
    for (i = 0; i < ids.length; i++) {
      if (state.books && state.books[ids[i]]) { out[ids[i]] = state.books[ids[i]]; }
    }
    return out;
  }
  src = fb1aMap(kind);
  if (!src) { return out; }
  for (k in src) {
    if (Object.prototype.hasOwnProperty.call(src, k) && src[k] && src[k].userId === uid) { out[k] = src[k]; }
  }
  return out;
}

// What the reader has authored in one record, as a string to compare.
// BOOKS: exactly the fields mergeBookFingerprint (views.js) names -- the list
// that work settled on after whole-record comparison was shown to trip on the
// classifier's 'category' stamp and on the cover backfill. It is repeated here,
// not called, so that this file does not come to depend on views.js, which loads
// after it; the two must stay field for field the same.
// LENSES: the whole record except 'look', which the app assigns by itself.
// The other kinds: the whole record.
function fb1aPrint(kind, rec) {
  var copy, k;
  try {
    if (kind === 'books') {
      return JSON.stringify([rec.title || '', rec.author || '', rec.isbn || '',
        ((typeof normalizeStatus === 'function') ? normalizeStatus(rec.status) : rec.status) || '',
        (typeof rec.finishedAt === 'number') ? rec.finishedAt : null,
        (typeof rec.rating === 'undefined') ? null : rec.rating,
        (typeof rec.dateRead === 'undefined') ? null : rec.dateRead,
        rec.categoryOverride || '', (typeof rec.traditionOverride === 'undefined') ? null : rec.traditionOverride,
        rec.movedMe === true, (rec.valueMarks instanceof Array) ? rec.valueMarks : []]);
    }
    if (kind === 'themes') {
      copy = {};
      for (k in rec) {
        if (Object.prototype.hasOwnProperty.call(rec, k) && k !== 'look') { copy[k] = rec[k]; }
      }
      return JSON.stringify(copy);
    }
    return JSON.stringify(rec);
  } catch (e) { return ''; }
}

function fb1aSnapshot(kind, uid) {
  var own = fb1aOwned(kind, uid), base = {}, k;
  for (k in own) {
    if (Object.prototype.hasOwnProperty.call(own, k)) { base[k] = fb1aPrint(kind, own[k]); }
  }
  return base;
}

// Called whenever a uid's state has just been loaded: at start-up for the cached
// user (app.js) and at the sign-in event. The FIRST call for a uid is the one
// that counts -- a kind that already holds a base for this uid keeps it, so an
// edit made between start-up and the sign-in event is not swallowed into it.
function fb1aBegin(uid) {
  var kinds = ['books', 'arcs', 'subTheories', 'themes', 'artifacts', 'notebook'], i;
  d1aStart(uid);   // D1a: an unconfirmed switch-ON is turned off first, so the base below sees it off
  if (fb1aBaseUid !== uid) { fb1aBase = {}; fb1aBaseUid = uid; }
  for (i = 0; i < kinds.length; i++) {
    if (!fb1aBase[kinds[i]]) { fb1aBase[kinds[i]] = fb1aSnapshot(kinds[i], uid); }
  }
}

// True while any of the six sign-in loads is in flight or still failing.
// deleteAccount asks this before it starts.
function fb1aUnfinished() {
  var k;
  for (k in fb1aTries) {
    if (Object.prototype.hasOwnProperty.call(fb1aTries, k)) { return true; }
  }
  for (k in fb1aBusy) {
    if (Object.prototype.hasOwnProperty.call(fb1aBusy, k) && fb1aBusy[k]) { return true; }
  }
  return false;
}

// The records created or changed since their state was loaded, or null when there are none.
function fb1aChanged(kind, uid) {
  var base = fb1aBase[kind], own = fb1aOwned(kind, uid), kept = {}, k, n = 0;
  if (!base) { return null; }
  for (k in own) {
    if (Object.prototype.hasOwnProperty.call(own, k) &&
        (!Object.prototype.hasOwnProperty.call(base, k) || base[k] !== fb1aPrint(kind, own[k]))) {
      kept[k] = own[k];
      n = n + 1;
    }
  }
  return n ? kept : null;
}

function fb1aMarkDirty(kind) {
  if (kind === 'books' && typeof markBooksDirty === 'function') { markBooksDirty(); }
  if (kind === 'arcs' && typeof markArcsDirty === 'function') { markArcsDirty(); }
  if (kind === 'subTheories' && typeof markSubTheoriesDirty === 'function') { markSubTheoriesDirty(); }
  if (kind === 'themes' && typeof markThemesDirty === 'function') { markThemesDirty(); }
  if (kind === 'artifacts' && typeof markArtifactsDirty === 'function') { markArtifactsDirty(); }
  if (kind === 'notebook' && typeof markNotebookDirty === 'function') { markNotebookDirty(); }
}

// Called inside each found branch, straight after its merge and before its
// saveState. A no-op unless this is a RETRIED load with something to put back.
// Books: only a book still on the shelf after the merge takes its local record
// (its adds and deletes are already held by pendingBookSync / pendingBookDeletes,
// and the bookIds index is the merge's to build). The other kinds: the record
// goes back even when the merge dropped it -- it was written on this device
// while the read was failing, and the reader's words are never the ones dropped.
function fb1aReapply(kind, uid) {
  var kept = fb1aKept[kind], k, n = 0, map, ids, i, has;
  fb1aKept[kind] = null;
  if (!kept) { return 0; }
  if (kind === 'books') {
    ids = (state.userBooks && state.userBooks[uid] && state.userBooks[uid].bookIds) ? state.userBooks[uid].bookIds : [];
    has = {};
    for (i = 0; i < ids.length; i++) { has[ids[i]] = true; }
    for (k in kept) {
      if (Object.prototype.hasOwnProperty.call(kept, k) && has[k] && state.books[k] !== kept[k]) {
        state.books[k] = kept[k];
        n = n + 1;
      }
    }
  } else {
    map = fb1aMap(kind);
    if (!map) { return 0; }
    for (k in kept) {
      if (Object.prototype.hasOwnProperty.call(kept, k) && map[k] !== kept[k]) {
        map[k] = kept[k];
        n = n + 1;
      }
    }
  }
  if (n) { fb1aMarkDirty(kind); }
  return n;
}

function fb1aRetryAll() {
  var k, any = false;
  for (k in fb1aTries) {
    if (Object.prototype.hasOwnProperty.call(fb1aTries, k) && typeof fb1aTries[k] === 'function') {
      any = true;
      fb1aTries[k]();
    }
  }
  return any;
}

// One pending timer at most: 5 s, 15 s, 45 s, then every 2 minutes while a load is still failing.
function fb1aSchedule() {
  var waits = [5000, 15000, 45000], wait;
  if (fb1aTimer) { return; }
  wait = (fb1aStep < waits.length) ? waits[fb1aStep] : 120000;
  fb1aStep = fb1aStep + 1;
  fb1aTimer = setTimeout(function () {
    fb1aTimer = null;
    fb1aRetryAll();
  }, wait);
}

// Said once per sign-in, the first time any of the six reads fails. The first
// failure can arrive before views.js has defined showToast (the scripts load in
// order and this file comes first), so the notice waits for it rather than
// being spent unseen -- and is dropped if every load has succeeded meanwhile.
function fb1aTell() {
  var k, failing = false;
  if (fb1aTold) { return; }
  for (k in fb1aTries) {
    if (Object.prototype.hasOwnProperty.call(fb1aTries, k)) { failing = true; break; }
  }
  if (!failing) { return; }
  if (typeof showToast !== 'function' || typeof document === 'undefined' || !document.body) {
    setTimeout(fb1aTell, 400);
    return;
  }
  fb1aTold = true;
  showToast(FB1A_NOTICE);
}
var FB1A_NOTICE = 'Can’t reach your library right now. New notes and books are kept on this device.';

// One sign-in load of one collection. Replaces the bare load<X>FromFirestore(u.uid, cb)
// call: same loader, same callback, plus the retry and the bookkeeping above.
// The callback runs for the FIRST failure (its error branch still logs) and for
// the answer that finally succeeds; it opens its own latch only on that one.
function fb1aLoad(kind, uid, seq, loader, cb) {
  if (fb1aStarted[kind] === seq) { return; }   // the arcs callback runs again on a retry; its nested load starts once
  fb1aStarted[kind] = seq;
  // A retry still registered for this kind means an EARLIER sign-in number's load of it was failing (the same uid
  // signed in again without a sign-out): this load inherits that, so what changed meanwhile is still put back.
  var settled = false, failed = !!fb1aTries[kind];
  var ask = function () {
    if (settled || seq !== l3SignInSeq || fb1aBusy[kind] === seq) { return; }
    fb1aBusy[kind] = seq;
    loader(uid, function (result) {
      if (fb1aBusy[kind] === seq) { fb1aBusy[kind] = 0; }
      if (settled || seq !== l3SignInSeq) { return; }   // signed out, or another sign-in, since this was asked
      if (!result) { result = { status: 'error', error: new Error('fb1aLoad: no result') }; }
      if (result.status === 'error') {
        fb1aTries[kind] = ask;
        fb1aSchedule();
        if (failed) { return; }   // a repeat failure: the callback's error branch has run once already; just wait for the next ask
        failed = true;
        if (!fb1aBase[kind]) { fb1aBase[kind] = fb1aSnapshot(kind, uid); }   // fb1aBegin took it at sign-in; this is only a floor
        fb1aTell();
      } else {
        settled = true;
        delete fb1aTries[kind];
        fb1aKept[kind] = (failed && result.status === 'found') ? fb1aChanged(kind, uid) : null;   // a first-answer success merges as before FB-1a
        delete fb1aBase[kind];
      }
      cb(result);
      fb1aKept[kind] = null;
    });
  };
  ask();
}

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('online', function () {
    fb1aStep = 0;
    fb1aRetryAll();
  });
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { fb1aRetryAll(); }
  });
}

// =====================================================================
// D1a (audit BR-03; fb-1a.md L1, L4, L6, L10; 24 Nov 2026) -- an edit the cloud
// never confirmed survives the app being closed.
//
// FB-1a knew what the reader changed only in memory, so a change whose write had
// not landed when the app closed was replaced by the cloud's copy at the next load.
// D1a keeps, per kind and uid, the CLOUD's side of each record as this device last
// knew it: localStorage praxis_synced_<kind>_<uid> = { id: entry }, an entry being
// a hash of the record's print (d1aPrint). It is written from the cloud's copy at
// every found load, and from the prints taken when a save was SENT once the cloud
// acknowledges that save (never at send: the payload holds live records, and a send
// is not a landing). A record whose print differs from its entry is the reader's
// unconfirmed change. At each found load such a record is settled by the rulings of
// 24 Nov 2026: a book goes to this device (FB-1a C2; a book deleted elsewhere stays
// deleted, C3); a note, artifact, lens, arc or sub-theory goes to the newer
// updatedAt, a tie to this device; one deleted on another device is kept (C3) --
// unless it is an artifact whose book, or a sub-theory whose arc, is gone too:
// then it stays deleted (Preston, 24 Nov; d1aParentGone). The
// artifact switch "Yumi may read this" is settled on its own: the side that changed
// it wins, and an ON the cloud never confirmed is turned off when the app starts
// (d1aStart: "off wins"). What is waiting (a change, a pending create, a delete the
// cloud still lists) is sent at that load. An id with no entry is unknown, never
// "changed": a device's first load under this build behaves as before it.
// The meter: each of the six documents is measured as it is sent; past 700 KB, and
// on a save the service refuses for size, the reader is told, each once a day.
// =====================================================================
var D1A_V         = 'v1:';      // the print's version; an entry without it is unknown
var D1A_ROOM      = 716800;     // 700 KB of the service's 1 MiB per document
var D1A_ROOM_LINE = 'Praxis is running low on room for your library. Please tell Preston.';
var D1A_FULL_LINE = 'Praxis can’t save more of your library to the cloud. Your work is kept on this device. Please tell Preston.';
var D1A_KINDS     = ['books', 'arcs', 'subTheories', 'themes', 'artifacts', 'notebook'];
var D1A_FIELD     = { books: 'books', arcs: 'arcs', subTheories: 'subTheories', themes: 'userThemes', artifacts: 'bookArtifacts', notebook: 'notebookEntries' };
var d1aStartedFor = null;       // the uid d1aStart has run for in this page
var d1aCache      = {};         // kind -> { id: { raw, e, n } }: a record's JSON, entry and size, reused while unchanged
var d1aDocBytes   = {};         // kind -> the size of the last document sent
var d1aRevived    = { artifacts: {}, subTheories: {} };   // kind -> { id: true } brought back (C3) in this page, until its parent's load has answered

function d1aOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

// JSON with every object's keys sorted, so the same record prints the same
// whichever device or service wrote it.
function d1aCanon(v) {
  var out = [], keys = [], k, i;
  if (v === null || v === undefined || typeof v === 'function') { return 'null'; }
  if (typeof v !== 'object') { return JSON.stringify(v); }
  if (v instanceof Array) {
    for (i = 0; i < v.length; i++) { out.push(d1aCanon(v[i])); }
    return '[' + out.join(',') + ']';
  }
  for (k in v) {
    if (d1aOwn(v, k) && v[k] !== undefined && typeof v[k] !== 'function') { keys.push(k); }
  }
  keys.sort();
  for (i = 0; i < keys.length; i++) { out.push(JSON.stringify(keys[i]) + ':' + d1aCanon(v[keys[i]])); }
  return '{' + out.join(',') + '}';
}

// What a record holds, as the reader authored it: a copy normalized the way the
// app normalizes it on load or render (the ensure functions, the notebook merge's
// defaults), so a default the app fills in is never read as a change. Books: the
// eleven fields fb1aPrint names. Lenses: without 'look'.
function d1aPrint(kind, rec) {
  var c = {}, k;
  if (!rec || typeof rec !== 'object') { return 'null'; }
  try {
    if (kind === 'books') { return d1aCanon(JSON.parse(fb1aPrint('books', rec))); }
    for (k in rec) { if (d1aOwn(rec, k)) { c[k] = rec[k]; } }
    if (kind === 'themes' && typeof ensureThemeFields === 'function') { ensureThemeFields(c); }
    if (kind === 'artifacts' && typeof ensureArtifactFields === 'function') { ensureArtifactFields(c); }
    if (kind === 'arcs' && typeof ensureArcFields === 'function') { ensureArcFields(c); }
    if (kind === 'subTheories' && typeof ensureSubTheoryFields === 'function') { ensureSubTheoryFields(c); }
    if (kind === 'notebook') {
      if (typeof ensureNotebookEntryFields === 'function') { ensureNotebookEntryFields(c); }
      if (typeof c.filed !== 'boolean') { c.filed = (c.register === 'journal') ? true : !!(c.bookIds && c.bookIds.length > 0); }
      if (!(c.images instanceof Array)) { c.images = []; }
      if (c.register === 'journal') { c.isPrivate = true; }
    }
    if (kind === 'themes') { delete c.look; }
    return d1aCanon(c);
  } catch (e) { return 'null'; }
}

// Two 32-bit hashes (djb2, FNV-1a) and the length: a collision would have to beat all three.
function d1aHash(s) {
  var h1 = 5381, h2 = 2166136261, i, c;
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + c) | 0;
    h2 = (h2 ^ c) >>> 0;
    h2 = (((h2 << 24) >>> 0) + h2 * 403) >>> 0;
  }
  return (h1 >>> 0).toString(36) + '.' + h2.toString(36) + '.' + s.length.toString(36);
}

// A record's entry. An artifact's ends :1 or :0, its switch, so the switch can be settled on its own.
function d1aEntry(kind, rec) {
  var e = D1A_V + d1aHash(d1aPrint(kind, rec));
  if (kind === 'artifacts') { e = e + ((rec && rec.yumiMayRead === true) ? ':1' : ':0'); }
  return e;
}
function d1aKnown(e) { return typeof e === 'string' && e.indexOf(D1A_V) === 0; }
function d1aFlag(e) {
  if (!d1aKnown(e)) { return null; }
  if (e.slice(-2) === ':1') { return true; }
  if (e.slice(-2) === ':0') { return false; }
  return null;
}
function d1aTime(r) {
  if (r && typeof r.updatedAt === 'number') { return r.updatedAt; }
  if (r && typeof r.createdAt === 'number') { return r.createdAt; }
  return 0;
}

function d1aSyncedKey(kind, uid) { return 'praxis_synced_' + kind + '_' + (uid || 'anon'); }
function d1aSynced(kind, uid) {
  var m = (typeof ls === 'function') ? ls(d1aSyncedKey(kind, uid), null) : null;
  return (m && typeof m === 'object' && !(m instanceof Array)) ? m : null;
}
function d1aDocMap(kind, doc) {
  var f = D1A_FIELD[kind];
  return (doc && f && doc[f] && typeof doc[f] === 'object') ? doc[f] : {};
}
function d1aUtf8(s) {
  var n = 0, i, c;
  for (i = 0; i < s.length; i++) {
    c = s.charCodeAt(i);
    if (c < 0x80) { n = n + 1; } else if (c < 0x800) { n = n + 2; }
    else if (c >= 0xD800 && c <= 0xDBFF) { n = n + 4; i = i + 1; } else { n = n + 3; }
  }
  return n;
}

// Today, on this device's clock, as YYYY-MM-DD.
function d1aToday() {
  var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
}
// One of the meter's two lines, at most once a day on this device.
function d1aSay(which, line) {
  var key = 'praxis_d1a_said_' + which, today = d1aToday();
  if (typeof showToast !== 'function' || typeof ls !== 'function') { return; }
  if (ls(key, '') === today) { return; }
  sv(key, today);
  showToast(line);
}

// Called by saveState as it SENDS one of the six documents: measures it (and says
// the first line past 700 KB) and returns the entries of what was sent, for
// d1aConfirmed once the cloud acknowledges this save.
function d1aSend(kind, uid, payload) {
  var map = d1aDocMap(kind, payload), field = D1A_FIELD[kind], old = d1aCache[kind] || {}, next = {}, entries = {}, bytes = 2, k, raw, c;
  for (k in map) {
    if (!d1aOwn(map, k) || !map[k]) { continue; }
    raw = JSON.stringify(map[k]);
    c = old[k];
    if (!c || c.raw !== raw) { c = { raw: raw, e: d1aEntry(kind, map[k]), n: d1aUtf8(raw) }; }
    next[k] = c;
    entries[k] = c.e;
    bytes = bytes + c.n + d1aUtf8(k) + 4;
  }
  d1aCache[kind] = next;
  for (k in payload) {
    if (d1aOwn(payload, k) && k !== field && k !== 'updatedAt') {
      raw = JSON.stringify(payload[k]);
      bytes = bytes + d1aUtf8(k) + 4 + d1aUtf8(typeof raw === 'string' ? raw : '');
    }
  }
  d1aDocBytes[kind] = bytes;
  if (bytes > D1A_ROOM) { d1aSay('room', D1A_ROOM_LINE); }
  return entries;
}
// The cloud acknowledged a save: the document is now exactly what was sent.
function d1aConfirmed(kind, uid, entries) {
  if (uid && entries && typeof sv === 'function') { sv(d1aSyncedKey(kind, uid), entries); }
}
// A save failed: if the service refused it for size, say the second line.
function d1aRefused(err) {
  var msg = (err && typeof err.message === 'string') ? err.message : '';
  if (/exceeds the maximum allowed size/i.test(msg) || (err && err.code === 'invalid-argument' && /size/i.test(msg))) {
    d1aSay('full', D1A_FULL_LINE);
  }
}

// At a found load, BEFORE the cloud's copy is laid in: this device's unconfirmed
// changes of one kind, { id: record } (with FB-1a's in-memory set, if any).
function d1aBefore(kind, uid) {
  var synced = d1aSynced(kind, uid), own = fb1aOwned(kind, uid), kept = fb1aKept[kind], mine = {}, k;
  if (synced) {
    for (k in own) {
      if (d1aOwn(own, k) && own[k] && d1aKnown(synced[k]) && synced[k] !== d1aEntry(kind, own[k])) { mine[k] = own[k]; }
    }
  }
  if (kept) {
    for (k in kept) { if (d1aOwn(kept, k) && kept[k]) { mine[k] = kept[k]; } }
  }
  return mine;
}

// At a found load, AFTER the cloud's copy is laid in (and after fb1aReapply):
// settles each change d1aBefore found, then marks the kind dirty when anything
// is waiting -- a change kept, a pending create, a delete the cloud still lists --
// so the load's own saveState sends it.
function d1aAfter(kind, uid, data, mine) {
  var remote = d1aDocMap(kind, data), map = (kind === 'books') ? state.books : fb1aMap(kind);
  var synced = d1aSynced(kind, uid), send = false, onShelf = {}, ids, i, k, loc, rem, win, lf, want, pend, dels;
  if (!map) { return; }
  ids = (kind === 'books' && state.userBooks && state.userBooks[uid] && state.userBooks[uid].bookIds) ? state.userBooks[uid].bookIds : [];
  for (i = 0; i < ids.length; i++) { onShelf[ids[i]] = true; }
  for (k in mine) {
    if (!d1aOwn(mine, k) || !mine[k]) { continue; }
    loc = mine[k];
    rem = d1aOwn(remote, k) ? remote[k] : null;
    if (kind === 'books') {
      if (!onShelf[k]) { continue; }                                            // deleted, here or elsewhere: stays deleted (C3)
      if (rem && d1aEntry(kind, rem) === d1aEntry(kind, loc)) { continue; }    // the cloud already holds it
      map[k] = loc;                                                             // the unconfirmed device wins (C2)
      send = true;
      continue;
    }
    if (typeof isPendingDelete === 'function' && isPendingDelete(kind, uid, k)) { continue; }
    if (!rem) {                                                                 // deleted on another device
      if (d1aParentGone(kind, uid, loc)) {                                      // its book or arc is gone too: it stays deleted (Preston, 24 Nov)
        if (map[k]) { delete map[k]; }
        if (typeof clearPendingSync === 'function') { clearPendingSync(kind, uid, [k]); }
        continue;
      }
      map[k] = loc;                                                             // else the reader's words are kept (C3)
      if (typeof markPendingSync === 'function') { markPendingSync(kind, uid, k); }
      if (d1aRevived[kind]) { d1aRevived[kind][k] = true; }
      send = true;
      continue;
    }
    win = (d1aTime(rem) > d1aTime(loc)) ? rem : loc;                            // the newer edit; a tie to this device
    if (kind === 'artifacts') {                                                 // the switch: the side that changed it wins
      lf = (loc.yumiMayRead === true);
      want = (d1aFlag(synced ? synced[k] : null) === null || lf !== d1aFlag(synced[k])) ? lf : (rem.yumiMayRead === true);
      if ((win.yumiMayRead === true) !== want) {
        win = d1aCopy(win);
        win.yumiMayRead = want;
        win.yumiMayReadAt = (want === lf) ? loc.yumiMayReadAt : rem.yumiMayReadAt;
      }
    }
    map[k] = win;
    if (d1aEntry(kind, win) !== d1aEntry(kind, rem)) { send = true; }   // a change the cloud already holds is not sent again
  }
  if (!send) {
    pend = (kind === 'books') ? getPendingBookSync(uid) : getPendingSync(kind, uid);
    for (i = 0; i < pend.length && !send; i++) {
      if (map[pend[i]] && !d1aOwn(remote, pend[i])) { send = true; }
    }
    dels = (kind === 'books') ? getPendingBookDeletes(uid) : getPendingDeletes(kind, uid);
    for (i = 0; i < dels.length && !send; i++) {
      if (d1aOwn(remote, dels[i])) { send = true; }
    }
  }
  if (send) { fb1aMarkDirty(kind); }
  if (kind === 'books') { d1aDropOrphans('artifacts', uid); }
  if (kind === 'arcs') { d1aDropOrphans('subTheories', uid); }
}
function d1aCopy(r) { var c = {}, k; for (k in r) { if (d1aOwn(r, k)) { c[k] = r[k]; } } return c; }

// Preston's ruling of 24 Nov 2026 (FB-1a's book rule, for what belongs to a book or
// an arc): an artifact whose book is gone from the shelf, or a sub-theory whose arc
// is gone, is not brought back after another device deleted it -- whatever changed
// here, whatever its switch says. Only a record that names a parent: a sub-theory
// already unrooted (arcId null) keeps C3. A note is not covered (it can live
// without a book).
function d1aParentGone(kind, uid, rec) {
  var ids, i;
  if (!rec) { return false; }
  if (kind === 'artifacts') {
    if (typeof rec.bookId !== 'string' || rec.bookId === '') { return false; }
    ids = (state.userBooks && state.userBooks[uid] && state.userBooks[uid].bookIds) ? state.userBooks[uid].bookIds : [];
    for (i = 0; i < ids.length; i++) { if (ids[i] === rec.bookId) { return false; } }
    return true;
  }
  if (kind === 'subTheories') {
    if (typeof rec.arcId !== 'string' || rec.arcId === '') { return false; }
    return !(state.arcs && state.arcs[rec.arcId] && state.arcs[rec.arcId].userId === uid);
  }
  return false;
}
// A child brought back (C3) before its parent's load had answered: when the books
// (or arcs) load then finds the parent gone, the child goes too -- recorded as a
// delete, since it may already have been sent back.
function d1aDropOrphans(kind, uid) {
  var held = d1aRevived[kind], map = fb1aMap(kind), k, n = 0;
  if (!held || !map) { return; }
  for (k in held) {
    if (!d1aOwn(held, k)) { continue; }
    if (map[k] && d1aParentGone(kind, uid, map[k])) {
      delete map[k];
      if (typeof noteRecordDeleted === 'function') { noteRecordDeleted(kind, uid, k); }
      n = n + 1;
    }
    delete held[k];
  }
  if (n) { fb1aMarkDirty(kind); }
}

// An account switch, a sign-out or an account wipe (resetSyncLatches): nothing of
// the reader who is leaving stays in D1a's memory.
function d1aReset() {
  d1aStartedFor = null;
  d1aCache = {};
  d1aDocBytes = {};
  d1aRevived = { artifacts: {}, subTheories: {} };
}

// At a found load, last, just before its saveState: what the cloud holds now.
function d1aCloudHas(kind, uid, data) {
  var remote = d1aDocMap(kind, data), out = {}, k;
  for (k in remote) { if (d1aOwn(remote, k) && remote[k]) { out[k] = d1aEntry(kind, remote[k]); } }
  if (typeof sv === 'function') { sv(d1aSyncedKey(kind, uid), out); }
}

// Once per uid per page, before FB-1a's base is taken (fb1aBegin): an artifact
// whose switch is ON while the cloud never confirmed it ON -- a create the cloud
// has not acknowledged, or an entry that says off -- is turned off ("off wins").
// Saved on this device only: nothing is sent, so where the cloud DID get the ON
// (its answer lost) the next load takes the cloud's ON back.
function d1aStart(uid) {
  var synced, own, pend = {}, p, k, i, e, n = 0;
  if (!uid || d1aStartedFor === uid) { return; }
  d1aStartedFor = uid;
  synced = d1aSynced('artifacts', uid);
  p = (typeof getPendingSync === 'function') ? getPendingSync('artifacts', uid) : [];
  for (i = 0; i < p.length; i++) { pend[p[i]] = true; }
  own = fb1aOwned('artifacts', uid);
  for (k in own) {
    if (!d1aOwn(own, k) || !own[k] || own[k].yumiMayRead !== true) { continue; }
    e = synced ? synced[k] : null;
    if (pend[k] || d1aFlag(e) === false) { own[k].yumiMayRead = false; n = n + 1; }
  }
  if (n && typeof sv === 'function' && typeof stateKey === 'function') { sv(stateKey(), state); }
}

// What is waiting to sync on this device, per kind: the records changed since the
// cloud last confirmed them, the creates and the deletes it has not confirmed.
// Recorded for the Your data room; nothing draws it yet.
function d1aWaiting(uid) {
  var out = {}, i, kind, synced, own, k, changed;
  for (i = 0; i < D1A_KINDS.length; i++) {
    kind = D1A_KINDS[i];
    synced = d1aSynced(kind, uid);
    own = fb1aOwned(kind, uid);
    changed = [];
    if (synced) {
      for (k in own) {
        if (d1aOwn(own, k) && own[k] && d1aKnown(synced[k]) && synced[k] !== d1aEntry(kind, own[k])) { changed.push(k); }
      }
    }
    out[kind] = {
      changed: changed,
      created: ((kind === 'books') ? getPendingBookSync(uid) : getPendingSync(kind, uid)).slice(0),
      deleted: ((kind === 'books') ? getPendingBookDeletes(uid) : getPendingDeletes(kind, uid)).slice(0)
    };
  }
  return out;
}

// F-DL4: reset ALL ten cloud-sync latches on a same-tab account switch. On an
// A->B switch clearUserState() (state.js) wipes state.* but these module-global
// latches survive, so B would inherit A's "already loaded / write-pending" state
// and B's first outgoing .set() could clobber B's not-yet-loaded remote data (or
// re-fire A's deferred single-doc write). clearUserState (loaded BEFORE this file)
// calls this via a typeof guard -- a runtime-only cross-file reference, so the vars
// stay in this file's scope. NOTE: this closes the common switch case; a stale
// in-flight A-read callback re-setting a latch after the reset is a narrower
// PRE-EXISTING race (the load callbacks carry no uid-guard) -- tracked as F-DL5,
// not introduced here.
function resetSyncLatches() {
  arcsLoaded              = false;
  notebookLoaded          = false;
  subTheoriesLoaded       = false;
  themesLoaded            = false;
  themesLoadOk            = false;   // L4 hotfix R4
  lensOffersLoaded        = false;   // L4.2
  lensOffersLoadFailed    = false;   // L4c flip (F1)
  artifactsLoaded         = false;
  booksLoaded             = false;
  profileLoaded           = false;
  readerModelLoaded       = false;
  profileWritePending     = false;
  readerModelWritePending = false;
  fb1aReset();   // FB-1a: the retry state belongs to the session that is ending
  d1aReset();    // D1a: and so does what D1a holds in memory (Preston, 24 Nov)
}

// Auth state is persisted to localStorage via sv()/ls() so
// getCurrentUser() works synchronously across reloads. The Firebase
// auth observer below keeps the cache in sync with the source of
// truth: any sign-in (popup, redirect, restored session, multi-tab)
// or sign-out is reflected into 'praxis_user' without the explicit
// signInWithGoogle / signOut helpers having to do it themselves.
firebase.auth().onAuthStateChanged(function (u) {
  if (u) {
    var userObj = {
      uid:         u.uid,
      displayName: u.displayName,
      email:       u.email,
      photoURL:    u.photoURL
    };
    // 14.2 account switch in a shared browser: read the prior cached
    // user BEFORE overwriting praxis_user. If a different uid was
    // signed in, wipe all in-memory maps so A's data cannot leak into
    // B's session before the Firestore loads fire.
    var prevUser = getCurrentUser();
    if (prevUser && prevUser.uid && prevUser.uid !== u.uid) {
      clearUserState();
    }
    sv('praxis_user', userObj);
    ensureUser(u.uid);
    // 14.2.2: praxis_user is now the new uid, so loadState hydrates
    // THIS user's per-uid localStorage bucket (via stateKey()) before
    // the Firestore book load fires. Firestore is the source of truth
    // and REPLACE-wins over any stale localStorage book cache below.
    loadState();
    fb1aBegin(u.uid);   // FB-1a: remember this uid's records before any read is waited for (a kind that still holds its start-up base keeps it)
    console.log('onAuthStateChanged: signed in', userObj);

    // 6.2b.1: clear any stale onboarding transcript left in the body-level
    // panel from a prior session's flow (the route repaint below never
    // touches the panel). No-op while onboarding is mid-flow (guarded
    // inside refreshPanelForAuth); a passing gate re-renders Beat A over
    // the idle state via the load callbacks below.
    if (window.YumiUI && typeof window.YumiUI.refreshPanelForAuth === 'function') {
      window.YumiUI.refreshPanelForAuth();
    }

    // L3.2 (j) THE INVITE ALLOWLIST -- asked BEFORE any Firestore read or write for
    // this uid. Every loader below runs inside this callback, so a uid that is not on
    // the list loads nothing, and (with the load latches never opening) writes nothing.
    // Branches: ok -> load; 'not-listed' (a definite answer) -> ruling 63's screen;
    // 'offline' / 'list-error' (could not ask -- the device is offline, or the read
    // failed -- and this device never saw this uid pass) -> the quiet card with Try
    // again. A uid that passed before on this device is let in from the stamp.
    L3_LIST_GATE = null;
    // L3.2b (F-L3.2-c): the verdict handler is ONE function with two callers -- the
    // first ask below and L3_RECHECK (the gate's Try again / coming back online), so a
    // re-ask that comes back ok runs the very same loaders, without a reload.
    var l3Rechecking = false;
    l3SignInSeq = l3SignInSeq + 1;
    var l3MySeq = l3SignInSeq;
    var l3Verdict = function (verdict) {
    // L3.2 RT-4 (late verdict): the read can take seconds offline. If this uid signed
    // out, or another signed in, meanwhile, the answer is stale -- drop it (never set a
    // gate on a signed-out page, never reopen an old uid's load latches). L3.2b: also
    // stale if it belongs to an EARLIER sign-in of this same uid (sign-out, sign-in).
    var curFb = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
    if (!curFb || curFb.uid !== u.uid || l3MySeq !== l3SignInSeq) { return; }
    if (verdict.status !== 'ok') {
      L3_LIST_GATE = verdict.status;
      if (typeof renderRoute === 'function') { renderRoute(); }
      if (window.Intros && typeof window.Intros.panelForHash === 'function') { window.Intros.panelForHash(); }   // clears a page intro already up
      return;
    }
    // Let in: no further re-asks; a gate that was up comes down before the loaders paint.
    L3_RECHECK = null;
    if (L3_LIST_GATE) {
      L3_LIST_GATE = null;
      if (typeof renderRoute === 'function') { renderRoute(); }
      // the page intro the gate held back may rise now (RT-N2)
      if (window.Intros && typeof window.Intros.panelForHash === 'function') { window.Intros.panelForHash(); }
    }
    // L3.2 (i) NEW ACCOUNTS START EMPTY: the shared worked example leaves every account
    // but the owner's (seed:true on the owner's list entry). Only on an affirmative
    // answer from the list -- never from the cached stamp, never on an error.
    if (verdict.source === 'list' && !verdict.owner && typeof purgeSharedSeed === 'function') {
      if (purgeSharedSeed() > 0 && typeof renderRoute === 'function') { renderRoute(); }
    }

    // Firestore Stage 1: fetch this user's book-doc from
    // /userBooks/{uid}. Optimistic-UI contract -- the first render
    // already painted from the localStorage cache by the time this
    // listener fires; this fetch either confirms the cache (no-op)
    // or replaces it (re-render). Stage 1 has no WRITE path yet,
    // so every user's doc is absent today; the absent branch is
    // the expected hit. The found branch must still be correct now
    // because Stage 2 will start writing the doc and Stage 3 will
    // migrate existing localStorage shelves into it.
    fb1aLoad('books', u.uid, l3MySeq, loadBooksFromFirestore, function (result) {
      if (result.status !== 'error') { booksLoaded = true; }   // F-DL2 latch. FB-1a: a FAILED load keeps it shut.
      if (result.status === 'found') {
        // P0: the REPLACE merge now lives in mergeRemoteBookDoc, which
        // preserves locally-added-but-unsynced books (pendingBookSync)
        // instead of deleting them -- the scan/bulk data-loss fix. When
        // nothing is pending it behaves exactly as the prior inline merge.
        // saveState persists the merged shelf; the 3.10i conditional
        // flush-back is unchanged (fires only when a coverUrl was rewritten).
        var d1aMineBooks = d1aBefore('books', u.uid);   // D1a: this device's unconfirmed changes, before the cloud's copy lands
        var coversNormalized = mergeRemoteBookDoc(u.uid, result.data);
        fb1aReapply('books', u.uid);   // FB-1a: after a RETRIED load, what changed while it was failing goes back
        d1aAfter('books', u.uid, result.data, d1aMineBooks);   // D1a: settle them by the rulings; send what is waiting
        d1aCloudHas('books', u.uid, result.data);
        saveState();
        if (coversNormalized) {
          markBooksDirty();
          saveState();
        }
        // Re-render the current route. Defensive guard for the
        // edge case where Firebase persistence resolves auth
        // synchronously before views.js sets window.views; in
        // normal cold-load timing window.views is set well before
        // this listener fires.
        if (window.views && window.views.renderRoute) {
          window.views.renderRoute();
        }
        console.log('loadBooksFromFirestore: merged remote doc, '
          + state.userBooks[u.uid].bookIds.length + ' books');
      } else if (result.status === 'absent') {
        // Stage 1 expected path. No remote doc exists for this
        // user yet; keep the localStorage cache intact, no
        // re-render needed (nothing changed).
        console.log('loadBooksFromFirestore: no remote doc for uid, keeping cache');
        // F-DL2: no remote doc -> flush any write deferred during the load
        // window (nothing remote to clobber). Found already re-fires via saveState.
        saveState();
      } else {
        // Network / permission / other failure. Keep cache, log
        // and continue; the cached shelf stays visible.
        console.warn('loadBooksFromFirestore: fetch failed, keeping cache', result.error);
        // FB-1a: errored load -> the latch STAYS SHUT and fb1aLoad retries. This saveState
        // only re-marks a deferred write; it goes out once a retried load succeeds.
        saveState();
      }
      // 6.2b: second (idempotent) first-run greeting trigger. The shelf-
      // empty gate is only accurate once books have merged; calling here
      // closes the race where the profile callback resolves first and sees
      // a falsely-empty shelf. Skipped on 'error' (book set unknown).
      if (result.status !== 'error' &&
          window.YumiUI && typeof window.YumiUI.maybeStartOnboarding === 'function') {
        window.YumiUI.maybeStartOnboarding(u.uid);
      }
      if (result.status !== 'error' && lensDeepSettle(u.uid) && window.views && window.views.renderRoute) { window.views.renderRoute(); }   // Y3
    });

    // Stage 14.1a: fetch this user's arc-doc from /userArcs/{uid} and
    // REPLACE-merge into state.arcs. Independent of the book fetch above
    // (separate docs). REPLACE: clear THIS uid's locally-known arcs
    // before splatting the remote set, so a delete on another device
    // does not resurrect from cache. Ownership is arc.userId (direct),
    // so clear-predicate and remote-set share the key. Cold open still
    // runs migrate(); this listener fires post-first-render.
    fb1aLoad('arcs', u.uid, l3MySeq, loadArcsFromFirestore, function (arcResult) {
      if (arcResult.status !== 'error') { arcsLoaded = true; }   // F-DL1 latch. FB-1a: a FAILED load keeps it shut.
      if (arcResult.status === 'found') {
        var d1aMineArcs = d1aBefore('arcs', u.uid);   // D1a (see the books branch)
        // FX-1: the remote id set, computed BEFORE the clear-loop so the guard
        // can distinguish "absent from remote because created locally and not
        // yet synced" (KEEP) from "absent because deleted server-side" (DROP).
        // FX-1c splat-begin:arcs
        var remoteArcs = (arcResult.data && arcResult.data.arcs)
          ? arcResult.data.arcs
          : {};
        var arcRemoteHas = {};
        var rhaid;
        for (rhaid in remoteArcs) {
          if (Object.prototype.hasOwnProperty.call(remoteArcs, rhaid)) { arcRemoteHas[rhaid] = true; }
        }
        // FX-1c: ids the user DELETED whose remote removal may still be in
        // flight. A stale remote doc still lists them -- never copy them back
        // (resurrect). Absent from remote = removal confirmed -> clear the mark.
        // Mirrors mergeRemoteBookDoc's delSet for books.
        var arcDelPend = (typeof getPendingDeletes === 'function') ? getPendingDeletes('arcs', u.uid) : [];
        var arcDelSet = {}, arcDk, arcConfirmed = [];
        for (arcDk = 0; arcDk < arcDelPend.length; arcDk++) {
          arcDelSet[arcDelPend[arcDk]] = true;
          if (!arcRemoteHas[arcDelPend[arcDk]]) { arcConfirmed.push(arcDelPend[arcDk]); }
        }
        var aid;
        if (state.arcs) {
          for (aid in state.arcs) {
            if (Object.prototype.hasOwnProperty.call(state.arcs, aid) &&
                state.arcs[aid] && state.arcs[aid].userId === u.uid &&
                !arcRemoteHas[aid] && !isPendingSync('arcs', u.uid, aid)) {
              delete state.arcs[aid];
            }
          }
        }
        var raid;
        for (raid in remoteArcs) {
          if (Object.prototype.hasOwnProperty.call(remoteArcs, raid)) {
            if (arcDelSet[raid]) { if (state.arcs[raid]) { delete state.arcs[raid]; } continue; }   // FX-1c: pending delete, never resurrected
            state.arcs[raid] = remoteArcs[raid];
          }
        }
        if (arcConfirmed.length > 0 && typeof clearPendingDelete === 'function') { clearPendingDelete('arcs', u.uid, arcConfirmed); }   // FX-1c: confirmed
        // FX-1c splat-end:arcs
        fb1aReapply('arcs', u.uid);   // FB-1a (see the books branch)
        d1aAfter('arcs', u.uid, arcResult.data, d1aMineArcs);   // D1a (see the books branch)
        // 2.0 hardening (batch 2a): the REPLACE-splat above bypasses migrate()
        // and (unlike books / subTheories) had no field backfill, so a remote
        // arc from an older schema landed missing bookIds / entryIds -- the
        // TypeError that white-screened the arc page (batch 1 guarded it at the
        // render layer; this is the load-side root fix). Mirrors the
        // ensureSubTheoryFieldsAll call on the sub-theory merge below.
        if (typeof ensureArcFieldsAll === 'function') {
          ensureArcFieldsAll(state.arcs);
        }
        d1aCloudHas('arcs', u.uid, arcResult.data);
        saveState();
        if (window.views && window.views.renderRoute) {
          window.views.renderRoute();
        }
        console.log('loadArcsFromFirestore: merged remote arc doc');
        // P1 Item 4b: retry any deleted-arc unpublish the network refused.
        if (typeof drainArcUnpublishRetries === 'function') { drainArcUnpublishRetries(u.uid); }
      } else if (arcResult.status === 'absent') {
        console.log('loadArcsFromFirestore: no remote arc doc for uid, keeping cache');
        // F-DL1: no remote doc -> flush any write deferred during the load
        // window (nothing remote to clobber). The found branch already saves.
        saveState();
      } else {
        console.warn('loadArcsFromFirestore: fetch failed, keeping cache', arcResult.error);
        // FB-1a: load errored -> the latch STAYS SHUT and fb1aLoad retries. localStorage
        // stayed durable; this saveState only re-marks a deferred write.
        saveState();
      }

      // Stage 14.1c: NESTED here so arcs are reconciled (merged, absent, or
      // kept-on-error) BEFORE this runs -- sub-theory ownership is transitive
      // (subTheories[id].arcId -> arcs[arcId].userId), so both the clear-
      // predicate and buildUserSubTheoriesDoc need arcs present. Fires once
      // per sign-in regardless of the arc branch above.
      fb1aLoad('subTheories', u.uid, l3MySeq, loadSubTheoriesFromFirestore, function (stResult) {
        if (stResult.status !== 'error') { subTheoriesLoaded = true; }   // F-DL1 latch. FB-1a: a FAILED load keeps it shut.
        if (stResult.status === 'found') {
          var d1aMineSubs = d1aBefore('subTheories', u.uid);   // D1a (see the books branch)
          // FX-1: remote id set before the clear-loop (see the arcs guard).
          // subTheories are the required pair to arcs — both guards ship in this
          // same commit, so a sub-theory preserved here never points at an arc
          // the (now also guarded) arcs merge wiped.
          // FX-1c splat-begin:subTheories
          var remoteSubs = (stResult.data && stResult.data.subTheories)
            ? stResult.data.subTheories
            : {};
          var stRemoteHas = {};
          var rhsid;
          for (rhsid in remoteSubs) {
            if (Object.prototype.hasOwnProperty.call(remoteSubs, rhsid)) { stRemoteHas[rhsid] = true; }
          }
          // FX-1c: pending-DELETE set (see the arcs splat).
          var stDelPend = (typeof getPendingDeletes === 'function') ? getPendingDeletes('subTheories', u.uid) : [];
          var stDelSet = {}, stDk, stConfirmed = [];
          for (stDk = 0; stDk < stDelPend.length; stDk++) {
            stDelSet[stDelPend[stDk]] = true;
            if (!stRemoteHas[stDelPend[stDk]]) { stConfirmed.push(stDelPend[stDk]); }
          }
          var sid;
          if (state.subTheories) {
            for (sid in state.subTheories) {
              if (Object.prototype.hasOwnProperty.call(state.subTheories, sid)) {
                var lst = state.subTheories[sid];
                if (lst && lst.userId === u.uid &&
                    !stRemoteHas[sid] && !isPendingSync('subTheories', u.uid, sid)) {
                  delete state.subTheories[sid];
                }
              }
            }
          }
          var rsid;
          for (rsid in remoteSubs) {
            if (Object.prototype.hasOwnProperty.call(remoteSubs, rsid)) {
              if (stDelSet[rsid]) { if (state.subTheories[rsid]) { delete state.subTheories[rsid]; } continue; }   // FX-1c
              state.subTheories[rsid] = remoteSubs[rsid];
            }
          }
          if (stConfirmed.length > 0 && typeof clearPendingDelete === 'function') { clearPendingDelete('subTheories', u.uid, stConfirmed); }   // FX-1c
          // FX-1c splat-end:subTheories
          fb1aReapply('subTheories', u.uid);   // FB-1a (see the books branch)
          d1aAfter('subTheories', u.uid, stResult.data, d1aMineSubs);   // D1a (see the books branch)
          if (typeof backfillSubTheoryUserId === 'function') {
            backfillSubTheoryUserId(state.subTheories, state.arcs);
          }
          // 10.5.9: the wholesale remote copy above bypasses migrate() and
          // ensureSubTheoryFields, so a record synced from a client on an older
          // schema lands missing newer fields (e.g. citationPins). Backfill the
          // FULL field set here -- the standing pattern for every future schema
          // field, mirroring the userId backfill above -- so synced records match
          // the local schema before they are saved and rendered.
          if (typeof ensureSubTheoryFieldsAll === 'function') {
            ensureSubTheoryFieldsAll(state.subTheories);
          }
          d1aCloudHas('subTheories', u.uid, stResult.data);
          saveState();
          if (window.views && window.views.renderRoute) {
            window.views.renderRoute();
          }
          console.log('loadSubTheoriesFromFirestore: merged remote sub-theory doc');
          // FINISH-CHOREO S1 (B) — CO-GATED (red-team + Preston, 2026-07-21): the frozen-leak
          // sanitize runs ONLY when BOTH loads are authoritative — arcs 'found' AND
          // sub-theories 'found'. `arcResult` is the enclosing arcs-load result (this callback
          // is nested inside it). state.subTheories (which the dual-uniqueness keep-predicate
          // joins against) merged here; state.arcs (which SELECTS which arcs to sanitize)
          // merged in the arcs branch. It must NEVER run when either load is 'absent'/'error':
          // stale/incomplete local state + _sanitizeOneFrozenArc's OWN publishedArcs read
          // succeeding on that same window could remove a legitimately-published entry or
          // auto-unpublish the arc from a transient failure. A destructive op runs on
          // DEFINITIVE data or not at all; it safely retries on the next clean load (ls
          // idempotence marks nothing until a definitive outcome), which strands no one.
          if (arcResult.status === 'found' && typeof sanitizeFrozenPublishedArcs === 'function') {
            sanitizeFrozenPublishedArcs(u.uid);
          }
        } else if (stResult.status === 'absent') {
          console.log('loadSubTheoriesFromFirestore: no remote sub-theory doc for uid, keeping cache');
          saveState();   // F-DL1: flush any write deferred during the load window.
        } else {
          console.warn('loadSubTheoriesFromFirestore: fetch failed, keeping cache', stResult.error);
          saveState();   // FB-1a: errored load; latch STAYS SHUT (retried); this only re-marks a deferred write.
        }
      });
    });

    // Stage 7 (manual themes): fetch this user's theme overlay from
    // /userThemes/{uid} and REPLACE-merge into state.userThemes. Independent
    // of the other docs. REPLACE: clear THIS uid's locally-known themes before
    // splatting the remote set, so a delete on another device does not
    // resurrect from cache. Ownership is theme.userId (direct).
    fb1aLoad('themes', u.uid, l3MySeq, loadThemesFromFirestore, function (themeResult) {
      if (themeResult.status !== 'error') { themesLoaded = true; }   // F-DL1 latch. FB-1a: a FAILED load keeps it shut.
      themesLoadOk = (themeResult.status === 'found' || themeResult.status === 'absent');   // L4 hotfix R4
      if (themeResult.status === 'found') {
        if (!state.userThemes) { state.userThemes = {}; }
        var d1aMineThemes = d1aBefore('themes', u.uid);   // D1a (see the books branch)
        // FX-1: remote id set before the clear-loop (see the arcs guard).
        // FX-1c splat-begin:themes
        var remoteThemes = (themeResult.data && themeResult.data.userThemes)
          ? themeResult.data.userThemes
          : {};
        var themeRemoteHas = {};
        var rhtid;
        for (rhtid in remoteThemes) {
          if (Object.prototype.hasOwnProperty.call(remoteThemes, rhtid)) { themeRemoteHas[rhtid] = true; }
        }
        // FX-1c: pending-DELETE set (see the arcs splat).
        var thDelPend = (typeof getPendingDeletes === 'function') ? getPendingDeletes('themes', u.uid) : [];
        var thDelSet = {}, thDk, thConfirmed = [];
        for (thDk = 0; thDk < thDelPend.length; thDk++) {
          thDelSet[thDelPend[thDk]] = true;
          if (!themeRemoteHas[thDelPend[thDk]]) { thConfirmed.push(thDelPend[thDk]); }
        }
        var tid;
        if (state.userThemes) {
          for (tid in state.userThemes) {
            if (Object.prototype.hasOwnProperty.call(state.userThemes, tid) &&
                state.userThemes[tid] && state.userThemes[tid].userId === u.uid &&
                !themeRemoteHas[tid] && !isPendingSync('themes', u.uid, tid)) {
              delete state.userThemes[tid];
            }
          }
        }
        var rtid;
        for (rtid in remoteThemes) {
          if (Object.prototype.hasOwnProperty.call(remoteThemes, rtid)) {
            // Y3 (ruled 23 Dec, rule a): this device's Let it go does not remove a deep lens another device kept after it
            if (thDelSet[rtid] && typeof lensDeepKeptSince === 'function' && lensDeepKeptSince(u.uid, remoteThemes[rtid])) { clearPendingDelete('themes', u.uid, [rtid]); thDelSet[rtid] = false; }
            if (thDelSet[rtid]) { if (state.userThemes[rtid]) { delete state.userThemes[rtid]; } continue; }   // FX-1c
            state.userThemes[rtid] = remoteThemes[rtid];
          }
        }
        if (thConfirmed.length > 0 && typeof clearPendingDelete === 'function') { clearPendingDelete('themes', u.uid, thConfirmed); }   // FX-1c
        // FX-1c splat-end:themes
        fb1aReapply('themes', u.uid);   // FB-1a (see the books branch)
        d1aAfter('themes', u.uid, themeResult.data, d1aMineThemes);   // D1a (see the books branch)
        // 2.0 hardening (batch 2a): the REPLACE-splat above bypasses migrate()
        // and had no field backfill, so a remote theme from an older schema
        // landed missing name / bookIds. Backfill on the merge path, mirroring
        // the ensureSubTheoryFieldsAll call on the sub-theory merge.
        if (typeof ensureThemeFieldsAll === 'function') {
          ensureThemeFieldsAll(state.userThemes);
        }
        d1aCloudHas('themes', u.uid, themeResult.data);
        lensDeepSettle(u.uid);   // Y3: marks, set-aside and kept agree, once the offers have loaded too
        saveState();
        if (window.views && window.views.renderRoute) {
          window.views.renderRoute();
        }
        console.log('loadThemesFromFirestore: merged remote theme doc');
      } else if (themeResult.status === 'absent') {
        console.log('loadThemesFromFirestore: no remote theme doc for uid, keeping cache');
        lensDeepSettle(u.uid);   // Y3
        saveState();   // F-DL1: flush any write deferred during the load window.
      } else {
        console.warn('loadThemesFromFirestore: fetch failed, keeping cache', themeResult.error);
        saveState();   // FB-1a: errored load; latch STAYS SHUT (retried); this only re-marks a deferred write.
      }
    });

    // L4.2: Yumi's lens offers, /userLensOffers/{uid}, beside the themes. REPLACE
    // the uid's bucket with the remote offers, keeping local offers still pending
    // sync (FX-1) and skipping pending deletes (FX-1c). Rule 4: the latch opens
    // only on found/absent; on error it stays shut and the local copy waits.
    loadLensOffersFromFirestore(u.uid, function (loResult) {
      applyLensOffersLoad(u.uid, loResult);
    });

    // 2.0 hardening (batch 2b): fetch this user's artifact-doc from
    // /userArtifacts/{uid} and REPLACE-merge into state.bookArtifacts. Mirrors
    // the theme handler (owner-keyed flat map; ownership is artifact.userId).
    // On 'absent' WITH local artifacts present, SEED them (markArtifactsDirty +
    // saveState) -- the one-time migration that pushes a user's pre-existing
    // localStorage artifacts to the cloud so they appear on a fresh device
    // (artifacts were localStorage-only before this batch; audit CRIT #2).
    fb1aLoad('artifacts', u.uid, l3MySeq, loadArtifactsFromFirestore, function (artResult) {
      if (artResult.status !== 'error') { artifactsLoaded = true; }   // F-DL1 latch. FB-1a: a FAILED load keeps it shut.
      if (artResult.status === 'found') {
        if (!state.bookArtifacts) { state.bookArtifacts = {}; }
        var d1aMineArts = d1aBefore('artifacts', u.uid);   // D1a (see the books branch)
        // FX-1: remote key set before the clear-loop. artifacts key by the
        // composite artifactKey(uid,bookId); the pending set stores the same
        // composite string, so the keep-predicate transplants unchanged.
        // FX-1c splat-begin:artifacts
        var remoteArts = (artResult.data && artResult.data.bookArtifacts)
          ? artResult.data.bookArtifacts
          : {};
        var artRemoteHas = {};
        var rhaki;
        for (rhaki in remoteArts) {
          if (Object.prototype.hasOwnProperty.call(remoteArts, rhaki)) { artRemoteHas[rhaki] = true; }
        }
        // FX-1c: pending-DELETE set, keyed by the composite artifactKey (see arcs).
        var artDelPend = (typeof getPendingDeletes === 'function') ? getPendingDeletes('artifacts', u.uid) : [];
        var artDelSet = {}, artDk, artConfirmed = [];
        for (artDk = 0; artDk < artDelPend.length; artDk++) {
          artDelSet[artDelPend[artDk]] = true;
          if (!artRemoteHas[artDelPend[artDk]]) { artConfirmed.push(artDelPend[artDk]); }
        }
        var aki;
        if (state.bookArtifacts) {
          for (aki in state.bookArtifacts) {
            if (Object.prototype.hasOwnProperty.call(state.bookArtifacts, aki) &&
                state.bookArtifacts[aki] && state.bookArtifacts[aki].userId === u.uid &&
                !artRemoteHas[aki] && !isPendingSync('artifacts', u.uid, aki)) {
              delete state.bookArtifacts[aki];
            }
          }
        }
        var raki;
        for (raki in remoteArts) {
          if (Object.prototype.hasOwnProperty.call(remoteArts, raki)) {
            if (artDelSet[raki]) { if (state.bookArtifacts[raki]) { delete state.bookArtifacts[raki]; } continue; }   // FX-1c
            state.bookArtifacts[raki] = remoteArts[raki];
          }
        }
        if (artConfirmed.length > 0 && typeof clearPendingDelete === 'function') { clearPendingDelete('artifacts', u.uid, artConfirmed); }   // FX-1c
        // FX-1c splat-end:artifacts
        fb1aReapply('artifacts', u.uid);   // FB-1a (see the books branch)
        d1aAfter('artifacts', u.uid, artResult.data, d1aMineArts);   // D1a (see the books branch)
        if (typeof ensureArtifactFieldsAll === 'function') {
          ensureArtifactFieldsAll(state.bookArtifacts);
        }
        d1aCloudHas('artifacts', u.uid, artResult.data);
        saveState();
        if (window.views && window.views.renderRoute) {
          window.views.renderRoute();
        }
        console.log('loadArtifactsFromFirestore: merged remote artifact doc');
      } else if (artResult.status === 'absent') {
        // One-time seed: no remote artifact doc yet. If this user has local
        // artifacts (created before sync existed), push them so a fresh device
        // gets them. A user with none writes nothing. Once seeded, later
        // sign-ins return 'found' and this branch no longer fires.
        var hasLocalArt = false;
        var lak;
        if (state.bookArtifacts) {
          for (lak in state.bookArtifacts) {
            if (Object.prototype.hasOwnProperty.call(state.bookArtifacts, lak) &&
                state.bookArtifacts[lak] && state.bookArtifacts[lak].userId === u.uid) {
              hasLocalArt = true;
              break;
            }
          }
        }
        if (hasLocalArt && typeof markArtifactsDirty === 'function') {
          markArtifactsDirty();
          saveState();   // seeds local artifacts AND flushes any F-DL1-deferred write.
          console.log('loadArtifactsFromFirestore: no remote doc, seeded local artifacts');
        } else {
          console.log('loadArtifactsFromFirestore: no remote artifact doc for uid, keeping cache');
          saveState();   // F-DL1: flush any write deferred during the load window.
        }
      } else {
        console.warn('loadArtifactsFromFirestore: fetch failed, keeping cache', artResult.error);
        saveState();   // FB-1a: errored load; latch STAYS SHUT (retried); this only re-marks a deferred write.
      }
    });

    // Stage 14.1b: fetch this user's notebook-doc from /userNotebook/{uid}
    // and REPLACE-merge into state.notebookEntries. Independent of the
    // book/arc fetches (separate docs). REPLACE: clear THIS uid's locally-
    // known entries before splatting the remote set, so a delete on another
    // device does not resurrect from cache. Ownership is entry.userId
    // (direct), so clear-predicate and remote-set share the key.
    fb1aLoad('notebook', u.uid, l3MySeq, loadNotebookFromFirestore, function (nbResult) {
      if (nbResult.status !== 'error') { notebookLoaded = true; }   // F-DL1 latch. FB-1a: a FAILED load keeps it shut.
      if (nbResult.status === 'found') {
        var d1aMineNotes = d1aBefore('notebook', u.uid);   // D1a (see the books branch)
        // FB-1a (FX-1b + FX-1c for the notebook, audit BR-02). The clear-loop used to
        // delete EVERY local note of this uid before laying in the cloud copy, so a note
        // the cloud had never seen (written offline, or whose save never landed) was
        // deleted at the next good load. Now, as for arcs: a local note absent from the
        // remote doc is dropped only if it is NOT pending sync, and a note deleted here
        // whose removal has not reached the cloud is never copied back.
        // FX-1c splat-begin:notebook
        var remoteEntries = (nbResult.data && nbResult.data.notebookEntries)
          ? nbResult.data.notebookEntries
          : {};
        var nbRemoteHas = {};
        var rhnid;
        for (rhnid in remoteEntries) {
          if (Object.prototype.hasOwnProperty.call(remoteEntries, rhnid)) { nbRemoteHas[rhnid] = true; }
        }
        var nbDelPend = (typeof getPendingDeletes === 'function') ? getPendingDeletes('notebook', u.uid) : [];
        var nbDelSet = {}, nbDk, nbConfirmed = [];
        for (nbDk = 0; nbDk < nbDelPend.length; nbDk++) {
          nbDelSet[nbDelPend[nbDk]] = true;
          if (!nbRemoteHas[nbDelPend[nbDk]]) { nbConfirmed.push(nbDelPend[nbDk]); }
        }
        var nbKeptPending = 0;
        var eid;
        if (state.notebookEntries) {
          for (eid in state.notebookEntries) {
            if (Object.prototype.hasOwnProperty.call(state.notebookEntries, eid) &&
                state.notebookEntries[eid] && state.notebookEntries[eid].userId === u.uid &&
                !nbRemoteHas[eid]) {
              if (isPendingSync('notebook', u.uid, eid)) { nbKeptPending = nbKeptPending + 1; }
              else { delete state.notebookEntries[eid]; }
            }
          }
        }
        var reid;
        var journalPrivacyChanged = false;
        for (reid in remoteEntries) {
          if (Object.prototype.hasOwnProperty.call(remoteEntries, reid)) {
            if (nbDelSet[reid]) { if (state.notebookEntries[reid]) { delete state.notebookEntries[reid]; } continue; }   // FX-1c: pending delete, never resurrected
            state.notebookEntries[reid] = remoteEntries[reid];
            // N-epic: merge-boundary 'filed' default. The REPLACE-splat
            // bypasses migrate(), so a remote entry lacking 'filed' (a device
            // on an older build) gains it here, BOOK-AWARE (matching migrate):
            // journal -> placed; a non-journal note -> placed only if it has a
            // book, else Inbox. A flat true would make a bookless non-journal
            // note match no tab. Never touches isPrivate.
            if (state.notebookEntries[reid] &&
                typeof state.notebookEntries[reid].filed !== 'boolean') {
              var rne = state.notebookEntries[reid];
              rne.filed = (rne.register === 'journal') ? true
                : !!(rne.bookIds && rne.bookIds.length > 0);
            }
            // 6.2c-pre: merge-boundary normalizer. The Firestore REPLACE-
            // splat bypasses migrate(), so force journal entries private as
            // they land -- an unmigrated remote entry (another device, or a
            // pre-flip backup) must not re-enter VISIBLE on a later sign-in
            // after the one-time migrate has already stamped-and-skipped.
            // Marginalia is NOT normalized (correctly visible-by-default).
            // The isPrivate !== true guard makes this write back to
            // Firestore (markNotebookDirty below) ONLY when something
            // actually changed -- bringing the remote source-of-truth to
            // rest private without churning a write on every all-private load.
            if (state.notebookEntries[reid] &&
                state.notebookEntries[reid].register === 'journal' &&
                state.notebookEntries[reid].isPrivate !== true) {
              state.notebookEntries[reid].isPrivate = true;
              journalPrivacyChanged = true;
            }
            // N2b: merge-boundary images default. The REPLACE-splat bypasses
            // migrate(), so a remote entry from a pre-N2b device gains images:[]
            // as it lands (refs only; the photo blobs are device-local in
            // IndexedDB). Non-dirtying -- a missing array is just defaulted, not
            // a real change, so it never churns a write back to Firestore.
            if (state.notebookEntries[reid] &&
                !(state.notebookEntries[reid].images instanceof Array)) {
              state.notebookEntries[reid].images = [];
            }
          }
        }
        if (nbConfirmed.length > 0 && typeof clearPendingDelete === 'function') { clearPendingDelete('notebook', u.uid, nbConfirmed); }   // FX-1c: confirmed
        // FX-1c splat-end:notebook
        fb1aReapply('notebook', u.uid);   // FB-1a (see the books branch)
        d1aAfter('notebook', u.uid, nbResult.data, d1aMineNotes);   // D1a (see the books branch)
        // FB-1a: a note kept because the cloud has not got it yet, and a delete the cloud
        // still lists, are pushed NOW (the latch is open on this branch) -- not left
        // waiting for the next unrelated change to the notebook.
        if ((journalPrivacyChanged || nbKeptPending > 0 || nbDelPend.length > nbConfirmed.length) && typeof markNotebookDirty === 'function') {
          markNotebookDirty();
        }
        // 2.0 hardening (batch 2a): the REPLACE-splat + inline backfill above
        // cover filed / images / journal-isPrivate but NOT the structural fields
        // body / bookIds / arcIds, so a remote entry from an older schema could
        // render wrong or throw on a .length read. Backfill those remaining
        // fields here (the inline-owned fields are left untouched), mirroring
        // the ensureSubTheoryFieldsAll call on the sub-theory merge.
        if (typeof ensureNotebookEntryFieldsAll === 'function') {
          ensureNotebookEntryFieldsAll(state.notebookEntries);
        }
        d1aCloudHas('notebook', u.uid, nbResult.data);
        saveState();
        if (window.views && window.views.renderRoute) {
          window.views.renderRoute();
        }
        console.log('loadNotebookFromFirestore: merged remote notebook doc');
      } else if (nbResult.status === 'absent') {
        console.log('loadNotebookFromFirestore: no remote notebook doc for uid, keeping cache');
        saveState();   // F-DL1: flush any write deferred during the load window.
      } else {
        console.warn('loadNotebookFromFirestore: fetch failed, keeping cache', nbResult.error);
        saveState();   // FB-1a: errored load; latch STAYS SHUT (retried); this only re-marks a deferred write.
      }
      if (nbResult.status !== 'error' && lensDeepSettle(u.uid) && window.views && window.views.renderRoute) { window.views.renderRoute(); }   // Y3
    });

    // Stage 14.3 Stage 1: fetch this user's profile doc from
    // /userProfiles/{uid}. REPLACE-on-found into the ensureUser-seeded
    // profile slot; 'absent' (fresh account, no remote doc) KEEPS the
    // local cache -- do NOT clear, a brand-new user simply has empty
    // override fields. setProfile is reused so the write also persists
    // the merged profile into the per-uid localStorage bucket.
    loadProfileFromFirestore(u.uid, function (profResult) {
      profileLoaded = true;   // F-DL3: load settled -> open the outgoing-write latch (all branches).
      if (profResult.status === 'found') {
        ensureUser(u.uid);
        var rd = profResult.data || {};
        setProfile(u.uid, {
          displayNameOverride: rd.displayNameOverride ? rd.displayNameOverride : '',
          penName:             rd.penName ? rd.penName : '',
          // Fix: the merge omitted tagline, so saveProfileToFirestore persisted
          // it but a second device never pulled it back (silently wiped on a
          // cross-device sign-in). Read/write now symmetric with the .set() list.
          tagline:             rd.tagline ? rd.tagline : '',
          onboardingSeen:      rd.onboardingSeen === true,
          // N-epic: master consent switch. Absent in a remote doc written
          // before this field existed -> default TRUE (never silently flip
          // Yumi OFF on a legacy profile). Only an explicit stored false
          // turns it off.
          yumiReadsAlong:      (typeof rd.yumiReadsAlong === 'boolean') ? rd.yumiReadsAlong : true,
          // yumi-intelligence Stage I: reader-model opt-in. Absent in a remote
          // doc written before this field existed -> default FALSE (the model is
          // strictly opt-in; never enroll a legacy profile). Symmetric with the
          // .set() write list in saveProfileToFirestore (the Firestore-merge
          // gotcha: a doc from sign-in bypasses migrate(), so read AND write
          // must both carry this field or a second device silently wipes it).
          yumiReaderModel:     (typeof rd.yumiReaderModel === 'boolean') ? rd.yumiReaderModel : false,
          // yumi-intelligence Stage III: live-web grounding opt-in. Absent in a
          // remote doc written before this field existed -> default FALSE (a
          // SEPARATE opt-in consent; never enroll a legacy profile). Symmetric
          // with the .set() write list (the Firestore-merge gotcha: a doc from
          // sign-in bypasses migrate(), so read AND write must both carry it).
          yumiWebGrounding:    (typeof rd.yumiWebGrounding === 'boolean') ? rd.yumiWebGrounding : false,
          // Alive Yumi: voice prefs. Symmetric with the .set() write list (the
          // Firestore-merge gotcha: a sign-in doc bypasses migrate(), so read
          // AND write must both carry these or a second device silently wipes
          // them). voiceOn default FALSE (opt-in); talkMode default push-to-talk.
          voiceOn:             (typeof rd.voiceOn === 'boolean') ? rd.voiceOn : false,
          talkMode:            (rd.talkMode === 'hands-free') ? 'hands-free' : 'push-to-talk',
          // Portrait Stage 1: declared values (the "stones"). Symmetric with the
          // .set() write list (the Firestore-merge gotcha: a sign-in doc bypasses
          // migrate(), so read AND write must both carry it or a second device
          // silently wipes it). Default [] when absent on the remote doc.
          values:              (rd.values instanceof Array) ? rd.values : [],
          // R9a (AM8): the values-statement prose. Symmetric with the .set() write
          // list (the Firestore-merge gotcha: a sign-in doc bypasses migrate(), so
          // read AND write must both carry it or a second device silently wipes it).
          // Default '' when absent on the remote doc.
          statement:           (typeof rd.statement === 'string') ? rd.statement : '',
          // R-CAPTURE CA-1: the desk's carrying question. Symmetric with the
          // .set() write list (the Firestore-merge gotcha: a sign-in doc bypasses
          // migrate(), so read AND write must both carry it or a second device
          // silently wipes it). Default '' when absent on the remote doc.
          carryingQuestion:    (typeof rd.carryingQuestion === 'string') ? rd.carryingQuestion : '',
          // L3.1 consent: the one yes, the two asks and the error-counts switch.
          // Symmetric with buildUserProfileDoc (the Firestore-merge gotcha). Absent ->
          // '' / false: a legacy profile is never granted (F-A2).
          // RT-4: the NEWER answer wins (by yumiYesAt), so a yes given on this device
          // during the load window -- or a doc last written by a pre-L3 client, which
          // drops the field -- never silently revokes it.
          yumiYes:             l3NewerYes(rd, getProfile(u.uid)).yumiYes,
          yumiYesAt:           l3NewerYes(rd, getProfile(u.uid)).yumiYesAt,
          dictationAsked:      (typeof rd.dictationAsked === 'string') ? rd.dictationAsked : '',
          dictationAskedAt:    (typeof rd.dictationAskedAt === 'number') ? rd.dictationAskedAt : 0,
          readAloudAsked:      (typeof rd.readAloudAsked === 'string') ? rd.readAloudAsked : '',
          sendErrorCounts:     rd.sendErrorCounts === true
        });
        if (window.views && window.views.renderRoute) {
          window.views.renderRoute();
        }
        console.log('loadProfileFromFirestore: merged remote profile doc');
      } else if (profResult.status === 'absent') {
        console.log('loadProfileFromFirestore: no remote profile doc for uid, keeping cache');
        // L3.1 (F-A1): a NEW account (Auth creationTime at/after the cutoff) starts
        // with reads-along OFF, written explicitly so the stored value rules from now
        // on. Only on a settled ABSENT -- never on found (a remote true from another
        // device wins) or error (unknown). Runs before the F-DL3 flush below, so that
        // flush carries the false. Display only: the yes is what gates (rec 7c).
        if (l3IsNewAccount(u) && typeof setProfile === 'function' &&
            getProfile(u.uid).yumiYes !== 'granted') {   // RT-4: never half-undo a yes given in the load window
          setProfile(u.uid, { yumiReadsAlong: false });
          profileWritePending = true;
        }
        // L3.2 (m) THE FIRST-SIGN-IN RENDER GAP (census §3.1): every other renderRoute in
        // this path sits under 'found', so a first-ever sign-in (all loaders absent)
        // never re-rendered the signed-in surface. The settled-absent profile renders it.
        if (window.views && window.views.renderRoute) { window.views.renderRoute(); }
      } else {
        console.warn('loadProfileFromFirestore: fetch failed, keeping cache', profResult.error);
      }
      // F-DL3: flush a write deferred during the load window. Re-reads getProfile(u.uid)
      // (the post-merge profile on found; the local edit on absent/error) and re-fires now
      // that the latch is open -- mirrors the F-DL1/F-DL2 re-fire (re-read current local state).
      if (profileWritePending && typeof getProfile === 'function') {
        profileWritePending = false;
        saveProfileToFirestore(u.uid, getProfile(u.uid), function () {});
      }
      // L3.1: the opt-in error-count report, once a day, only with the switch on.
      if (profResult.status !== 'error') { maybeSendErrorCounts(u.uid); }
      // 6.2b: first-run greeting trigger. Evaluated only after the remote
      // profile is known (found = merged flag; absent = definitively fresh)
      // -- never on 'error', where the remote onboardingSeen is unknown and
      // firing could replay the greeting on a device that already saw it.
      // maybeStartOnboarding is idempotent + re-checks the empty-shelf gate,
      // so the dual call (here + the books callback) is race-safe.
      if (profResult.status !== 'error' &&
          window.YumiUI && typeof window.YumiUI.maybeStartOnboarding === 'function') {
        window.YumiUI.maybeStartOnboarding(u.uid);
      }
    });

    // yumi-intelligence Stage I: hydrate this user's reader-model doc from
    // /userReaderModel/{uid}. REPLACE-on-found into the ensureUser-seeded slot
    // via replaceReaderModel; 'absent' (no remote doc yet) KEEPS the local seed;
    // 'error' keeps the cache. Mirrors loadProfileFromFirestore's contract.
    loadReaderModelFromFirestore(u.uid, function (rmResult) {
      readerModelLoaded = true;   // F-DL3: load settled -> open the outgoing-write latch (all branches).
      if (rmResult.status === 'found') {
        ensureUser(u.uid);
        replaceReaderModel(u.uid, rmResult.data || {});
        if (window.views && window.views.renderRoute) {
          window.views.renderRoute();
        }
        console.log('loadReaderModelFromFirestore: merged remote reader-model doc');
      } else if (rmResult.status === 'absent') {
        console.log('loadReaderModelFromFirestore: no remote reader-model doc for uid, keeping cache');
      } else {
        console.warn('loadReaderModelFromFirestore: fetch failed, keeping cache', rmResult.error);
      }
      // F-DL3: flush a write deferred during the load window (post-merge on found; the local
      // model on absent/error). Mirrors the profile tail re-fire.
      if (readerModelWritePending && typeof getReaderModel === 'function') {
        readerModelWritePending = false;
        saveReaderModelToFirestore(u.uid, getReaderModel(u.uid), function () {});
      }
    });
    };   // L3.2 (j): end of l3Verdict -- the loaders above run only for a listed uid
    L3_RECHECK = function (done) {
      if (l3Rechecking) { return; }
      l3Rechecking = true;
      l3CheckAllowlist(u, function (v) {
        l3Rechecking = false;
        l3Verdict(v);
        if (typeof done === 'function') { done(v); }
      });
    };
    l3CheckAllowlist(u, l3Verdict);
  } else {
    L3_LIST_GATE = null;   // L3.2: signing out leaves the list screen
    L3_RECHECK = null;
    l3SignInSeq = l3SignInSeq + 1;   // L3.2b RT-R1: any verdict still in flight is now stale
    clearUserState();
    sv('praxis_user', null);
    // L3.2 RT-5a: after a non-owner's purge the in-memory state is seedless and marked
    // purged; saving it now would write that into the anon bucket and lose the signed-out
    // worked example for good. Re-read the anon bucket instead (it still holds the seed);
    // with no anon bucket yet, drop the marker so loadState mints it as for a first visit.
    if (state.seeds && state.seeds.pedagogyOfDesire && state.seeds.pedagogyOfDesire.purged === true &&
        typeof loadState === 'function') {
      if (ls('praxis_state_anon', null) === null) { delete state.seeds.pedagogyOfDesire; }
      loadState();
    }
    console.log('onAuthStateChanged: signed out');
    // Stage 14.3 Stage 4.2: repaint the current route so the UI reflects
    // the signed-out state immediately (e.g. the Account page falls back
    // to its sign-in prompt). typeof-guarded because renderRoute lives in
    // views.js, which loads AFTER integrations.js; the guard is belt-and-
    // suspenders since this callback only fires at runtime, by which point
    // views.js is loaded. Signed-IN branch deliberately left untouched --
    // its loader callbacks already drive the render; a repaint here would
    // risk a double-paint.
    if (typeof renderRoute === 'function') { renderRoute(); }
    // 6.2b.1: sign-out is a definitive end-of-session -- wipe the panel
    // body UNCONDITIONALLY (force=true) so a half-finished onboarding
    // transcript never survives for the next user, and reset the onboarding
    // session state so a later sign-in starts clean.
    if (window.YumiUI && typeof window.YumiUI.refreshPanelForAuth === 'function') {
      window.YumiUI.refreshPanelForAuth(true);
    }
  }
});

function signInWithGoogle() {
  var provider = new firebase.auth.GoogleAuthProvider();
  firebase.auth().signInWithPopup(provider).then(function (result) {
    var u = result.user;
    var userObj = {
      uid:         u.uid,
      displayName: u.displayName,
      email:       u.email,
      photoURL:    u.photoURL
    };
    sv('praxis_user', userObj);
    console.log('signInWithGoogle: success', userObj);
  }).catch(function (err) {
    console.warn('signInWithGoogle: error', err);
  });
}

function signOut() {
  firebase.auth().signOut().then(function () {
    clearUserState();
    sv('praxis_user', null);
    console.log('signOut: success');
  }).catch(function (err) {
    clearUserState();
    sv('praxis_user', null);
    console.warn('signOut: error', err);
  });
}

function getCurrentUser() {
  return ls('praxis_user', null);
}

// Firestore Stage 1: per-user book-doc read from /userBooks/{uid}.
// Single-arg callback in the fetchBookByIsbn house style; the
// result is a typed object distinguishing three outcomes:
//   { status: 'found',  data: <doc data> }   doc exists
//   { status: 'absent' }                     doc does not exist
//   { status: 'error',  error: <err> }       fetch failed
// The caller branches on result.status. Idempotent fire-once is
// guarded by a local 'done' flag, mirroring fetchBookByIsbn.
// firebase.firestore() is called per-use, matching the per-call
// firebase.auth() pattern elsewhere in this file; the compat SDK
// memoizes the handle internally so per-call has no perf cost.
function loadBooksFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadBooksFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userBooks')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Phase 0: apply a remote /userBooks doc onto local state -- the REPLACE
// merge formerly inline in the onAuthStateChanged 'found' branch, extracted
// so it is testable and so the pendingBookSync guard has one home. Returns
// true iff at least one coverUrl was rewritten (caller flushes back).
//
// GUARD (the data-loss fix): a local book id is deleted ONLY when it is BOTH
// absent from the remote doc AND not in pendingBookSync (= a genuine server-
// side delete of a previously-synced book). A pending id -- added locally by
// scan/bulk, not yet confirmed in Firestore -- is PRESERVED: its state.books
// record is kept and its id is unioned back into bookIds. When nothing is
// pending this is byte-for-byte the original REPLACE.
function mergeRemoteBookDoc(uid, data) {
  ensureUser(uid);
  var prevIds = state.userBooks[uid].bookIds.slice();
  var remoteIds = (data && data.bookIds) ? data.bookIds : [];
  var remoteBooks = (data && data.books) ? data.books : {};

  var remoteHas = {};
  var ri;
  for (ri = 0; ri < remoteIds.length; ri++) { remoteHas[remoteIds[ri]] = true; }

  // Stage 6: ids the user DELETED whose remote removal may still be in flight.
  // A remote doc read BEFORE the deletion propagated still lists them -- they
  // must NOT be copied back (resurrected). When the remote no longer lists a
  // pending-delete id, the removal is confirmed -> clear the pending mark.
  var delPend = (typeof getPendingBookDeletes === 'function') ? getPendingBookDeletes(uid) : [];
  var delSet = {}, dk, confirmedDeletes = [];
  for (dk = 0; dk < delPend.length; dk++) {
    delSet[delPend[dk]] = true;
    if (!remoteHas[delPend[dk]]) { confirmedDeletes.push(delPend[dk]); }
  }

  // Delete a previously-known local id ONLY if absent from remote AND not
  // pending-sync. Pending ids (unsynced local adds) are kept.
  var p;
  for (p = 0; p < prevIds.length; p++) {
    var pid = prevIds[p];
    if (state.books[pid] && !remoteHas[pid] && !isBookPending(uid, pid)) {
      delete state.books[pid];
    }
  }

  // 3.10i cover normalization stays on the remote payload, pre-copy.
  var coversNormalized = normalizeCoverUrlsToHttps(remoteBooks);

  // New index = remote set MINUS pending-deletes, then any still-pending local
  // add not already in remote -- preserving the unsynced book's shelf position.
  var nextIds = [];
  for (ri = 0; ri < remoteIds.length; ri++) {
    if (!delSet[remoteIds[ri]]) { nextIds.push(remoteIds[ri]); }
  }
  var pend = getPendingBookSync(uid);
  var pk;
  for (pk = 0; pk < pend.length; pk++) {
    var pendId = pend[pk];
    if (!remoteHas[pendId] && !delSet[pendId] && state.books[pendId]) {
      nextIds.push(pendId);
    }
  }
  state.userBooks[uid].bookIds = nextIds;

  // Remote wins for synced ids; a pending-delete id is SKIPPED (not resurrected)
  // and any stray local copy of it is dropped; pending-add ids keep their local
  // record.
  var r;
  for (r = 0; r < remoteIds.length; r++) {
    var rbid = remoteIds[r];
    if (delSet[rbid]) {
      if (state.books[rbid]) { delete state.books[rbid]; }
      continue;
    }
    if (remoteBooks[rbid]) {
      state.books[rbid] = remoteBooks[rbid];
    }
  }

  // Stage 6: removals the remote has now dropped are confirmed -> stop guarding.
  if (confirmedDeletes.length > 0 && typeof clearPendingBookDelete === 'function') {
    clearPendingBookDelete(uid, confirmedDeletes);
  }
  // Phase 1 footgun fix: backfill schema fields AFTER the wholesale remote
  // copy, on the MERGED state.books -- so a remote record arriving without the
  // Phase-1 fields (pageCount/publisher/year/description/rating/dateRead, plus
  // tradition/traditionOverride) is completed in place, and a remote payload
  // that lacks a field cannot strip it post-copy. Also covers the pending-only
  // local records preserved above. (Was ensureBookFieldsAll(remoteBooks) pre-copy.)
  ensureBookFieldsAll(state.books);
  return coversNormalized;
}

// Firestore Stage 2: build the per-user book-doc payload from
// current state. Mirrors the denormalized single-doc model the
// Stage 1 read already consumes:
//   { schemaVersion, bookIds: [...], books: { bookId: {...} },
//     updatedAt: <serverTimestamp> }
// The books map is FILTERED to only this uid's bookIds, NOT the
// whole global state.books -- the doc is per-user. ensureUser is
// not called here because the caller (saveState) only fires when
// a book mutation has occurred, which itself ran through code
// that already seeded state.userBooks[uid] via ensureUser.
// updatedAt uses firebase.firestore.FieldValue.serverTimestamp()
// so the server stamps the write time -- robust against client
// clock skew.
function buildUserBookDoc(uid) {
  var bookIds = (state.userBooks &&
                 state.userBooks[uid] &&
                 state.userBooks[uid].bookIds)
    ? state.userBooks[uid].bookIds.slice()
    : [];
  var books = {};
  var i;
  for (i = 0; i < bookIds.length; i++) {
    var bid = bookIds[i];
    if (state.books && state.books[bid]) {
      books[bid] = state.books[bid];
    }
  }
  return {
    schemaVersion: state.SCHEMA_VERSION,
    bookIds:       bookIds,
    books:         books,
    updatedAt:     firebase.firestore.FieldValue.serverTimestamp()
  };
}

// Firestore Stage 2: per-user book-doc write to /userBooks/{uid}.
// .set() is a full-doc overwrite -- matches the denormalized
// single-doc model and the REPLACE read semantics from Stage 1.
// Fire-and-forget by contract: the caller (saveState) does NOT
// block on this, does NOT mutate state in the callback, does NOT
// trigger a re-render. localStorage is the synchronous durability
// guarantee; this is a best-effort remote mirror.
// Single-arg typed callback in the house style:
//   { status: 'ok' }                         success
//   { status: 'error', error: <err> }        failure
// Idempotent fire-once via a local done flag, same as
// loadBooksFromFirestore and fetchBookByIsbn.
function saveBooksToFirestore(uid, payload, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveBooksToFirestore: missing uid') });
    return;
  }
  // F-DL2: block the OUTGOING write until the books load has settled (see the
  // latch block up top). Writing now would .set()-overwrite the remote doc with
  // a pre-load LOCAL subset, destroying remote-only books. Re-mark dirty so the
  // existing saveState retry re-runs post-merge; return WITHOUT writing or firing
  // the callback. Orthogonal to pendingBookSync (which guards the incoming merge).
  if (!booksLoaded) {
    if (typeof markBooksDirty === 'function') { markBooksDirty(); }
    return;
  }
  try {
    firebase.firestore()
      .collection('userBooks')
      .doc(uid)
      .set(payload)
      .then(function () {
        finish({ status: 'ok' });
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 14.3 Stage 1: per-user profile-doc read from /userProfiles/{uid}.
// Typed callback in the loadBooksFromFirestore house style -- found /
// absent / error. REPLACE-on-read contract: the caller overwrites the
// local profile cache with the remote doc on 'found'; on 'absent' (a
// fresh account with no remote doc yet) the local cache is KEPT, not
// cleared. Idempotent fire-once via a local done flag.
function loadProfileFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadProfileFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userProfiles')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// L3.2 (j) THE ALLOWLIST CHECK. Reads betaAllowlist/{uid}, then -- only if that is
// absent -- betaAllowlist/{lowercased email} (uid first; ruled 25 Oct). Calls back once:
//   { status:'ok', owner, source:'list' }   an entry exists (owner = its seed:true)
//   { status:'not-listed' }                 BOTH reads answered "no such entry"
//   { status:'ok', owner, source:'cache' }  a read failed, but this device saw this
//                                           uid pass before (F-J1's allowOk stamp)
//   { status:'offline' }                    a read failed, it never passed here, and
//                                           the device is offline (navigator.onLine)
//   { status:'list-error' }                 the same, but the device is online (L3.2b)
// A pass stamps allowOk (+ the owner bit) per uid on this device, so a later offline
// launch is let in by uid. The client never writes the list (the rules forbid it).
function l3CheckAllowlist(fbUser, cb) {
  var uid = fbUser && fbUser.uid;
  var email = (fbUser && typeof fbUser.email === 'string') ? fbUser.email.toLowerCase() : '';
  var done = false;
  function finish(v) { if (done) { return; } done = true; cb(v); }
  function pass(doc) {
    var owner = !!(doc && doc.data && doc.data() && doc.data().seed === true);
    sv('praxis_allow_ok_' + uid, 1);
    sv('praxis_seed_owner_' + uid, owner ? 1 : 0);
    finish({ status: 'ok', owner: owner, source: 'list' });
  }
  function failed(err) {
    console.warn('l3CheckAllowlist: could not read the list', err && err.code);
    if (ls('praxis_allow_ok_' + uid, 0)) {
      finish({ status: 'ok', owner: !!ls('praxis_seed_owner_' + uid, 0), source: 'cache' });
    } else {
      // L3.2b (F-L3.2-c): "You're offline." only when the device IS offline; any other
      // failure to read the list (permission, rules not yet published, quota, a server
      // error) is "Couldn't check the list".
      var offline = (typeof navigator !== 'undefined' && navigator.onLine === false);
      finish({ status: offline ? 'offline' : 'list-error' });
    }
  }
  // A definite "no" also clears a stale pass stamp, so a reader taken off the list is
  // not let in later from the cache (RT-11).
  function notListed() { sv('praxis_allow_ok_' + uid, null); finish({ status: 'not-listed' }); }
  if (!uid) { finish({ status: 'not-listed' }); return; }
  // The email key counts only for a VERIFIED email -- the same rule as onList() in
  // firestore.rules, so the client never admits a reader the rules then deny.
  if (fbUser.emailVerified !== true) { email = ''; }
  try {
    var col = firebase.firestore().collection('betaAllowlist');
    col.doc(uid).get().then(function (d1) {
      if (d1 && d1.exists) { pass(d1); return; }
      if (!email) { notListed(); return; }
      col.doc(email).get().then(function (d2) {
        if (d2 && d2.exists) { pass(d2); return; }
        notListed();
      }).catch(failed);
    }).catch(failed);
  } catch (e) {
    failed(e);
  }
}
// L3.2: the offline card re-asks the list when the connection comes back -- L3.2b:
// through the same re-ask as Try again (no reload).
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('online', function () {
    if (L3_LIST_GATE !== 'offline' && L3_LIST_GATE !== 'list-error') { return; }
    if (typeof L3_RECHECK === 'function') { L3_RECHECK(); }
  });
}

// Stage 14.3 Stage 1: per-user profile-doc write to /userProfiles/{uid}.
// .set() is a full-doc overwrite, matching the single-doc model and the
// REPLACE read semantics above. Single-arg typed callback in the house
// style: { status: 'ok' } / { status: 'error', error }. Idempotent
// fire-once via a local done flag.
function saveProfileToFirestore(uid, profile, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveProfileToFirestore: missing uid') });
    return;
  }
  // F-DL3: block the OUTGOING write until the profile load has settled (see the latch block
  // up top). A premature write of the fresh-device default profile would .set()-overwrite
  // remote penName/tagline/values. THE VARIANT (vs the 6 dirty-flag latches): there is no
  // dirty flag to re-fire this, so mark a write-pending flag and FIRE the callback with
  // {status:'deferred'} -- the 2 r-inspecting callers fall to their "Saved locally -- sync
  // will retry" else branch; the load-cb tail re-fires post-merge.
  if (!profileLoaded) {
    profileWritePending = true;
    finish({ status: 'deferred' });
    return;
  }
  try {
    firebase.firestore()
      .collection('userProfiles')
      .doc(uid)
      .set(buildUserProfileDoc(uid, profile, _fsServerStamp))   // P1 Item 3: the ONE profile payload (export uses it too)
      .then(function () {
        finish({ status: 'ok' });
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// yumi-intelligence Stage I: per-user reader-model doc read from
// /userReaderModel/{uid}. Same typed found/absent/error contract + REPLACE-on-
// found / KEEP-on-absent semantics as loadProfileFromFirestore. The reader-model
// data (named threads + a prose reading profile) is the reader's, fully
// visible/editable; this loader hydrates it on sign-in. Idempotent fire-once.
function loadReaderModelFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadReaderModelFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userReaderModel')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// yumi-intelligence Stage I: per-user reader-model doc write to
// /userReaderModel/{uid}. .set() is a full-doc overwrite, matching the single-
// doc model + the REPLACE read above. Stores the locked shape (threads + prose
// profile + the model's own numeric updatedAt) plus a server-stamped syncedAt
// marker. Single-arg typed callback in the house style. Idempotent fire-once.
function saveReaderModelToFirestore(uid, model, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveReaderModelToFirestore: missing uid') });
    return;
  }
  // F-DL3: block the outgoing write until the reader-model load has settled (see the latch
  // block up top). Same variant as profile: no dirty flag, so mark write-pending + FIRE
  // {status:'deferred'} (this fn's callers are no-op, so firing it is harmless) + return;
  // the load-cb tail re-fires post-merge.
  if (!readerModelLoaded) {
    readerModelWritePending = true;
    finish({ status: 'deferred' });
    return;
  }
  try {
    firebase.firestore()
      .collection('userReaderModel')
      .doc(uid)
      .set(buildUserReaderModelDoc(uid, model, _fsServerStamp))   // P1 Item 3: the ONE reader-model payload (export uses it too)
      .then(function () {
        finish({ status: 'ok' });
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// P1 Item 2 (2026-09-03): ACCOUNT DELETION, END TO END. Replaces the Stage 14.3
// definition that deleted the data FIRST and then tried the auth record — on
// `auth/requires-recent-login` it signed out with a live login and no data,
// the exact outcome the brief forbids — and that omitted userArtifacts and every
// social projection. Ruled order (P1 R2.3, go-ahead):
//
//   0. the caller has ALREADY offered the export (Item 3) — this function does
//      not know or care whether it was taken;
//   1. RE-AUTHENTICATE FIRST (reauthenticateWithPopup, Google — the only wired
//      provider). Abort cleanly on any refusal: data intact, session live,
//      { status:'error', phase:'reauth' };
//   2. capture the uid to a LOCAL var (never re-read praxis_user mid-flow);
//   3. ONE ATOMIC BATCH over everything under the uid — the 9 private docs
//      (userBooks, userArcs, userNotebook, userSubTheories, userProfiles,
//      userThemes, userReaderModel, userArtifacts, userLensOffers [L4.2]), aiUsage/{uid} (the AI
//      ceiling counter, owner-DELETE only by rule), publicProfiles/{uid},
//      publishedArcs where authorUid == uid, follows where followerUid == uid
//      AND where targetUid == uid, buildOns where fromUid == uid. Firestore
//      batches cap at 500 writes; a real account is 10 fixed docs + a few
//      dozen edges/arcs, so one batch holds it; the batch is CHUNKED at 400
//      anyway (each chunk atomic, the whole run idempotent — a re-run finds
//      nothing and completes). Any failure here → { status:'error',
//      phase:'firestore' }: nothing local is touched, the session stays live,
//      the reader can retry.
//   4. DELETE THE AUTH USER. If THIS fails after the batch succeeded, the
//      LOCAL data is deliberately left intact AND is re-uploaded at once and
//      AWAITED (restoreCloudFromLocal: the eight save functions called directly,
//      each its own job, the callback of every one waited for before the panel
//      hears the result — the load-side 'absent' branches never push on their
//      own, so recovery is an explicit, settled push, not a hope) —
//      and the reader is told exactly that: { status:'error', phase:'auth',
//      recoverable:true }. Local wipe comes AFTER a successful auth delete,
//      never before.
//   5. WIPE LOCAL: every localStorage key that carries this uid (a suffix /
//      infix sweep — praxis_state_<uid>, every praxis_pending_*_<uid>,
//      praxis_merge_tombstones_<uid>, praxis_nb_gather_<uid>,
//      praxis_nb_draft_<uid>_*, praxis_scan_draft_<uid>,
//      praxis_firstshelf_offer_<uid>, and any key a later build adds with the
//      uid in its name), this uid's entry in praxis_yumi_noticed, the global
//      per-device caches / budgets / cooldowns (wiped whole: they hold no
//      prose), and the notebook photos this uid's entries reference — deleted
//      PER RECORD from IndexedDB (never deleteDatabase: another account on a
//      shared device keeps its photos). Then praxis_user and the in-memory
//      maps.
//   6. sign out (the observer sees no user) → callback({ status:'deleted' });
//      the caller lands on #deleted.
//
// progress(phase) is called with 'reauth' | 'cloud' | 'login' | 'local' as each
// phase begins, so the surface can show honest progress.
function deleteAccount(callback, progress) {
  var done = false;
  function finish(r) { if (done) { return; } done = true; if (typeof callback === 'function') { callback(r); } }
  function phase(p) { if (typeof progress === 'function') { try { progress(p); } catch (e) {} } }
  var u = getCurrentUser();
  if (!u || !u.uid) { finish({ status: 'error', phase: 'reauth', error: new Error('no signed-in user') }); return; }
  var uid = u.uid;                                   // captured ONCE
  var authUser = firebase.auth().currentUser;
  if (!authUser || authUser.uid !== uid) { finish({ status: 'error', phase: 'reauth', error: new Error('auth user missing or mismatched') }); return; }

  // FB-1a: NOT while one of the six sign-in loads is in flight or has a retry
  // registered (fb1aUnfinished). A retry landing in the middle of a deletion
  // would answer 'absent', open its latch, and push this device's copy back
  // under a uid that is being removed. Nothing has been touched at this point,
  // so the reader is told exactly that, through the existing 'firestore'
  // message. What this does NOT cover: a uid still waiting at the invite list
  // has started no load, so the guard passes and the deletion runs as it did
  // before FB-1a.
  if (typeof fb1aUnfinished === 'function' && fb1aUnfinished()) {
    finish({ status: 'error', phase: 'firestore', error: new Error('your library has not finished loading on this device') });
    return;
  }

  // 1. re-auth FIRST.
  phase('reauth');
  var provider = new firebase.auth.GoogleAuthProvider();
  authUser.reauthenticateWithPopup(provider).then(function () {
    // 2+3. the atomic batch. Y4a: a deep read still going would write its reading, with the three answers, back after it.
    // Y4b: and the server is told to drop what it still holds of one, while this login can still say so (5 seconds at most).
    return (typeof talkHalt === 'function') ? talkHalt(uid) : null;
  }, function (err) {
    throw { phase: 'reauth', error: err };
  }).then(function () {
    phase('cloud');
    return deleteAccountCloudData(uid);
  }).then(function () {
    // 4. the auth record.
    phase('login');
    return authUser.delete().then(function () {}, function (err) {
      // The cloud record is gone but the login (and this device's copy) remain:
      // RE-UPLOAD the local record NOW, while the fresh re-auth token is valid,
      // so "recoverable" is a thing that happened, not a hope (red-team: the
      // load-side 'absent' branches never push on their own -- only a dirty
      // flag does, so mark every collection dirty and save).
      // AWAITED (red-team pass 2): the panel must not invite a retry while the
      // re-upload is still in flight, or a second run could delete the docs and
      // then have the first run's late writes land under a dead uid.
      return restoreCloudFromLocal(uid).then(function () {
        throw { phase: 'auth', error: err, recoverable: true };
      });
    });
  }).then(function () {
    // 5. local, only now.
    phase('local');
    return wipeAccountLocal(uid);
  }).then(function () {
    // 6. the observer will see no user; make the cache agree immediately.
    sv('praxis_user', null);
    return firebase.auth().signOut().then(function () {}, function () {});
  }).then(function () {
    finish({ status: 'deleted', uid: uid });
  }, function (fail) {
    var f = (fail && fail.phase) ? fail : { phase: 'firestore', error: fail };
    finish({ status: 'error', phase: f.phase, error: f.error, recoverable: !!f.recoverable,
             partial: (typeof f.committed === 'number') ? f.committed : 0 });   // docs already removed before a mid-way failure
  });
}

// Every Firestore document under uid, in chunked atomic batches. Resolves when
// all chunks commit; rejects on the first failure (nothing local touched).
function deleteAccountCloudData(uid) {
  var db = firebase.firestore();
  var refs = [];
  var privateCollections = ['userBooks', 'userArcs', 'userNotebook', 'userSubTheories',
                            'userProfiles', 'userThemes', 'userReaderModel', 'userArtifacts',
                            'userLensOffers'];   // L4.2 (lens-contract §5)
  var i;
  for (i = 0; i < privateCollections.length; i++) { refs.push(db.collection(privateCollections[i]).doc(uid)); }
  refs.push(db.collection('aiUsage').doc(uid));
  refs.push(db.collection('publicProfiles').doc(uid));
  function collect(q) {
    return q.get().then(function (snap) { snap.forEach(function (d) { refs.push(d.ref); }); });
  }
  return collect(db.collection('publishedArcs').where('authorUid', '==', uid))
    .then(function () { return collect(db.collection('follows').where('followerUid', '==', uid)); })
    .then(function () { return collect(db.collection('follows').where('targetUid', '==', uid)); })
    .then(function () { return collect(db.collection('buildOns').where('fromUid', '==', uid)); })
    .then(function () {
      // chunked atomic batches (Firestore caps a batch at 500 writes).
      var chunks = [], c = [], k;
      for (k = 0; k < refs.length; k++) { c.push(refs[k]); if (c.length === 400) { chunks.push(c); c = []; } }
      if (c.length) { chunks.push(c); }
      // Each chunk is atomic; ACROSS chunks it is not -- a failure after an earlier
      // chunk committed reports how many docs are already gone (`committed`), so
      // the surface never says "nothing was deleted" when something was. A re-run
      // finishes the rest (idempotent).
      var p = Promise.resolve(), committed = 0;
      for (k = 0; k < chunks.length; k++) {
        (function (chunk) {
          p = p.then(function () {
            var batch = db.batch(), j;
            for (j = 0; j < chunk.length; j++) { batch['delete'](chunk[j]); }
            return batch.commit().then(function () { committed = committed + chunk.length; });
          });
        })(chunks[k]);
      }
      return p.then(function () { return refs.length; }, function (err) {
        throw { phase: 'firestore', error: err, committed: committed };
      });
    });
}

// After the cloud record was removed but the Auth delete FAILED: push the local
// record straight back up. Every collection's outgoing write is dirty-flag
// driven and latch-gated on its load having succeeded (F-DL1; FB-1a). deleteAccount
// refuses to start while one of the six loads is in flight or failing (fb1aUnfinished),
// so in a session that has started its loads every latch is open here; the re-auth that just succeeded means the token is
// fresh. Profile + reader model have no dirty flag and are saved directly.
function restoreCloudFromLocal(uid) {
  var jobs = [];
  // Each collection is its own job with its own try -- one builder throwing
  // cannot stop the others (red-team pass 2, note 5) -- and each resolves when
  // its save callback fires (ok / deferred / error alike), so the caller can
  // WAIT for every write to settle before it reports.
  function job(fn, payloadFn) {
    jobs.push(new Promise(function (resolve) {
      var settled = false;
      function done() { if (!settled) { settled = true; resolve(true); } }
      try {
        if (typeof fn !== 'function') { done(); return; }
        fn(uid, payloadFn(), done);
      } catch (e) { console.warn('restoreCloudFromLocal: ', e && e.message); done(); }
    }));
  }
  job(typeof saveBooksToFirestore === 'function' ? saveBooksToFirestore : null,             function () { return buildUserBookDoc(uid); });
  job(typeof saveArcsToFirestore === 'function' ? saveArcsToFirestore : null,               function () { return buildUserArcsDoc(uid); });
  job(typeof saveNotebookToFirestore === 'function' ? saveNotebookToFirestore : null,       function () { return buildUserNotebookDoc(uid); });
  job(typeof saveSubTheoriesToFirestore === 'function' ? saveSubTheoriesToFirestore : null, function () { return buildUserSubTheoriesDoc(uid); });
  job(typeof saveThemesToFirestore === 'function' ? saveThemesToFirestore : null,           function () { return buildUserThemesDoc(uid); });
  job(typeof saveLensOffersToFirestore === 'function' ? saveLensOffersToFirestore : null,   function () { return buildUserLensOffersDoc(uid); });   // L4.2
  job(typeof saveArtifactsToFirestore === 'function' ? saveArtifactsToFirestore : null,     function () { return buildUserArtifactsDoc(uid); });
  job(typeof saveProfileToFirestore === 'function' ? saveProfileToFirestore : null,         function () { return getProfile(uid); });
  job(typeof saveReaderModelToFirestore === 'function' ? saveReaderModelToFirestore : null, function () { return (typeof getReaderModel === 'function') ? getReaderModel(uid) : null; });
  return Promise.all(jobs);
}

// The list of localStorage keys this uid owns, by INSPECTION of the store —
// never a hand-kept list, so a key a later build introduces with the uid in its
// name is swept too. Global per-device keys (caches / budgets / cooldowns / view
// prefs) are listed explicitly; they hold no prose.
var ACCOUNT_GLOBAL_KEYS = [
  'praxis_yumi_gate_budget', 'praxis_yumi_router_budget', 'praxis_yumi_web_budget',
  'praxis_yumi_profile_budget', 'praxis_tts_budget', 'praxis_scan_shelf_budget',
  'praxis_yumi_web_cache', 'praxis_yumi_web_cooldown', 'praxis_yumi_scan_cooldown',
  'praxis_yumi_profile_cooldown', 'praxis_yumi_last_greeting_idx', 'praxis_yumi_open',
  'praxis_publish_identity', 'praxis_sanitized_arcs', 'praxis_arc_tidy', 'praxis_commons_exits',
  'praxis_constellation_palette', 'praxis_shelf_view',
  // L4.4: the sky's per-device keys (the switch, its two toggles, the gate readout)
  'praxis_sky', 'praxis_sky_threads', 'praxis_sky_names', 'praxis_sky_stats', 'praxis_you_catnames',
  'praxis_shelf_grouping', 'praxis_arcs_sort', 'praxis_arc_view_mode', 'praxis_st_marginalia_on',
  'praxis_st_faint_on', 'praxis_state',
  // red-team-found globals with no uid in their name: account-linked dismissals,
  // the Yumi hand flag, the measure.js first-seen/activated stamps
  'praxis_portrait_dismissed', 'praxis_yumi_hand', 'praxis_m_first_seen', 'praxis_m_activated', 'praxis_m_counts', 'praxis_m_errors',
  // L1.1 (red-team W3, ruled 28 Oct): the Night · Day choice -- a display pref, like praxis_shelf_view
  'praxis_mood'
];
function accountLocalKeysFor(uid) {
  var keys = [], i, k;
  try {
    for (i = 0; i < localStorage.length; i++) {
      k = localStorage.key(i);
      if (typeof k === 'string' && k.indexOf('_' + uid) !== -1) { keys.push(k); }
    }
  } catch (e) {}
  return keys;
}
// Resolves when every local trace is gone. Photos: the ids this uid's entries
// reference are read from state BEFORE the maps are cleared, then deleted one
// record at a time.
function wipeAccountLocal(uid) {
  var imageIds = [], em = state.notebookEntries || {}, k, e, i;
  for (k in em) {
    if (!Object.prototype.hasOwnProperty.call(em, k) || !em[k]) { continue; }
    e = em[k];
    if (e.userId === uid && e.images instanceof Array) {
      for (i = 0; i < e.images.length; i++) { if (e.images[i] && (e.images[i].idbKey || e.images[i].id)) { imageIds.push(e.images[i].idbKey || e.images[i].id); } }
    }
  }
  return new Promise(function (resolve) {
    function afterPhotos() {
      var keys = accountLocalKeysFor(uid);
      for (i = 0; i < keys.length; i++) { try { localStorage.removeItem(keys[i]); } catch (e1) {} }
      for (i = 0; i < ACCOUNT_GLOBAL_KEYS.length; i++) { try { localStorage.removeItem(ACCOUNT_GLOBAL_KEYS[i]); } catch (e2) {} }
      var noticed = ls('praxis_yumi_noticed', null);
      if (noticed && typeof noticed === 'object' && Object.prototype.hasOwnProperty.call(noticed, uid)) { delete noticed[uid]; sv('praxis_yumi_noticed', noticed); }
      clearUserState();
      resolve(true);
    }
    if (imageIds.length === 0 || typeof nbPhotoIdbDelete !== 'function') { afterPhotos(); return; }
    var n = 0;
    function next() {
      if (n >= imageIds.length) { afterPhotos(); return; }
      var id = imageIds[n]; n++;
      nbPhotoIdbDelete(id, next, next);
    }
    next();
  });
}

// Stage 14.1a (workspace sync): per-user arc-doc read from
// /userArcs/{uid}. Typed callback in the loadBooksFromFirestore house
// style -- found / absent / error. Idempotent fire-once via a local
// done flag. firebase.firestore() per-use, matching firebase.auth().
function loadArcsFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadArcsFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userArcs')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 14.1a: build the per-user arc-doc payload. Denormalized
// single-doc model: { schemaVersion, arcs: { arcId: {...} }, updatedAt }.
// FILTERED to records whose arc.userId === uid -- arcs carry their owner
// directly (state.js createArc), so unlike books there is no separate
// per-uid index to consult. serverTimestamp() stamps server write time.
function buildUserArcsDoc(uid) {
  var arcs = {};
  var aid;
  if (state.arcs) {
    for (aid in state.arcs) {
      if (Object.prototype.hasOwnProperty.call(state.arcs, aid)) {
        var arc = state.arcs[aid];
        if (arc && arc.userId === uid) {
          arcs[aid] = arc;
        }
      }
    }
  }
  return {
    schemaVersion: state.SCHEMA_VERSION,
    arcs:          arcs,
    updatedAt:     firebase.firestore.FieldValue.serverTimestamp()
  };
}

// Stage 14.1a: per-user arc-doc write to /userArcs/{uid}. .set() is a
// full-doc overwrite -- matches the denormalized model and REPLACE read
// semantics. Fire-and-forget: caller (saveState) does not block, does
// not mutate state in the callback, does not re-render. Typed callback,
// idempotent fire-once.
function saveArcsToFirestore(uid, payload, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveArcsToFirestore: missing uid') });
    return;
  }
  // F-DL1: block the OUTGOING write until this collection's sign-in load has
  // settled (see the latch block up top). Writing now would .set()-overwrite
  // the remote doc with a pre-load LOCAL subset, destroying remote-only records.
  // Re-mark dirty so the existing saveState retry re-runs post-merge; return
  // WITHOUT writing or firing the callback (keeps saveState's clean-console path).
  if (!arcsLoaded) {
    if (typeof markArcsDirty === 'function') { markArcsDirty(); }
    return;
  }
  try {
    firebase.firestore()
      .collection('userArcs')
      .doc(uid)
      .set(payload)
      .then(function () {
        finish({ status: 'ok' });
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 14.1b (workspace sync): per-user notebook-doc read from
// /userNotebook/{uid}. Same typed-callback contract as the arc/book
// loaders -- found / absent / error, idempotent fire-once.
function loadNotebookFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadNotebookFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userNotebook')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 14.1b: build the per-user notebook-doc payload. Denormalized
// single-doc model: { schemaVersion, notebookEntries: { entryId: {...} },
// updatedAt }. FILTERED to entries whose entry.userId === uid -- entries
// carry their owner directly (both creators set userId), so like arcs
// there is no separate per-uid index. serverTimestamp() stamps write time.
function buildUserNotebookDoc(uid) {
  var entries = {};
  var eid;
  if (state.notebookEntries) {
    for (eid in state.notebookEntries) {
      if (Object.prototype.hasOwnProperty.call(state.notebookEntries, eid)) {
        var entry = state.notebookEntries[eid];
        if (entry && entry.userId === uid) {
          entries[eid] = entry;
        }
      }
    }
  }
  return {
    schemaVersion:  state.SCHEMA_VERSION,
    notebookEntries: entries,
    updatedAt:      firebase.firestore.FieldValue.serverTimestamp()
  };
}

// Stage 14.1b: per-user notebook-doc write to /userNotebook/{uid}.
// .set() full-doc overwrite, fire-and-forget, typed callback,
// idempotent fire-once -- identical contract to saveArcsToFirestore.
function saveNotebookToFirestore(uid, payload, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveNotebookToFirestore: missing uid') });
    return;
  }
  // F-DL1: block the outgoing write until the notebook load has settled (see
  // the latch block up top). Re-mark dirty so saveState retries post-merge.
  if (!notebookLoaded) {
    if (typeof markNotebookDirty === 'function') { markNotebookDirty(); }
    return;
  }
  try {
    firebase.firestore()
      .collection('userNotebook')
      .doc(uid)
      .set(payload)
      .then(function () {
        finish({ status: 'ok' });
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 14.1c (workspace sync): per-user sub-theory-doc read from
// /userSubTheories/{uid}. Same typed-callback contract as the other
// loaders -- found / absent / error, idempotent fire-once.
function loadSubTheoriesFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadSubTheoriesFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userSubTheories')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 14.1c: build the per-user sub-theory-doc payload. Denormalized
// single-doc model: { schemaVersion, subTheories: { id: {...} }, updatedAt }.
// Ownership is TRANSITIVE -- sub-theories carry no userId, only arcId, so a
// record is "this user's" iff its parent arc exists AND that arc.userId ===
// uid. An orphaned sub-theory (parent arc deleted) resolves to no owner and
// is intentionally dropped from the doc (deferred: cascade-delete).
function buildUserSubTheoriesDoc(uid) {
  var subTheories = {};
  var sid;
  if (state.subTheories) {
    for (sid in state.subTheories) {
      if (Object.prototype.hasOwnProperty.call(state.subTheories, sid)) {
        var st = state.subTheories[sid];
        if (st && st.userId === uid) {
          subTheories[sid] = st;
        }
      }
    }
  }
  return {
    schemaVersion: state.SCHEMA_VERSION,
    subTheories:   subTheories,
    updatedAt:     firebase.firestore.FieldValue.serverTimestamp()
  };
}

// Stage 14.1c: per-user sub-theory-doc write to /userSubTheories/{uid}.
// .set() full-doc overwrite, fire-and-forget, typed callback, idempotent
// fire-once -- identical contract to saveArcsToFirestore.
function saveSubTheoriesToFirestore(uid, payload, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveSubTheoriesToFirestore: missing uid') });
    return;
  }
  // F-DL1: block the outgoing write until the sub-theory load has settled (see
  // the latch block up top). Re-mark dirty so saveState retries post-merge.
  if (!subTheoriesLoaded) {
    if (typeof markSubTheoriesDirty === 'function') { markSubTheoriesDirty(); }
    return;
  }
  try {
    firebase.firestore()
      .collection('userSubTheories')
      .doc(uid)
      .set(payload)
      .then(function () {
        finish({ status: 'ok' });
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 7 (manual themes): per-user theme-overlay doc at /userThemes/{uid}.
// Same typed-callback contract as the other loaders -- found / absent /
// error, idempotent fire-once.
function loadThemesFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadThemesFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userThemes')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      }, function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// Stage 7: build the per-user theme-overlay payload. Denormalized single-doc
// model: { schemaVersion, userThemes: { id: {...} }, updatedAt }. Ownership is
// DIRECT (theme.userId === uid), mirroring userArcs.
function buildUserThemesDoc(uid) {
  var userThemes = {};
  var tid;
  if (state.userThemes) {
    for (tid in state.userThemes) {
      if (Object.prototype.hasOwnProperty.call(state.userThemes, tid)) {
        var th = state.userThemes[tid];
        if (th && th.userId === uid) {
          userThemes[tid] = th;
        }
      }
    }
  }
  return {
    schemaVersion: state.SCHEMA_VERSION,
    userThemes:    userThemes,
    updatedAt:     firebase.firestore.FieldValue.serverTimestamp()
  };
}

// Stage 7: per-user theme-doc write to /userThemes/{uid}. .set() full-doc
// overwrite, fire-and-forget, typed callback, idempotent fire-once --
// identical contract to saveSubTheoriesToFirestore.
function saveThemesToFirestore(uid, payload, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveThemesToFirestore: missing uid') });
    return;
  }
  // F-DL1: block the outgoing write until the theme load has settled (see the
  // latch block up top). Re-mark dirty so saveState retries post-merge.
  if (!themesLoaded) {
    if (typeof markThemesDirty === 'function') { markThemesDirty(); }
    return;
  }
  try {
    firebase.firestore()
      .collection('userThemes')
      .doc(uid)
      .set(payload)
      .then(function () {
        finish({ status: 'ok' });
      }, function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// L4.2: /userLensOffers/{uid} -- the same typed-callback contract as the theme
// loader (found / absent / error, fire-once).
function loadLensOffersFromFirestore(uid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; callback(result); }
  if (!uid) { finish({ status: 'error', error: new Error('loadLensOffersFromFirestore: missing uid') }); return; }
  try {
    firebase.firestore().collection('userLensOffers').doc(uid).get()
      .then(function (doc) {
        if (doc && doc.exists) { finish({ status: 'found', data: doc.data() }); }
        else { finish({ status: 'absent' }); }
      }, function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// L4.2: settle a /userLensOffers load into the uid's bucket (the ONE merge, called
// from the sign-in loader only). found: REPLACE with the remote offers, keeping
// local offers still pending sync (FX-1) and skipping pending deletes (FX-1c);
// lastReadAt takes the later of the two. Rule 4: the latch opens on found or
// absent ONLY -- on error it stays shut and the local copy waits.
// quiet (Y4b): the talk's look before each step it sends. The reader may be typing in any room, so the page is not drawn again.
function applyLensOffersLoad(uid, loResult, quiet) {
  if (!uid || !loResult || (loResult.status !== 'found' && loResult.status !== 'absent')) {
    console.warn('loadLensOffersFromFirestore: fetch failed; offers stay local, writes held (rule 4)', loResult ? loResult.error : null);
    // L4c flip (F1): an ERRORED load for the reader signed in now is remembered, and -- only when
    // this device holds offers to redraw -- the page is drawn again, so an unread offer shows the
    // failure line with Try again instead of the waiting line. The latch stays shut (rule 4).
    if (uid && loResult && loResult.status === 'error') {
      var loErrCur = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
      if (loErrCur && loErrCur.uid === uid) {
        lensOffersLoadFailed = true;
        var loErrDoc = lensOffersDoc(uid), loErrAny = false, le;
        for (le in loErrDoc.offers) { if (loErrDoc.offers.hasOwnProperty(le)) { loErrAny = true; break; } }
        if (loErrAny && window.views && window.views.renderRoute) { window.views.renderRoute(); }
      }
    }
    return false;
  }
  // A stale in-flight read for a PREVIOUS account (the F-DL5 family) must never open this
  // account's latch: settle only for the uid that is signed in now.
  var loCur = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!loCur || loCur.uid !== uid) {
    console.warn('loadLensOffersFromFirestore: stale result for a different uid -- ignored');
    return false;
  }
  var loDoc = lensOffersDoc(uid), loKeptLocal = 0;
  if (loResult.status === 'absent') {
    for (var la in loDoc.offers) { if (loDoc.offers.hasOwnProperty(la)) { loKeptLocal++; } }   // seeded locally before the cloud doc existed
    loKeptLocal += loDoc.readings.length;   // Y2b: readings kept before the cloud doc existed
  }
  if (loResult.status === 'found') {
    var loData = loResult.data || {};
    var loRemote = (loData.offers && typeof loData.offers === 'object') ? loData.offers : {};
    // Y3 (ruled 23 Dec 2026; state.js has the rule, a b c): this device's marks are folded into the cloud's copy of each
    // reading both hold, before the readings join as today. A deep lens forgotten here stays out of the list unless another
    // device decided it again after this device's own mark (loOwn, read before the fold; one forgotten or undone here since
    // v3.363 has an 'open' mark, so its own date counts too).
    var loRemR = Array.isArray(loData.readings) ? loData.readings : [], loOwn = {}, lm, ln, lq, lo;
    for (lm = 0; lm < loDoc.readings.length; lm++) {
      lq = loDoc.readings[lm];
      for (ln = 0; lq && Array.isArray(lq.lenses) && ln < lq.lenses.length; ln++) {
        lo = lensDeepMarkOf(lq.lenses[ln]);
        loOwn['loff_d_' + lensDeepId(lq.id, ln)] = lo ? lo.at : 0;
      }
      for (ln = 0; ln < loRemR.length; ln++) {
        if (lq && loRemR[ln] && loRemR[ln].id === lq.id && lensMarksJoin(loRemR[ln], lq)) { loKeptLocal++; }
      }
    }
    // a reading no longer held here: its delete stands (loOwn has no such id)
    var loDelPend = getPendingDeletes('lensOffers', uid), loDelSet = {}, loConfirmed = [], loMerged = {}, lk;
    for (lk in loRemote) {
      if (loRemote.hasOwnProperty(lk) && loDelPend.indexOf(lk) !== -1 && loRemote[lk] && loRemote[lk].deep &&
          (loRemote[lk].state === 'later' || loRemote[lk].state === 'declined') &&
          loOwn.hasOwnProperty(lk) && loRemote[lk].decidedAt > loOwn[lk]) { clearPendingDelete('lensOffers', uid, [lk]); }
    }
    loDelPend = getPendingDeletes('lensOffers', uid);
    for (lk = 0; lk < loDelPend.length; lk++) {
      loDelSet[loDelPend[lk]] = true;
      if (!loRemote.hasOwnProperty(loDelPend[lk])) { loConfirmed.push(loDelPend[lk]); }
    }
    for (lk in loRemote) {
      if (loRemote.hasOwnProperty(lk) && !loDelSet[lk] && loRemote[lk] && typeof loRemote[lk] === 'object') {
        ensureLensOfferFields(loRemote[lk]);
        loMerged[lk] = loRemote[lk];
      }
    }
    // FX-1: a local offer still pending sync survives the REPLACE -- a new offer the cloud has
    // never seen (unless the cloud already holds THE SAME LENS, which stands with its colour),
    // or a local decision (Later / Not this / a kept exchange) whose write never landed, which
    // outranks the stale cloud copy of the same id.
    var loSame = (window.YumiBrain && typeof window.YumiBrain.sameLens === 'function') ? window.YumiBrain.sameLens : null;
    var loDropped = [];
    for (lk in loDoc.offers) {
      if (!loDoc.offers.hasOwnProperty(lk) || !isPendingSync('lensOffers', uid, lk)) { continue; }
      // only an untouched OPEN local offer gives way to its cloud twin; a local decision
      // (Later / Not this) is never dropped -- it is the reader's.
      if (!loRemote.hasOwnProperty(lk) && loSame && loDoc.offers[lk] && loDoc.offers[lk].state === 'open') {
        var twin = false, rk;
        for (rk in loMerged) { if (loMerged.hasOwnProperty(rk) && loSame(loDoc.offers[lk], loMerged[rk])) { twin = true; break; } }
        if (twin) { loDropped.push(lk); continue; }
      }
      loMerged[lk] = loDoc.offers[lk];
      loKeptLocal++;
    }
    if (loDropped.length) { clearPendingSync('lensOffers', uid, loDropped); }
    clearPendingDelete('lensOffers', uid, loConfirmed);
    loDoc.offers = loMerged;
    // Y2b: the kept deep readings: one list of both copies (the cloud's first), the newest five. A reading
    // this device holds that the cloud lacks is sent back: an older app's save drops the field (ruled F1).
    var loInR = {}, lr;
    for (lr = 0; lr < loRemR.length; lr++) { if (loRemR[lr] && typeof loRemR[lr].id === 'string') { loInR['r:' + loRemR[lr].id] = true; } }
    loDoc.readings = lensReadingsKeep(loRemR.concat(loDoc.readings));
    for (lr = 0; lr < loDoc.readings.length; lr++) { if (!loInR['r:' + loDoc.readings[lr].id]) { loKeptLocal++; } }
    if (typeof loData.lastReadAt === 'number' && loData.lastReadAt > loDoc.lastReadAt) {
      loDoc.lastReadAt = loData.lastReadAt;
      loDoc.lastReadBookCount = (typeof loData.lastReadBookCount === 'number') ? loData.lastReadBookCount : 0;
    }
  }
  lensOffersLoaded = true;
  lensOffersLoadFailed = false;   // L4c flip (F1)
  if (loKeptLocal) { markLensOffersDirty(); }   // push what the cloud has not got yet (now the latch is open)
  lensDeepSettle(uid);   // Y3: marks, set-aside and kept agree, once the themes have loaded too
  pruneDeclinedOffers(uid);
  saveState();
  // L4c flip (F1): on 'absent' too, but only when local offers were kept (something to redraw).
  if (!quiet && (loResult.status === 'found' || loKeptLocal) && window.views && window.views.renderRoute) { window.views.renderRoute(); }
  console.log('loadLensOffersFromFirestore: ' + loResult.status);
  return true;
}

// L4.2: the per-user offers payload { schemaVersion, offers, lastReadAt,
// lastReadBookCount, updatedAt }. The bucket is per-uid, so it is A's alone.
function buildUserLensOffersDoc(uid) {
  var d = (typeof lensOffersDoc === 'function') ? lensOffersDoc(uid) : null;
  return {
    schemaVersion:     state.SCHEMA_VERSION,
    offers:            d ? d.offers : {},
    lastReadAt:        d ? d.lastReadAt : 0,
    lastReadBookCount: d ? d.lastReadBookCount : 0,
    readings:          (d && Array.isArray(d.readings)) ? d.readings : [],   // Y2b: the kept deep readings
    updatedAt:         firebase.firestore.FieldValue.serverTimestamp()
  };
}

// L4.2: full-doc .set(), held behind the rule-4 latch (re-dirty + return).
function saveLensOffersToFirestore(uid, payload, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!uid) { finish({ status: 'error', error: new Error('saveLensOffersToFirestore: missing uid') }); return; }
  if (!lensOffersLoaded) {
    if (typeof markLensOffersDirty === 'function') { markLensOffersDirty(); }
    finish({ status: 'deferred' });   // fires the callback so an awaiting caller never stalls
    return;
  }
  try {
    firebase.firestore().collection('userLensOffers').doc(uid).set(payload)
      .then(function () { finish({ status: 'ok' }); }, function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// 2.0 hardening (batch 2b): per-user artifact-doc read from /userArtifacts/{uid}.
// Same typed-callback contract as the theme / arc loaders -- found / absent /
// error, idempotent fire-once.
function loadArtifactsFromFirestore(uid, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('loadArtifactsFromFirestore: missing uid') });
    return;
  }
  try {
    firebase.firestore()
      .collection('userArtifacts')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) {
          finish({ status: 'found', data: doc.data() });
        } else {
          finish({ status: 'absent' });
        }
      }, function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// 2.0 hardening (batch 2b): build the per-user artifact-doc payload.
// Denormalized single-doc model: { schemaVersion, bookArtifacts: { key: {...} },
// updatedAt }. Ownership is DIRECT (artifact.userId === uid), mirroring
// buildUserThemesDoc / buildUserArcsDoc. The map key is artifactKey(uid, bookId).
function buildUserArtifactsDoc(uid) {
  var bookArtifacts = {};
  var akey;
  if (state.bookArtifacts) {
    for (akey in state.bookArtifacts) {
      if (Object.prototype.hasOwnProperty.call(state.bookArtifacts, akey)) {
        var art = state.bookArtifacts[akey];
        if (art && art.userId === uid) {
          bookArtifacts[akey] = art;
        }
      }
    }
  }
  return {
    schemaVersion: state.SCHEMA_VERSION,
    bookArtifacts: bookArtifacts,
    updatedAt:     firebase.firestore.FieldValue.serverTimestamp()
  };
}

// 2.0 hardening (batch 2b): per-user artifact-doc write to /userArtifacts/{uid}.
// .set() full-doc overwrite, fire-and-forget, typed callback, idempotent
// fire-once -- identical contract to saveThemesToFirestore.
function saveArtifactsToFirestore(uid, payload, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  if (!uid) {
    finish({ status: 'error', error: new Error('saveArtifactsToFirestore: missing uid') });
    return;
  }
  // F-DL1: block the outgoing write until the artifact load has settled (see the
  // latch block up top). Re-mark dirty so saveState retries post-merge.
  if (!artifactsLoaded) {
    if (typeof markArtifactsDirty === 'function') { markArtifactsDirty(); }
    return;
  }
  try {
    firebase.firestore()
      .collection('userArtifacts')
      .doc(uid)
      .set(payload)
      .then(function () {
        finish({ status: 'ok' });
      }, function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// ISBN lookup: Open Library is primary, Google Books is fallback.
// Public API is callback-only; internal Promise chains stay inside.
// Normalized shape: { isbn, title, author, coverUrl, publishYear,
// openLibraryWorkId }. Google Books fallback yields openLibraryWorkId
// = null, which is acceptable.
function fetchBookByIsbn(isbn, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  function isComplete(b) {
    if (!b) return false;
    if (!b.isbn) return false;
    if (!b.title) return false;
    if (!b.author) return false;
    if (!b.coverUrl) return false;
    if (!b.publishYear) return false;
    if (!b.openLibraryWorkId) return false;
    return true;
  }
  try {
    fetchOpenLibrary(isbn, function (book) {
      if (isComplete(book)) {
        finish(book);
        return;
      }
      try {
        fetchGoogleBooks(isbn, function (book2) {
          if (book2) {
            finish(book2);
          } else {
            finish(null);
          }
        });
      } catch (e2) {
        finish(null);
      }
    });
  } catch (e) {
    finish(null);
  }
}

function fetchOpenLibrary(isbn, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  function extractYear(s) {
    if (!s) return null;
    var m = s.match(/(\d{4})/);
    if (m) return m[1];
    return null;
  }
  try {
    var url1 = 'https://openlibrary.org/api/books?bibkeys=ISBN:' + isbn + '&format=json&jscmd=data';
    fetch(url1).then(function (res) {
      return res.json();
    }).then(function (data) {
      var key = 'ISBN:' + isbn;
      var entry = data[key];
      if (!entry) {
        finish(null);
        return;
      }
      var title = entry.title || null;
      var author = null;
      if (entry.authors && entry.authors.length > 0) {
        author = entry.authors[0].name || null;
      }
      var coverUrl = null;
      if (entry.cover && entry.cover.large) {
        coverUrl = entry.cover.large;
      }
      var publishYear = extractYear(entry.publish_date);
      var url2 = 'https://openlibrary.org/isbn/' + isbn + '.json';
      fetch(url2).then(function (res2) {
        return res2.json();
      }).then(function (data2) {
        var workId = null;
        if (data2.works && data2.works.length > 0 && data2.works[0].key) {
          workId = data2.works[0].key.replace('/works/', '');
        }
        finish({
          isbn:              isbn,
          title:             title,
          author:            author,
          coverUrl:          coverUrl,
          publishYear:       publishYear,
          openLibraryWorkId: workId
        });
      }).catch(function () {
        finish({
          isbn:              isbn,
          title:             title,
          author:            author,
          coverUrl:          coverUrl,
          publishYear:       publishYear,
          openLibraryWorkId: null
        });
      });
    }).catch(function () {
      finish(null);
    });
  } catch (e) {
    finish(null);
  }
}

function fetchGoogleBooks(isbn, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  function extractYear(s) {
    if (!s) return null;
    var m = s.match(/(\d{4})/);
    if (m) return m[1];
    return null;
  }
  try {
    fetch(GOOGLE_BOOKS_PROXY_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'x-praxis-key': PRAXIS_CLIENT_KEY },
      body:    JSON.stringify({ q: 'isbn:' + isbn })
    }).then(function (res) {
      return res.json();
    }).then(function (data) {
      if (!data.totalItems || data.totalItems === 0) {
        finish(null);
        return;
      }
      if (!data.items || data.items.length === 0) {
        finish(null);
        return;
      }
      var v = data.items[0].volumeInfo || {};
      var title = v.title || null;
      var author = null;
      if (v.authors && v.authors.length > 0) {
        author = v.authors[0] || null;
      }
      var coverUrl = null;
      if (v.imageLinks && v.imageLinks.thumbnail) {
        coverUrl = v.imageLinks.thumbnail;
        // 3.10i: normalize http:// -> https:// at the read site so
        // newly-stored covers never trip Mixed Content on the HTTPS
        // app. Same anchored leading-position guard as
        // normalizeCoverUrlsToHttps in state.js -- a URL containing
        // 'http://' deeper in the string is untouched.
        if (coverUrl.indexOf('http://') === 0) {
          coverUrl = 'https://' + coverUrl.slice(7);
        }
        // AES-5a · THE DOG-EAR. Google Books' thumbnail URLs ship `&edge=curl`,
        // which bakes a page-fold into the IMAGE ITSELF -- that is the curl on
        // the Goodreads-looking covers, and it is ours, not the asset's.
        // googleBooksLargestCover() below already strips it; this read site (and
        // its twin in the recommend path) took `imageLinks.thumbnail` raw and
        // only normalised the protocol, so the curl survived here. Same strip,
        // applied at the same place as the https fix.
        coverUrl = coverUrl.replace('&edge=curl', '').replace('?edge=curl', '');
      }
      var publishYear = extractYear(v.publishedDate);
      finish({
        isbn:              isbn,
        title:             title,
        author:            author,
        coverUrl:          coverUrl,
        publishYear:       publishYear,
        openLibraryWorkId: null
      });
    }).catch(function () {
      finish(null);
    });
  } catch (e) {
    finish(null);
  }
}

// Title lookup: Google Books only. Open Library has no equivalent
// title-search endpoint with matching fidelity, so there is no
// primary/fallback pair -- Google Books is the single source. Takes
// the first result; no ranking. Normalized shape matches
// fetchBookByIsbn:
//   { isbn, title, author, coverUrl, publishYear, openLibraryWorkId }
// openLibraryWorkId is always null. isbn is picked from
// industryIdentifiers (ISBN_13 preferred, ISBN_10 fallback) and may
// be null when Google returns no identifiers. Fail-soft: any error,
// missing totalItems, empty items, or missing volumeInfo yields
// callback(null), matching the fetchGoogleBooks contract.
function fetchBookByTitle(title, author, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    callback(result);
  }
  function extractYear(s) {
    if (!s) return null;
    var m = s.match(/(\d{4})/);
    if (m) return m[1];
    return null;
  }
  try {
    var q = 'intitle:' + title;
    if (typeof author === 'string' && author.length > 0) {
      q = q + '+inauthor:' + author;
    }
    fetch(GOOGLE_BOOKS_PROXY_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'x-praxis-key': PRAXIS_CLIENT_KEY },
      body:    JSON.stringify({ q: q })
    }).then(function (res) {
      return res.json();
    }).then(function (data) {
      if (!data.totalItems || data.totalItems === 0) {
        finish(null);
        return;
      }
      if (!data.items || data.items.length === 0) {
        finish(null);
        return;
      }
      var v = data.items[0].volumeInfo;
      if (!v) {
        finish(null);
        return;
      }
      var rTitle = v.title || null;
      var rAuthor = null;
      if (v.authors && v.authors.length > 0) {
        rAuthor = v.authors[0] || null;
      }
      var rIsbn = null;
      if (v.industryIdentifiers && v.industryIdentifiers.length > 0) {
        var ii;
        for (ii = 0; ii < v.industryIdentifiers.length; ii++) {
          if (v.industryIdentifiers[ii].type === 'ISBN_13') {
            rIsbn = v.industryIdentifiers[ii].identifier;
            break;
          }
        }
        if (!rIsbn) {
          for (ii = 0; ii < v.industryIdentifiers.length; ii++) {
            if (v.industryIdentifiers[ii].type === 'ISBN_10') {
              rIsbn = v.industryIdentifiers[ii].identifier;
              break;
            }
          }
        }
      }
      var rCoverUrl = null;
      if (v.imageLinks && v.imageLinks.thumbnail) {
        rCoverUrl = v.imageLinks.thumbnail;
        // 3.10i: mirror of the read-site normalization in
        // fetchGoogleBooks above. Same anchored guard, same
        // transform, no shared helper -- the two-line transform is
        // local to each Google Books read site for readability.
        if (rCoverUrl.indexOf('http://') === 0) {
          rCoverUrl = 'https://' + rCoverUrl.slice(7);
        }
        // AES-5a · THE DOG-EAR — the twin of the strip in fetchGoogleBooks above.
        rCoverUrl = rCoverUrl.replace('&edge=curl', '').replace('?edge=curl', '');
      }
      var rPublishYear = extractYear(v.publishedDate);
      finish({
        isbn:              rIsbn,
        title:             rTitle,
        author:            rAuthor,
        coverUrl:          rCoverUrl,
        publishYear:       rPublishYear,
        openLibraryWorkId: null
      });
    }).catch(function () {
      finish(null);
    });
  } catch (e) {
    finish(null);
  }
}

// =====================================================================
// Phase 2 -- the accuracy engine (shared resolver).
//
// resolveBook(query, callback): the single book-matching path that the inputs
// (ISBN/barcode/title/manual) AND the cleanup pass call. Returns a typed result
// describing the auto-picked match, its confidence tier, and ranked alternates
// for the edition picker. NEVER drops: no match yields a manual-entry stub
// flagged 'none'; no cover yields coverUrl null (the UI renders a typographic
// placeholder). ES3, two-arg .then(ok, err), fail-soft (never throws).
//
//   query:    { kind:'isbn'|'title', isbn?, title?, author? }
//   callback(result):
//     { status:'strong'|'weak'|'none',
//       book:{ title,author,year,pageCount,publisher,description,isbn,coverUrl,coverCandidates },
//       alternates:[ <book>, ... ],   // ranked editions for the picker (excl. picked)
//       query }
// =====================================================================

// High-res OpenLibrary cover by ISBN. ?default=false makes OL 404 (instead of
// returning a 1x1 blank) when it has no cover, so an <img> onerror can fall
// through to the Google Books image (coverCandidates[1]).
function openLibraryIsbnCover(isbn) {
  if (typeof isbn !== 'string' || isbn.length === 0) { return null; }
  return 'https://covers.openlibrary.org/b/isbn/' + encodeURIComponent(isbn) + '-L.jpg?default=false';
}

// Largest Google Books image from volumeInfo.imageLinks, https-normalized,
// page-curl artifact stripped. Order: extraLarge..smallThumbnail. null if none.
function googleBooksLargestCover(imageLinks) {
  if (!imageLinks) { return null; }
  var order = ['extraLarge', 'large', 'medium', 'small', 'thumbnail', 'smallThumbnail'];
  var i, u;
  for (i = 0; i < order.length; i++) {
    u = imageLinks[order[i]];
    if (typeof u === 'string' && u.length > 0) {
      if (u.indexOf('http://') === 0) { u = 'https://' + u.slice(7); }
      u = u.replace('&edge=curl', '').replace('?edge=curl', '');
      return u;
    }
  }
  return null;
}

// ISBN-13 (preferred) or ISBN-10 from a volumeInfo.industryIdentifiers.
function volumeIsbn(vi) {
  if (!vi || !vi.industryIdentifiers) { return null; }
  var ids = vi.industryIdentifiers, i;
  for (i = 0; i < ids.length; i++) { if (ids[i].type === 'ISBN_13') { return ids[i].identifier; } }
  for (i = 0; i < ids.length; i++) { if (ids[i].type === 'ISBN_10') { return ids[i].identifier; } }
  return null;
}

// Comparison normalize: lowercase, strip punctuation, collapse whitespace.
function resolverNormalize(s) {
  if (typeof s !== 'string') { return ''; }
  var t = s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ');
  return t.replace(/^\s+|\s+$/g, '');
}

// Token-overlap closeness 0..1 between two strings, with a containment bonus.
function titleCloseness(a, b) {
  var na = resolverNormalize(a), nb = resolverNormalize(b);
  if (na.length === 0 || nb.length === 0) { return 0; }
  if (na === nb) { return 1; }
  var ta = na.split(' '), tb = nb.split(' ');
  var setb = {}, i;
  for (i = 0; i < tb.length; i++) { setb[tb[i]] = true; }
  var hits = 0;
  for (i = 0; i < ta.length; i++) { if (setb[ta[i]]) { hits++; } }
  var denom = Math.max(ta.length, tb.length);
  var ratio = denom > 0 ? hits / denom : 0;
  if (na.indexOf(nb) !== -1 || nb.indexOf(na) !== -1) { ratio = Math.max(ratio, 0.85); }
  return ratio;
}

// FX-J (F7): the periodical / scanned-artifact test. Widened past scoreVolume's
// original list, which MISSED "review", "reports", "lectures", "commissioner",
// "cases" — every one a real F7 junk candidate a generic partial read pulled from
// Google Books ("The Fortnightly Review", "The Texas Criminal Reports", "Lectures
// Introductory to…", "Report of the Commissioner of Agriculture", "Cases Argued…").
// Word-boundary anchored; also catches bound-volume markers (vol. N / no. N).
function candidateIsPeriodical(text) {
  var hay = ('' + (text || '')).toLowerCase();
  return /\b(index|proceedings|transactions|periodical|magazine|bulletin|gazette|catalogue|catalog|annual report|review|reviews|reports|lectures|commissioner|cases)\b/.test(hay)
      || /\bvol\.?\s*\d/.test(hay) || /\bno\.\s*\d/.test(hay);
}

// FX-J (F7): the plausibility FLOOR for a "did you mean" candidate the walker SHOWS.
// A partial/generic spine read returns Google Books' public-domain-scan mass;
// scoreVolume down-ranks it but the walker still surfaced the top-5, so junk showed.
// A candidate is worth showing only if it looks like the book actually on the shelf:
// a real ISBN (modern trade books carry one; the pre-1900 scans do not), not a
// periodical/scan artifact, not implausibly old, and a real title overlap with what
// we read. The book arg is a normalized volumeToBook record (title/author/year/isbn). When
// NONE clear the floor the walker shows the honest no-match + Search (Law 3).
function candidateIsPlausible(detectedTitle, book) {
  if (!book || typeof book.title !== 'string' || book.title.length === 0) { return false; }
  if (!book.isbn) { return false; }
  if (candidateIsPeriodical(book.title)) { return false; }
  var digits = ('' + (book.year || '')).replace(/[^0-9]/g, '').substring(0, 4);
  var yr = digits.length === 4 ? parseInt(digits, 10) : 0;
  if (yr && yr < 1900) { return false; }
  return titleCloseness(detectedTitle || '', book.title) >= 0.5;
}

// Score a volumeInfo against the query (higher = better). vi._printType is the
// item-level printType set by the caller.
function scoreVolume(query, vi) {
  if (!vi) { return -1; }
  var score = titleCloseness((query && query.title) || '', vi.title || '') * 50;
  if (query && query.author && vi.authors && vi.authors.length > 0) {
    var qa = resolverNormalize(query.author), joined = '', ai;
    for (ai = 0; ai < vi.authors.length; ai++) { joined += ' ' + resolverNormalize(vi.authors[ai]); }
    if (qa.length > 0) {
      var qaToks = qa.split(' '), matched = 0, qi;
      for (qi = 0; qi < qaToks.length; qi++) { if (joined.indexOf(qaToks[qi]) !== -1) { matched++; } }
      if (qaToks.length > 0) { score += (matched / qaToks.length) * 25; }
    }
  }
  // ISBN is a strong confidence signal; its ABSENCE is a real down-rank (a
  // confident modern match almost always carries an ISBN-13).
  if (volumeIsbn(vi)) { score += 10; } else { score -= 10; }
  // A real cover is a positive; absence is a SOFT down-rank only -- some legit
  // editions lack a cover (e.g. The Fire Next Time), so this never alone flags.
  if (vi.imageLinks) { score += 8; } else { score -= 6; }
  if (vi.language === 'en') { score += 4; }
  if (vi._printType === 'BOOK') { score += 5; } else if (vi._printType) { score -= 12; }
  // Stage 2: implausibly-old editions for a modern shelf scan are almost always
  // Google Books scanned-periodical / first-edition artifacts (the "The Builder"
  // 1890 case). Down-rank pre-1900 hard, pre-1950 lightly, so the modern reprint
  // (with its cover + ISBN) ranks above the scan.
  var ym = ('' + (vi.publishedDate || '')).match(/(\d{4})/);
  if (ym) {
    var yr = parseInt(ym[1], 10);
    if (yr < 1900) { score -= 30; }
    else if (yr < 1950) { score -= 6; }
  }
  // Stage 2: periodical / index / proceedings artifacts -- a bound journal
  // volume or a scanned index page is never the book a reader photographed.
  // FX-J (F7): shares candidateIsPeriodical (widened list) with the walker floor.
  if (candidateIsPeriodical((vi.title || '') + ' ' + (vi.subtitle || ''))) {
    score -= 25;
  }
  return score;
}

// Build a normalized book record from a volumeInfo (+ a known isbn override).
// Cover preference: OpenLibrary-by-ISBN first (when isbn known), Google image
// second; coverUrl is the first candidate (null when neither exists).
function volumeToBook(vi, knownIsbn) {
  var isbn = knownIsbn || volumeIsbn(vi) || '';
  var author = '';
  if (vi && vi.authors && vi.authors.length > 0) { author = vi.authors.join(', '); }
  var year = null;
  if (vi && vi.publishedDate) { var m = ('' + vi.publishedDate).match(/(\d{4})/); if (m) { year = m[1]; } }
  var olCover = openLibraryIsbnCover(isbn);
  var gCover = googleBooksLargestCover(vi ? vi.imageLinks : null);
  var candidates = [];
  if (olCover) { candidates.push(olCover); }
  if (gCover) { candidates.push(gCover); }
  return {
    title:           (vi && vi.title) ? vi.title : '',
    author:          author,
    year:            year,
    pageCount:       (vi && typeof vi.pageCount === 'number') ? vi.pageCount : null,
    publisher:       (vi && typeof vi.publisher === 'string') ? vi.publisher : '',
    description:     (vi && typeof vi.description === 'string') ? vi.description : '',
    isbn:            isbn,
    coverUrl:        candidates.length > 0 ? candidates[0] : null,
    coverCandidates: candidates,
    // Stage 2 (shelf categories): raw BISAC subject strings from Google Books,
    // captured for NEW adds (existing books backfill to [] via ensureBookFields).
    rawCategories:   (vi && vi.categories instanceof Array) ? vi.categories : []
  };
}

// =====================================================================
// Stage 2 (shelf categories): the LLM batch classifier. Only books the pure
// classifyBookLocal() could not place (it returned null) reach here. Mirrors
// the segmentDoc proxy call (import-capture.js): same claude-proxy path +
// x-praxis-key, strict-JSON contract, tolerant parse. Sequential throttle --
// one batch of CLASSIFY_BATCH titles per request, the next firing only after
// the previous resolves -- so a full-library first run is a handful of calls,
// never a storm. Every input book ends up in the result map: a label from the
// model (validated against the 17), or CATEGORY_UNCATEGORIZED on any miss,
// transport failure, or parse failure. Never null, never blank.
// =====================================================================
var CLASSIFY_MODEL = 'claude-sonnet-4-6';
var CLASSIFY_BATCH = 20;
// Built from the single source of truth (SHELF_CATEGORIES, state.js) so the
// prompt's allowed list never drifts from the validator.
var CLASSIFY_SYSTEM =
  'You are a librarian assigning each book to EXACTLY ONE shelf category from '
  + 'this fixed list (choose the single closest):\n- '
  + SHELF_CATEGORIES.join('\n- ') + '\n\n'
  + 'Rules:\n'
  + '- Use the EXACT category text above. Never invent a category outside the list.\n'
  + '- If a "subjects:" hint is given for a book, weigh it heavily.\n'
  + '- If you genuinely cannot tell, use "' + CATEGORY_UNCATEGORIZED + '".\n\n'
  + 'Output ONLY a JSON object, NO prose, NO markdown fences, exactly:\n'
  + '{"classifications":[{"index":1,"category":"History"}]}\n'
  + 'One object per input book, echoing its 1-based index. Output every book.';

// Collect the text blocks from an Anthropic Messages response (mirror segmentDoc).
function collectClaudeText(data) {
  var blocks = data && data.content;
  var text = '';
  var i;
  if (blocks && blocks.length) {
    for (i = 0; i < blocks.length; i = i + 1) {
      var b = blocks[i];
      if (b && b.type === 'text' && typeof b.text === 'string') { text = text + b.text; }
    }
  }
  return text;
}

// Tolerant JSON parse: direct, then brace-substring fallback (mirror segmentDoc).
function parseLooseJSON(text) {
  if (text === '') { return null; }
  try { return JSON.parse(text); }
  catch (e) {
    var st = text.indexOf('{');
    var en = text.lastIndexOf('}');
    if (st !== -1 && en !== -1 && en > st) {
      try { return JSON.parse(text.substring(st, en + 1)); }
      catch (e2) { return null; }
    }
    return null;
  }
}

// Build the user prompt for one batch: a 1-based numbered list of
// "N. Title -- Author" with an optional "[subjects: ...]" hint for books that
// carry rawCategories (the BISAC strings the keyword map could not place).
function buildClassifyPrompt(batch) {
  var lines = 'Classify these books. Reply with one classification per index.\n\n';
  var i, b, line, subj;
  for (i = 0; i < batch.length; i = i + 1) {
    b = batch[i] || {};
    line = (i + 1) + '. ' + (b.title || '(untitled)');
    if (b.author) { line = line + ' — ' + b.author; }
    if (b.rawCategories instanceof Array && b.rawCategories.length > 0) {
      subj = b.rawCategories.join('; ');
      line = line + ' [subjects: ' + subj + ']';
    }
    lines = lines + line + '\n';
  }
  return lines;
}

// Apply one batch's parsed response into result{bookId:category}. Validates
// each category against the 17+Uncategorized (unknown -> Uncategorized) and
// maps back by 1-based index. Any batch book the model omitted, plus the whole
// batch on a null/garbled response, default to CATEGORY_UNCATEGORIZED.
function applyClassifyBatch(batch, data, result) {
  var i, b;
  var parsed = data ? parseLooseJSON(collectClaudeText(data)) : null;
  var arr = (parsed && parsed.classifications instanceof Array) ? parsed.classifications : [];
  // seed every batch book to Uncategorized; valid model answers overwrite below
  for (i = 0; i < batch.length; i = i + 1) {
    if (batch[i] && batch[i].id) { result[batch[i].id] = CATEGORY_UNCATEGORIZED; }
  }
  for (i = 0; i < arr.length; i = i + 1) {
    var item = arr[i];
    if (!item || typeof item !== 'object') { continue; }
    var idx = (typeof item.index === 'number') ? (item.index - 1) : -1;
    if (idx < 0 || idx >= batch.length) { continue; }
    b = batch[idx];
    if (!b || !b.id) { continue; }
    result[b.id] = isValidCategoryLabel(item.category) ? item.category : CATEGORY_UNCATEGORIZED;
  }
}

// Classify an array of books via the proxy in sequential batches. Calls back
// with a map { bookId: category } covering EVERY input book (a label or
// Uncategorized -- never null). Caching/persisting is the caller's job (2C).
// Empty input -> empty map, no network call.
function classifyBooksViaLLM(books, callback) {
  var result = {};
  var list = (books instanceof Array) ? books : [];
  function finish() { if (typeof callback === 'function') { callback(result); } }
  if (list.length === 0) { finish(); return; }
  function processBatch(start) {
    if (start >= list.length) { finish(); return; }
    var batch = list.slice(start, start + CLASSIFY_BATCH);
    var payload = {
      model:       CLASSIFY_MODEL,
      max_tokens:  1024,
      temperature: 0,
      system:      CLASSIFY_SYSTEM,
      messages:    [ { role: 'user', content: buildClassifyPrompt(batch) } ]
    };
    // P1 FIX ROUND 2 (D1): this was the ONE proxy call site the Item 1 hoist missed
    // -- it reaches claude-proxy through the CLAUDE_PROXY_URL constant, which the
    // hoist's grep patterns did not match (and which two recon docs wrongly recorded
    // as dead). Unhoisted it would carry no Authorization header, so the v3.295
    // ceiling answers 401 and shelf classification fails silently while spending
    // nothing against the counter. Routed through the same door as the other 14.
    // The door is defined in yumi-brain.js, which loads AFTER this file; the call
    // happens at runtime (from renderShelf), never at parse/define time -- the
    // established cross-file pattern. A missing door is treated as a failed batch,
    // exactly like any other failure below.
    if (typeof aiProxyFetch !== 'function') {
      applyClassifyBatch(batch, null, result);
      processBatch(start + CLASSIFY_BATCH);
      return;
    }
    // Error-shape equivalence with the old fetch: aiProxyFetch THROWS on non-2xx
    // (where the old code returned null via `res.ok ? ... : null`) and rejects when
    // signed out (where the old code would have called the proxy anonymously), so
    // the rejection arm maps every failure back to the same `null` the caller has
    // always seen. Success returns the parsed JSON, as before.
    aiProxyFetch(payload).then(function (data) {
      return data;
    }, function () { return null; })
      .then(function (data) {
        applyClassifyBatch(batch, data, result);
        processBatch(start + CLASSIFY_BATCH);
      }, function () {
        applyClassifyBatch(batch, null, result);
        processBatch(start + CLASSIFY_BATCH);
      });
  }
  processBatch(0);
}

// T14 (R-STALEDRAFT, 2026-08-30) — A LOOKUP HAS THREE OUTCOMES, NOT TWO.
// The old googleBooksSearch never checked res.ok. It called res.json() on ANY
// status, and because a Google Books error body IS valid JSON with no `items`
// key, a 429 fell through the `!data.items` guard and returned [] -- byte-for-byte
// the same answer as "this book does not exist." The proxy passes the upstream
// status through untouched (google-books-proxy.js:89-118), so the information was
// present at this hop and thrown away here. Measured against the REAL upstream
// body: res.ok false, JSON.parse succeeds, data.items undefined -> [] -> a
// correctly-read book is shown to the reader as "needs a look."
// The outcomes now: items (a match) · [] with err===null (a genuine no-match) ·
// [] with err (transport/quota -- we do not KNOW whether the book exists).
var GB_RETRY_BACKOFF = [400, 1200];   // ms; two retries, then give up honestly
var GB_BREAKER_MS    = 20000;         // after a retryable failure sticks, stop paying
var gbBreakerUntil   = 0;             // the backoff on every later book in the same run
// 429 = quota/rate; 503 = upstream unavailable. Everything else (401 key mismatch,
// 400 bad q, 413 oversize) is DETERMINISTIC -- retrying it is pure latency.
function gbStatusIsRetryable(s) { return s === 429 || s === 503; }
function googleBooksSearch(q, callback) {
  var done = false;
  function finish(items, err) { if (done) { return; } done = true; if (typeof callback === 'function') { callback(items, err || null); } }
  var attempt = 0;
  function retryOrFail(err) {
    // The breaker is what keeps a dead quota from costing 19 books x 1.6s of
    // sleeping: the FIRST book in a run pays the backoff, the rest fail fast.
    if (gbStatusIsRetryable(err.status) && attempt < GB_RETRY_BACKOFF.length && Date.now() >= gbBreakerUntil) {
      var wait = GB_RETRY_BACKOFF[attempt];
      attempt = attempt + 1;
      window.setTimeout(go, wait);
      return;
    }
    if (gbStatusIsRetryable(err.status)) { gbBreakerUntil = Date.now() + GB_BREAKER_MS; }
    finish([], err);
  }
  function go() {
    try {
      fetch(GOOGLE_BOOKS_PROXY_URL, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', 'x-praxis-key': PRAXIS_CLIENT_KEY },
        body:    JSON.stringify({ q: q })
      }).then(function (res) {
        var st = res.status;
        if (!res.ok) { retryOrFail({ kind: 'http', status: st }); return; }
        res.json().then(function (data) {
          if (!data || !data.items || data.items.length === 0) { finish([], null); return; }  // a TRUE no-match
          finish(data.items, null);
        }, function () { finish([], { kind: 'parse', status: st }); });
      }, function () { retryOrFail({ kind: 'network', status: 0 }); });
    } catch (e) { finish([], { kind: 'network', status: 0 }); }
  }
  go();
}

// =====================================================================
// R2 FIND A BOOK (BETA.md row R2; docs/checkpoints/r2.md) -- the lookup behind the
// Shelf's Find a book panel and Search's "All books" side. Three functions, set
// here beside googleBooksSearch; nothing above or below them changes.
//   openLibrarySearch(q, cb)        one GET to Open Library's search (B1: forty candidates, then one
//                                   more GET for the English titles), 6 s for both, no retry
//   openLibraryEditions(key, cb)    one GET to a work's editions, 6 s, no retry
//   findBooks(q, cb)                the one door both rooms call: an ISBN goes to
//                                   resolveBook; words go to Open Library, then to
//                                   Google Books when Open Library has nothing or
//                                   cannot be asked. cb(items, outcome), outcome
//                                   one of 'ok', 'none', 'down', 'offline'.
// Every item has the shape volumeToBook returns, plus workKey and editionCount,
// which are kept in memory and never saved. Nothing here writes anything.
// =====================================================================
// B1 (v3.347, BETA.md row B1; docs/checkpoints/b1.md): about forty candidates, a subtitle on each, and
// each work's English edition title from ONE more call for the whole list (olEnglishTitles), which
// carries the typed words so Open Library picks the English edition that matches them. One 6 s deadline
// covers both calls: when the second has not answered by then, or fails, the candidates come back with
// their own titles and late = true. Which works are asked about, and which are shown under their English
// title, is decided by tierOf (views.js r2TitleTier: how the typed words find a title); see openLibrarySearch.
var OL_SEARCH_FIELDS = 'key,title,subtitle,author_name,first_publish_year,cover_i,edition_count';
var OL_SEARCH_LIMIT = 40;
// Ask about every candidate (true), or only those the typed words do not find by their own title (false).
// false, by the speed measurement of 28 Nov (docs/checkpoints/b1.md): asking about all forty made the median
// search 1.05 s slower than asking about none, past Preston's 0.4 s bar. So a candidate the words find by its
// own title has no unseen English title.
var OL_ASK_ALL = false;
// A work's own title that does not look English: a letter outside ASCII, or one of these words. Used ONLY
// when the typed words find a work by its author alone (neither title holds them): there the titles cannot
// say which is the original, and an English work's English-edition answer can be wrong (measured 27 Nov:
// "Yearning" -> "Skin again"), so only a title that looks non-English is replaced.
var OL_NOT_EN = ' de del della delle dei degli des du da do dos das der die den dem und et la le les il lo gli los las el och een het van zur zum ';
function olNotEnglish(t) {
  var s = (typeof t === 'string') ? t.toLowerCase() : '', w, i;
  if (/[^\u0000-\u007f]/.test(s)) { return true; }
  w = s.replace(/[^a-z0-9]+/g, ' ').split(' ');
  for (i = 0; i < w.length; i++) { if (w[i] && OL_NOT_EN.indexOf(' ' + w[i] + ' ') !== -1) { return true; } }
  return false;
}
// FIX ROUND B (#9, v3.352; docs/checkpoints/fix-b-find-a-book.md; Preston's ruling of 3 Dec): the word list above is 2fa61e6's,
// unchanged. A work found by its author alone is renamed only when its own title looks non-English AND the English title
// does not hold its own as whole words: "die" made "Live and let die" look German, but "James Bond - Live and Let Die" holds it.
// A title as a quoted query phrase: lower case, letters and digits only (no query syntax), '' when nothing is left.
function olTitleQ(t) { return (typeof t === 'string') ? t.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').replace(/^ | $/g, '') : ''; }
function olPlain(t) { return (typeof t === 'string') ? t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/^ | $/g, '') : ''; }
// One GET for many works: each work's English edition, its title and subtitle. cb(map, err); map is
// keyed 'k:' + work key. A work with no English edition is simply absent. No timer of its own.
// words: the typed words, folded to letters and digits (nothing that is query syntax); with them Open
// Library picks, per work, the English edition whose title matches them (measured 28 Nov: "Thus Spoke
// Zarathustra" rather than "Thus spake Zarathustra").
// and, or and not are dropped: lowercase they still act as query operators there (the red-team, measured live 28 Nov:
// "to be or not to be" brought back no works, so every rename and every unseen English title was lost without an error)
function olWords(s) {
  var w = (typeof s === 'string') ? s.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').split(' ') : [], o = [], i;
  for (i = 0; i < w.length; i++) { if (w[i] && w[i] !== 'and' && w[i] !== 'or' && w[i] !== 'not') { o.push(w[i]); } }
  return o.join(' ');
}
function olEnglishTitles(keys, words, callback) {
  var q = '', i;
  for (i = 0; i < keys.length; i++) { q = q + (i ? ' OR ' : '') + '"' + keys[i] + '"'; }
  q = 'key:(' + q + ') AND language:eng' + (words ? ' AND (' + words + ')' : '');
  try {
    fetch('https://openlibrary.org/search.json?q=' + encodeURIComponent(q) + '&fields=key,editions,editions.title,editions.subtitle,editions.language&lang=en&limit=' + keys.length).then(function (res) {
      if (!res.ok) { callback({}, { kind: 'http', status: res.status }); return; }
      res.json().then(function (data) {
        var docs = (data && data.docs instanceof Array) ? data.docs : [], map = {}, j, d, e, k, eng;
        for (j = 0; j < docs.length; j++) {
          d = docs[j];
          e = (d && d.editions && d.editions.docs instanceof Array) ? d.editions.docs[0] : null;
          if (!e || typeof d.key !== 'string' || typeof e.title !== 'string' || !e.title) { continue; }
          eng = false;
          if (e.language instanceof Array) { for (k = 0; k < e.language.length; k++) { if (e.language[k] === 'eng') { eng = true; } } }
          if (eng) { map['k:' + d.key] = { title: e.title, subtitle: (typeof e.subtitle === 'string') ? e.subtitle : '' }; }
        }
        callback(map, null);
      }, function () { callback({}, { kind: 'parse', status: res.status }); });
    }, function () { callback({}, { kind: 'network', status: 0 }); });
  } catch (e2) { callback({}, { kind: 'network', status: 0 }); }
}
// tierOf(q, title, subtitle, author) -> 0..3, or -1 when the typed words do not find that title (views.js
// r2TitleTier). Without it nothing is asked and nothing is renamed. With it (B1 fix, Preston's rulings of 28 Nov):
//   * asked: every candidate (OL_ASK_ALL), else every one the words do not find by its own title at 0 or 1;
//   * shown under its English title only when the words do not find its own title at all and do find the
//     English one, or, found by its author alone, when its own title looks non-English (olNotEnglish) and (FIX ROUND B,
//     #9) the English title does not hold its own as whole words;
//   * a candidate the words find by its own title is never renamed; an English title it was not renamed to
//     is kept unseen (enTitle) for the "already on your shelf" match only.
// mine (optional, FIX ROUND B #2, Preston's ruling F1 of 3 Dec; views.js r2Mine): mine(item) is true when the item's
// first author is the first author of a book on the reader's shelf and the item is not already that book. Such an
// item is asked about too; when Open Library has NO English edition of it (a translation filed as a work of its own,
// "Pedagogia del Oprimido"), its own title is looked up once more (olSameBook, at most OL_SAME_MAX, in parallel,
// before the rows are drawn), and a work by the same first author holding it gives its title as the unseen enTitle.
// Inside the same one 6 s deadline; a lookup that fails or is late changes nothing (the row is drawn as before).
var OL_SAME_MAX = 3;
function olSameBook(title, callback) {
  var q = 'title:"' + olTitleQ(title) + '" AND language:eng';
  try {
    fetch('https://openlibrary.org/search.json?q=' + encodeURIComponent(q) + '&fields=key,title,author_name&limit=5').then(function (res) {
      if (!res.ok) { callback([]); return; }
      res.json().then(function (data) { callback((data && data.docs instanceof Array) ? data.docs : []); }, function () { callback([]); });
    }, function () { callback([]); });
  } catch (e) { callback([]); }
}
// The first author's surname, as the shelf's own identity test reads it (views.js identitySurnameKey), or ''.
function olSurname(a) { return (typeof identitySurnameKey === 'function') ? identitySurnameKey(a) : ''; }
// Shown (and saved) under its English edition's title, its own kept beside it.
function olRename(it, en) { it.origTitle = it.title; it.title = en.title; it.subtitle = en.subtitle; it.enTitle = ''; }

function openLibrarySearch(q, callback, tierOf, mine) {
  var done = false, timer = null, got = null, titled = false;
  function finish(items, err, late) {
    if (done) { return; }
    done = true;
    if (timer) { window.clearTimeout(timer); }
    if (typeof callback === 'function') { callback(items, err || null, !!late); }
  }
  // the 6000 that resolveBook already gives Open Library (isbnViaOpenLibrary), now for both calls
  timer = window.setTimeout(function () {
    // the candidates came, their English titles did not (late); or the titles came and only the #2 lookups did not
    if (got) { finish(got, null, !titled); return; }
    finish([], { kind: 'timeout', status: 0 });
  }, 6000);
  try {
    fetch('https://openlibrary.org/search.json?q=' + encodeURIComponent(q) + '&fields=' + OL_SEARCH_FIELDS + '&limit=' + OL_SEARCH_LIMIT).then(function (res) {
      if (!res.ok) { finish([], { kind: 'http', status: res.status }); return; }
      res.json().then(function (data) {
        var docs = (data && data.docs instanceof Array) ? data.docs : [], out = [], ask = [], i, d, cov, it;
        for (i = 0; i < docs.length && out.length < OL_SEARCH_LIMIT; i++) {
          d = docs[i];
          if (!d || typeof d.title !== 'string' || !d.title) { continue; }
          cov = (typeof d.cover_i === 'number' && d.cover_i > 0) ? ('https://covers.openlibrary.org/b/id/' + d.cover_i + '-M.jpg') : null;
          out.push({
            title:           d.title,
            subtitle:        (typeof d.subtitle === 'string') ? d.subtitle : '',
            origTitle:       '',
            author:          (d.author_name instanceof Array) ? d.author_name.join(', ') : '',
            year:            (typeof d.first_publish_year === 'number') ? String(d.first_publish_year) : null,
            pageCount:       null,
            publisher:       '',
            description:     '',
            isbn:            '',
            coverUrl:        cov,
            coverCandidates: cov ? [cov] : [],
            rawCategories:   [],
            workKey:         (typeof d.key === 'string') ? d.key : '',
            editionCount:    (typeof d.edition_count === 'number') ? d.edition_count : 0
          });
          it = out[out.length - 1];
          if (typeof tierOf === 'function' && it.workKey) {
            it._ownTier = tierOf(q, it.title, it.subtitle, it.author);
            if (typeof mine === 'function' && mine(it)) { it._mine = true; }
            if (OL_ASK_ALL || it._ownTier < 0 || it._ownTier > 1 || it._mine) { ask.push(it.workKey); it._asked = true; }
          }
        }
        if (!ask.length || done) { finish(out, null); return; }   // past the deadline already: ask nothing more
        got = out;
        olEnglishTitles(ask, olWords(q), function (map, err) {
          var j, it, en, enTier, byAuthor, same = [], pick = [], seen = {}, k, left;
          if (done) { return; }   // the deadline came first: what was drawn stays as it was
          if (err) { finish(out, null, true); return; }
          for (j = 0; j < out.length; j++) {
            it = out[j];
            en = it._asked ? map['k:' + it.workKey] : null;   // only a work that was asked about
            // #2: by an author on the shelf, and Open Library has no English edition of it at all
            if (!en && it._mine) { pick.push({ it: it, at: j }); }
            if (!en || olPlain(en.title) === olPlain(it.title)) { continue; }
            // the English TITLE itself (with the author, not its subtitle): measured live 28 Nov, a 301-edition study-guide
            // work whose English edition only had "Blindness by Jose Saramago" in its subtitle would otherwise be renamed and drawn first
            enTier = tierOf(q, en.title, '', it.author);
            // found by its author alone: neither title (nor its subtitle) holds the typed words
            byAuthor = it._ownTier === 3 && tierOf(q, it.title, it.subtitle, '') < 0 && tierOf(q, en.title, '', '') < 0;
            it.enTitle = en.title;   // not shown, not saved: the shelf match only (unless it is shown under it, below)
            // FIX ROUND B (#9): found by its author alone, renamed only when its title looks non-English (as on 2fa61e6) AND
            // the English title does not hold its own as whole words ("James Bond - Live and Let Die" holds "Live and let die")
            if ((it._ownTier < 0 && enTier >= 0) ||
                (byAuthor && olNotEnglish(it.title) && (' ' + olPlain(en.title) + ' ').indexOf(' ' + olPlain(it.title) + ' ') === -1)) { olRename(it, en); }
          }
          titled = true;
          // the ones asked about are the ones most likely drawn: in r2Rank's order of tiers (-1 last), then editions
          function likely(a, b) {
            var ta = a.it._ownTier < 0 ? 9 : a.it._ownTier, tb = b.it._ownTier < 0 ? 9 : b.it._ownTier;
            return (ta - tb) || ((b.it.editionCount || 0) - (a.it.editionCount || 0)) || (a.at - b.at);
          }
          pick.sort(likely);
          for (j = 0; j < pick.length && same.length < OL_SAME_MAX; j++) {
            k = olTitleQ(pick[j].it.title);
            if (k && seen['t:' + k] !== true) { seen['t:' + k] = true; same.push(pick[j].it); }
          }
          left = same.length;
          if (!left) { finish(out, null); return; }
          function one() { left = left - 1; if (!left) { finish(out, null); } }
          for (j = 0; j < same.length; j++) {
            (function (it) {
              olSameBook(it.title, function (found) {
                var i2, f, au, sn = olSurname(it.author);
                if (done) { return; }   // the deadline came first: the rows were drawn as they were
                for (i2 = 0; sn && !it.enTitle && i2 < found.length; i2++) {
                  f = found[i2];
                  au = (f && f.author_name instanceof Array) ? f.author_name.join(', ') : '';
                  if (f && typeof f.title === 'string' && f.title && f.key !== it.workKey && olSurname(au) === sn && olPlain(f.title) !== olPlain(it.title)) {
                    it.enTitle = f.title;   // not shown, not saved: the shelf match only (r2Owned decides)
                  }
                }
                one();
              });
            })(same[j]);
          }
        });
      }, function () { finish([], { kind: 'parse', status: res.status }); });
    }, function () { finish([], { kind: 'network', status: 0 }); });
  } catch (e) { finish([], { kind: 'network', status: 0 }); }
}

// A work's editions: only those with a four-digit year and a publisher; English or
// no language named first, newest first within each group; eight at most.
function openLibraryEditions(workKey, callback) {
  var done = false, timer = null;
  function finish(list, err) {
    if (done) { return; }
    done = true;
    if (timer) { window.clearTimeout(timer); }
    if (typeof callback === 'function') { callback(list, err || null); }
  }
  if (typeof workKey !== 'string' || !/^\/works\/OL\d+W$/.test(workKey)) { finish([], { kind: 'key', status: 0 }); return; }
  timer = window.setTimeout(function () { finish([], { kind: 'timeout', status: 0 }); }, 6000);
  try {
    fetch('https://openlibrary.org' + workKey + '/editions.json?limit=50').then(function (res) {
      if (!res.ok) { finish([], { kind: 'http', status: res.status }); return; }
      res.json().then(function (data) {
        var ents = (data && data.entries instanceof Array) ? data.entries : [], first = [], rest = [], i, j, e, m, pub, eng, none, pc, isbn, cov, ed;
        for (i = 0; i < ents.length; i++) {
          e = ents[i];
          if (!e) { continue; }
          m = (typeof e.publish_date === 'string') ? e.publish_date.match(/(^|[^0-9])([0-9]{4})([^0-9]|$)/) : null;
          pub = (e.publishers instanceof Array && typeof e.publishers[0] === 'string') ? e.publishers[0].replace(/^\s+|\s+$/g, '') : '';
          if (!m || !pub) { continue; }
          eng = false;
          none = !(e.languages instanceof Array) || e.languages.length === 0;
          if (!none) { for (j = 0; j < e.languages.length; j++) { if (e.languages[j] && e.languages[j].key === '/languages/eng') { eng = true; } } }
          pc = (typeof e.number_of_pages === 'number' && e.number_of_pages > 0) ? e.number_of_pages : null;
          isbn = (e.isbn_13 instanceof Array && e.isbn_13[0]) ? String(e.isbn_13[0]) : ((e.isbn_10 instanceof Array && e.isbn_10[0]) ? String(e.isbn_10[0]) : '');
          cov = (e.covers instanceof Array && typeof e.covers[0] === 'number' && e.covers[0] > 0) ? ('https://covers.openlibrary.org/b/id/' + e.covers[0] + '-M.jpg') : null;
          ed = { year: m[2], publisher: pub, pageCount: pc, isbn: isbn, coverUrl: cov,
                 detail: pc ? (pc + ' pages') : ((typeof e.edition_name === 'string') ? e.edition_name : ''), at: i,
                 // B1 fix (H2): only an edition in another language is saved under its own title; an English
                 // edition, or one with no language given, is saved under the row's title ('' here)
                 title: (!eng && !none && typeof e.title === 'string') ? e.title.replace(/^\s+|\s+$/g, '') : '' };
          if (eng || none) { first.push(ed); } else { rest.push(ed); }
        }
        function newest(a, b) { return (+b.year - +a.year) || (a.at - b.at); }
        first.sort(newest);
        rest.sort(newest);
        var out = first.concat(rest).slice(0, 8);
        for (i = 0; i < out.length; i++) { delete out[i].at; }   // the delete OPERATOR (not a method), ES3
        finish(out, null);
      }, function () { finish([], { kind: 'parse', status: res.status }); });
    }, function () { finish([], { kind: 'network', status: 0 }); });
  } catch (e2) { finish([], { kind: 'network', status: 0 }); }
}

// B1: rank (optional), the rooms' order (views.js r2Rank): rank(q, items, late) returns the candidates
// to show, best first. Open Library's all dropped asks Google Books; Google Books' all dropped is 'none'.
// B1 fix: tierOf (optional, views.js r2TitleTier) goes on to openLibrarySearch, which decides by it which works
// are asked about and which are shown under their English title. FIX ROUND B (#2): mine (optional, views.js r2Mine)
// goes on with it.
function findBooks(q, callback, rank, tierOf, mine) {
  var done = false;
  // B1: late (the third argument) is true when Open Library's English titles did not come in time
  function finish(items, outcome, late) { if (done) { return; } done = true; if (typeof callback === 'function') { callback(items, outcome, !!late); } }
  q = (typeof q === 'string') ? q.replace(/^\s+|\s+$/g, '') : '';
  if (navigator.onLine === false) { finish([], 'offline'); return; }
  var d = q.replace(/[\s-]/g, '');
  if (/^[0-9]{13}$/.test(d) || /^[0-9]{9}[0-9Xx]$/.test(d)) {
    resolveBook({ kind: 'isbn', isbn: d.toUpperCase() }, function (r) {
      if (r && r.status === 'strong' && r.book && r.book.title) {
        var b = r.book;
        finish([{ title: b.title, author: b.author || '', year: b.year || null, pageCount: (typeof b.pageCount === 'number') ? b.pageCount : null,
                  publisher: b.publisher || '', description: b.description || '', isbn: b.isbn || d.toUpperCase(),
                  coverUrl: b.coverUrl || null, coverCandidates: (b.coverCandidates instanceof Array) ? b.coverCandidates : [],
                  rawCategories: (b.rawCategories instanceof Array) ? b.rawCategories : [], workKey: '', editionCount: 0 }], 'ok');
        return;
      }
      finish([], (r && r.lookupFailed) ? 'down' : 'none');
    });
    return;
  }
  openLibrarySearch(q, function (items, err, late) {
    if (items && items.length && typeof rank === 'function') { items = rank(q, items, !!late); }
    if (items && items.length) { finish(items, 'ok', late); return; }
    var olNone = !err;   // Open Library answered and had nothing
    googleBooksSearch(q, function (gItems, gErr) {
      var out = [], i, vi, b;
      for (i = 0; gItems && i < gItems.length && out.length < 10; i++) {
        vi = gItems[i].volumeInfo || {};
        vi._printType = gItems[i].printType;
        b = volumeToBook(vi, volumeIsbn(vi));   // as resolveBook's title branch maps them
        if (!b.title) { continue; }
        b.workKey = '';
        b.editionCount = 0;
        if (typeof b.subtitle !== 'string') { b.subtitle = (typeof vi.subtitle === 'string') ? vi.subtitle : ''; }   // B1
        out.push(b);
      }
      if (out.length && typeof rank === 'function') { out = rank(q, out, false); }   // B1: no tier, not shown
      if (out.length) { finish(out, 'ok'); return; }
      finish([], (olNone || !gErr) ? 'none' : 'down');
    });
  }, tierOf, mine);
}

function resolveBook(query, callback) {
  var done = false;
  function finish(result) { if (done) { return; } done = true; if (typeof callback === 'function') { callback(result); } }
  // T14: `err` (from googleBooksSearch) means the lookup never COMPLETED. status
  // stays 'none' -- every existing reader of it (views.js 7121/7163/7801/8125/10500)
  // is byte-untouched -- and the two new fields ride ALONGSIDE it, so callers that
  // want to tell "no such book" from "could not ask" now can.
  function manualStub(stubIsbn, err) {
    return {
      status: 'none',
      lookupFailed:     !!err,
      lookupHttpStatus: err ? (err.status || 0) : 0,
      book: {
        title:   (query && query.title) ? query.title : '',
        author:  (query && query.author) ? query.author : '',
        year: null, pageCount: null, publisher: '', description: '',
        isbn:    stubIsbn || (query && query.isbn) || '',
        coverUrl: null, coverCandidates: []
      },
      alternates: [], query: query
    };
  }
  // SCAN-FIX.1 — Google Books had no match for an ISBN, or the call failed: ask Open
  // Library through its existing client (fetchOpenLibrary) before giving up. ISBN
  // branch only, never reached when Google matched. A miss, a 6 s silence, or a caller
  // that opts out (query.noFallback — "Fix this book", which overwrites the record)
  // returns today's stub unchanged, Google's err included, so lookupFailed keeps its meaning.
  function isbnViaOpenLibrary(olIsbn, err) {
    if (query.noFallback) { finish(manualStub(olIsbn, err)); return; }
    var olTimer = window.setTimeout(function () { finish(manualStub(olIsbn, err)); }, 6000);
    fetchOpenLibrary(olIsbn, function (ol) {
      window.clearTimeout(olTimer);
      if (!ol || !ol.title) { finish(manualStub(olIsbn, err)); return; }
      finish({
        status: 'strong',
        book: {
          title: ol.title, author: ol.author || '', year: ol.publishYear || null,
          pageCount: null, publisher: '', description: '', isbn: olIsbn,
          coverUrl: ol.coverUrl || null, coverCandidates: ol.coverUrl ? [ol.coverUrl] : [],
          rawCategories: []
        },
        alternates: [], query: query
      });
    });
  }
  if (!query || (query.kind !== 'isbn' && query.kind !== 'title')) { finish(manualStub('')); return; }

  if (query.kind === 'isbn') {
    var isbn = ('' + (query.isbn || '')).replace(/[\s-]/g, '');
    if (isbn.length === 0) { finish(manualStub('')); return; }
    googleBooksSearch('isbn:' + isbn, function (items, err) {
      if (!items || items.length === 0) { isbnViaOpenLibrary(isbn, err); return; }
      var vi0 = items[0].volumeInfo || {};
      vi0._printType = items[0].printType;
      var book = volumeToBook(vi0, isbn);
      var alts = [], k;
      for (k = 1; k < items.length && alts.length < 5; k++) {
        var viK = items[k].volumeInfo || {};
        alts.push(volumeToBook(viK, volumeIsbn(viK)));
      }
      finish({ status: 'strong', book: book, alternates: alts, query: query });
    });
    return;
  }

  var qTitle = ('' + (query.title || '')).replace(/^\s+|\s+$/g, '');
  if (qTitle.length === 0) { finish(manualStub('')); return; }
  var q = 'intitle:' + qTitle;
  if (typeof query.author === 'string' && query.author.length > 0) { q = q + '+inauthor:' + query.author; }
  googleBooksSearch(q, function (items, err) {
    if (!items || items.length === 0) { finish(manualStub('', err)); return; }
    var scored = [], i;
    for (i = 0; i < items.length; i++) {
      var vi = items[i].volumeInfo || {};
      vi._printType = items[i].printType;
      scored.push({ vi: vi, score: scoreVolume(query, vi) });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    var top = scored[0];
    var book = volumeToBook(top.vi, volumeIsbn(top.vi));
    var alts = [], k;
    for (k = 1; k < scored.length && alts.length < 5; k++) {
      alts.push(volumeToBook(scored[k].vi, volumeIsbn(scored[k].vi)));
    }
    // Stage 2: a confident auto-pick now requires a strong score AND a close
    // title match AND an ISBN on the top result. A junk/weak top (no ISBN,
    // periodical, implausibly old, low score) falls to 'weak' -> the review row
    // flags "check this" rather than silently auto-confirming. (ISBN-kind
    // queries above stay 'strong' -- an exact ISBN match is authoritative.)
    var topClose = titleCloseness((query && query.title) || '', top.vi.title || '');
    var topHasIsbn = !!volumeIsbn(top.vi);
    var status = (top.score >= 60 && topClose >= 0.65 && topHasIsbn) ? 'strong' : 'weak';
    finish({ status: status, book: book, alternates: alts, query: query });
  });
}

// resolveBatch(queries, callback): run resolveBook over each query
// SEQUENTIALLY (one proxy round-trip in flight at a time -- gentle on the
// rate limit) and callback(resultsArray) once all settle. Every query yields
// a result (resolveBook never drops), so results.length === queries.length.
function resolveBatch(queries, callback) {
  if (!queries || queries.length === 0) {
    if (typeof callback === 'function') { callback([]); }
    return;
  }
  var results = [];
  var idx = 0;
  function next() {
    if (idx >= queries.length) {
      if (typeof callback === 'function') { callback(results); }
      return;
    }
    var q = queries[idx];
    idx = idx + 1;
    resolveBook(q, function (r) { results.push(r); next(); });
  }
  next();
}

// =====================================================================
// Y2a BOOK DESCRIPTIONS (v3.356; docs/checkpoints/y2a-book-descriptions.md; Preston's rulings of 6 Dec 2026). A
// book's description is part of its own saved data. One engine does both jobs: the one-time fill started from the
// "Book descriptions" block on #deepread (deep-read.js), and the lookup after an add (views.js scanCommitBook,
// processBulkLines, openShelfEditor; intros.js doShelve). One book at a time, a pause between books; the books
// written are saved through markBooksDirty + saveState after every 10 and when the run ends.
//   * Only Google Books (the existing proxy) and Open Library are asked, and only with a book's title, author and ISBN.
//   * A description is written only into a blank one, never over one that is there. No other field changes except
//     descFrom ('google' | 'openlibrary' | 'none' = looked up, none found) and descAt (the ms of that lookup).
//   * 'none' only when the catalogues ANSWERED and held no matching description. A ceiling (Google 429 or 403, Open
//     Library 429), a failure (network, the per-book deadline, any other status, a reply that is not JSON) stops the
//     run and marks nothing; a Google 400 or 413 (that one query refused) skips that book unmarked and goes on.
//   * A book with neither an author nor an ISBN is not looked up and not marked: "can't be matched" (F4).
//   * The room guard: before any request, the shelf's one cloud document is measured by D1a's own meter (d1aSend,
//     which keeps d1aDocBytes.books); with less than one description's room under 650 KB, no request is made and the
//     run stops "no room". An add is never blocked or delayed by it: its book is saved as today, unmarked.
//   * Plain text: tags stripped, entities decoded, then cut to 600 at the last sentence end inside 600 (one in its
//     second half: an early "Dr." or "A novel." would keep a stub), else at a word and an ellipsis.
//   * The match rule (every LOOKUP): an ISBN match; or the first author's surname AND the folded main title (before
//     the first ":", a leading the/a/an dropped) agree, and when BOTH sides have a subtitle they share a real word
//     (DESC_STOP). A record the reader PICKED or a scan match they confirmed is the same book by construction: its
//     own description is kept without that test (ruling C), and only a book's fallback lookup is tested.
// =====================================================================
var DESC_MAX = 600;            // F3
var DESC_MIN = 40;             // shorter is catalogue filler ("No description available"): nothing is saved
var DESC_BATCH = 10;           // F1: saved after every 10 books written
var DESC_GAP_MS = 250;         // the pause between books
var DESC_WAIT_MS = 60000;      // one book's deadline, all its requests included (Google Books has no timeout of its own)
var DESC_OL_MS = 8000;         // one Open Library request's limit
var DESC_ROOM = 665600;        // 650 KB: no request once the shelf's document has less than DESC_NEED below it
var DESC_NEED = 1900;          // the most one description (600 characters, 3 bytes each) and its two marks can add
// A subtitle's "real words": its folded words of three or more letters or digits, except these.
var DESC_STOP = ' and the for with from into onto upon its his her hers their our your this that these those are was were not but nor yet via per vol volume volumes book books part parts ';
var descEng = { q: [], busy: false, timer: null, gen: 0, cur: null, stopAsked: false, fill: false,
                done: 0, found: 0, none: 0, skipped: 0, cant: 0, unsaved: 0, stop: '', status: 0, by: '', onChange: null };

function descBlank(s) { return typeof s !== 'string' || s.replace(/^\s+|\s+$/g, '') === ''; }
function descTagless(t) { return t.replace(/<\/?[a-z!][^>]*>/gi, ' '); }
// Plain text: tags out, the entities decoded (then any tag they spelled out again), white space collapsed.
function descPlain(s) {
  var t = (typeof s === 'string') ? descTagless(s) : '';
  t = t.replace(/&#([0-9]+);/g, function (m, d) { var n = parseInt(d, 10); return (n > 31 && n < 65536 && (n < 55296 || n > 57343)) ? String.fromCharCode(n) : ' '; });
  t = t.replace(/&#x([0-9a-f]+);/gi, function (m, h) { var n = parseInt(h, 16); return (n > 31 && n < 65536 && (n < 55296 || n > 57343)) ? String.fromCharCode(n) : ' '; });
  t = t.replace(/&([a-z]+);/gi, function (m, n) { var c = DESC_ENT[n.toLowerCase()]; return c ? String.fromCharCode(c) : m; });
  t = t.replace(/&nbsp;/gi, ' ').replace(/&quot;/gi, '"').replace(/&apos;/gi, '\'').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&amp;/gi, '&');
  return descTagless(t).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
}
// The named entities a catalogue text carries most (beyond the five decoded above), as character codes.
var DESC_ENT = { mdash: 8212, ndash: 8211, hellip: 8230, lsquo: 8216, rsquo: 8217, ldquo: 8220, rdquo: 8221, laquo: 171, raquo: 187,
                 copy: 169, reg: 174, trade: 8482, middot: 183, bull: 8226, eacute: 233, egrave: 232, ecirc: 234, aacute: 225, agrave: 224,
                 iacute: 237, oacute: 243, uacute: 250, ntilde: 241, ccedil: 231, auml: 228, ouml: 246, uuml: 252, szlig: 223 };
// F3: 600 at most; the last sentence end inside 600 (. ! or ?, any closing quote or bracket, then a space or the end)
// when it falls in the second half (red-team F1: an early one kept a permanent stub), else the last whole word and "...".
function descCut(t) {
  var re = new RegExp('[.!?][\'")\\]' + String.fromCharCode(8217, 8221) + ']*(?=\\s|$)', 'g'), m, end = -1, sp;
  if (t.length <= DESC_MAX) { return t; }
  while ((m = re.exec(t)) !== null) {
    if (m.index + m[0].length > DESC_MAX) { break; }
    end = m.index + m[0].length;
  }
  // only a sentence end in the second half: an early one ("Dr.", "A novel.") would keep a stub and lose the rest
  if (end >= DESC_MAX / 2) { return t.substring(0, end); }
  sp = t.lastIndexOf(' ', DESC_MAX - 1);
  return ((sp > 0) ? t.substring(0, sp) : t.substring(0, DESC_MAX - 1)).replace(/\s+$/, '') + String.fromCharCode(8230);
}
// What is saved, or '' (nothing worth saving).
function descText(s) { var t = descPlain(s); return (t.length < DESC_MIN) ? '' : descCut(t); }

function descIsbn(raw) { return (typeof isbnKey13 === 'function') ? isbnKey13(raw) : ''; }            // views.js
function descSurname(a) { return (typeof identitySurnameKey === 'function') ? identitySurnameKey(a) : ''; }   // views.js
function descFold(s) {
  var t = (typeof s === 'string') ? s.replace(/&/g, ' and ') : '';
  return (typeof r1Fold === 'function') ? r1Fold(t) : resolverNormalize(t);
}
// A title's main part (before the first ":", folded, a leading article dropped) and its subtitle (folded).
function descSplit(title, subtitle) {
  var t = (typeof title === 'string') ? title : '', i = t.indexOf(':'), sub = (typeof subtitle === 'string') ? subtitle : '';
  if (i !== -1) { sub = t.substring(i + 1) + ' ' + sub; t = t.substring(0, i); }
  return { main: descFold(t).replace(/^(the|a|an) /, ''), sub: descFold(sub) };
}
function descRealWords(folded) {
  var w = folded ? folded.split(' ') : [], out = {}, i;
  for (i = 0; i < w.length; i++) { if (w[i].length >= 3 && DESC_STOP.indexOf(' ' + w[i] + ' ') === -1) { out['w:' + w[i]] = true; } }
  return out;
}
// The match rule. rec = { title, subtitle, authors: [names], isbns: [codes] }.
function descMatches(book, rec) {
  var bi = descIsbn(book.isbn), bs = descSurname(book.author), same = false, i, bt, rt, wb, wr, k;
  if (!rec) { return false; }
  if (bi) { for (i = 0; i < rec.isbns.length; i++) { if (descIsbn(rec.isbns[i]) === bi) { return true; } } }
  if (!bs || (typeof candidateIsPeriodical === 'function' && candidateIsPeriodical((rec.title || '') + ' ' + (rec.subtitle || '')))) { return false; }
  for (i = 0; i < rec.authors.length; i++) { if (descSurname(rec.authors[i]) === bs) { same = true; } }
  if (!same) { return false; }
  bt = descSplit(book.title, '');
  rt = descSplit(rec.title, rec.subtitle);
  if (!bt.main || bt.main !== rt.main) { return false; }
  if (bt.sub && rt.sub) {   // both have a subtitle: they must share a real word
    wb = descRealWords(bt.sub);
    wr = descRealWords(rt.sub);
    for (k in wb) { if (wb.hasOwnProperty(k) && wr.hasOwnProperty(k)) { return true; } }
    return false;
  }
  return true;
}
// F4: a book the rule could ever match.
function descAskable(b) { return !!(descIsbn(b.isbn) || (descSurname(b.author) && descSplit(b.title, '').main)); }

// One Open Library GET with a status and a limit. cb(data, err): a 404 is an answer with nothing in it (null, null).
function descOlGet(url, cb) {
  var done = false, timer = window.setTimeout(function () { fin(null, { kind: 'timeout', status: 0 }); }, DESC_OL_MS);
  function fin(d, e) { if (done) { return; } done = true; window.clearTimeout(timer); cb(d, e); }
  try {
    fetch(url).then(function (res) {
      if (res.status === 404) { fin(null, null); return; }
      if (!res.ok) { fin(null, { kind: 'http', status: res.status }); return; }
      res.json().then(function (d) { fin(d, null); }, function () { fin(null, { kind: 'parse', status: res.status }); });
    }, function () { fin(null, { kind: 'network', status: 0 }); });
  } catch (e) { fin(null, { kind: 'network', status: 0 }); }
}
// An Open Library work's own description: a string or { type, value }.
function descOlText(d) {
  var v = d ? d.description : null;
  if (v && typeof v === 'object' && typeof v.value === 'string') { v = v.value; }
  return descText(v);
}
function descGbRec(item) {
  var vi = (item && item.volumeInfo) ? item.volumeInfo : {}, ids = [], i, x;
  x = (vi.industryIdentifiers instanceof Array) ? vi.industryIdentifiers : [];
  for (i = 0; i < x.length; i++) { if (x[i] && x[i].identifier) { ids.push('' + x[i].identifier); } }
  return { title: vi.title || '', subtitle: vi.subtitle || '', authors: (vi.authors instanceof Array) ? vi.authors : [], isbns: ids, text: vi.description };
}

// One book's lookup. cb once: {kind:'found', text, from} | {kind:'none'} | {kind:'skip', status, by} |
// {kind:'stop', why:'ceiling'|'failure', status, by}. hand.workKey: the Open Library work the reader picked, asked first.
// Order: that work; Google Books by ISBN; Google Books by title and author; Open Library by ISBN, then by title and
// author (up to three matching works). Each step sends only the ISBN, or the title and the author.
function descAsk(book, hand, cb, alive) {
  var raw = ('' + (book.isbn || '')).toUpperCase().replace(/[^0-9X]/g, ''), isbn = descIsbn(raw),
      main = ('' + (book.title || '')).split(':')[0].replace(/^\s+|\s+$/g, ''), author = ('' + (book.author || '')).replace(/^\s+|\s+$/g, ''),
      byName = !!(descSurname(author) && main), steps = [], tried = {}, works = 0,
      fields = '&fields=key,title,subtitle,author_name,isbn&limit=5';
  if (hand && typeof hand.workKey === 'string' && /^\/works\/OL[0-9]+W$/.test(hand.workKey)) { steps.push({ k: 'work', key: hand.workKey }); }
  if (isbn) { steps.push({ k: 'gb', q: 'isbn:' + raw }); }
  if (byName) { steps.push({ k: 'gb', q: 'intitle:' + main.substring(0, 150) + '+inauthor:' + author.substring(0, 100) }); }
  if (isbn) { steps.push({ k: 'ols', url: 'https://openlibrary.org/search.json?q=' + encodeURIComponent('isbn:' + raw) + fields }); }
  if (byName) { steps.push({ k: 'ols', url: 'https://openlibrary.org/search.json?title=' + encodeURIComponent(main) + '&author=' + encodeURIComponent(author) + fields }); }
  function stopFor(by, err) {
    var st = (err && err.status) || 0;
    if (err && err.kind === 'http' && (st === 429 || (st === 403 && by === 'Google Books'))) { return { kind: 'stop', why: 'ceiling', status: st, by: by }; }
    return { kind: 'stop', why: 'failure', status: st, by: by };
  }
  function work(key, then) {
    if (alive && !alive()) { return; }   // the engine gave up on this book (its deadline): ask nothing more
    tried[key] = true;
    works = works + 1;
    descOlGet('https://openlibrary.org' + key + '.json', function (d, err) {
      var t;
      if (err) { cb(stopFor('Open Library', err)); return; }
      t = descOlText(d);
      if (t) { cb({ kind: 'found', text: t, from: 'openlibrary' }); return; }
      then();
    });
  }
  function run(i) {
    var s = steps[i];
    if (alive && !alive()) { return; }
    if (!s) { cb({ kind: 'none' }); return; }   // every catalogue answered; none held a matching description
    if (s.k === 'work') { work(s.key, function () { run(i + 1); }); return; }
    if (s.k === 'gb') {
      googleBooksSearch(s.q, function (items, err) {
        var j, rec, t;
        if (err) {
          if (err.kind === 'http' && (err.status === 400 || err.status === 413)) { cb({ kind: 'skip', status: err.status, by: 'Google Books' }); return; }
          cb(stopFor('Google Books', err));
          return;
        }
        for (j = 0; items && j < items.length; j++) {
          rec = descGbRec(items[j]);
          if (descMatches(book, rec)) { t = descText(rec.text); if (t) { cb({ kind: 'found', text: t, from: 'google' }); return; } }
        }
        run(i + 1);
      });
      return;
    }
    descOlGet(s.url, function (d, err) {
      var docs = (d && d.docs instanceof Array) ? d.docs : [], keys = [], j, dc;
      if (err) { cb(stopFor('Open Library', err)); return; }
      for (j = 0; j < docs.length; j++) {
        dc = docs[j];
        if (!dc || typeof dc.key !== 'string' || !/^\/works\/OL[0-9]+W$/.test(dc.key) || tried[dc.key]) { continue; }
        if (descMatches(book, { title: dc.title || '', subtitle: dc.subtitle || '', authors: (dc.author_name instanceof Array) ? dc.author_name : [],
                                isbns: (dc.isbn instanceof Array) ? dc.isbn : [] })) { keys.push(dc.key); tried[dc.key] = true; }
      }
      function each(n) {
        if (n >= keys.length || works >= 3) { run(i + 1); return; }
        work(keys[n], function () { each(n + 1); });
      }
      each(0);
    });
  }
  run(0);
}

function descNotify() { if (typeof descEng.onChange === 'function') { try { descEng.onChange(); } catch (e) { /* the page's own trouble */ } } }
function descSignedUid() { var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null; return (u && u.uid) ? u.uid : ''; }
function descOnShelf(uid, id) {
  var ub = (state.userBooks && state.userBooks[uid]) ? state.userBooks[uid] : null, i;
  if (!ub || !(ub.bookIds instanceof Array)) { return false; }
  for (i = 0; i < ub.bookIds.length; i++) { if (ub.bookIds[i] === id) { return true; } }
  return false;
}
// The record a job may write, re-read NOW (a merge can replace the object while a lookup is out): the signed-in
// reader's own, on their shelf, its description still blank and never looked up.
function descTarget(job) {
  var b;
  if (!job || job.uid !== descSignedUid() || !descOnShelf(job.uid, job.id)) { return null; }
  b = state.books ? state.books[job.id] : null;
  if (!b || typeof b !== 'object' || !descBlank(b.description) || (typeof b.descFrom === 'string' && b.descFrom !== '')) { return null; }
  return b;
}
// The shelf's document by D1a's own meter (d1aSend measures the document saveState would send: d1aDocBytes.books).
// -1 when it cannot be measured, which counts as no room.
function descDocBytes(uid) {
  if (typeof d1aSend !== 'function' || typeof buildUserBookDoc !== 'function') { return -1; }
  try { d1aSend('books', uid, buildUserBookDoc(uid)); } catch (e) { return -1; }
  return (typeof d1aDocBytes.books === 'number') ? d1aDocBytes.books : -1;
}
function descRoom(uid) { var n = descDocBytes(uid); return { ok: n >= 0 && n + DESC_NEED <= DESC_ROOM, bytes: n }; }
function descFlush() { if (descEng.unsaved > 0) { descEng.unsaved = 0; markBooksDirty(); saveState(); } }
function descKick(ms) {
  if (descEng.timer || descEng.busy) { return; }
  descEng.timer = window.setTimeout(function () { descEng.timer = null; descPump(); }, ms || 0);
}
// The run ends: nothing more is asked, what was written is saved, the stop is kept for the page.
function descEnd(stop, res) {
  descEng.q = [];
  descEng.stopAsked = false;
  descEng.fill = false;
  descEng.stop = stop;
  descEng.status = (res && typeof res.status === 'number') ? res.status : 0;
  descEng.by = (res && res.by) ? res.by : '';
  descFlush();
  descNotify();
}
function descPump() {
  var job, b, room, gen, timer;
  if (descEng.busy) { return; }
  if (descEng.stopAsked) { descEnd('asked', null); return; }
  job = descEng.q.shift();
  if (!job) {
    descFlush();
    if (descEng.fill) { descEng.fill = false; descEng.stop = 'done'; }
    descNotify();
    return;
  }
  b = descTarget(job);
  if (!b) { descKick(0); return; }
  if (!descAskable(b)) { descEng.cant = descEng.cant + 1; descKick(0); return; }   // F4: not asked, not marked
  room = descRoom(job.uid);
  if (!room.ok) { descEnd('room', { status: room.bytes, by: '' }); return; }         // no request with no room
  job.t = b.title || ''; job.a = b.author || ''; job.i = b.isbn || '';
  descEng.busy = true;
  descEng.cur = job;
  descEng.gen = descEng.gen + 1;
  gen = descEng.gen;
  timer = window.setTimeout(function () {
    if (gen !== descEng.gen) { return; }
    descEng.gen = descEng.gen + 1;   // the late answer, if it ever comes, is dropped
    descAfter(job, { kind: 'stop', why: 'failure', status: 0, by: 'the ' + (DESC_WAIT_MS / 1000) + ' s limit for one book' });
  }, DESC_WAIT_MS);
  descAsk({ title: job.t, author: job.a, isbn: job.i }, job.hand, function (res) {
    if (gen !== descEng.gen) { return; }
    descEng.gen = descEng.gen + 1;
    window.clearTimeout(timer);
    descAfter(job, res);
  }, function () { return gen === descEng.gen; });
}
function descAfter(job, res) {
  var b;
  descEng.busy = false;
  descEng.cur = null;
  if (!res || res.kind === 'stop') { descEnd(res ? res.why : 'failure', res); return; }   // nothing marked for this book
  if (res.kind === 'skip') { descEng.skipped = descEng.skipped + 1; descNotify(); descKick(DESC_GAP_MS); return; }
  b = descTarget(job);
  // written only to the same record it was asked for: still blank, never looked up, the same title, author and ISBN
  if (b && (b.title || '') === job.t && (b.author || '') === job.a && (b.isbn || '') === job.i) {
    if (res.kind === 'found') { b.description = res.text; b.descFrom = res.from; descEng.found = descEng.found + 1; }
    else { b.descFrom = 'none'; descEng.none = descEng.none + 1; }
    b.descAt = new Date().getTime();
    descEng.done = descEng.done + 1;
    descEng.unsaved = descEng.unsaved + 1;
    if (descEng.unsaved >= DESC_BATCH) { descFlush(); }
  }
  descNotify();
  descKick(DESC_GAP_MS);
}
function descEnqueue(uid, id, hand) {
  var i;
  if (!uid || !id) { return false; }
  if (descEng.cur && descEng.cur.uid === uid && descEng.cur.id === id) { return false; }
  for (i = 0; i < descEng.q.length; i++) { if (descEng.q[i].uid === uid && descEng.q[i].id === id) { return false; } }
  descEng.q.push({ uid: uid, id: id, hand: hand || null });
  descKick(0);
  return true;
}

// THE ADD PATHS' DOORS. Neither throws, neither waits: the book is already saved, and a failed lookup leaves it as
// today, unmarked, for the fill. hand = the record the reader picked or confirmed: { text } (its own description, from
// Google Books) or { workKey } (an Open Library work).
// descKeepPicked: called by scanCommitBook BEFORE its first save, on the record it just made. Keeps the picked record's
// own description (made plain, cut to 600) when there is room. true when it kept one (then no lookup is queued).
function descKeepPicked(uid, b, hand) {
  var t;
  try {
    if (!b || !hand || typeof hand.text !== 'string' || !descBlank(b.description)) { return false; }
    t = descText(hand.text);
    if (!t || !descRoom(uid).ok) { return false; }
    b.description = t;
    b.descFrom = 'google';
    b.descAt = new Date().getTime();
    return true;
  } catch (e) { return false; }
}
// descOnAdd: the lookup after an add, through the engine's own queue and batching (condition 6).
function descOnAdd(uid, id, hand) {
  try { return descEnqueue(uid, id, (hand && hand.workKey) ? { workKey: hand.workKey } : null); } catch (e) { return false; }
}

// THE FILL (#deepread). The counts, for the signed-in reader's shelf, each book once.
function descCounts(uid) {
  var c = { books: 0, has: 0, none: 0, cant: 0, todo: 0 }, ub = (uid && state.userBooks) ? state.userBooks[uid] : null,
      ids = (ub && ub.bookIds instanceof Array) ? ub.bookIds : [], seen = {}, i, b;
  for (i = 0; i < ids.length; i++) {
    if (typeof ids[i] !== 'string' || seen['b:' + ids[i]]) { continue; }
    seen['b:' + ids[i]] = true;
    b = state.books ? state.books[ids[i]] : null;
    if (!b || typeof b !== 'object') { continue; }
    c.books = c.books + 1;
    if (!descBlank(b.description)) { c.has = c.has + 1; }
    else if (typeof b.descFrom === 'string' && b.descFrom !== '') { c.none = c.none + 1; }
    else if (!descAskable(b)) { c.cant = c.cant + 1; }
    else { c.todo = c.todo + 1; }
  }
  return c;
}
// Start (or carry on) the fill: every book not yet looked up, in shelf order. { ok, n } or { ok:false, why }.
function descFillStart() {
  var uid = descSignedUid(), ub, ids, i, n = 0, b, seen = {};
  if (!uid) { return { ok: false, why: 'Sign in first.' }; }
  if (!booksLoaded) { return { ok: false, why: 'Your shelf is still loading. Try again in a moment.' }; }
  if (descEng.fill) { return { ok: false, why: 'Already looking up.' }; }
  descEng.done = 0; descEng.found = 0; descEng.none = 0; descEng.skipped = 0; descEng.cant = 0;
  descEng.stop = ''; descEng.status = 0; descEng.by = ''; descEng.stopAsked = false;
  ub = state.userBooks ? state.userBooks[uid] : null;
  ids = (ub && ub.bookIds instanceof Array) ? ub.bookIds : [];
  for (i = 0; i < ids.length; i++) {
    if (typeof ids[i] !== 'string' || seen['b:' + ids[i]]) { continue; }
    seen['b:' + ids[i]] = true;
    b = state.books ? state.books[ids[i]] : null;
    if (b && typeof b === 'object' && descBlank(b.description) && !(typeof b.descFrom === 'string' && b.descFrom !== '') && descAskable(b)) {
      if (descEnqueue(uid, ids[i], null)) { n = n + 1; }
    }
  }
  descEng.fill = n > 0;
  if (!n) { descEng.stop = 'nothing'; }
  descNotify();
  return { ok: true, n: n };
}
// Stop: the book in hand finishes, what was written is saved, then it ends.
function descFillStop() { if (descEng.fill || descEng.busy || descEng.q.length) { descEng.stopAsked = true; descKick(0); } }

// =====================================================================
// Alive Yumi -- voice-out (TTS playback). playLine(text, onStart, onEnd)
// speaks a gate-PASSED line via the ElevenLabs proxy (x-praxis-key gated).
// Per-utterance in-memory cache reuses an object URL on replay (no re-fetch,
// no budget spend). A soft daily budget (ls-backed, resets per day, mirrors
// the gate's _yumiGateBudgetSpend) caps cost; over budget -> skip audio
// silently (render-only, no error). onStart fires when audio begins, onEnd
// when it ends/fails, so the caller drives Bloom. The voiceOn pref is checked
// by the caller (yumi-ui.js isVoiceOn); playLine assumes voice is wanted.
// =====================================================================
var ELEVENLABS_PROXY_URL = PRAXIS_API_BASE + '/.netlify/functions/elevenlabs-proxy';
var TTS_DAILY_CAP = 120;
var _ttsCache = {};      // text -> object URL (session-lived)
var _ttsAudio = null;    // the single active Audio element

function _ttsBudgetSpend() {
  var rec = ls('praxis_tts_budget', { day: '', count: 0 });
  var now = new Date();
  var day = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  if (!rec || rec.day !== day) { rec = { day: day, count: 0 }; }
  if (rec.count >= TTS_DAILY_CAP) { sv('praxis_tts_budget', rec); return false; }
  rec.count = rec.count + 1;
  sv('praxis_tts_budget', rec);
  return true;
}

function _ttsPlayUrl(url, onStart, onEnd) {
  // Stop any line currently speaking before starting the next.
  if (_ttsAudio) {
    try { _ttsAudio.pause(); } catch (e) {}
    _ttsAudio = null;
  }
  var audio = new Audio(url);
  _ttsAudio = audio;
  var settled = false;
  function done() {
    if (settled) { return; }
    settled = true;
    if (_ttsAudio === audio) { _ttsAudio = null; }
    if (typeof onEnd === 'function') { onEnd(); }
  }
  audio.addEventListener('playing', function () {
    if (typeof onStart === 'function') { onStart(); }
  });
  audio.addEventListener('ended', done);
  audio.addEventListener('error', done);
  var p = audio.play();
  if (p && typeof p.then === 'function') {
    p.then(null, function () { done(); });   // autoplay blocked / decode error
  }
}

function playLine(text, onStart, onEnd) {
  var t = (typeof text === 'string') ? text.replace(/^\s+|\s+$/g, '') : '';
  if (t === '') { if (typeof onEnd === 'function') { onEnd(); } return; }
  // L3.1: her words (which can quote the reader's notes) reach ElevenLabs only
  // after the read-aloud ask was answered "Read aloud". Fail-closed seam: the ask
  // itself lives at the speak site (yumi-ui.js), this refuses any other path.
  var _rcu = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  var _rp = (_rcu && _rcu.uid && typeof getProfile === 'function') ? getProfile(_rcu.uid) : null;
  if (!_rp || _rp.readAloudAsked !== 'granted') { if (typeof onEnd === 'function') { onEnd(); } return; }

  // Cache hit -> replay without a fetch or a budget spend.
  if (_ttsCache[t]) {
    _ttsPlayUrl(_ttsCache[t], onStart, onEnd);
    return;
  }

  // Over the soft daily budget -> render-only, skip audio silently.
  if (!_ttsBudgetSpend()) {
    if (typeof onEnd === 'function') { onEnd(); }
    return;
  }

  // L3.2 (k): the proxy now enforces the per-uid ceiling, so the call carries the
  // Firebase ID token like the Claude door does. No signed-in user -> silent, no send.
  var ttsUser = (typeof firebase !== 'undefined' && firebase.auth) ? firebase.auth().currentUser : null;
  if (!ttsUser || typeof ttsUser.getIdToken !== 'function') { if (typeof onEnd === 'function') { onEnd(); } return; }
  ttsUser.getIdToken().then(function (token) {
    return fetch(ELEVENLABS_PROXY_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'x-praxis-key': PRAXIS_CLIENT_KEY, 'Authorization': 'Bearer ' + token },
      body:    JSON.stringify({ text: t })
    });
  }).then(function (res) {
    if (!res || !res.ok) { return null; }
    return res.blob();
  }).then(function (blob) {
    if (!blob) { if (typeof onEnd === 'function') { onEnd(); } return; }
    var url = URL.createObjectURL(blob);
    _ttsCache[t] = url;
    _ttsPlayUrl(url, onStart, onEnd);
  }, function () {
    // network / proxy / decode error -> stay silent, no chrome.
    if (typeof onEnd === 'function') { onEnd(); }
  });
}

// ═══════════════════════════════════════════════════════════════════════
// L3.1 — SEND ERROR COUNTS (opt-in, thirteenth r8). measure.js stays network-free;
// this is the only sender, and it runs only when profile.sendErrorCounts is true.
// Once per UTC day it posts exactly { kinds, opened, version }: error counts by
// kind, where a kind is the source FILE NAME + LINE NUMBER and never any part of
// the message (measure.js's signature carries up to 80 chars of message text,
// which can echo the reader -- stripped here); opened = the app opened today
// (true when this runs, which is on a signed-in boot); version = CACHE_VERSION.
// The endpoint verifies the ID token and never stores the uid.
// ═══════════════════════════════════════════════════════════════════════
// L3.1 (F-A1): NEW account = Auth creationTime at/after L3_NEW_ACCOUNT_CUTOFF.
// creationTime is server-set (RFC-1123 string on the compat SDK), so it reads the
// same on every device. Unknown/unparseable -> false (keep the legacy default).
function l3IsNewAccount(fbUser) {
  var ct = (fbUser && fbUser.metadata) ? fbUser.metadata.creationTime : null;
  var t = ct ? Date.parse(ct) : NaN;
  return !isNaN(t) && typeof L3_NEW_ACCOUNT_CUTOFF === 'number' && t >= L3_NEW_ACCOUNT_CUTOFF;
}

// RT-4: of the remote doc's answer to the one yes and this device's, the newer
// (by yumiYesAt) wins; a remote doc without the field (a pre-L3 client) keeps local.
function l3NewerYes(rd, local) {
  var rAt = (rd && typeof rd.yumiYesAt === 'number') ? rd.yumiYesAt : -1;
  var lAt = (local && typeof local.yumiYesAt === 'number') ? local.yumiYesAt : 0;
  if (rd && typeof rd.yumiYes === 'string' && rAt >= lAt) { return { yumiYes: rd.yumiYes, yumiYesAt: (rAt < 0 ? 0 : rAt) }; }
  return { yumiYes: (local && local.yumiYes) ? local.yumiYes : '', yumiYesAt: lAt };
}

var ERROR_COUNTS_URL = PRAXIS_API_BASE + '/.netlify/functions/error-counts';
var ERROR_COUNTS_SENT_KEY = 'praxis_errc_sent_day_';   // + uid (RT-10: per account)

function errorCountKinds(errs) {
  var kinds = {}, k, at, kind, n = 0;
  if (!errs || typeof errs !== 'object') { return kinds; }
  for (k in errs) {
    if (!Object.prototype.hasOwnProperty.call(errs, k) || typeof errs[k] !== 'number') { continue; }
    at = k.lastIndexOf(' @');
    kind = (at >= 0) ? k.substring(at + 2) : '?:0';
    if (!/^(?:[A-Za-z0-9_\-]{1,32}\.js|\?):[0-9]{1,7}$/.test(kind)) { kind = '?:0'; }   // same shape the endpoint accepts
    if (typeof kinds[kind] !== 'number') {
      if (n >= 40) { continue; }
      kinds[kind] = 0;
      n = n + 1;
    }
    kinds[kind] = kinds[kind] + errs[k];
  }
  return kinds;
}

function maybeSendErrorCounts(uid) {
  var p = (uid && typeof getProfile === 'function') ? getProfile(uid) : null;
  if (!p || p.sendErrorCounts !== true) { return false; }
  if (!window.PraxisMeasure || typeof firebase === 'undefined' || !firebase.auth) { return false; }
  var day = new Date().toISOString().substring(0, 10);
  if (ls(ERROR_COUNTS_SENT_KEY + uid, '') === day) { return false; }
  var fbUser = firebase.auth().currentUser;
  if (!fbUser || typeof fbUser.getIdToken !== 'function') { return false; }
  var body = { kinds: errorCountKinds(PraxisMeasure.errors()), opened: true, version: '' };
  sv(ERROR_COUNTS_SENT_KEY + uid, day);   // stamped before the send on purpose: a lost report is never retried in a loop
  // The bundle version is read the way #diag reads it: the SW cache name.
  var verP = (window.caches && caches.keys) ? caches.keys() : Promise.resolve([]);
  verP.then(function (keys) {
    var i;
    for (i = 0; keys && i < keys.length; i = i + 1) {
      if (/^praxis-v[0-9]+\.[0-9]+$/.test(keys[i])) { body.version = keys[i]; }
    }
  }, function () {}).then(function () {
    return fbUser.getIdToken();
  }).then(function (token) {
    return fetch(ERROR_COUNTS_URL, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'x-praxis-key': PRAXIS_CLIENT_KEY, 'Authorization': 'Bearer ' + token },
      body:    JSON.stringify(body)
    });
  }).then(null, function () { /* a lost count is fine; never retried in a loop */ });
  return true;
}

// ═══════════════════════════════════════════════════════════════════════
// P1 Item 3 — EXPORT. A reader gets ALL their data out, in a form they can use:
// ONE archive (praxis-export-<date>.zip, STORE-only, hand-written, no library)
// holding praxis.json (CANONICAL — built from the SAME eight Firestore payload
// builders the sync writes, so it equals the cloud record by construction) and a
// Markdown bundle a human can read without a parser: one file per book (marks,
// notes, rating, artifact), one per arc (sub-theories + evidence), notebook.md,
// profile.md, README.md, and the notebook photos as images/<id>.<ext>. PROSE
// INVARIANT: every valueMarks[].why, entry body, artifact body, sub-theory body
// appears VERBATIM in both formats. Reachable from the Profile's Settings card
// (Your data) and offered first in the account-deletion flow (Item 2).
// Delivery: navigator.share with a File when navigator.canShare says so (the
// installed iOS PWA — Files / AirDrop / Mail), else an <a download>. The share
// must run inside a user gesture, so the flow is two-step: PREPARE (async:
// Firestore projections + IndexedDB photos) then a second tap SAVES.
// ES3: var/function, string concat, two-arg .then. Typed arrays / Blob / File
// are runtime objects, not syntax.
// ═══════════════════════════════════════════════════════════════════════

var EXPORT_FORMAT_VERSION = 1;

// The two payloads that were inline in their save functions are hoisted here so
// the export and the sync write the SAME fields (the HOIST lesson).
function buildUserProfileDoc(uid, profile, stampFn) {
  return {
    displayNameOverride: (profile && profile.displayNameOverride) ? profile.displayNameOverride : '',
    penName:             (profile && profile.penName) ? profile.penName : '',
    tagline:             (profile && profile.tagline) ? profile.tagline : '',
    onboardingSeen:      (profile && profile.onboardingSeen === true),
    yumiReadsAlong:      !(profile && profile.yumiReadsAlong === false),
    yumiReaderModel:     !!(profile && profile.yumiReaderModel === true),
    yumiWebGrounding:    !!(profile && profile.yumiWebGrounding === true),
    voiceOn:             !!(profile && profile.voiceOn === true),
    talkMode:            (profile && profile.talkMode === 'hands-free') ? 'hands-free' : 'push-to-talk',
    values:              (profile && profile.values instanceof Array) ? profile.values : [],
    statement:           (profile && typeof profile.statement === 'string') ? profile.statement : '',
    carryingQuestion:    (profile && typeof profile.carryingQuestion === 'string') ? profile.carryingQuestion : '',
    // L3.1 consent (read side: the loadProfileFromFirestore mapping).
    yumiYes:             (profile && typeof consentAnswer === 'function') ? consentAnswer(profile.yumiYes) : '',
    yumiYesAt:           (profile && typeof profile.yumiYesAt === 'number') ? profile.yumiYesAt : 0,
    dictationAsked:      (profile && typeof consentAnswer === 'function') ? consentAnswer(profile.dictationAsked) : '',
    dictationAskedAt:    (profile && typeof profile.dictationAskedAt === 'number') ? profile.dictationAskedAt : 0,
    readAloudAsked:      (profile && typeof consentAnswer === 'function') ? consentAnswer(profile.readAloudAsked) : '',
    sendErrorCounts:     !!(profile && profile.sendErrorCounts === true),
    updatedAt:           stampFn()
  };
}
function buildUserReaderModelDoc(uid, model, stampFn) {
  var m = (model && typeof model === 'object') ? model : {};
  var threads = (m.threads instanceof Array) ? m.threads : [];
  var prof = (m.profile && typeof m.profile === 'object') ? m.profile : {};
  return {
    threads:   threads,
    profile: {
      summary:   (typeof prof.summary === 'string') ? prof.summary : '',
      updatedAt: (typeof prof.updatedAt === 'number') ? prof.updatedAt : 0,
      source:    (prof.source === 'edited') ? 'edited' : 'auto'
    },
    updatedAt: (typeof m.updatedAt === 'number') ? m.updatedAt : 0,
    // L4.2 (lens-contract §3): the reader's words to a lens let go -- a separate
    // array beside threads (the thread schema is untouched).
    lensWords: (typeof sanitizeLensWords === 'function') ? sanitizeLensWords(m.lensWords) : [],
    syncedAt:  stampFn()
  };
}
function _fsServerStamp() { return firebase.firestore.FieldValue.serverTimestamp(); }

// The six map builders stamp updatedAt with a Firestore sentinel; in the export
// that field becomes the export instant (the ONLY transformation applied — every
// record object is carried by reference, untouched).
function _exportStampDoc(doc, exportedAt) {
  if (doc && typeof doc === 'object') {
    if (Object.prototype.hasOwnProperty.call(doc, 'updatedAt')) { doc.updatedAt = exportedAt; }
    if (Object.prototype.hasOwnProperty.call(doc, 'syncedAt'))  { doc.syncedAt  = exportedAt; }
  }
  return doc;
}

// The canonical record. `published` = [{id, data}] from publishedArcs where
// authorUid == uid; `publicProfile` = publicProfiles/{uid} data or null.
function buildExportBundle(uid, email, published, publicProfile, exportedAt) {
  var stamp = function () { return exportedAt; };
  var rm = (typeof getReaderModel === 'function') ? getReaderModel(uid) : null;
  return {
    format:        'praxis-export',
    version:       EXPORT_FORMAT_VERSION,
    schemaVersion: state.SCHEMA_VERSION,
    exportedAt:    exportedAt,
    exportedAtIso: new Date(exportedAt).toISOString(),
    uid:           uid,
    email:         email || '',
    collections: {
      userBooks:       _exportStampDoc(buildUserBookDoc(uid), exportedAt),
      userArcs:        _exportStampDoc(buildUserArcsDoc(uid), exportedAt),
      userNotebook:    _exportStampDoc(buildUserNotebookDoc(uid), exportedAt),
      userSubTheories: _exportStampDoc(buildUserSubTheoriesDoc(uid), exportedAt),
      userThemes:      _exportStampDoc(buildUserThemesDoc(uid), exportedAt),
      userLensOffers:  _exportStampDoc(buildUserLensOffersDoc(uid), exportedAt),   // L4.2 (lens-contract §5)
      userArtifacts:   _exportStampDoc(buildUserArtifactsDoc(uid), exportedAt),
      userProfiles:    buildUserProfileDoc(uid, getProfile(uid), stamp),
      userReaderModel: buildUserReaderModelDoc(uid, rm, stamp)
    },
    published:     published || [],
    publicProfile: publicProfile || null
  };
}

// ── Markdown ───────────────────────────────────────────────────────────
function _mdDate(ms) {
  if (typeof ms !== 'number' || !(ms > 0)) { return ''; }
  var d = new Date(ms);
  var m = d.getMonth() + 1, day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
}
function _mdSlug(s, fallback) {
  var t = (typeof s === 'string') ? s : '';
  t = t.replace(/[\\\/:*?"<>|#%&{}$!'@+`=\[\]]/g, ' ').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
  if (t.length > 80) { t = t.slice(0, 80).replace(/\s+$/, ''); }
  return t.length ? t : fallback;
}
function _mdMarks(marks, indent) {
  var out = '', i, m;
  if (!(marks instanceof Array) || marks.length === 0) { return ''; }
  for (i = 0; i < marks.length; i++) {
    m = marks[i];
    if (!m) { continue; }
    out += indent + '- **' + (m.value || '') + '**';
    if (typeof m.why === 'string' && m.why.length) { out += ' — ' + m.why; }
    out += '\n';
  }
  return out;
}
function _mdImages(entry, rel) {
  var out = '', i, im;
  if (!entry || !(entry.images instanceof Array)) { return ''; }
  for (i = 0; i < entry.images.length; i++) {
    im = entry.images[i];
    if (!im || !im.id) { continue; }
    out += '\n![' + (im.caption || '') + '](' + rel + 'images/' + im.id + ')\n';
  }
  return out;
}
function _mdEntry(entry, heading, rel) {
  var out = heading + ' ' + ((typeof notebookRegisterLabel === 'function') ? notebookRegisterLabel(entry.register) : (entry.register || 'Note'));
  var when = _mdDate(entry.createdAt);
  if (when) { out += ' · ' + when; }
  if (entry.isPrivate) { out += ' · private'; }
  out += '\n\n' + (typeof entry.body === 'string' ? entry.body : '') + '\n';
  out += _mdImages(entry, rel);
  return out + '\n';
}
function _bookLine(b) { return (b && b.title ? b.title : 'Untitled') + (b && b.author ? ' — ' + b.author : ''); }

function _exportEntriesFor(bundle, predicate) {
  var em = bundle.collections.userNotebook.notebookEntries || {}, k, e, list = [];
  for (k in em) { if (Object.prototype.hasOwnProperty.call(em, k) && em[k] && predicate(em[k])) { list.push(em[k]); } }
  list.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  return list;
}

function exportBookMarkdown(bundle, bookId) {
  var b = bundle.collections.userBooks.books[bookId];
  if (!b) { return ''; }
  var md = '# ' + (b.title || 'Untitled') + '\n';
  if (b.author) { md += '*' + b.author + '*\n'; }
  md += '\n';
  md += '- Status: ' + (b.status || '') + '\n';
  if (b.rating !== null && typeof b.rating !== 'undefined') { md += '- Rating: ' + b.rating + '\n'; }
  if (b.dateRead) { md += '- Read: ' + b.dateRead + '\n'; }
  if (b.finishedAt) { md += '- Finished: ' + _mdDate(b.finishedAt) + '\n'; }
  if (b.addedAt) { md += '- Added: ' + _mdDate(b.addedAt) + '\n'; }
  if (b.isbn) { md += '- ISBN: ' + b.isbn + '\n'; }
  if (b.movedMe) { md += '- Moved me: yes\n'; }
  if (b.category || b.categoryOverride) { md += '- Category: ' + (b.categoryOverride || b.category) + '\n'; }
  if (b.description) { md += '\n' + b.description + '\n'; }
  var marks = _mdMarks(b.valueMarks, '');
  if (marks) { md += '\n## Value marks\n\n' + marks; }
  var entries = _exportEntriesFor(bundle, function (e) { return e.bookIds instanceof Array && e.bookIds.indexOf(bookId) !== -1; });
  var i;
  if (entries.length) {
    md += '\n## Notes\n\n';
    for (i = 0; i < entries.length; i++) { md += _mdEntry(entries[i], '###', '../'); }
  }
  var arts = bundle.collections.userArtifacts.bookArtifacts || {}, ak, art = null;
  for (ak in arts) { if (Object.prototype.hasOwnProperty.call(arts, ak) && arts[ak] && arts[ak].bookId === bookId) { art = arts[ak]; break; } }
  if (art && (art.title || art.body)) {
    md += '\n## Artifact\n\n';
    if (art.title) { md += '### ' + art.title + '\n\n'; }
    if (art.body) { md += art.body + '\n'; }
  }
  return md;
}

function _exportSubMarkdown(bundle, st, rel) {
  var md = '### ' + (st.header || '(unnamed)') + (st.status ? ' · ' + st.status : '') + '\n\n';
  if (st.bodyPublic) { md += '**Public**\n\n' + st.bodyPublic + '\n\n'; }
  if (st.bodyIntellectual) { md += '**Working**\n\n' + st.bodyIntellectual + '\n\n'; }
  var marks = _mdMarks(st.valueMarks, '');
  if (marks) { md += 'Value marks:\n\n' + marks + '\n'; }
  var ev = st.evidence, i, e, line, ref;
  if (ev instanceof Array && ev.length) {
    md += 'Evidence:\n\n';
    for (i = 0; i < ev.length; i++) {
      e = ev[i]; if (!e) { continue; }
      if (e.kind === 'book') { ref = bundle.collections.userBooks.books[e.refId]; line = '- (book) ' + (ref ? _bookLine(ref) : e.refId); }
      else if (e.kind === 'entry') { ref = (bundle.collections.userNotebook.notebookEntries || {})[e.refId]; line = '- (note) ' + (ref && typeof ref.body === 'string' ? ref.body : e.refId); }
      else if (e.kind === 'external') { line = '- (external) ' + ((e.external && e.external.title) || '') + ((e.external && e.external.author) ? ' — ' + e.external.author : ''); }
      else { line = '- (' + (e.kind || 'evidence') + ') ' + (e.refId || ''); }
      if (e.quote) { line += '\n  > ' + e.quote; }
      if (e.annotation) { line += '\n  ' + e.annotation; }
      md += line + '\n';
    }
    md += '\n';
  }
  return md;
}

function exportArcMarkdown(bundle, arcId) {
  var a = bundle.collections.userArcs.arcs[arcId];
  if (!a) { return ''; }
  var md = '# ' + (a.title || 'Untitled arc') + '\n\n';
  if (a.description) { md += a.description + '\n\n'; }
  if (a.status) { md += '- Status: ' + a.status + '\n'; }
  if (a.createdAt) { md += '- Created: ' + _mdDate(a.createdAt) + '\n'; }
  var marks = _mdMarks(a.valueMarks, '');
  if (marks) { md += '\n## Value marks\n\n' + marks; }
  var i, ent, id, b;
  if (a.bookIds instanceof Array && a.bookIds.length) {
    md += '\n## Books\n\n';
    for (i = 0; i < a.bookIds.length; i++) {
      ent = a.bookIds[i]; id = (ent && ent.id) ? ent.id : ent; b = bundle.collections.userBooks.books[id];
      md += '- ' + (b ? _bookLine(b) : id) + '\n';
    }
  }
  var subs = bundle.collections.userSubTheories.subTheories || {}, k, list = [];
  for (k in subs) { if (Object.prototype.hasOwnProperty.call(subs, k) && subs[k] && subs[k].arcId === arcId) { list.push(subs[k]); } }
  list.sort(function (x, y) { return (x.createdAt || 0) - (y.createdAt || 0); });
  if (list.length) {
    md += '\n## Sub-theories\n\n';
    for (i = 0; i < list.length; i++) { md += _exportSubMarkdown(bundle, list[i], '../'); }
  }
  var entries = _exportEntriesFor(bundle, function (e) { return e.arcIds instanceof Array && e.arcIds.indexOf(arcId) !== -1; });
  if (entries.length) {
    md += '\n## Entries\n\n';
    for (i = 0; i < entries.length; i++) { md += _mdEntry(entries[i], '###', '../'); }
  }
  return md;
}

function exportUnrootedMarkdown(bundle) {
  var subs = bundle.collections.userSubTheories.subTheories || {}, k, list = [], i;
  for (k in subs) {
    if (!Object.prototype.hasOwnProperty.call(subs, k) || !subs[k]) { continue; }
    if (!subs[k].arcId || !bundle.collections.userArcs.arcs[subs[k].arcId]) { list.push(subs[k]); }
  }
  if (!list.length) { return ''; }
  list.sort(function (x, y) { return (x.createdAt || 0) - (y.createdAt || 0); });
  var md = '# Sub-theories without an arc\n\n';
  for (i = 0; i < list.length; i++) { md += _exportSubMarkdown(bundle, list[i], '../'); }
  return md;
}

function exportNotebookMarkdown(bundle) {
  var entries = _exportEntriesFor(bundle, function () { return true; }), i, e, md = '# Notebook\n\n', ctx, j, b, a;
  for (i = 0; i < entries.length; i++) {
    e = entries[i];
    ctx = [];
    if (e.bookIds instanceof Array) { for (j = 0; j < e.bookIds.length; j++) { b = bundle.collections.userBooks.books[e.bookIds[j]]; if (b) { ctx.push(_bookLine(b)); } } }
    if (e.arcIds instanceof Array) { for (j = 0; j < e.arcIds.length; j++) { a = bundle.collections.userArcs.arcs[e.arcIds[j]]; if (a) { ctx.push('arc: ' + (a.title || '')); } } }
    md += _mdEntry(e, '##', '');
    if (ctx.length) { md += '_' + ctx.join(' · ') + '_\n\n'; }
  }
  return md;
}

function exportProfileMarkdown(bundle) {
  var p = bundle.collections.userProfiles, rm = bundle.collections.userReaderModel, md = '# Profile\n\n', i, v, t;
  if (p.displayNameOverride) { md += '- Display name: ' + p.displayNameOverride + '\n'; }
  if (p.penName) { md += '- Pen name: ' + p.penName + '\n'; }
  if (p.tagline) { md += '- Reading life: ' + p.tagline + '\n'; }
  if (p.carryingQuestion) { md += '- Carrying question: ' + p.carryingQuestion + '\n'; }
  if (p.statement) { md += '\n## Values statement\n\n' + p.statement + '\n'; }
  if (p.values instanceof Array && p.values.length) {
    md += '\n## Values\n\n';
    for (i = 0; i < p.values.length; i++) {
      v = p.values[i]; if (!v) { continue; }
      md += '### ' + (v.name || v.id || '') + '\n\n';
      if (v.statement) { md += v.statement + '\n\n'; }
    }
  }
  if (rm && rm.profile && rm.profile.summary) { md += '\n## Reading profile (Yumi\'s reader model)\n\n' + rm.profile.summary + '\n'; }
  if (rm && rm.threads instanceof Array && rm.threads.length) {
    md += '\n## Threads\n\n';
    for (i = 0; i < rm.threads.length; i++) { t = rm.threads[i]; if (t && t.label) { md += '- ' + t.label + (t.status ? ' (' + t.status + ')' : '') + '\n'; } }
  }
  if (bundle.publicProfile) { md += '\n## Public profile\n\n- Public name: ' + (bundle.publicProfile.publicName || '') + '\n' + (bundle.publicProfile.tagline ? '- Tagline: ' + bundle.publicProfile.tagline + '\n' : ''); }
  return md;
}

function exportReadme(bundle, counts) {
  return '# Praxis export\n\n' +
    'Exported ' + bundle.exportedAtIso + ' for ' + (bundle.email || bundle.uid) + '.\n\n' +
    '- `praxis.json` — the complete record (schema ' + bundle.schemaVersion + ', export format ' + bundle.version + '): every collection under your account with ids intact, so another tool can rebuild it losslessly.\n' +
    '- `books/` — one file per book: details, value marks, notes, artifact. (' + counts.books + ')\n' +
    '- `arcs/` — one file per arc: books, sub-theories with evidence, entries. (' + counts.arcs + ')\n' +
    '- `notebook.md` — every notebook entry in order.\n' +
    '- `profile.md` — your profile, values and reading profile.\n' +
    '- `images/` — the photos attached to notebook entries. (' + counts.images + ')\n\n' +
    'Everything you wrote appears verbatim in both the JSON and the Markdown.\n';
}

// ── UTF-8 + ZIP (STORE only, real CRC32) ──────────────────────────────
function _u8FromString(str) {
  var out = [], i, c, c2;
  for (i = 0; i < str.length; i++) {
    c = str.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
      c2 = str.charCodeAt(i + 1);
      if (c2 >= 0xDC00 && c2 <= 0xDFFF) { c = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00); i++; }
    }
    if (c < 0x80) { out.push(c); }
    else if (c < 0x800) { out.push(0xC0 | (c >> 6), 0x80 | (c & 63)); }
    else if (c < 0x10000) { out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    else { out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
  }
  return new Uint8Array(out);
}
var _zipCrcTable = null;
function zipCrc32(bytes) {
  var c, n, k;
  if (!_zipCrcTable) {
    _zipCrcTable = [];
    for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) { c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); } _zipCrcTable[n] = c >>> 0; }
  }
  c = 0xFFFFFFFF;
  for (n = 0; n < bytes.length; n++) { c = _zipCrcTable[(c ^ bytes[n]) & 0xFF] ^ (c >>> 8); }
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function _zipDosTime(ms) {
  var d = new Date(ms), y = d.getFullYear();
  if (y < 1980) { return { time: 0, date: 0x21 }; }
  return {
    time: ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() >> 1) & 31),
    date: (((y - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31)
  };
}
function _zipPut16(arr, v) { arr.push(v & 0xFF, (v >>> 8) & 0xFF); }
function _zipPut32(arr, v) { arr.push(v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF); }
// entries: [{ name: 'dir/file.ext', bytes: Uint8Array }]. Returns a Blob.
function buildZipBlob(entries, nowMs) {
  var parts = [], central = [], offset = 0, i, e, name, crc, dt = _zipDosTime(nowMs), head, cen, total = 0;
  for (i = 0; i < entries.length; i++) {
    e = entries[i]; name = _u8FromString(e.name); crc = zipCrc32(e.bytes);
    head = [];
    _zipPut32(head, 0x04034b50); _zipPut16(head, 20); _zipPut16(head, 0x0800); _zipPut16(head, 0);
    _zipPut16(head, dt.time); _zipPut16(head, dt.date); _zipPut32(head, crc);
    _zipPut32(head, e.bytes.length); _zipPut32(head, e.bytes.length); _zipPut16(head, name.length); _zipPut16(head, 0);
    cen = [];
    _zipPut32(cen, 0x02014b50); _zipPut16(cen, 20); _zipPut16(cen, 20); _zipPut16(cen, 0x0800); _zipPut16(cen, 0);
    _zipPut16(cen, dt.time); _zipPut16(cen, dt.date); _zipPut32(cen, crc);
    _zipPut32(cen, e.bytes.length); _zipPut32(cen, e.bytes.length); _zipPut16(cen, name.length); _zipPut16(cen, 0);
    _zipPut16(cen, 0); _zipPut16(cen, 0); _zipPut16(cen, 0); _zipPut32(cen, 0); _zipPut32(cen, offset);
    parts.push(new Uint8Array(head), name, e.bytes);
    central.push(new Uint8Array(cen), name);
    total = 30 + name.length + e.bytes.length;
    offset += total;
  }
  var cdSize = 0;
  for (i = 0; i < central.length; i++) { cdSize += central[i].length; }
  var eocd = [];
  _zipPut32(eocd, 0x06054b50); _zipPut16(eocd, 0); _zipPut16(eocd, 0); _zipPut16(eocd, entries.length); _zipPut16(eocd, entries.length);
  _zipPut32(eocd, cdSize); _zipPut32(eocd, offset); _zipPut16(eocd, 0);
  var all = parts.concat(central); all.push(new Uint8Array(eocd));
  return new Blob(all, { type: 'application/zip' });
}

// ── The archive ────────────────────────────────────────────────────────
function _exportImageExt(blob) {
  var t = (blob && typeof blob.type === 'string') ? blob.type : '';
  if (t === 'image/png') { return '.png'; }
  if (t === 'image/webp') { return '.webp'; }
  if (t === 'image/gif') { return '.gif'; }
  return '.jpg';
}
// Collect the photos the bundle references from IndexedDB. cb(images) where
// images = [{ id, bytes, ext }]; missing blobs are skipped (cross-device refs).
function _exportCollectImages(bundle, cb) {
  var em = bundle.collections.userNotebook.notebookEntries || {}, ids = [], seen = {}, k, e, i;
  for (k in em) {
    if (!Object.prototype.hasOwnProperty.call(em, k) || !em[k] || !(em[k].images instanceof Array)) { continue; }
    e = em[k];
    for (i = 0; i < e.images.length; i++) { if (e.images[i] && e.images[i].id && !seen[e.images[i].id]) { seen[e.images[i].id] = true; ids.push(e.images[i].idbKey || e.images[i].id); } }
  }
  var out = [], n = 0;
  if (ids.length === 0 || typeof nbPhotoIdbGet !== 'function') { cb(out); return; }
  function next() {
    if (n >= ids.length) { cb(out); return; }
    var id = ids[n]; n++;
    nbPhotoIdbGet(id, function (blob) {
      if (!blob) { next(); return; }
      var fr = new FileReader();
      fr.onload = function () { out.push({ id: id, bytes: new Uint8Array(fr.result), ext: _exportImageExt(blob) }); next(); };
      fr.onerror = function () { next(); };
      fr.readAsArrayBuffer(blob);
    }, function () { next(); });
  }
  next();
}
// Rewrite the Markdown image links to carry the real extension once known.
function _exportImageNames(images) { var m = {}, i; for (i = 0; i < images.length; i++) { m[images[i].id] = images[i].id + images[i].ext; } return m; }
function _exportFixImageLinks(md, names) {
  return md.replace(/\]\((\.\.\/)?images\/([^)]+)\)/g, function (all, rel, id) { return '](' + (rel || '') + 'images/' + (names[id] || id) + ')'; });
}

// prepareExport(uid, cb) -> cb({ status:'ok', blob, filename, counts, json }) or
// { status:'error', error }. Async: Firestore projections + IndexedDB photos.
function prepareExport(uid, cb) {
  var done = false;
  function finish(r) { if (done) { return; } done = true; if (typeof cb === 'function') { cb(r); } }
  var user = getCurrentUser();
  if (!user || !user.uid || user.uid !== uid) { finish({ status: 'error', error: new Error('prepareExport: uid mismatch or signed out') }); return; }
  var exportedAt = Date.now();
  var db = firebase.firestore();
  var published = [], publicProfile = null;
  db.collection('publishedArcs').where('authorUid', '==', uid).get().then(function (snap) {
    snap.forEach(function (d) { published.push({ id: d.id, data: d.data() }); });
    return db.collection('publicProfiles').doc(uid).get();
  }).then(function (doc) {
    if (doc && doc.exists) { publicProfile = doc.data(); }
  }, function () { /* projections unreachable: the private record still exports */ }).then(function () {
    var bundle, entries = [], counts = { books: 0, arcs: 0, images: 0 }, k, md, b, a;
    try {
      bundle = buildExportBundle(uid, user.email, published, publicProfile, exportedAt);
    } catch (e) { finish({ status: 'error', error: e }); return; }
    _exportCollectImages(bundle, function (images) {
      var names = _exportImageNames(images), i;
      var json = JSON.stringify(bundle, function (key, value) {
        // Firestore Timestamps in the projections -> ISO strings; everything else verbatim.
        if (value && typeof value === 'object' && typeof value.toDate === 'function') { return value.toDate().toISOString(); }
        return value;
      }, 2);
      entries.push({ name: 'praxis.json', bytes: _u8FromString(json) });
      var books = bundle.collections.userBooks.books || {}, arcs = bundle.collections.userArcs.arcs || {}, used = {};
      for (k in books) {
        if (!Object.prototype.hasOwnProperty.call(books, k)) { continue; }
        b = books[k]; md = exportBookMarkdown(bundle, k); if (!md) { continue; }
        var bn = _mdSlug(b.title, k); if (used['b:' + bn]) { bn = bn + ' (' + k + ')'; } used['b:' + bn] = true;
        entries.push({ name: 'books/' + bn + '.md', bytes: _u8FromString(_exportFixImageLinks(md, names)) }); counts.books++;
      }
      for (k in arcs) {
        if (!Object.prototype.hasOwnProperty.call(arcs, k)) { continue; }
        a = arcs[k]; md = exportArcMarkdown(bundle, k); if (!md) { continue; }
        var an = _mdSlug(a.title, k); if (used['a:' + an]) { an = an + ' (' + k + ')'; } used['a:' + an] = true;
        entries.push({ name: 'arcs/' + an + '.md', bytes: _u8FromString(_exportFixImageLinks(md, names)) }); counts.arcs++;
      }
      md = exportUnrootedMarkdown(bundle);
      if (md) { entries.push({ name: 'arcs/_unrooted.md', bytes: _u8FromString(md) }); }
      entries.push({ name: 'notebook.md', bytes: _u8FromString(_exportFixImageLinks(exportNotebookMarkdown(bundle), names)) });
      entries.push({ name: 'profile.md', bytes: _u8FromString(exportProfileMarkdown(bundle)) });
      for (i = 0; i < images.length; i++) { entries.push({ name: 'images/' + images[i].id + images[i].ext, bytes: images[i].bytes }); counts.images++; }
      entries.push({ name: 'README.md', bytes: _u8FromString(exportReadme(bundle, counts)) });
      var blob;
      try { blob = buildZipBlob(entries, exportedAt); } catch (e2) { finish({ status: 'error', error: e2 }); return; }
      finish({ status: 'ok', uid: uid, blob: blob, filename: 'praxis-export-' + exportDateStamp() + '.zip', counts: counts, json: json, entries: entries.length });   // uid-stamped: SAVE re-checks it
    });
  }, function (err) { finish({ status: 'error', error: err }); });
}

// deliverExport(prepared, cb): MUST be called inside a user gesture. Share sheet
// with a File when the platform supports files (iOS 15+ standalone PWA), else an
// anchor download. cb('shared' | 'downloaded' | 'cancelled' | 'failed').
function deliverExport(prepared, cb) {
  var file = null;
  function report(s) { if (typeof cb === 'function') { cb(s); } }
  function download() {
    try {
      var url = URL.createObjectURL(prepared.blob);
      var a = document.createElement('a');
      a.href = url; a.download = prepared.filename; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      report('downloaded');
    } catch (e) { report('failed'); }
  }
  try { file = new File([prepared.blob], prepared.filename, { type: 'application/zip' }); } catch (e0) { file = null; }
  if (file && navigator.share && navigator.canShare) {
    var can = false;
    try { can = navigator.canShare({ files: [file] }); } catch (e1) { can = false; }
    if (can) {
      navigator.share({ files: [file], title: prepared.filename }).then(function () { report('shared'); }, function (err) {
        if (err && err.name === 'AbortError') { report('cancelled'); return; }
        download();
      });
      return;
    }
  }
  download();
}


// ═══════════════════════════════════════════════════════════════════════
// W6.5 — SOCIAL DATA LAYER (publish projections + write-through + seeds).
// v8-compat Firestore throughout, matching the loaders above. Cross-user
// READ paths (discovery / other-profile / interact loaders) land in Stage 2;
// this block is publish/unpublish, the freshness:"live" write-through, and
// the console-only seed fixtures. No cloud functions, no new infrastructure.
// ═══════════════════════════════════════════════════════════════════════

// Resolve the public name a reader publishes under. The first-publish identity
// question (pen name vs display name) is rendered in Stage 2; it persists the
// answer via sv('praxis_publish_identity', 'pen'|'display'). Here we read that
// stored choice and map it against the profile. Absent a stored choice we
// prefer the pen name when one exists, else the display override / auth name.
// Never invents a name: falls back to the generic 'A reader' only if the reader
// truly has none set (real publish flow forces a name first).
function praxisResolvePublicName(uid) {
  var prof = (typeof getProfile === 'function') ? getProfile(uid) : null;
  var user = getCurrentUser();
  var choice = ls('praxis_publish_identity', '');
  var pen = (prof && prof.penName) ? prof.penName : '';
  var disp = (prof && prof.displayNameOverride)
    ? prof.displayNameOverride
    : ((user && user.displayName) ? user.displayName : '');
  if (choice === 'pen' && pen) { return pen; }
  if (choice === 'display' && (disp || pen)) { return disp || pen; }
  return pen || disp || 'A reader';
}

// Build the public projection for an arc from the REAL render-path content:
// gather this arc's sub-theories exactly as renderArcDetail does (iterate
// state.subTheories, filter by arcId), order by createdAt for a stable public
// sequence, and project ONLY the public register (bodyPublic). bodyIntellectual
// and every private register are never read here. Sub-theories with an empty
// header are skipped so the commons never shows a blank stub. Returns null when
// the arc is absent. Timestamps + walkedBy are stamped by the writer, not here.
function buildPublishedArcDoc(uid, arcId, opts) {
  var arc = (state.arcs && state.arcs[arcId]) ? state.arcs[arcId] : null;
  if (!arc) { return null; }
  var o = opts || {};
  var list = [];
  var k;
  if (state.subTheories) {
    for (k in state.subTheories) {
      if (Object.prototype.hasOwnProperty.call(state.subTheories, k)) {
        var st = state.subTheories[k];
        // FINISH-CHOREO S1 (the status filter): the commons projection carries
        // ONLY finished (status==='published') sub-theories. A named DRAFT's
        // bodyPublic never travels. This is the future half of beta-gate #5;
        // the frozen sanitize below closes the data-at-rest half for legacy docs.
        if (st && st.arcId === arcId &&
            st.status === 'published' &&
            typeof st.header === 'string' &&
            st.header.replace(/^\s+|\s+$/g, '') !== '') {
          list.push(st);
        }
      }
    }
  }
  list.sort(function (a, b) {
    var ac = (typeof a.createdAt === 'number') ? a.createdAt : 0;
    var bc = (typeof b.createdAt === 'number') ? b.createdAt : 0;
    if (ac !== bc) { return ac - bc; }
    return ('' + a.id).localeCompare('' + b.id);
  });
  var subs = [];
  var i;
  for (i = 0; i < list.length; i = i + 1) {
    // R5 S5: carry each sub-theory's RESOLVED mark identity (markShape/markColor,
    // 0-15) so the walk shows the SAME marks the author sees — not the old
    // arcId:index hash. Resolution mirrors bookSubMarkHTML: the stored indices if
    // valid, else the deterministic hash of the real sub id (window.stHashIndices).
    var _msh = (typeof list[i].markShape === 'number' && list[i].markShape >= 0 && list[i].markShape <= 15) ? list[i].markShape : null;
    var _mco = (typeof list[i].markColor === 'number' && list[i].markColor >= 0 && list[i].markColor <= 15) ? list[i].markColor : null;
    if ((_msh === null || _mco === null) && typeof window !== 'undefined' && typeof window.stHashIndices === 'function' && list[i].id) {
      var _hx = window.stHashIndices(list[i].id);
      if (_msh === null) { _msh = _hx.shapeIdx; }
      if (_mco === null) { _mco = _hx.colorIdx; }
    }
    // ARC STANDARD S1-FIX (red-team BLOCK): carry the COMPOSED identity too.
    // markShape/markColor above are a hash-fallback CACHE, not a user choice --
    // but _stMarkIdentity cannot tell those apart, so on the walk it took the
    // "chosen" branch and collapsed every mark onto four pigments while the
    // author's field showed ten (and gave every walked mark the SAME treatment,
    // because the payload carries no sub id to hash). The payload carries no id
    // deliberately, so the walk cannot re-derive: it must be TOLD. Resolving
    // from the real record here keeps R5 S5's own invariant honest -- "the walk
    // shows the SAME marks the author sees" -- and it is display-only: no user
    // record gains a field.
    var _mid = (typeof window !== 'undefined' && typeof window.stMarkIdentity === 'function')
      ? window.stMarkIdentity(list[i]) : null;
    subs.push({
      header:    list[i].header || '',
      body:      (typeof list[i].bodyPublic === 'string') ? list[i].bodyPublic : '',
      markShape: (typeof _msh === 'number') ? _msh : 0,
      markColor: (typeof _mco === 'number') ? _mco : 0,
      markSilhouette: _mid ? _mid.sil : null,
      markTreatment:  _mid ? _mid.treat : null,
      markPigment:    _mid ? _mid.pig : null,
      markCount: (list[i].evidence && list[i].evidence.length) ? list[i].evidence.length : 0
    });
  }
  return {
    title:            (typeof arc.title === 'string') ? arc.title : '',
    subTheories:      subs,
    tags:             (o.tags instanceof Array) ? o.tags : [],
    authorUid:        uid,
    authorPublicName: praxisResolvePublicName(uid),
    freshness:        (o.freshness === 'live') ? 'live' : 'frozen',
    seed:             (o.seed === true)
  };
}

// publishArc: explicit opt-in publish. Writes publishedArcs/{arcId} (merge, so
// walkedBy + the original publishedAt survive a re-publish) and upserts the
// author's publicProfiles doc (arrayUnion adds the arc id). Flips the LOCAL arc
// flags (published / freshness / publishTags) so the write-through guard and the
// own-profile UI see the published state, and persists them via the existing
// userArcs sync. opts: { freshness:'frozen'|'live', tags:[...], identity:'pen'|'display' }.
function publishArc(arcId, opts, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  var o = opts || {};
  var user = getCurrentUser();
  if (!user || !user.uid) {
    finish({ status: 'error', error: new Error('publishArc: not signed in') });
    return;
  }
  var uid = user.uid;
  var arc = (state.arcs && state.arcs[arcId]) ? state.arcs[arcId] : null;
  if (!arc || arc.userId !== uid) {
    finish({ status: 'error', error: new Error('publishArc: arc not found or not owned') });
    return;
  }
  // First publish stores the identity choice so we never re-ask.
  if (o.identity === 'pen' || o.identity === 'display') {
    sv('praxis_publish_identity', o.identity);
  }
  var freshness = (o.freshness === 'live') ? 'live' : 'frozen';
  var tags = (o.tags instanceof Array) ? o.tags : [];
  var doc = buildPublishedArcDoc(uid, arcId, { freshness: freshness, tags: tags, seed: false });
  if (!doc) {
    finish({ status: 'error', error: new Error('publishArc: projection build failed') });
    return;
  }
  // FINISH-CHOREO S1 (D — block-empty-at-write): after the status filter, a
  // projection can be empty (a republish once every sub was reopened to draft).
  // NEVER write an empty public doc. If the arc was already published, this
  // republish unpublishes it with a notice; a first publish simply refuses
  // without writing (the ceremony's >=1-finished gate is the UX layer, this is
  // the write-level invariant). arc.published is still the PRE-publish value here.
  if (!doc.subTheories || doc.subTheories.length === 0) {
    if (arc.published === true) {
      _commonsQueueExit(arcId);
      arc.published = false;
      if (typeof markArcsDirty === 'function') { markArcsDirty(); }
      if (typeof saveState === 'function') { saveState(); }
      try {
        firebase.firestore().collection('publishedArcs').doc(arcId)
          .delete().then(function () {}, function () {});
        firebase.firestore().collection('publicProfiles').doc(uid).set({
          publishedArcIds: firebase.firestore.FieldValue.arrayRemove(arcId),
          updatedAt:       firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(function () {});
      } catch (eEmpty) {}
      finish({ status: 'unpublished-empty' });
    } else {
      finish({ status: 'empty' });
    }
    return;
  }
  var firstPublish = (arc.published !== true);
  doc.revisedAt = firebase.firestore.FieldValue.serverTimestamp();
  if (firstPublish) {
    // Stamp original publish time + seed the counter ONLY on first publish; a
    // merge write on re-publish preserves both (walkedBy is never rewritten).
    doc.publishedAt = firebase.firestore.FieldValue.serverTimestamp();
    doc.walkedBy    = 0;
  }
  try {
    firebase.firestore()
      .collection('publishedArcs')
      .doc(arcId)
      .set(doc, { merge: true })
      .then(function () {
        // WRITE 1 committed -> the arc is PUBLIC. loadCommonsFeed reads
        // publishedArcs directly, so the publish is DONE here: persist the local
        // published flags and report success NOW, independent of WRITE 2 below.
        // Nothing after this point may roll the publish back.
        arc.published   = true;
        arc.freshness   = freshness;
        arc.publishTags = tags;
        // R5 S5: cache the publish time locally (client clock) so the arc head can
        // compute snapshot staleness (edited-since-published) without a Firestore read.
        arc.publishedAtLocal = Date.now();
        if (typeof markArcsDirty === 'function') { markArcsDirty(); }
        if (typeof saveState === 'function') { saveState(); }
        finish({ status: 'ok' });

        // WRITE 2 (best-effort follow-on): the public-profile projection powers
        // #reader, NOT the commons feed. It has its OWN .catch so a failure never
        // touches the publish result, the flag, or the button; publicProfiles
        // re-derives on the next publish/edit. Logged, never silent.
        var prof = (typeof getProfile === 'function') ? getProfile(uid) : null;
        firebase.firestore()
          .collection('publicProfiles')
          .doc(uid)
          .set({
            publicName:      praxisResolvePublicName(uid),
            tagline:         (prof && prof.tagline) ? prof.tagline : '',
            publishedArcIds: firebase.firestore.FieldValue.arrayUnion(arcId),
            updatedAt:       firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true })
          .catch(function (perr) {
            console.error('publishArc: publicProfiles follow-on failed (publish still succeeded)', perr);
          });
      })
      .catch(function (err) {
        // WRITE 1 failed -> the real publish failure (the arc did NOT reach the
        // commons). Surface it AND log it so a future failure is visible.
        console.error('publishArc: publishedArcs write failed', err);
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// unpublishArc: deletes the projection and drops the arc id from the author's
// publicProfiles list (arrayRemove). Clears the LOCAL published flag so the
// write-through guard skips it thereafter. freshness/publishTags are left as-is
// (harmless — the guard checks published first).
function unpublishArc(arcId, callback) {
  var done = false;
  function finish(result) {
    if (done) return;
    done = true;
    if (typeof callback === 'function') callback(result);
  }
  var user = getCurrentUser();
  if (!user || !user.uid) {
    finish({ status: 'error', error: new Error('unpublishArc: not signed in') });
    return;
  }
  var uid = user.uid;
  var arc = (state.arcs && state.arcs[arcId]) ? state.arcs[arcId] : null;
  try {
    firebase.firestore()
      .collection('publishedArcs')
      .doc(arcId)
      .delete()
      .then(function () {
        return firebase.firestore()
          .collection('publicProfiles')
          .doc(uid)
          .set({
            publishedArcIds: firebase.firestore.FieldValue.arrayRemove(arcId),
            updatedAt:       firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
      })
      .then(function () {
        if (arc) {
          arc.published = false;
          if (typeof markArcsDirty === 'function') { markArcsDirty(); }
          if (typeof saveState === 'function') { saveState(); }
        }
        finish({ status: 'ok' });
      })
      .catch(function (err) {
        finish({ status: 'error', error: err });
      });
  } catch (e) {
    finish({ status: 'error', error: e });
  }
}

// republishLiveArcs: the freshness:"live" write-through, called from saveState's
// arcsDirty flush. THE GUARD IS CHEAP-FIRST: this only iterates the in-memory
// arc map and issues a Firestore write for arcs flagged published===true &&
// freshness==="live". Unpublished or frozen arcs incur ZERO reads and ZERO
// writes. Each live arc is re-projected and merge-written (preserving walkedBy +
// publishedAt); revisedAt is bumped. Fire-and-forget: never calls saveState (no
// recursion), never re-renders. A failed push simply retries on the next save.
function republishLiveArcs(uid) {
  if (!uid || !state.arcs) { return; }
  var aid;
  for (aid in state.arcs) {
    if (Object.prototype.hasOwnProperty.call(state.arcs, aid)) {
      var arc = state.arcs[aid];
      if (arc && arc.userId === uid &&
          arc.published === true && arc.freshness === 'live') {
        var doc = buildPublishedArcDoc(uid, aid, {
          freshness: 'live',
          tags: (arc.publishTags instanceof Array) ? arc.publishTags : [],
          seed: false
        });
        if (!doc) { continue; }
        // FINISH-CHOREO S1 (D): a live arc that now projects zero finished
        // sub-theories must not be re-written as an empty public doc — unpublish
        // it with a notice instead. No saveState here (this runs INSIDE saveState's
        // flush; the flag persists on the next save, the projection delete is
        // immediate). markArcsDirty re-arms the flag for that next save.
        if (!doc.subTheories || doc.subTheories.length === 0) {
          _commonsQueueExit(aid);
          arc.published = false;
          if (typeof markArcsDirty === 'function') { markArcsDirty(); }
          try {
            firebase.firestore().collection('publishedArcs').doc(aid)
              .delete().then(function () {}, function () {});
            firebase.firestore().collection('publicProfiles').doc(uid).set({
              publishedArcIds: firebase.firestore.FieldValue.arrayRemove(aid),
              updatedAt:       firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(function () {});
          } catch (eLive) {}
          continue;
        }
        doc.revisedAt = firebase.firestore.FieldValue.serverTimestamp();
        try {
          firebase.firestore()
            .collection('publishedArcs')
            .doc(aid)
            .set(doc, { merge: true })
            .then(function () {}, function () {});
        } catch (e) { /* fire-and-forget; retried on the next save */ }
      }
    }
  }
}

// ── FINISH-CHOREO S1 helpers ────────────────────────────────────────────────
// _trimH: trim a header string for the sanitize's header-join (null-safe).
function _trimH(s) { return (typeof s === 'string') ? s.replace(/^\s+|\s+$/g, '') : ''; }

// _commonsQueueExit: record a quiet, deduped, ls-backed per-arc notice that an
// arc left the commons because nothing in it is finished. Drained + shown once
// by views.js (drainCommonsExits -> showToast) on the next render, so it survives
// the reload between a live-edit unpublish and the next paint.
function _commonsQueueExit(arcId, reason) {
  var arc = (state.arcs && state.arcs[arcId]) ? state.arcs[arcId] : null;
  var nm = (arc && typeof arc.title === 'string' && arc.title.replace(/^\s+|\s+$/g, '') !== '')
    ? arc.title : 'An arc';
  var q = ls('praxis_commons_exits', []);
  if (!(q instanceof Array)) { q = []; }
  var i;
  for (i = 0; i < q.length; i = i + 1) { if (q[i] && q[i].arcId === arcId) { return; } }
  // P1 Item 4b: reason 'deleted' = the arc was deleted locally and the unpublish
  // could not reach Firestore; the drain words that case honestly.
  q.push({ arcId: arcId, name: nm, reason: (typeof reason === 'string') ? reason : 'sanitize' });
  sv('praxis_commons_exits', q);
}

// P1 Item 4b: a DELETED arc's unpublish that the network refused is retried on
// the next arcs load (durable per-uid list, so it survives a reload; the key
// carries the uid and is swept by account deletion). unpublishArc tolerates the
// local record being gone -- it deletes publishedArcs/{arcId} and removes the id
// from publicProfiles.publishedArcIds, both owner-authorized by rule.
function _arcUnpublishRetryKey(uid) { return 'praxis_pending_unpublish_' + (uid || 'anon'); }
function queueArcUnpublishRetry(arcId) {
  var u = getCurrentUser();
  if (!u || !u.uid || !arcId) { return; }
  var q = ls(_arcUnpublishRetryKey(u.uid), []);
  if (!(q instanceof Array)) { q = []; }
  var i;
  for (i = 0; i < q.length; i = i + 1) { if (q[i] === arcId) { return; } }
  q.push(arcId);
  sv(_arcUnpublishRetryKey(u.uid), q);
}
function drainArcUnpublishRetries(uid) {
  var q = ls(_arcUnpublishRetryKey(uid), []);
  if (!(q instanceof Array) || q.length === 0) { return; }
  var i;
  for (i = 0; i < q.length; i = i + 1) {
    (function (arcId) {
      unpublishArc(arcId, function (r) {
        if (!(r && r.status === 'ok')) { return; }            // stays queued for the next load
        var cur = ls(_arcUnpublishRetryKey(uid), []), next = [], j;
        if (!(cur instanceof Array)) { cur = []; }
        for (j = 0; j < cur.length; j = j + 1) { if (cur[j] !== arcId) { next.push(cur[j]); } }
        sv(_arcUnpublishRetryKey(uid), next);
      });
    })(q[i]);
  }
}

// sanitizeFrozenPublishedArcs (B — the frozen sanitize, ruled 2026-07-21). A
// one-time-per-device legacy cleanup of the draft-body leak. For each of this
// uid's published FROZEN arcs, read the STORED publishedArcs doc and surgically
// remove any sub-theory entry that cannot be POSITIVELY verified as a currently-
// published local sub-theory. Stored entries are anonymous ({header,body,mark*} —
// no id, no status), so the join is by trimmed header under DUAL-SIDE UNIQUENESS:
//   keep entry E iff (i) exactly ONE local sub S in this arc with
//   trim(S.header)===trim(E.header); (ii) S.status==='published'; AND
//   (iii) exactly ONE stored entry in the doc carries that trimmed header.
// Anything else is removed (remove-on-doubt, both sides). KEPT entries retain
// their FROZEN bytes verbatim (never rebuilt from current content — freshness is
// a contract). Empty result -> unpublish + notice. Idempotence is CLIENT-SIDE
// (praxis_sanitized_arcs via ls/sv, per device) because firestore.rules'
// publishedArcKeys allow-list forbids a doc stamp; a re-run on another device
// re-checks the already-clean doc and no-ops. Two named privacy-safe residuals
// (a: renamed-after-freeze published subs dropped; b: the deleted-draft unique-
// header edge) + one S2 open question (post-sanitize reopen) — see
// finish-choreo-s1-recon.md. Live arcs need no sanitize (the filter + D handle them).
function sanitizeFrozenPublishedArcs(uid) {
  if (!uid || !state.arcs || typeof firebase === 'undefined' || !firebase.firestore) { return; }
  var done = ls('praxis_sanitized_arcs', []);
  if (!(done instanceof Array)) { done = []; }
  var aid;
  for (aid in state.arcs) {
    if (!Object.prototype.hasOwnProperty.call(state.arcs, aid)) { continue; }
    var arc = state.arcs[aid];
    if (!arc || arc.userId !== uid || arc.published !== true || arc.freshness === 'live') { continue; }
    var seen = false;
    var di;
    for (di = 0; di < done.length; di = di + 1) { if (done[di] === aid) { seen = true; break; } }
    if (seen) { continue; }
    _sanitizeOneFrozenArc(uid, aid);
  }
}

function _sanitizeMarkDone(arcId) {
  var done = ls('praxis_sanitized_arcs', []);
  if (!(done instanceof Array)) { done = []; }
  var i;
  for (i = 0; i < done.length; i = i + 1) { if (done[i] === arcId) { return; } }
  done.push(arcId);
  sv('praxis_sanitized_arcs', done);
}

function _sanitizeOneFrozenArc(uid, arcId) {
  var ref = firebase.firestore().collection('publishedArcs').doc(arcId);
  ref.get().then(function (snap) {
    if (!snap || !snap.exists) { _sanitizeMarkDone(arcId); return; }
    var doc = snap.data() || {};
    var stored = (doc.subTheories instanceof Array) ? doc.subTheories : [];
    // (iii) stored-side trimmed-header counts.
    var storedCount = {};
    var si;
    for (si = 0; si < stored.length; si = si + 1) {
      var sh = _trimH(stored[si] && stored[si].header);
      storedCount[sh] = (storedCount[sh] || 0) + 1;
    }
    // (i)+(ii) local subs of THIS arc, grouped by trimmed header.
    var localByHeader = {};
    var k;
    for (k in state.subTheories) {
      if (!Object.prototype.hasOwnProperty.call(state.subTheories, k)) { continue; }
      var lsub = state.subTheories[k];
      if (!lsub || lsub.arcId !== arcId) { continue; }
      var lh = _trimH(lsub.header);
      if (!localByHeader[lh]) { localByHeader[lh] = []; }
      localByHeader[lh].push(lsub);
    }
    // Keep-predicate: dual-side uniqueness + published. Remove-on-doubt.
    var kept = [];
    var ei;
    for (ei = 0; ei < stored.length; ei = ei + 1) {
      var e = stored[ei];
      var h = _trimH(e && e.header);
      if (h === '') { continue; }                          // empty header -> remove
      if (storedCount[h] !== 1) { continue; }              // (iii) stored-side ambiguity
      var locals = localByHeader[h];
      if (!locals || locals.length !== 1) { continue; }    // (i) local no-match / ambiguity
      if (locals[0].status !== 'published') { continue; }  // (ii) not finished
      kept.push(e);                                        // KEEP the frozen bytes verbatim
    }
    if (kept.length === stored.length) {
      _sanitizeMarkDone(arcId);                            // nothing removed -> mark, no write
      return;
    }
    if (kept.length === 0) {
      _commonsQueueExit(arcId);                            // sanitize emptied it -> unpublish
      var arcE = (state.arcs && state.arcs[arcId]) ? state.arcs[arcId] : null;
      if (arcE) {
        arcE.published = false;
        if (typeof markArcsDirty === 'function') { markArcsDirty(); }
        if (typeof saveState === 'function') { saveState(); }
      }
      ref.delete().then(function () {}, function () {});
      try {
        firebase.firestore().collection('publicProfiles').doc(uid).set({
          publishedArcIds: firebase.firestore.FieldValue.arrayRemove(arcId),
          updatedAt:       firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(function () {});
      } catch (e2) {}
      _sanitizeMarkDone(arcId);
      if (window.views && typeof window.views.drainCommonsExits === 'function') {
        window.views.drainCommonsExits();
      }
      return;
    }
    // Partial removal: write back the FILTERED STORED array (rules-legal — only
    // subTheories changes, still within publishedArcKeys; NO stamp field).
    ref.set({ subTheories: kept }, { merge: true }).then(function () {
      _sanitizeMarkDone(arcId);
      if (window.views && typeof window.views.drainCommonsExits === 'function') {
        window.views.drainCommonsExits();
      }
    }, function () { /* write failed: leave unmarked, retried on the next load */ });
  }, function () { /* read failed: leave unmarked, retried on the next load */ });
}

// ── Console-only dev seeds (attached to window, NO UI). Every seeded doc
// carries seed:true and renders with an "Example" badge in Stage 2. Fixed doc
// ids make both directions idempotent: re-seed after clear works; double-seed
// overwrites in place (no duplication). Seeds are authored under the signed-in
// uid (rules require authorUid==caller) but labelled authorPublicName "Praxis".
window.praxisSeedCommons = function () {
  var user = getCurrentUser();
  if (!user || !user.uid) {
    console.warn('praxisSeedCommons: sign in first');
    return;
  }
  var uid = user.uid;
  var ts = firebase.firestore.FieldValue.serverTimestamp;
  var db = firebase.firestore();

  var seedArcs = [
    {
      id: 'seed-arc-1',
      title: 'The Hidden Curriculum of the Bell Schedule',
      freshness: 'frozen',
      tags: ['critical pedagogy', 'schooling'],
      subTheories: [
        {
          header: 'Time discipline is the first lesson',
          body: 'Before a student learns a single fact, they learn to move when a bell says move. The schedule teaches obedience to abstract time more reliably than any syllabus teaches its subject.'
        },
        {
          header: 'The forty-seven-minute idea',
          body: 'Any thought that takes longer than one period to develop is structurally discouraged. Depth becomes a scheduling error.'
        }
      ]
    },
    {
      id: 'seed-arc-2',
      title: 'Reading as Rehearsal',
      freshness: 'live',
      tags: ['reading', 'practice'],
      subTheories: [
        {
          header: 'Annotation is rehearsal for a conversation',
          body: 'A margin note is half of a dialogue waiting for its other half. Reading alone is rehearsal; the commons is the performance.'
        },
        {
          header: 'Books answer each other',
          body: 'No text is finished until another reader builds on it. A library is not a warehouse; it is an argument conducted slowly.'
        }
      ]
    },
    {
      id: 'seed-arc-3',
      title: 'What a Question Is For',
      freshness: 'frozen',
      tags: ['dialogue', 'pedagogy'],
      subTheories: [
        {
          header: 'A real question transfers power',
          body: 'Asking a genuine question hands the other person the authority to change your mind. Most classroom questions are tests wearing a question’s clothing.'
        },
        {
          header: 'The answerable prompt',
          body: 'One good question a person can actually answer beats five that merely display the asker.'
        }
      ]
    }
  ];

  var seedArcIds = [];
  var pending = 0;
  var i;

  function afterArcs() {
    // Add the seed arc ids to this uid's public profile (non-destructive: does
    // NOT overwrite publicName — discovery/interact read authorPublicName off
    // each arc doc). Then write the seed build-on + question.
    db.collection('publicProfiles').doc(uid).set({
      publishedArcIds: firebase.firestore.FieldValue.arrayUnion(
        'seed-arc-1', 'seed-arc-2', 'seed-arc-3'
      ),
      updatedAt: ts()
    }, { merge: true }).then(function () {
      return db.collection('buildOns').doc('seed-buildon-1').set({
        fromUid:       uid,
        fromPublicName: 'Praxis',
        targetArcId:   'seed-arc-1',
        targetAnchor:  '0',
        type:          'build-on',
        body:          'This extends past school: the workday inherits the bell schedule’s logic. The hidden curriculum graduates with us.',
        createdAt:     ts(),
        seed:          true
      });
    }).then(function () {
      return db.collection('buildOns').doc('seed-question-1').set({
        fromUid:       uid,
        fromPublicName: 'Praxis',
        targetArcId:   'seed-arc-1',
        targetAnchor:  '',
        type:          'question',
        body:          'Where did the bell-schedule model originally come from — factory shifts, or something older?',
        createdAt:     ts(),
        seed:          true
      });
    }).then(function () {
      console.log('praxisSeedCommons: done — 3 arcs, 1 build-on, 1 question seeded under ' + uid);
    }).catch(function (err) {
      console.warn('praxisSeedCommons: profile/buildOn write failed', err);
    });
  }

  for (i = 0; i < seedArcs.length; i = i + 1) {
    (function (sa) {
      seedArcIds.push(sa.id);
      pending = pending + 1;
      db.collection('publishedArcs').doc(sa.id).set({
        title:            sa.title,
        subTheories:      sa.subTheories,
        tags:             sa.tags,
        authorUid:        uid,
        authorPublicName: 'Praxis',
        freshness:        sa.freshness,
        seed:             true,
        walkedBy:         0,
        publishedAt:      ts(),
        revisedAt:        ts()
      }).then(function () {
        pending = pending - 1;
        if (pending === 0) { afterArcs(); }
      }).catch(function (err) {
        pending = pending - 1;
        console.warn('praxisSeedCommons: arc ' + sa.id + ' write failed', err);
        if (pending === 0) { afterArcs(); }
      });
    })(seedArcs[i]);
  }
};

// praxisClearSeeds: deletes this uid's seed docs (seed==true) across
// publishedArcs + buildOns and removes the seed arc ids from publicProfiles.
// Queries are constrained to the caller's own docs (authorUid/fromUid == uid)
// so deletes stay rules-compliant. Idempotent: safe to run when nothing exists.
window.praxisClearSeeds = function () {
  var user = getCurrentUser();
  if (!user || !user.uid) {
    console.warn('praxisClearSeeds: sign in first');
    return;
  }
  var uid = user.uid;
  var db = firebase.firestore();

  db.collection('publishedArcs')
    .where('authorUid', '==', uid)
    .where('seed', '==', true)
    .get()
    .then(function (snap) {
      var jobs = [];
      snap.forEach(function (d) { jobs.push(d.ref.delete()); });
      return Promise.all(jobs);
    })
    .then(function () {
      return db.collection('buildOns')
        .where('fromUid', '==', uid)
        .where('seed', '==', true)
        .get();
    })
    .then(function (snap) {
      var jobs = [];
      snap.forEach(function (d) { jobs.push(d.ref.delete()); });
      return Promise.all(jobs);
    })
    .then(function () {
      return db.collection('publicProfiles').doc(uid).set({
        publishedArcIds: firebase.firestore.FieldValue.arrayRemove(
          'seed-arc-1', 'seed-arc-2', 'seed-arc-3'
        ),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    })
    .then(function () {
      console.log('praxisClearSeeds: done — seed docs removed for ' + uid);
    })
    .catch(function (err) {
      console.warn('praxisClearSeeds: failed', err);
    });
};

// ═══════════════════════════════════════════════════════════════════════
// W6.5 STAGE 2 — SOCIAL READ/INTERACT LOADERS (discovery / other-profile /
// interact). All v8-compat, typed-callback (found/absent/error or ok/error).
// Query shapes are RULES-CONSTRAINED so a query never asks for a doc the
// caller cannot read: public build-ons via type filter; own questions via
// fromUid; owner reads all buildOns on an arc it authored. Equality-only
// filters (+ one single-field orderBy on the feed) — no composite indexes.
// Every path fails safe via .catch -> {status:'error'}; views degrade to a
// quiet message, never a crash.
// ═══════════════════════════════════════════════════════════════════════

// Firestore Timestamp | {seconds} | epoch-ms -> epoch-ms (0 when absent).
function praxisTsMillis(v) {
  if (v && typeof v.toMillis === 'function') { return v.toMillis(); }
  if (v && typeof v.seconds === 'number') { return v.seconds * 1000; }
  if (typeof v === 'number') { return v; }
  return 0;
}

function genBuildOnId() {
  return 'buildon_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// Discovery feed: the newest published arcs, capped at 12. Single-field
// orderBy (auto-indexed). Returns { status:'ok', arcs:[{id,data}] } or error.
function loadCommonsFeed(callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  try {
    firebase.firestore()
      .collection('publishedArcs')
      .orderBy('publishedAt', 'desc')
      .limit(12)
      .get()
      .then(function (snap) {
        var arr = [];
        snap.forEach(function (d) { arr.push({ id: d.id, data: d.data() }); });
        finish({ status: 'ok', arcs: arr });
      })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// One published-arc projection by id. found/absent/error.
function loadPublishedArc(arcId, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!arcId) { finish({ status: 'error', error: new Error('loadPublishedArc: missing arcId') }); return; }
  try {
    firebase.firestore()
      .collection('publishedArcs')
      .doc(arcId)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) { finish({ status: 'found', data: doc.data() }); }
        else { finish({ status: 'absent' }); }
      })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// A reader's public profile projection. found/absent/error.
function loadPublicProfile(uid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!uid) { finish({ status: 'error', error: new Error('loadPublicProfile: missing uid') }); return; }
  try {
    firebase.firestore()
      .collection('publicProfiles')
      .doc(uid)
      .get()
      .then(function (doc) {
        if (doc && doc.exists) { finish({ status: 'found', data: doc.data() }); }
        else { finish({ status: 'absent' }); }
      })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// All published arcs authored by uid, client-sorted newest-first (avoids a
// where+orderBy composite index). { status:'ok', arcs:[{id,data}] } or error.
function loadArcsForAuthor(uid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!uid) { finish({ status: 'error', error: new Error('loadArcsForAuthor: missing uid') }); return; }
  try {
    firebase.firestore()
      .collection('publishedArcs')
      .where('authorUid', '==', uid)
      .get()
      .then(function (snap) {
        var arr = [];
        snap.forEach(function (d) { arr.push({ id: d.id, data: d.data() }); });
        arr.sort(function (a, b) {
          return praxisTsMillis(b.data && b.data.publishedAt) - praxisTsMillis(a.data && a.data.publishedAt);
        });
        finish({ status: 'ok', arcs: arr });
      })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// Build-ons + visible questions for an arc, via RULES-CONSTRAINED queries.
// isAuthor === true (the signed-in viewer authored the arc): one arc-scoped
// query returns everything the author may read (public build-ons + all
// questions on their arc). Otherwise: public build-ons (type filter) + the
// viewer's OWN questions on this arc (fromUid). Returns
// { status:'ok', buildOns:[{id,data}], questions:[{id,data}] } or error.
function loadBuildOnsForArc(arcId, isAuthor, uid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!arcId) { finish({ status: 'error', error: new Error('loadBuildOnsForArc: missing arcId') }); return; }
  var db = firebase.firestore();

  function split(snap, out) {
    snap.forEach(function (d) {
      var data = d.data();
      if (data && data.type === 'question') { out.questions.push({ id: d.id, data: data }); }
      else { out.buildOns.push({ id: d.id, data: data }); }
    });
  }
  function bySeq(a, b) { return praxisTsMillis(a.data && a.data.createdAt) - praxisTsMillis(b.data && b.data.createdAt); }

  try {
    if (isAuthor === true) {
      // Author reads everything on their own arc in one arc-scoped query.
      db.collection('buildOns').where('targetArcId', '==', arcId).get()
        .then(function (snap) {
          var out = { buildOns: [], questions: [] };
          split(snap, out);
          out.buildOns.sort(bySeq); out.questions.sort(bySeq);
          finish({ status: 'ok', buildOns: out.buildOns, questions: out.questions });
        })
        .catch(function (err) { finish({ status: 'error', error: err }); });
    } else {
      // Non-author: public build-ons + own questions on this arc, two queries.
      var out2 = { buildOns: [], questions: [] };
      var pending = 2;
      var failed = null;
      function step() {
        pending = pending - 1;
        if (pending === 0) {
          if (failed) { finish({ status: 'error', error: failed }); return; }
          out2.buildOns.sort(bySeq); out2.questions.sort(bySeq);
          finish({ status: 'ok', buildOns: out2.buildOns, questions: out2.questions });
        }
      }
      db.collection('buildOns')
        .where('targetArcId', '==', arcId).where('type', '==', 'build-on').get()
        .then(function (snap) { snap.forEach(function (d) { out2.buildOns.push({ id: d.id, data: d.data() }); }); step(); })
        .catch(function (err) { failed = err; step(); });
      if (uid) {
        db.collection('buildOns')
          .where('targetArcId', '==', arcId).where('fromUid', '==', uid).get()
          .then(function (snap) {
            snap.forEach(function (d) { var dd = d.data(); if (dd && dd.type === 'question') { out2.questions.push({ id: d.id, data: dd }); } });
            step();
          })
          .catch(function (err) { failed = err; step(); });
      } else { step(); }
    }
  } catch (e) { finish({ status: 'error', error: e }); }
}

// Post a build-on or a question. fields: { targetArcId, targetAnchor, type,
// body }. Stamps fromUid + the resolved public identity. Owner-gated by rules
// (fromUid == caller). type coerced to the two legal values.
function postBuildOn(fields, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  var f = fields || {};
  var user = getCurrentUser();
  if (!user || !user.uid) { finish({ status: 'error', error: new Error('postBuildOn: not signed in') }); return; }
  if (!f.targetArcId) { finish({ status: 'error', error: new Error('postBuildOn: missing targetArcId') }); return; }
  var body = (typeof f.body === 'string') ? f.body.replace(/^\s+|\s+$/g, '') : '';
  if (body === '') { finish({ status: 'error', error: new Error('postBuildOn: empty body') }); return; }
  var type = (f.type === 'question') ? 'question' : 'build-on';
  var id = genBuildOnId();
  try {
    firebase.firestore()
      .collection('buildOns')
      .doc(id)
      .set({
        fromUid:        user.uid,
        fromPublicName: praxisResolvePublicName(user.uid),
        targetArcId:    f.targetArcId,
        targetAnchor:   (typeof f.targetAnchor === 'string') ? f.targetAnchor : '',
        type:           type,
        body:           body,
        createdAt:      firebase.firestore.FieldValue.serverTimestamp(),
        seed:           false
      })
      .then(function () { finish({ status: 'ok', id: id }); })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// Anonymous walk: raise walkedBy by exactly 1 (merge, touching ONLY walkedBy —
// the one field any authed user may change, per the rules). Fire-and-forget.
function incrementWalkedBy(arcId, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!arcId) { finish({ status: 'error', error: new Error('incrementWalkedBy: missing arcId') }); return; }
  try {
    firebase.firestore()
      .collection('publishedArcs')
      .doc(arcId)
      .set({ walkedBy: firebase.firestore.FieldValue.increment(1) }, { merge: true })
      .then(function () { finish({ status: 'ok' }); })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// Follow edge id is deterministic: followerUid_targetUid (one edge per pair).
function followEdgeId(followerUid, targetUid) { return followerUid + '_' + targetUid; }

function followReader(targetUid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  var user = getCurrentUser();
  if (!user || !user.uid) { finish({ status: 'error', error: new Error('followReader: not signed in') }); return; }
  if (!targetUid || targetUid === user.uid) { finish({ status: 'error', error: new Error('followReader: bad target') }); return; }
  try {
    firebase.firestore()
      .collection('follows')
      .doc(followEdgeId(user.uid, targetUid))
      .set({
        followerUid: user.uid,
        targetUid:   targetUid,
        createdAt:   firebase.firestore.FieldValue.serverTimestamp()
      })
      .then(function () { finish({ status: 'ok' }); })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

function unfollowReader(targetUid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  var user = getCurrentUser();
  if (!user || !user.uid) { finish({ status: 'error', error: new Error('unfollowReader: not signed in') }); return; }
  if (!targetUid) { finish({ status: 'error', error: new Error('unfollowReader: bad target') }); return; }
  try {
    firebase.firestore()
      .collection('follows')
      .doc(followEdgeId(user.uid, targetUid))
      .delete()
      .then(function () { finish({ status: 'ok' }); })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// Am I following targetUid? { status:'ok', following:bool } or error.
function loadFollowEdge(targetUid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  var user = getCurrentUser();
  if (!user || !user.uid || !targetUid) { finish({ status: 'ok', following: false }); return; }
  try {
    firebase.firestore()
      .collection('follows')
      .doc(followEdgeId(user.uid, targetUid))
      .get()
      .then(function (doc) { finish({ status: 'ok', following: !!(doc && doc.exists) }); })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// Readers who follow uid (edges targeting you — readable by the target per the
// rules). { status:'ok', followerUids:[...] } or error.
function loadFollowers(uid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!uid) { finish({ status: 'error', error: new Error('loadFollowers: missing uid') }); return; }
  try {
    firebase.firestore()
      .collection('follows')
      .where('targetUid', '==', uid)
      .get()
      .then(function (snap) {
        var arr = [];
        snap.forEach(function (d) { var dd = d.data(); if (dd && dd.followerUid) { arr.push(dd.followerUid); } });
        finish({ status: 'ok', followerUids: arr });
      })
      .catch(function (err) { finish({ status: 'error', error: err }); });
  } catch (e) { finish({ status: 'error', error: e }); }
}

// Aggregate the own-profile social counters from real data:
//   walkedByTotal  = sum of walkedBy across your published arcs
//   buildOnTotal   = build-ons (type=='build-on') across your published arcs
//   followers      = [{uid, name}] of readers who follow you (name resolved
//                    from their public profile; falls back to a short id)
// Follower COUNT is intentionally NOT surfaced as primary UI — the list is.
function loadOwnProfileSocial(uid, callback) {
  var done = false;
  function finish(result) { if (done) return; done = true; if (typeof callback === 'function') callback(result); }
  if (!uid) { finish({ status: 'error', error: new Error('loadOwnProfileSocial: missing uid') }); return; }
  var out = { status: 'ok', walkedByTotal: 0, buildOnTotal: 0, followers: [] };

  loadArcsForAuthor(uid, function (arcRes) {
    var arcIds = [];
    if (arcRes && arcRes.status === 'ok') {
      var i;
      for (i = 0; i < arcRes.arcs.length; i = i + 1) {
        arcIds.push(arcRes.arcs[i].id);
        var wb = arcRes.arcs[i].data && arcRes.arcs[i].data.walkedBy;
        out.walkedByTotal = out.walkedByTotal + ((typeof wb === 'number') ? wb : 0);
      }
    }
    // Count build-ons per arc, then resolve followers. Fire the build-on counts
    // and the follower load; assemble when all return.
    var pending = arcIds.length + 1;
    function step() { pending = pending - 1; if (pending === 0) { finish(out); } }
    if (arcIds.length === 0) { pending = 1; }
    var j;
    for (j = 0; j < arcIds.length; j = j + 1) {
      (function (aid) {
        firebase.firestore()
          .collection('buildOns')
          .where('targetArcId', '==', aid).where('type', '==', 'build-on').get()
          .then(function (snap) { out.buildOnTotal = out.buildOnTotal + snap.size; step(); })
          .catch(function () { step(); });
      })(arcIds[j]);
    }
    loadFollowers(uid, function (fRes) {
      if (fRes && fRes.status === 'ok' && fRes.followerUids.length) {
        var fp = fRes.followerUids.length;
        var k;
        for (k = 0; k < fRes.followerUids.length; k = k + 1) {
          (function (fuid) {
            loadPublicProfile(fuid, function (pRes) {
              var nm = (pRes && pRes.status === 'found' && pRes.data && pRes.data.publicName)
                ? pRes.data.publicName : ('reader ' + fuid.slice(0, 6));
              out.followers.push({ uid: fuid, name: nm });
              fp = fp - 1;
              if (fp === 0) { step(); }
            });
          })(fRes.followerUids[k]);
        }
      } else { step(); }
    });
  });
}

console.log('integrations.js loaded');
