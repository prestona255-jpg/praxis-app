// =====================================================================
// state.js -- Praxis state + storage primitives
//
// Owns: ls() / sv() localStorage wrappers, the Praxis 'state' object,
// and the loadState / saveState / migrate trio. SCHEMA_VERSION lives
// on the state object as a string semver; HQ uses an integer inside
// HQ_CONFIG -- divergence is intentional and locked.
//
// Schema 1.1.0 adds the user-data maps:
//
//   books: keyed by bookId. The global, user-agnostic catalog of book
//     metadata. One entry per ISBN-distinct book. Shape (skeleton):
//       {
//         id:      string,    // bookId, also the map key
//         title:   string,
//         author:  string,
//         isbn:    string,
//         addedAt: number     // ms epoch, first time this book entered
//                             // the catalog (NOT per-user "added to my
//                             // shelf" -- see userBooks for that)
//       }
//
//   userBooks: keyed by userId. A user's personal shelf -- the set of
//     book ids the user has added. Shape (skeleton):
//       {
//         bookIds: array of string   // foreign keys into state.books
//       }
//
//   notebookEntries: keyed by entryId. Each entry is the atomic unit
//     of writing -- a single timestamped piece of prose. From 1.7.0
//     each entry carries a register tag ('journal' for free-form
//     reflective entries from the Notebook surface; 'marginalia' for
//     entries bound to a specific book context) and an isPrivate
//     flag whose default tracks the register (toggle UI in 3.4).
//     Shape (skeleton):
//       {
//         id:         string,
//         userId:     string,
//         register:   string,    // 'journal' | 'marginalia' | 'question'
//         isPrivate:  boolean,   // register default; toggle UI in 3.4
//         body:       string,    // raw text / markdown
//         bookIds:    array of string,   // foreign keys into state.books
//         arcIds:     array of string,   // foreign keys into state.arcs
//         filed:      boolean,   // false = Inbox (untriaged); true = placed (N-epic)
//         createdAt:  number,    // ms epoch
//         updatedAt:  number
//       }
//
//   bookArtifacts: keyed by artifactKey(userId, bookId). At most one
//     artifact per user+book pair -- this is the user's evolving
//     summary / synthesis of a book. Shape (skeleton):
//       {
//         userId:    string,
//         bookId:    string,
//         title:     string,    // editable; pre-filled with book title
//                               // at creation (3.7). Distinct from
//                               // state.books[bookId].title so the
//                               // Artifact's name can drift from the
//                               // catalog title (retrospective framing).
//         createdAt: number,
//         updatedAt: number,
//         body:      string
//       }
//
//   arcs: keyed by arcId. An arc groups books and notebook entries
//     into a directed reading thread. Shape (skeleton):
//       {
//         id:          string,
//         userId:      string,
//         title:       string,
//         description: string,    // optional, '' allowed
//         bookIds:     array of { id: string, addedAt: number },
//         entryIds:    array of { id: string, addedAt: number },
//         createdAt:   number,
//         updatedAt:   number
//       }
//
//     bookIds / entryIds carry an addedAt timestamp PER MEMBERSHIP --
//     when that book or entry was attached to THIS arc, not the
//     member's own creation time. 3.9 renders an arc as a
//     chronological path through the Notebook keyed on these
//     timestamps. entry.arcIds (the entry-side back-reference) stays
//     `array of plain string` -- the arc side is authoritative for
//     chronology; the entry side is a denormalized lookup index.
//
// Schema 1.2.0 adds two top-level pointer fields tracking which book
// and which arc the user currently has open. Both are scalar id refs
// (or null), stored alongside SCHEMA_VERSION rather than inside any
// map:
//
//   currentBookId: string | null   // foreign key into state.books,
//                                  // or null if no book is open
//
//   currentArcId:  string | null   // foreign key into state.arcs,
//                                  // or null if no arc is active
//
//   currentSubTheoryId: string | null // foreign key into
//                                  // state.subTheories, or null if no
//                                  // sub-theory is open
//
// Schema 1.3.0 adds a per-user yumiMemory field carrying a rolling
// conversation summary that survives across sessions. Lives on each
// user record under state.users[uid]. Shape:
//
//   yumiMemory: {
//     summary:   string,    // rolling natural-language summary,
//                           // empty string until first write
//     updatedAt: number     // ms epoch of last summary update,
//                           // 0 until first write
//   }
//
// 2.7a seeds the field via migration; 2.7b-ii-b writes summaries
// into it on each rollover via the summarizeAndRoll path in
// yumi-brain.js.
//
// Schema 1.4.0 extends yumiMemory with recentTurns -- the last few raw
// conversation exchanges, kept alongside the rolling summary so Yumi
// can recall verbatim phrasing. Shape addition:
//
//   recentTurns: array of { role: 'user'|'assistant', content: string }
//                // capped at 10 entries by 2.7b-ii write logic
//
// Schema 1.5.0 marks the point where summarization rollover
// operationalizes (see 2.7b-ii-b). The yumiMemory shape is unchanged
// from 1.4.0 -- summary already existed from 1.3.0 and recentTurns
// from 1.4.0. The 1.4.0 -> 1.5.0 migration is a pure version stamp,
// preserving any existing summary content verbatim. yumi-brain.js
// now writes into yumiMemory.summary on each rollover via
// summarizeAndRoll, replacing the prior summary with a rewrite-to-
// unify pass through Claude in Yumi's voice.
//
// Schema 1.6.0 reshapes notebookEntries for Stage 3.1: the
// notebookId field is dropped (one Notebook per user under Cluster
// 1 means there is nothing to foreign-key into), replaced by two
// array fields -- bookIds and arcIds, zero or more foreign keys
// each. The 1.5.0 -> 1.6.0 migration deletes any stray notebookId
// on existing entries; new array fields are populated lazily by
// Stage 3.2 (Journal) and 3.3 (Marginalia) writers.
//
// Schema 1.7.0 adds register ('journal' | 'marginalia') and
// isPrivate (boolean, register-default) to notebookEntries. The
// 1.6.0 -> 1.7.0 migration backfills both on any pre-existing
// entries -- journal/false as the safe default. Toggle UI in 3.4.
//
// Schema 1.8.0 adds a per-user registerDefaults map carrying the
// default isPrivate value for each register a user writes in.
// Lives on each user record under state.users[uid]. Shape:
//
//   registerDefaults: { journal: boolean, marginalia: boolean, question: boolean }
//
// Initial values are { journal: true, marginalia: false }. journal is
// private-by-default as of 6.2c-pre (schema 1.15.0; it was false --
// fail-open -- through 1.14.0, until the honesty fix made the code match
// Yumi's promise); marginalia stays fail-open (visible), as the
// notes-attached-to-a-book Yumi is meant to see. The 1.7.0 -> 1.8.0
// migration seeds the field on every user record and backfills
// entry.isPrivate (per-register) for any entry where the field is not a
// boolean; the 1.14.0 -> 1.15.0 step flips journal to private retroactively. The toggle UI and
// the register-default settings affordance ship in 3.4b; the
// filter that consumes isPrivate ships in 3.4a inside
// yumi-brain.js buildContext(), enforcing principle #5
// (no asymmetric knowledge -- anything captured is visible and
// correctable to the user).
//
// Schema 1.9.0 adds two user-facing fields to state.books records:
//
//   status: string   // stored: legacy 'want'|'reading'|'finished' OR canonical
//                    // 'will-read'|'reading'|'read'. Read THROUGH normalizeStatus
//                    // (Phase 1): finished===read, want===will-read. Stored
//                    // values are never rewritten; new/changed records write canonical.
//   genre:  string   // free-form singular tag, empty string allowed
//
// status is not just metadata -- it is the state-machine field
// 3.7 reads as a gate for Artifact creation (Mark Finished ->
// Artifact). genre is a single free-form string; multi-genre is
// out of scope for 3.5a. The 1.8.0 -> 1.9.0 migration backfills
// every existing books record with status: 'reading' and
// genre: '' (empty string) -- safe defaults that align with the
// add-book radio default in the shelf surface (3.5a).
//
// 1.9.0 also lazily seeds per-user shelves in state.userBooks.
// The userBooks map has existed as a top-level field since
// schema 1.1.0, but no code path initialized per-user records.
// ensureUser(uid) now writes state.userBooks[uid] = { bookIds: [] }
// when missing, so the add-book flow can append to a guaranteed
// array. The 3.5a shelf reads from state.books (not userBooks)
// to preserve book_test_1 visibility despite its pre-existing
// drift (seeded into state.books in 3.3 console testing but
// never into userBooks). userBooks is half-wired in 3.5a: writes
// happen on new-book creation, reads do not filter the shelf.
// User-scoping the shelf is a future seam.
//
// Schema 1.9.1 adds two fields tied to Stage 3.7 (Mark Finished +
// Book Artifact creation):
//
//   state.books[bookId].finishedAt: number | null
//                              // ms epoch at which the user marked
//                              // the book finished. null until the
//                              // mark-finished path stamps it.
//
//   state.bookArtifacts[key].title: string
//                              // Artifact display title. Pre-filled
//                              // with the book title at creation, but
//                              // editable thereafter so the Artifact
//                              // can drift from the catalog name.
//
// The 1.9.0 -> 1.9.1 migration stamps finishedAt: null on every
// existing state.books record so downstream readers can rely on
// the field being present (null) rather than undefined. No backfill
// for bookArtifacts.title: no real Artifacts existed before 3.7,
// so any pre-existing entries are test fixtures only and tolerate
// a missing title.
//
// Schema 1.11.0 adds two fields to state.books records:
//
//   tradition:          string  // one of nine values from TRADITIONS,
//                               // plus 'unassigned' as a tenth case.
//                               // Derived from book.genre via the
//                               // THEME_TO_TRADITION map. The shelf
//                               // glyph (5.6 sub-step 4) reads this
//                               // field to pick its shape.
//
//   traditionOverride:  string | null
//                               // User-set override from the edit-
//                               // book modal (5.6 sub-step 5). When
//                               // present, the renderer uses this
//                               // instead of the genre-derived
//                               // default. null until the user
//                               // explicitly overrides.
//
// Schema 1.11.0 was introduced for Stage 5.6 sub-step 1 (shelf
// register vocabulary). Field is named 'tradition' rather than
// 'register' because 'register' is already in use on notebookEntries
// (values 'journal' | 'marginalia'). Backfill is delegated to the
// ensureBookFieldsAll chokepoint which is also called from the
// Firestore merge path (integrations.js) and new-book creation
// (views.js). All write paths into state.books call ensureBookFields
// before or after the write so the schema is honored regardless of
// which path the book entered through.
//
// Status-editing on book detail (status-selector flip, un-finish
// render) is NOT in 3.7; it ships in 3.7c. Stage 3.7's only path
// to status === 'finished' is the "I've finished this" button in
// book detail.
//
// var/function only -- no const, let, arrow, class, or template
// literals anywhere.
// =====================================================================

'use strict';

function ls(k, d) {
  try {
    var raw = localStorage.getItem(k);
    if (raw === null) return d;
    return JSON.parse(raw);
  } catch (e) {
    return d;
  }
}

function sv(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch (e) {
    return false;
  }
}

// L7 · the API base: '' on the web (relative, exactly as today); the full Netlify origin inside the iOS app shell.
var PRAXIS_API_BASE = (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ? 'https://praxis-reading.netlify.app' : '';
var state = {
  SCHEMA_VERSION:  '1.9.3',
  currentBookId:   null,
  currentArcId:    null,
  currentSubTheoryId: null,
  users:           {},
  books:           {},
  userBooks:       {},
  notebooks:       {},
  notebookEntries: {},
  bookArtifacts:   {},
  arcs:            {},
  subTheories:     {},
  userThemes:      {},
  userLensOffers:  {}   // L4.2: per-uid bucket mirroring /userLensOffers/{uid}
};
window.state = state;

// Stage 5.6 sub-step 1: tradition data model.
//
// 'tradition' is what the visual system spec
// (docs/knowledge-arcs/knowledge-arcs-visual-system.md) calls
// 'register'. Renamed in code to avoid collision with
// notebookEntries[id].register (values 'journal' | 'marginalia').
// See docs/knowledge-arcs/shelf-and-field-decisions.md.
//
// THEME_TO_TRADITION maps the 15 SHELF_THEMES values (from views.js)
// onto 8 of the 9 traditions. Poetry is theme-less and reachable only
// via user override (sub-step 5). Empty or non-canonical genre lands
// on 'unassigned' (the 10th case, renders as no glyph).
var THEME_TO_TRADITION = {
  'Philosophy & wisdom':         'wisdom',
  'Critical theory & pedagogy':  'theory',
  'Power & systems':             'theory',
  'Political economy & society': 'theory',
  'Mind & behavior':             'empirical',
  'History & memory':            'history',
  'Liberation':                  'history',
  'Love & connection':           'memoir',
  'Grief & witness':             'memoir',
  'Joy & wonder':                'memoir',
  'Faith & meaning':             'wisdom',
  'Place & belonging':           'place',
  'Nature & ecology':            'place',
  'Story & imagination':         'novel',
  'Craft & practice':            'practice'
};

// Canonical tradition values. The renderer (sub-step 3+) reads
// book.tradition against this list. 'unassigned' is the 10th value
// and renders as no glyph (deliberate empty-corner signal).
var TRADITIONS = [
  'theory',
  'wisdom',
  'empirical',
  'history',
  'memoir',
  'novel',
  'poetry',
  'place',
  'practice',
  'unassigned'
];

// Human-readable labels for the tradition dropdown (sub-step 5a).
// Keys match TRADITIONS exactly. 'unassigned' gets a prose label so the
// dropdown reads as natural language rather than typographic shorthand.
var TRADITION_LABELS = {
  theory: 'Theory',
  wisdom: 'Wisdom',
  empirical: 'Empirical',
  history: 'History',
  memoir: 'Memoir',
  novel: 'Novel',
  poetry: 'Poetry',
  place: 'Place',
  practice: 'Practice',
  unassigned: 'No tradition assigned'
};

function deriveTraditionFromGenre(genre) {
  if (typeof genre !== 'string' || genre === '') {
    return 'unassigned';
  }
  if (typeof THEME_TO_TRADITION[genre] === 'string') {
    return THEME_TO_TRADITION[genre];
  }
  return 'unassigned';
}

// Stage 5.6 sub-step 2: SVG path strings for the 9 tradition glyphs.
// Each path is drawn within a 24x24 viewBox and rendered as a single
// filled shape (sub-step 3's renderRegisterGlyph wraps these in an
// <svg> element with viewBox="0 0 24 24" and applies the register
// color via fill). 'unassigned' deliberately maps to empty string —
// books with tradition === 'unassigned' render no glyph at all,
// per the §2.6 "empty space is a real signal" principle from
// docs/knowledge-arcs/knowledge-arcs-visual-system.md.
var REGISTER_SHAPE_PATHS = {
  'theory':     'M4 4 L20 4 L20 20 L4 20 Z',
  'wisdom':     'M12 2 L21 7 L21 17 L12 22 L3 17 L3 7 Z',
  'empirical':  'M12 2 L22 9 L18 21 L6 21 L2 9 Z',
  'history':    'M12 2 L22 12 L12 22 L2 12 Z',
  'memoir':     'M12 2 A10 10 0 1 1 12 22 A10 10 0 1 1 12 2 Z',
  'novel':      'M12 4 A10 7 0 1 1 12 18 A10 7 0 1 1 12 4 Z',
  'poetry':     'M12 3 L22 21 L2 21 Z',
  'place':      'M19 12 A8 8 0 1 1 8 4 A6 6 0 1 0 19 12 Z',
  'practice':   'M7 4 L17 4 L21 20 L3 20 Z',
  'unassigned': ''
};

// ensureBookFields — the chokepoint. Backfills any 5.6 sub-step 1
// schema fields that are missing on a book record. Idempotent: if
// the field is already present, no-op. Returns true if anything
// was changed, false otherwise (mirrors normalizeCoverUrlsToHttps
// pattern). EVERY write path into state.books must call this — see
// integrations.js Firestore merge and views.js new-book sites.
function ensureBookFields(book) {
  if (!book || typeof book !== 'object') { return false; }
  var changed = false;
  if (typeof book.tradition !== 'string') {
    book.tradition = deriveTraditionFromGenre(book.genre);
    changed = true;
  }
  if (typeof book.traditionOverride === 'undefined') {
    book.traditionOverride = null;
    changed = true;
  }
  // Phase 1: extended bibliographic fields. null / '' defaults, never undefined.
  // Idempotent (only stamps when missing/wrong-typed). NOT status -- read-status
  // is normalized on read (normalizeStatus), never rewritten here.
  if (typeof book.pageCount === 'undefined') { book.pageCount = null; changed = true; }
  if (typeof book.publisher !== 'string')    { book.publisher = '';   changed = true; }
  if (typeof book.year === 'undefined')      { book.year = null;      changed = true; }
  if (typeof book.description !== 'string')   { book.description = ''; changed = true; }
  if (typeof book.rating === 'undefined')    { book.rating = null;    changed = true; }
  if (typeof book.dateRead === 'undefined')  { book.dateRead = null;  changed = true; }
  // Stage 2 (shelf categories): cached classification label (one of
  // SHELF_CATEGORIES / CATEGORY_UNCATEGORIZED, or '' until classified) plus the
  // raw subject strings from the metadata source (input to the deterministic
  // classifier). '' / [] defaults, never undefined; idempotent like the above.
  if (typeof book.category !== 'string')      { book.category = '';      changed = true; }
  if (!(book.rawCategories instanceof Array)) { book.rawCategories = []; changed = true; }
  // R7 (book detail): categoryOverride = a manual category the reader pinned (one
  // of SHELF_CATEGORIES / CATEGORY_UNCATEGORIZED, or '' when unset). It wins over
  // classifyBookLocal's cached/keyword resolution and survives Re-classify. movedMe
  // = the reader's "this moved me" mark. '' / false defaults, never undefined;
  // idempotent like the above.
  if (typeof book.categoryOverride !== 'string') { book.categoryOverride = ''; changed = true; }
  if (typeof book.movedMe !== 'boolean')         { book.movedMe = false;       changed = true; }
  // R8 (values): valueMarks = the reader's per-book value-marks, each
  // { value:<a profile.values slug string>, why:<optional lineage string> }
  // (Model A shared vocabulary). [] default, never undefined; idempotent.
  // Array-only guard, matching evidence/attachedMarginalia; element shape is
  // enforced at write, not here. Sits BESIDE movedMe (that mark is untouched).
  if (!(book.valueMarks instanceof Array))       { book.valueMarks = [];       changed = true; }
  return changed;
}

// ensureBookFieldsAll — convenience for backfilling an entire books
// map (migration, Firestore merge). Returns true if any single book
// was changed, false if all books were already complete.
function ensureBookFieldsAll(booksMap) {
  if (!booksMap || typeof booksMap !== 'object') { return false; }
  var anyChanged = false;
  var bk;
  for (bk in booksMap) {
    if (booksMap.hasOwnProperty(bk)) {
      if (ensureBookFields(booksMap[bk])) {
        anyChanged = true;
      }
    }
  }
  return anyChanged;
}

// =====================================================================
// Phase 1 -- read-status normalization.
//
// Stored vocabulary is the legacy {want, reading, finished}; the canonical
// display vocabulary is {will-read, reading, read} (mockup: Will read /
// Currently reading / Have read). normalizeStatus maps ANY stored value
// (legacy OR canonical) onto the canonical set so reads and comparisons are
// uniform, WITHOUT rewriting stored values -- existing books' stored status
// is preserved (build non-goal). New and user-changed records WRITE the
// canonical vocabulary; legacy values normalize on read.
//   legacy 'finished'  ===  canonical 'read'       (done reading)
//   legacy 'want'      ===  canonical 'will-read'
//   'reading' unchanged. Unknown/falsy -> 'reading'.
// =====================================================================
function normalizeStatus(s) {
  if (s === 'finished' || s === 'read') { return 'read'; }
  if (s === 'want' || s === 'will-read') { return 'will-read'; }
  if (s === 'reading') { return 'reading'; }
  return 'reading';
}

// Canonical status -> human label (mockup vocabulary).
var STATUS_LABELS = {
  'reading':   'Currently reading',
  'read':      'Have read',
  'will-read': 'Will read'
};

// statusText(stored) -> display label for any stored value. Named statusText
// (not statusLabel) to avoid shadowing a local DOM var in the book-detail
// status selector.
function statusText(s) {
  var c = normalizeStatus(s);
  return STATUS_LABELS[c] || STATUS_LABELS.reading;
}

// Canonical vocabulary in mockup display order (Currently reading / Have
// read / Will read) -- used by the status selectors and the review control.
var STATUS_VOCAB = ['reading', 'read', 'will-read'];

// =====================================================================
// Stage 2 (shelf categories): the fixed curated taxonomy + the PURE local
// classifier. The shelf's Categories grouping sorts each book into ONE of
// SHELF_CATEGORIES (or CATEGORY_UNCATEGORIZED). Web/LLM classification maps
// INTO this set -- it never invents a free-form category. Only populated
// categories render (views.js); CATEGORY_UNCATEGORIZED sinks to the bottom.
// classifyBookLocal is the cheap, pure, offline resolver (cached -> seed ->
// keyword -> null); a null return is the explicit "needs the LLM" signal the
// 2C orchestrator consumes (null -> batch classifier -> CATEGORY_UNCATEGORIZED),
// so the caller/UI never sees null or a blank label.
// =====================================================================
var SHELF_CATEGORIES = [
  'Literary Fiction',
  'Genre Fiction',
  'Theory & Philosophy',
  'Social & Political Thought',
  'Race & Identity',
  'Education',
  'History',
  'Memoir & Biography',
  'Psychology & Mind',
  'Science & Nature',
  'Technology & Society',
  'Religion & Spirituality',
  'Poetry',
  'Essays & Criticism',
  'Arts & Culture',
  'Business & Economics',
  'Health & Living'
];
var CATEGORY_UNCATEGORIZED = 'Uncategorized';

// True iff label is one of the 17 curated categories (NOT Uncategorized).
function isShelfCategory(label) {
  if (typeof label !== 'string' || label === '') { return false; }
  var i;
  for (i = 0; i < SHELF_CATEGORIES.length; i = i + 1) {
    if (SHELF_CATEGORIES[i] === label) { return true; }
  }
  return false;
}

// True iff label is a valid RESOLVED category (the 17 OR Uncategorized) -- the
// gate every cached value and every LLM answer passes through.
function isValidCategoryLabel(label) {
  return label === CATEGORY_UNCATEGORIZED || isShelfCategory(label);
}

// Ordered, identity-first keyword map over raw BISAC subject strings. First
// match wins (lowercased substring), so order is load-bearing: identity before
// fiction; "literary criticism" before "literary"/"fiction"; the "literary" ->
// Literary Fiction entry before the generic "fiction" -> Genre Fiction entry
// (so "Fiction / Literary" splits correctly and "Science Fiction" lands in
// Genre Fiction, NOT Science & Nature); topical subjects last, broad "history"
// at the very bottom.
var RAW_CATEGORY_MAP = [
  ['ethnic',             'Race & Identity'],
  ['african american',   'Race & Identity'],
  ['feminism',           'Race & Identity'],
  ['feminist',           'Race & Identity'],
  ['gender',             'Race & Identity'],
  ['lgbt',               'Race & Identity'],
  ['queer',              'Race & Identity'],
  ['literary criticism', 'Essays & Criticism'],
  ['criticism',          'Essays & Criticism'],
  ['essays',             'Essays & Criticism'],
  ['poetry',             'Poetry'],
  ['literary',           'Literary Fiction'],
  ['fiction',            'Genre Fiction'],
  ['biography',          'Memoir & Biography'],
  ['autobiography',      'Memoir & Biography'],
  ['memoir',             'Memoir & Biography'],
  ['philosophy',         'Theory & Philosophy'],
  ['political',          'Social & Political Thought'],
  ['social science',     'Social & Political Thought'],
  ['sociology',          'Social & Political Thought'],
  ['anthropology',       'Social & Political Thought'],
  ['psychology',         'Psychology & Mind'],
  ['religion',           'Religion & Spirituality'],
  ['spirit',             'Religion & Spirituality'],
  ['theology',           'Religion & Spirituality'],
  ['education',          'Education'],
  ['teaching',           'Education'],
  ['business',           'Business & Economics'],
  ['economic',           'Business & Economics'],
  ['technology',         'Technology & Society'],
  ['computer',           'Technology & Society'],
  ['internet',           'Technology & Society'],
  ['science',            'Science & Nature'],
  ['nature',             'Science & Nature'],
  ['biology',            'Science & Nature'],
  ['physics',            'Science & Nature'],
  ['mathematics',        'Science & Nature'],
  ['health',             'Health & Living'],
  ['fitness',            'Health & Living'],
  ['self-help',          'Health & Living'],
  ['wellness',           'Health & Living'],
  ['cooking',            'Health & Living'],
  ['art',                'Arts & Culture'],
  ['music',              'Arts & Culture'],
  ['photography',        'Arts & Culture'],
  ['design',             'Arts & Culture'],
  ['film',               'Arts & Culture'],
  ['performing arts',    'Arts & Culture'],
  ['history',            'History']
];

// Map ONE raw subject string to a taxonomy category, or null if nothing in the
// ordered map matches. Lowercased substring, first match wins.
function rawCategoryToShelf(raw) {
  var s = (typeof raw === 'string') ? raw.toLowerCase() : '';
  if (s === '') { return null; }
  var i;
  for (i = 0; i < RAW_CATEGORY_MAP.length; i = i + 1) {
    if (s.indexOf(RAW_CATEGORY_MAP[i][0]) !== -1) {
      return RAW_CATEGORY_MAP[i][1];
    }
  }
  return null;
}

// PURE local classifier: cached -> rawCategories keyword -> null (needs the
// LLM). A non-null return is ALWAYS a valid label (one of the
// 17, or Uncategorized when that was the cached value); null means "send to the
// LLM". It never returns a blank or invalid string. The 2C orchestrator turns
// a null into an LLM call, and any book the LLM also can't place becomes
// CATEGORY_UNCATEGORIZED -- so the caller/UI never sees null.
function classifyBookLocal(book) {
  if (!book || typeof book !== 'object') { return null; }
  // (1) manual reader override wins (R7) -- a pinned categoryOverride survives
  //     Re-classify and never re-hits the LLM.
  if (typeof book.categoryOverride === 'string' && isValidCategoryLabel(book.categoryOverride)) {
    return book.categoryOverride;
  }
  // (2) cached label from a prior classification (incl. a cached Uncategorized,
  //     so already-classified books never re-hit the LLM)
  if (typeof book.category === 'string' && isValidCategoryLabel(book.category)) {
    return book.category;
  }
  // (3) keyword map over the raw BISAC strings, first match wins
  if (book.rawCategories instanceof Array) {
    var i, hit;
    for (i = 0; i < book.rawCategories.length; i = i + 1) {
      hit = rawCategoryToShelf(book.rawCategories[i]);
      if (hit) { return hit; }
    }
  }
  // (4) unresolved locally -> needs the LLM
  return null;
}

// ensureSubTheoryFields — the 9.1 chokepoint, mirroring ensureBookFields.
// Backfills any sub-theory schema field that is missing or the wrong
// type on a record. Idempotent: a field already the correct type is a
// no-op. Returns true if anything was changed, false otherwise. id and
// arcId are deliberately left untouched — a record missing either is
// malformed and is not repaired here. EVERY write path into
// state.subTheories must call this.
function ensureSubTheoryFields(st) {
  if (!st || typeof st !== 'object') { return false; }
  var changed = false;
  if (typeof st.header !== 'string') {
    st.header = '';
    changed = true;
  }
  if (typeof st.bodyPublic !== 'string') {
    st.bodyPublic = '';
    changed = true;
  }
  if (typeof st.bodyIntellectual !== 'string') {
    st.bodyIntellectual = '';
    changed = true;
  }
  if (!Array.isArray(st.evidence)) {
    st.evidence = [];
    changed = true;
  }
  if (!Array.isArray(st.attachedMarginalia)) {
    st.attachedMarginalia = [];
    changed = true;
  }
  if (!Array.isArray(st.linkedSubTheories)) {
    st.linkedSubTheories = [];
    changed = true;
  }
  // R8 (values): per-sub-theory value-marks (Model A shared vocabulary).
  // See ensureBookFields for the { value, why } element shape.
  if (!Array.isArray(st.valueMarks)) {
    st.valueMarks = [];
    changed = true;
  }
  // 10.5.7: citationPins maps a lowercased citation phrase -> the chosen
  // evidence id, persisting the author's disambiguation so a pinned
  // ambiguous citation survives reload and routes the read-only render.
  if (!st.citationPins || typeof st.citationPins !== 'object') {
    st.citationPins = {};
    changed = true;
  }
  // ROOM-1: evidenceLayout = evidence id -> {x,y} normalized 0..1 (the Room
  // field). T11: never enters Yumi context, never interpreted.
  if (!st.evidenceLayout || typeof st.evidenceLayout !== 'object') {
    st.evidenceLayout = {};
    changed = true;
  }
  if (st.status !== 'draft' && st.status !== 'published') {
    st.status = 'draft';
    changed = true;
  }
  if (typeof st.format !== 'string') {
    st.format = '';
    changed = true;
  }
  if (typeof st.publishedAt === 'undefined') {
    st.publishedAt = null;
    changed = true;
  }
  if (typeof st.x !== 'number' && st.x !== null) {
    st.x = null;
    changed = true;
  }
  if (typeof st.y !== 'number' && st.y !== null) {
    st.y = null;
    changed = true;
  }
  // R5 S4 register collapse (migration): fold a non-empty bodyIntellectual into the
  // single body (bodyPublic), ONCE, under a light divider. bodyIntellectual is NEVER
  // deleted (kept dormant). The per-record flag _regMergedV1 makes this idempotent AND
  // merge-safe -- this chokepoint runs on BOTH the localStorage load (migrate) and the
  // Firestore merge (integrations.js). bodyPublic/bodyIntellectual are guaranteed
  // strings by the backfill above.
  if (st._regMergedV1 !== true) {
    var _intel = st.bodyIntellectual;
    if (_intel.replace(/^\s+|\s+$/g, '') !== '') {
      if (st.bodyPublic.replace(/^\s+|\s+$/g, '') === '') {
        st.bodyPublic = _intel;
      } else {
        st.bodyPublic = st.bodyPublic + '\n\n---\n\n' + _intel;
      }
    }
    st._regMergedV1 = true;
    changed = true;
  }
  // R-ARC S3B (the basin): lineage -- the notebook entry this basin was born from
  // (its origin phrase, life 1). Additive, both-path (this fn runs on migrate AND
  // the Firestore merge). Mirrors the arc's originEntryId from S3.
  if (st.originEntryId !== null && typeof st.originEntryId !== 'string') {
    st.originEntryId = null;
    changed = true;
  }
  // FINISH-CHOREO S2 (THE THRESHOLD): answeringLine = the reader's answer to the arc's
  // central question, authored at the finishing crossing. PUBLIC-FACING by design -- it
  // travels with the finished sub-theory into the commons projection. Additive string, no
  // SCHEMA_VERSION bump (the evidenceLayout precedent above -- no version-gated backfill).
  // Defaulted at record creation and on the Firestore-merge load (integrations.js:301,
  // unconditional per snapshot -> signed-in records backfill + sync via buildUserSubTheoriesDoc).
  // The settled localStorage-only migrate() chain does NOT re-run on existing local records,
  // but every read is typeof-guarded (views.js:11199 / 20251) so an absent field reads safely,
  // and the Finish-write mutates it directly -- so correctness never depends on the backfill.
  if (typeof st.answeringLine !== 'string') {
    st.answeringLine = '';
    changed = true;
  }
  return changed;
}

// ensureSubTheoryFieldsAll — convenience for backfilling an entire
// subTheories map (migration). Returns true if any single record was
// changed, false if all were already complete. Mirrors
// ensureBookFieldsAll.
function ensureSubTheoryFieldsAll(map) {
  if (!map || typeof map !== 'object') { return false; }
  var anyChanged = false;
  var stk;
  for (stk in map) {
    if (map.hasOwnProperty(stk)) {
      if (ensureSubTheoryFields(map[stk])) {
        anyChanged = true;
      }
    }
  }
  return anyChanged;
}

// 2.0 hardening (batch 2a): ensureArcFields -- the load/merge chokepoint for
// arc records, mirroring ensureBookFields / ensureSubTheoryFields. The
// Firestore REPLACE-merge (integrations.js onAuthStateChanged) splats remote
// arcs wholesale, bypassing migrate() and -- unlike books/subTheories -- with
// no field backfill, so an arc synced from a client on an older schema could
// land missing bookIds/entryIds, whose absence threw a TypeError that white-
// screened the arc page (batch 1 guarded that at the render layer; this is the
// load-side root fix). id and userId are identity/ownership and left untouched,
// like ensureSubTheoryFields leaves id/arcId. Idempotent; returns true if
// anything changed.
function ensureArcFields(arc) {
  if (!arc || typeof arc !== 'object') { return false; }
  var changed = false;
  if (typeof arc.title !== 'string') {
    arc.title = '';
    changed = true;
  }
  if (typeof arc.description !== 'string') {
    arc.description = '';
    changed = true;
  }
  if (!Array.isArray(arc.bookIds)) {
    arc.bookIds = [];
    changed = true;
  }
  if (!Array.isArray(arc.entryIds)) {
    arc.entryIds = [];
    changed = true;
  }
  // R8 (values): per-arc value-marks (Model A shared vocabulary).
  // See ensureBookFields for the { value, why } element shape.
  if (!Array.isArray(arc.valueMarks)) {
    arc.valueMarks = [];
    changed = true;
  }
  // R-ARC S3 (the ember): lifecycle status -- every arc is born an EMBER and
  // graduates by the reader's act (F4: additive field, graduation = a status
  // flip, never a migration). A SEPARATE axis from arc.published (commons
  // visibility) and from the derived maturity word. Coerces any stray value to
  // 'ember', so it can never carry an unknown state across a load.
  if (arc.status !== 'ember' && arc.status !== 'graduated') {
    arc.status = 'ember';
    changed = true;
  }
  // R-ARC S3: lineage -- the notebook entry this ember was born from (the door,
  // Slice 4, sets it; null for arcs made the old way). Additive, both-path.
  if (arc.originEntryId !== null && typeof arc.originEntryId !== 'string') {
    arc.originEntryId = null;
    changed = true;
  }
  return changed;
}

// ensureArcFieldsAll -- backfill an entire arcs map on the merge path.
// Mirrors ensureBookFieldsAll / ensureSubTheoryFieldsAll.
function ensureArcFieldsAll(map) {
  if (!map || typeof map !== 'object') { return false; }
  var anyChanged = false;
  var ak;
  for (ak in map) {
    if (map.hasOwnProperty(ak)) {
      if (ensureArcFields(map[ak])) {
        anyChanged = true;
      }
    }
  }
  return anyChanged;
}

// 2.0 hardening (batch 2a): ensureNotebookEntryFields -- backfills the
// STRUCTURAL entry fields the merge-path inline backfill does NOT already
// cover. The onAuthStateChanged notebook merge already defaults filed (book-
// aware), images, and normalizes journal isPrivate inline; this adds the
// remaining render-critical fields (body string, bookIds / arcIds arrays) whose
// absence on a remote entry from an older schema would render wrong or throw on
// a .length read (the same failure mode as the arc bug). filed / isPrivate /
// images / register are deliberately LEFT to that existing inline logic (no
// duplication,
// no re-implementing its book-aware / privacy-normalizer semantics); id /
// userId are identity and left untouched. Idempotent; returns true if changed.
function ensureNotebookEntryFields(entry) {
  if (!entry || typeof entry !== 'object') { return false; }
  var changed = false;
  if (typeof entry.body !== 'string') {
    entry.body = '';
    changed = true;
  }
  if (!Array.isArray(entry.bookIds)) {
    entry.bookIds = [];
    changed = true;
  }
  if (!Array.isArray(entry.arcIds)) {
    entry.arcIds = [];
    changed = true;
  }
  return changed;
}

// ensureNotebookEntryFieldsAll -- backfill an entire notebookEntries map.
function ensureNotebookEntryFieldsAll(map) {
  if (!map || typeof map !== 'object') { return false; }
  var anyChanged = false;
  var ek;
  for (ek in map) {
    if (map.hasOwnProperty(ek)) {
      if (ensureNotebookEntryFields(map[ek])) {
        anyChanged = true;
      }
    }
  }
  return anyChanged;
}

// 2.0 hardening (batch 2a): ensureThemeFields -- load/merge chokepoint for
// manual-theme records, mirroring the other ensures. The Firestore REPLACE-
// merge splats remote themes wholesale (bypassing migrate()), so a theme from
// an older schema could land missing name (string) or bookIds (array, read with
// .length / .indexOf). id and userId are identity/ownership and left untouched.
// Idempotent; returns true if anything changed.
function ensureThemeFields(theme) {
  if (!theme || typeof theme !== 'object') { return false; }
  var changed = false;
  if (typeof theme.name !== 'string') {
    theme.name = '';
    changed = true;
  }
  if (!Array.isArray(theme.bookIds)) {
    theme.bookIds = [];
    changed = true;
  }
  // L4.2 (lens-contract §1 + engine contract §2): the optional lens fields,
  // additive only (r14) -- a missing or wrong-typed field gets its default; a
  // present one is never touched. look stays as stored (an old {hue, L, ...}
  // look still draws; hand.js derives only when look is null or has no pi).
  var D = { origin: 'yours', hersName: '', q: '', reading: '', why: '', lead: '', close: '' }, dk;
  for (dk in D) {
    if (D.hasOwnProperty(dk) && typeof theme[dk] !== 'string') { theme[dk] = D[dk]; changed = true; }
  }
  if (theme.origin !== 'hers' && theme.origin !== 'yours') { theme.origin = 'yours'; changed = true; }
  if (!Array.isArray(theme.leftOuts)) { theme.leftOuts = []; changed = true; }
  if (!Array.isArray(theme.said)) { theme.said = []; changed = true; }
  if (!Array.isArray(theme.themes)) { theme.themes = []; changed = true; }
  if (!Array.isArray(theme.names)) { theme.names = []; changed = true; }
  if (!theme.clauses || typeof theme.clauses !== 'object' || Array.isArray(theme.clauses)) { theme.clauses = {}; changed = true; }
  if (theme.look === undefined || (theme.look !== null && typeof theme.look !== 'object')) { theme.look = null; changed = true; }
  if (typeof theme.keptAt !== 'number') { theme.keptAt = (typeof theme.createdAt === 'number') ? theme.createdAt : 0; changed = true; }
  return changed;
}

// ensureThemeFieldsAll -- backfill an entire userThemes map.
function ensureThemeFieldsAll(map) {
  if (!map || typeof map !== 'object') { return false; }
  var anyChanged = false;
  var tk;
  for (tk in map) {
    if (map.hasOwnProperty(tk)) {
      if (ensureThemeFields(map[tk])) {
        anyChanged = true;
      }
    }
  }
  return anyChanged;
}

// Stage 14.1c-fix (workspace sync): backfill sub-theory userId from the
// parent arc's owner. Sub-theories created before this stage carry no
// userId (ownership was transitive); this stamps a direct owner so the
// sync filter can match on st.userId. Used by migrate() over stored
// records AND by the Firestore merge over remote records (which bypass
// migrate). Orphans (parent arc missing) are left unset -- they were not
// syncing under the transitive model either. Idempotent: a record that
// already carries a string userId is skipped. New records get their
// userId from the creating user in createSubTheory, not from here.
function backfillSubTheoryUserId(stMap, arcsMap) {
  if (!stMap || typeof stMap !== 'object') { return false; }
  var changed = false;
  var sid;
  for (sid in stMap) {
    if (Object.prototype.hasOwnProperty.call(stMap, sid)) {
      var st = stMap[sid];
      if (st && typeof st.userId !== 'string' && st.arcId &&
          arcsMap && arcsMap[st.arcId] &&
          typeof arcsMap[st.arcId].userId === 'string') {
        st.userId = arcsMap[st.arcId].userId;
        changed = true;
      }
    }
  }
  return changed;
}

// Stage 5.6 sub-step 5b: engagement band derivation for shelf glyph
// saturation. Counts notebook entries that link to a given book and
// returns band 0/1/2. Read-only — no writes, no caching. Re-runs per
// shelf render. Multi-book entries count once toward each linked book.
// Thresholds tunable here; deliberately low to avoid gamification.
var BAND_1_MIN = 1;
var BAND_2_MIN = 3;

function getEngagementBand(bookId) {
  if (!bookId) return 0;
  if (!state.notebookEntries) return 0;
  var count = 0;
  var key;
  var entry;
  for (key in state.notebookEntries) {
    if (!state.notebookEntries.hasOwnProperty(key)) continue;
    entry = state.notebookEntries[key];
    if (entry && entry.bookIds && entry.bookIds.indexOf(bookId) !== -1) {
      count = count + 1;
    }
  }
  if (count >= BAND_2_MIN) return 2;
  if (count >= BAND_1_MIN) return 1;
  return 0;
}

// Firestore Stage 2: dirty flag for the per-user book doc. The 10
// book-mutation sites in views.js call markBooksDirty() after
// mutating state.books / state.userBooks; saveState() consumes the
// flag below and fires a fire-and-forget Firestore write for THIS
// user's denormalized doc. Non-book saveState callers (Notebook,
// Artifacts, arcs, Yumi memory) leave the flag unset and do NOT
// trigger a Firestore write -- so unrelated saves don't waste
// round-trips on the book doc.
var booksDirty = false;

function markBooksDirty() {
  booksDirty = true;
}

// =====================================================================
// Phase 0 -- pendingBookSync guard.
//
// A per-user persisted set of locally-written book ids whose Firestore
// write has NOT yet been confirmed. The REPLACE merge in integrations.js
// (onAuthStateChanged 'found' branch) deletes any local book id absent
// from the just-read remote doc; a book added by scan/bulk that has not
// finished syncing is therefore wiped on the next auth event / reload.
// This set lets that merge tell "added locally, not yet synced" (KEEP)
// apart from "genuinely deleted on the server" (DROP).
//
// Stored in a dedicated per-uid localStorage key via ls/sv -- NOT inside
// the big state blob -- so it is namespaced by uid in a shared browser
// and is untouched by the REPLACE merge over state.books. Marked at every
// shelf write site; cleared for exactly the payload snapshot ids on a
// confirmed saveBooksToFirestore success. Promise-free (cscript-parseable).
// =====================================================================
function pendingBooksKey(uid) {
  return 'praxis_pending_books_' + (uid || 'anon');
}

function getPendingBookSync(uid) {
  var arr = ls(pendingBooksKey(uid), []);
  if (!arr || typeof arr.length !== 'number') return [];
  return arr;
}

function markBookPending(uid, bookId) {
  if (!uid || !bookId) return;
  var arr = getPendingBookSync(uid);
  var i;
  for (i = 0; i < arr.length; i++) {
    if (arr[i] === bookId) return;
  }
  arr.push(bookId);
  sv(pendingBooksKey(uid), arr);
}

function isBookPending(uid, bookId) {
  if (!uid || !bookId) return false;
  var arr = getPendingBookSync(uid);
  var i;
  for (i = 0; i < arr.length; i++) {
    if (arr[i] === bookId) return true;
  }
  return false;
}

// Clear exactly the ids in `ids` (the payload snapshot from a confirmed
// save) from the pending set, leaving any id marked AFTER that snapshot
// still pending. No-op for ids that were never pending.
function clearPendingBookSync(uid, ids) {
  if (!uid || !ids || typeof ids.length !== 'number' || ids.length === 0) return;
  var arr = getPendingBookSync(uid);
  if (arr.length === 0) return;
  var remove = {};
  var i;
  for (i = 0; i < ids.length; i++) { remove[ids[i]] = true; }
  var next = [];
  for (i = 0; i < arr.length; i++) {
    if (!remove[arr[i]]) next.push(arr[i]);
  }
  sv(pendingBooksKey(uid), next);
}

// =====================================================================
// FX-1 -- the incoming-wipe guard, generalised to the 4 clear-and-splat
// collections books' guard did not cover: arcs, subTheories, themes, artifacts.
//
// SAME shape as pendingBookSync above, PARAMETERISED by a collection `kind`:
// a per-uid localStorage set of locally-created record ids whose Firestore
// write has not yet been confirmed. The REPLACE-splat in integrations.js
// (onAuthStateChanged 'found' branch, per collection) clears this uid's known
// records and re-splats the remote doc; a record created in the window between
// sign-in and that load being wiped is exactly F-DL1's INCOMING half (the R1
// residual f-dl1-fix.md named and deferred; the OUTGOING half shipped at
// c70f0dc). This set lets each merge tell "created locally, sync not yet
// confirmed" (KEEP) from "genuinely deleted server-side" (DROP).
//
// Why generic, not four copies: these 4 have NO secondary index array (books'
// bookIds) and NO pending-DELETE set -- ownership is inline on each record --
// so the guard is a keep-predicate only, identical bar the collection name.
// books keeps its own dedicated functions (it carries the extra machinery this
// family deliberately omits). Kinds used: 'arcs' | 'subTheories' | 'themes' |
// 'artifacts' | 'lensOffers' (L4.2) | 'notebook' (FB-1a). Promise-free (cscript-parseable), ls/sv only, never in the
// state blob (so the REPLACE over state.<X> cannot touch it).
// =====================================================================
function pendingSyncKey(kind, uid) {
  return 'praxis_pending_' + kind + '_' + (uid || 'anon');
}
function getPendingSync(kind, uid) {
  var arr = ls(pendingSyncKey(kind, uid), []);
  if (!arr || typeof arr.length !== 'number') return [];
  return arr;
}
function markPendingSync(kind, uid, id) {
  if (!kind || !uid || !id) return;
  var arr = getPendingSync(kind, uid);
  var i;
  for (i = 0; i < arr.length; i++) { if (arr[i] === id) return; }
  arr.push(id);
  sv(pendingSyncKey(kind, uid), arr);
}
function isPendingSync(kind, uid, id) {
  if (!kind || !uid || !id) return false;
  var arr = getPendingSync(kind, uid);
  var i;
  for (i = 0; i < arr.length; i++) { if (arr[i] === id) return true; }
  return false;
}
// Clear exactly the ids in `ids` (the confirmed-save payload snapshot) from the
// kind's pending set; ids marked AFTER the snapshot stay pending, so a later
// create is still protected. Mirrors clearPendingBookSync.
function clearPendingSync(kind, uid, ids) {
  if (!kind || !uid || !ids || typeof ids.length !== 'number' || ids.length === 0) return;
  var arr = getPendingSync(kind, uid);
  if (arr.length === 0) return;
  var remove = {};
  var i;
  for (i = 0; i < ids.length; i++) { remove[ids[i]] = true; }
  var next = [];
  for (i = 0; i < arr.length; i++) { if (!remove[arr[i]]) next.push(arr[i]); }
  sv(pendingSyncKey(kind, uid), next);
}
// The saved-doc id list for the clear call: the keys of a buildUserXDoc map
// (payload.arcs / .subTheories / .userThemes / .bookArtifacts) — mirrors the
// role payload.bookIds plays for books, whose index is an array already.
function mapIdList(obj) {
  var out = [], k;
  if (!obj) return out;
  for (k in obj) { if (Object.prototype.hasOwnProperty.call(obj, k)) { out.push(k); } }
  return out;
}

// =====================================================================
// Stage 6 -- pendingBookDeletes guard (symmetric to pendingBookSync).
//
// A per-user persisted set of locally-DELETED book ids whose Firestore
// removal has NOT yet been confirmed by a remote read. The REPLACE merge
// (mergeRemoteBookDoc) rebuilds the index from the remote doc; a delete whose
// write has not yet propagated would otherwise be RESURRECTED from a stale
// remote read. This set lets the merge SKIP such ids (never copy them back)
// until the remote no longer lists them, at which point the merge clears the
// mark. Same dedicated per-uid localStorage key pattern as pendingBookSync;
// promise-free (cscript-parseable).
// =====================================================================
function pendingBookDeletesKey(uid) {
  return 'praxis_pending_book_deletes_' + (uid || 'anon');
}

function getPendingBookDeletes(uid) {
  var arr = ls(pendingBookDeletesKey(uid), []);
  if (!arr || typeof arr.length !== 'number') return [];
  return arr;
}

function markBookDeletePending(uid, bookId) {
  if (!uid || !bookId) return;
  var arr = getPendingBookDeletes(uid);
  var i;
  for (i = 0; i < arr.length; i++) {
    if (arr[i] === bookId) return;
  }
  arr.push(bookId);
  sv(pendingBookDeletesKey(uid), arr);
}

function isBookDeletePending(uid, bookId) {
  if (!uid || !bookId) return false;
  var arr = getPendingBookDeletes(uid);
  var i;
  for (i = 0; i < arr.length; i++) {
    if (arr[i] === bookId) return true;
  }
  return false;
}

// Clear exactly the ids in `ids` (confirmed-removed on the server) from the
// delete-pending set. No-op for ids that were never pending.
function clearPendingBookDelete(uid, ids) {
  if (!uid || !ids || typeof ids.length !== 'number' || ids.length === 0) return;
  var arr = getPendingBookDeletes(uid);
  if (arr.length === 0) return;
  var remove = {};
  var i;
  for (i = 0; i < ids.length; i++) { remove[ids[i]] = true; }
  var next = [];
  for (i = 0; i < arr.length; i++) {
    if (!remove[arr[i]]) next.push(arr[i]);
  }
  sv(pendingBookDeletesKey(uid), next);
}

// =====================================================================
// FX-1c (P1 Item 4a) -- the DELETE-symmetry guard: the pendingBookDeletes half
// of the books precedent, generalised for the 4 clear-and-splat collections
// arcs / subTheories / themes / artifacts (record: docs/checkpoints/fx1.md
// §Residual, docs/launch-runway.md FX-1c row). A per-uid localStorage set of
// locally-DELETED record ids whose Firestore removal has NOT yet been confirmed
// by a remote read. The REPLACE-splat in integrations.js (per collection) would
// otherwise RESURRECT such a record from a stale remote doc; the splat now SKIPS
// ids in this set (never copies them back) until the remote no longer lists
// them, then clears the mark -- exactly mergeRemoteBookDoc's delSet. Keyed like
// pendingSyncKey ('artifacts' stores the composite artifactKey), promise-free,
// ls/sv only, never in the state blob. Sim: tools/fx1c-sim over the real bytes.
// =====================================================================
function pendingDeleteKey(kind, uid) {
  return 'praxis_pending_deletes_' + kind + '_' + (uid || 'anon');
}
function getPendingDeletes(kind, uid) {
  var arr = ls(pendingDeleteKey(kind, uid), []);
  if (!arr || typeof arr.length !== 'number') return [];
  return arr;
}
function markPendingDelete(kind, uid, id) {
  if (!kind || !uid || !id) return;
  var arr = getPendingDeletes(kind, uid);
  var i;
  for (i = 0; i < arr.length; i++) { if (arr[i] === id) return; }
  arr.push(id);
  sv(pendingDeleteKey(kind, uid), arr);
}
function isPendingDelete(kind, uid, id) {
  if (!kind || !uid || !id) return false;
  var arr = getPendingDeletes(kind, uid);
  var i;
  for (i = 0; i < arr.length; i++) { if (arr[i] === id) return true; }
  return false;
}
// Clear exactly the ids in `ids` (confirmed absent from the remote) from the
// kind's delete-pending set. No-op for ids that were never pending.
function clearPendingDelete(kind, uid, ids) {
  if (!kind || !uid || !ids || typeof ids.length !== 'number' || ids.length === 0) return;
  var arr = getPendingDeletes(kind, uid);
  if (arr.length === 0) return;
  var remove = {};
  var i;
  for (i = 0; i < ids.length; i++) { remove[ids[i]] = true; }
  var next = [];
  for (i = 0; i < arr.length; i++) { if (!remove[arr[i]]) next.push(arr[i]); }
  sv(pendingDeleteKey(kind, uid), next);
}
// The delete-side bookkeeping every real-uid delete performs (FX-1c + Finding C):
// stop guarding the id as a pending ADD (a create-then-delete-before-sync no
// longer grows the pending set unbounded), and start guarding the DELETE against
// a stale remote splat. The seed sentinel owns no synced records -> marks nothing.
function noteRecordDeleted(kind, owner, id) {
  if (typeof owner !== 'string' || owner === '' || owner === '__praxis_seed__' || !id) return;
  clearPendingSync(kind, owner, [id]);
  markPendingDelete(kind, owner, id);
}

// Phase 0 (Stage 3): best-effort flush of any unsynced book adds. Called on
// page-hide (visibilitychange hidden / pagehide) so a scan/bulk add gets one
// more push to Firestore before the tab backgrounds or closes. No-op when
// nothing is pending. The push goes through saveState's existing booksDirty
// -> saveBooksToFirestore chokepoint (clears pending on success, re-dirties
// on failure). Forward refs (getCurrentUser/saveState) resolve at call time.
function flushPendingBooks() {
  var fpUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!fpUser || !fpUser.uid) return;
  var fpPend = getPendingBookSync(fpUser.uid);
  // Stage 6: a pending DELETE also needs the doc re-pushed so the removal lands.
  var fpDel = getPendingBookDeletes(fpUser.uid);
  if ((!fpPend || fpPend.length === 0) && (!fpDel || fpDel.length === 0)) return;
  markBooksDirty();
  saveState();
}

// Stage 14.1a (workspace sync): dirty flag for the per-user arc doc,
// mirroring booksDirty. The arc mutators mark it; saveState() consumes
// it and fires a fire-and-forget /userArcs/{uid} write. Saves touching
// no arc leave it unset and incur no arc round-trip.
var arcsDirty = false;
var fb1aRepublishOwed = false;   // FB-1a: saveState skipped republishLiveArcs (a load had not succeeded); paid at the first save after both have

function markArcsDirty() {
  arcsDirty = true;
}

// Stage 14.1b (workspace sync): dirty flag for the per-user notebook doc,
// mirroring booksDirty / arcsDirty. The entry mutators (in views.js for
// create + privacy toggle, in state.js for addEntryToArc + deleteEntry)
// mark it; saveState() consumes it and fires a fire-and-forget
// /userNotebook/{uid} write.
var notebookDirty = false;

function markNotebookDirty() {
  notebookDirty = true;
}

// Stage 14.1c (workspace sync): dirty flag for the per-user sub-theory doc.
// The six sub-theory mutators (which already call saveState themselves) mark
// it; saveState() consumes it and fires a fire-and-forget
// /userSubTheories/{uid} write.
var subTheoriesDirty = false;

function markSubTheoriesDirty() {
  subTheoriesDirty = true;
}

// Stage 7 (manual themes): dirty flag for the per-user theme-overlay doc,
// mirroring subTheoriesDirty. createUserTheme / assignBookToTheme /
// unassignBookFromTheme mark it; saveState() consumes it and fires a
// fire-and-forget /userThemes/{uid} write.
var themesDirty = false;

function markThemesDirty() {
  themesDirty = true;
}

// L4.2: dirty flag for the per-user lens-offers doc (/userLensOffers/{uid}),
// mirroring themesDirty. Every offer writer marks it; saveState() consumes it.
var lensOffersDirty = false;

function markLensOffersDirty() {
  lensOffersDirty = true;
}

// 2.0 hardening (batch 2b): dirty flag for the per-user artifact doc,
// mirroring themesDirty / booksDirty. The artifact create + delete sites mark
// it; saveState() consumes it and fires a fire-and-forget /userArtifacts/{uid}
// write. Before this batch bookArtifacts were localStorage-only (audit CRIT #2);
// this makes them a fully-synced record type (owner-keyed flat map, like themes).
var artifactsDirty = false;

function markArtifactsDirty() {
  artifactsDirty = true;
}

// Composite key for the bookArtifacts map. Kept as a function so the
// format is changed in one place if it ever needs to change. The ':'
// separator is safe because neither id is allowed to contain one.
function artifactKey(userId, bookId) {
  return userId + ':' + bookId;
}

// Enforce the at-most-one-artifact-per-user-per-book invariant. If an
// artifact already exists for the pair, return it untouched. Otherwise
// store the supplied artifact and return it. Callers that want to
// overwrite should write to state.bookArtifacts directly.
function ensureOneArtifact(userId, bookId, artifact) {
  var key = artifactKey(userId, bookId);
  var existing = state.bookArtifacts[key];
  if (existing) return existing;
  state.bookArtifacts[key] = artifact;
  markPendingSync('artifacts', userId, key);   // FX-1: guard the new artifact (key = uid:bookId) until confirmed synced
  return artifact;
}

// 2.0 hardening (batch 2b): ensureArtifactFields -- load/merge chokepoint for
// artifact records, mirroring ensureBookFields / ensureThemeFields. The
// Firestore REPLACE-merge splats remote artifacts wholesale (bypassing
// migrate()), so an artifact from an older schema could land missing title /
// body (both rendered). userId and bookId are identity (owner + the book link)
// and left untouched. Idempotent; returns true if anything changed.
function ensureArtifactFields(artifact) {
  if (!artifact || typeof artifact !== 'object') { return false; }
  var changed = false;
  if (typeof artifact.title !== 'string') {
    artifact.title = '';
    changed = true;
  }
  if (typeof artifact.body !== 'string') {
    artifact.body = '';
    changed = true;
  }
  // L3.1: "Yumi may read this" -- per artifact, default FALSE for every artifact,
  // existing ones included; yumiMayReadAt orders What Yumi Sees (newest last).
  if (typeof artifact.yumiMayRead !== 'boolean') {
    artifact.yumiMayRead = false;
    changed = true;
  }
  if (typeof artifact.yumiMayReadAt !== 'number') {
    artifact.yumiMayReadAt = 0;
    changed = true;
  }
  return changed;
}

// ensureArtifactFieldsAll -- backfill an entire bookArtifacts map on the merge
// path. Mirrors ensureThemeFieldsAll / ensureBookFieldsAll.
function ensureArtifactFieldsAll(map) {
  if (!map || typeof map !== 'object') { return false; }
  var anyChanged = false;
  var artk;
  for (artk in map) {
    if (map.hasOwnProperty(artk)) {
      if (ensureArtifactFields(map[artk])) {
        anyChanged = true;
      }
    }
  }
  return anyChanged;
}

// Canonical entry id generator. Shared by 3.2 (Journal writes) and
// 3.3 (Marginalia writes) so both registers produce ids with the
// same prefix and timestamp ordering. Format is opaque to callers;
// only the entryId map key contract matters.
function genEntryId() {
  return 'entry_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// Canonical book id generator. Shaped identically to genEntryId so
// id collisions across the two maps are impossible (different prefix)
// and the timestamp-ordered suffix preserves insertion order for
// shelf rendering when sort keys are missing.
function genBookId() {
  return 'book_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// Canonical arc id generator (3.8). Shaped identically to genEntryId
// and genBookId; the 'arc_' prefix differentiates the maps so a single
// id cannot collide across notebookEntries, books, and arcs.
function genArcId() {
  return 'arc_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// Canonical sub-theory id generator (9.1). Shaped identically to
// genEntryId / genBookId / genArcId; the 'subtheory_' prefix keeps a
// single id from colliding across notebookEntries, books, arcs, and
// subTheories.
function genSubTheoryId() {
  return 'subtheory_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// Canonical evidence id generator (9.2). Shaped identically to
// genSubTheoryId; the 'evidence_' prefix keeps an evidence element's
// id from colliding with any sub-theory, arc, book, or notebook entry.
function genEvidenceId() {
  return 'evidence_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// yumi-intelligence Stage I: reader-model thread id generator. Shaped
// identically to genEvidenceId / genSubTheoryId; the 'thread_' prefix keeps a
// reader-model thread id from colliding with any entry, book, arc, sub-theory,
// or evidence element. NEVER an array index -- threads are addressed by this
// stable id for manual edit/delete (and Stage II's NOTICE->NAME write).
function genThreadId() {
  return 'thread_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// L3.1 consent. An answer to the one yes or a first-use ask is '' (never asked),
// 'granted' or 'not-now' -- anything else reads as never asked.
function consentAnswer(v) {
  return (v === 'granted' || v === 'not-now') ? v : '';
}
// THE gate every send to Claude checks (aiProxyRequest, the sorter, the scan
// photo doors, the chat send): true only once this reader said the one yes.
// Defaults to the signed-in reader. Fail-closed: no profile -> false.
function isYumiYesGranted(uid) {
  var u = uid;
  if (!u && typeof getCurrentUser === 'function') {
    var cu = getCurrentUser();
    u = (cu && cu.uid) ? cu.uid : null;
  }
  if (!u || !state.users || !state.users[u] || !state.users[u].profile) { return false; }
  return state.users[u].profile.yumiYes === 'granted';
}
// L3.1 (F-A1): an account whose Firebase Auth creationTime is at or after this
// instant is NEW, so its yumiReadsAlong starts FALSE; an older account keeps what
// it stored (absent still reads true). Decided once, at the first settled-absent
// profile load (integrations.js). Display only -- the yes is what gates.
var L3_NEW_ACCOUNT_CUTOFF = Date.UTC(2026, 9, 25, 0, 0, 0);

// Lazy initializer for per-user records. The schema-versioned shape of
// a user record is owned here so that future writers (notebook entries,
// artifacts, arcs, etc.) can call ensureUser(uid) instead of duplicating
// the default shape. Called by the first writer to state.users[uid].
function ensureUser(uid) {
  if (!state.users[uid]) {
    state.users[uid] = {
      yumiMemory:       { summary: '', recentTurns: [], updatedAt: 0 },
      registerDefaults: { journal: true, marginalia: false, question: false },
      profile:          { displayNameOverride: '', penName: '', onboardingSeen: false, tagline: '', yumiReadsAlong: true, yumiReaderModel: false, yumiWebGrounding: false, voiceOn: false, talkMode: 'push-to-talk', values: [], statement: '', carryingQuestion: '', yumiYes: '', yumiYesAt: 0, dictationAsked: '', dictationAskedAt: 0, readAloudAsked: '', sendErrorCounts: false },
      readerModel:      { threads: [], profile: { summary: '', updatedAt: 0 }, updatedAt: 0 }
    };
  }
  if (!state.users[uid].yumiMemory) {
    state.users[uid].yumiMemory = {
      summary: '', recentTurns: [], updatedAt: 0
    };
  }
  if (!state.users[uid].registerDefaults) {
    state.users[uid].registerDefaults = {
      journal: true, marginalia: false, question: false
    };
  }
  // N-epic: question register default (visible, like marginalia). Additive
  // field guard for a user record seeded before the N-epic.
  if (state.users[uid].registerDefaults &&
      typeof state.users[uid].registerDefaults.question !== 'boolean') {
    state.users[uid].registerDefaults.question = false;
  }
  // Stage 14.3 Stage 1: profile override layer (display-name override +
  // optional pen name). Additive guard for users seeded before 14.3 so
  // an existing in-memory user gains the slot without disturbing
  // yumiMemory / registerDefaults.
  if (!state.users[uid].profile) {
    state.users[uid].profile = { displayNameOverride: '', penName: '', onboardingSeen: false, tagline: '', yumiReadsAlong: true, yumiReaderModel: false, yumiWebGrounding: false, voiceOn: false, talkMode: 'push-to-talk', values: [], statement: '', carryingQuestion: '', yumiYes: '', yumiYesAt: 0, dictationAsked: '', dictationAskedAt: 0, readAloudAsked: '', sendErrorCounts: false };
  }
  // N-epic: yumiReadsAlong master consent switch, default true (the pre-epic
  // behavior). Lives in profile{} so it mirrors via /userProfiles. Additive
  // field guard for a profile seeded before the N-epic.
  if (state.users[uid].profile &&
      typeof state.users[uid].profile.yumiReadsAlong !== 'boolean') {
    state.users[uid].profile.yumiReadsAlong = true;
  }
  // yumi-intelligence Stage I: reader-model opt-in, default FALSE (strictly
  // opt-in -- a pre-build profile is NOT enrolled). Lives in profile{} so it
  // mirrors via /userProfiles next to yumiReadsAlong. Additive field guard.
  if (state.users[uid].profile &&
      typeof state.users[uid].profile.yumiReaderModel !== 'boolean') {
    state.users[uid].profile.yumiReaderModel = false;
  }
  // yumi-intelligence Stage III: live-web grounding opt-in, default FALSE
  // (reaching outside the app is a SEPARATE consent -- a pre-build profile is
  // NOT enrolled). Lives in profile{} so it mirrors via /userProfiles next to
  // yumiReaderModel. Additive field guard.
  if (state.users[uid].profile &&
      typeof state.users[uid].profile.yumiWebGrounding !== 'boolean') {
    state.users[uid].profile.yumiWebGrounding = false;
  }
  // Alive Yumi: voice-out opt-in, default FALSE (strictly opt-in -- a pre-build
  // profile never speaks). Lives in profile{} so it mirrors via /userProfiles.
  if (state.users[uid].profile &&
      typeof state.users[uid].profile.voiceOn !== 'boolean') {
    state.users[uid].profile.voiceOn = false;
  }
  // Alive Yumi: talk-mode, default 'push-to-talk'. Constrained to the two valid
  // values; any other (or absent) backfills to push-to-talk.
  if (state.users[uid].profile &&
      state.users[uid].profile.talkMode !== 'push-to-talk' &&
      state.users[uid].profile.talkMode !== 'hands-free') {
    state.users[uid].profile.talkMode = 'push-to-talk';
  }
  // L3.1 consent: the one yes + the two first-use asks, each '' (never asked) |
  // 'granted' | 'not-now' (the consent sheet's shape, ruled F-A3); the yes and the
  // dictation ask carry when-stamps. sendErrorCounts is a switch, default FALSE.
  // Lives in profile{} so it mirrors via /userProfiles. Additive field guards: a
  // profile seeded before L3 is NOT granted -- every account says yes once (F-A2).
  if (state.users[uid].profile) {
    var _cp = state.users[uid].profile;
    _cp.yumiYes = consentAnswer(_cp.yumiYes);
    _cp.dictationAsked = consentAnswer(_cp.dictationAsked);
    _cp.readAloudAsked = consentAnswer(_cp.readAloudAsked);
    if (typeof _cp.yumiYesAt !== 'number') { _cp.yumiYesAt = 0; }
    if (typeof _cp.dictationAskedAt !== 'number') { _cp.dictationAskedAt = 0; }
    if (typeof _cp.sendErrorCounts !== 'boolean') { _cp.sendErrorCounts = false; }
  }
  // Portrait Stage 1: declared values list (the "stones"). Additive guard so a
  // profile seeded before this build gains the slot. Default [] -- DECLARED by
  // the reader, never inferred (Yumi does not write here).
  if (state.users[uid].profile &&
      !(state.users[uid].profile.values instanceof Array)) {
    state.users[uid].profile.values = [];
  }
  // R9a (AM8): the values-statement prose (2-3 sentences, his voice), default ''.
  // Additive guard so a profile seeded before R9a gains the slot. Lives in
  // profile{} so it mirrors via /userProfiles next to values; editable in the
  // merged Profile's Settings, and the uncarded thesis reads it.
  if (state.users[uid].profile &&
      typeof state.users[uid].profile.statement !== 'string') {
    state.users[uid].profile.statement = '';
  }
  // R-CAPTURE CA-1: the desk's carrying question (the reader's one central
  // question, authored inline on the Shelf desk). Additive guard so a profile
  // seeded before R-CAPTURE gains the slot. Default '' = "or-nothing". Lives in
  // profile{} so it mirrors via /userProfiles; NEVER an entry / never joins the
  // corpus. No SCHEMA_VERSION bump (the answeringLine/statement precedent).
  if (state.users[uid].profile &&
      typeof state.users[uid].profile.carryingQuestion !== 'string') {
    state.users[uid].profile.carryingQuestion = '';
  }
  // yumi-intelligence Stage I: the reader-model store (named threads + a prose
  // reading profile), mirrored via its own /userReaderModel/{uid} doc. Additive
  // guards backfill the default shape + each sub-field for a record seeded
  // before this build, without disturbing yumiMemory / profile / registerDefaults.
  if (!state.users[uid].readerModel ||
      typeof state.users[uid].readerModel !== 'object') {
    state.users[uid].readerModel = { threads: [], profile: { summary: '', updatedAt: 0 }, updatedAt: 0 };
  }
  if (!(state.users[uid].readerModel.threads instanceof Array)) {
    state.users[uid].readerModel.threads = [];
  }
  if (!state.users[uid].readerModel.profile ||
      typeof state.users[uid].readerModel.profile !== 'object') {
    state.users[uid].readerModel.profile = { summary: '', updatedAt: 0 };
  }
  if (typeof state.users[uid].readerModel.profile.summary !== 'string') {
    state.users[uid].readerModel.profile.summary = '';
  }
  if (typeof state.users[uid].readerModel.profile.updatedAt !== 'number') {
    state.users[uid].readerModel.profile.updatedAt = 0;
  }
  if (typeof state.users[uid].readerModel.updatedAt !== 'number') {
    state.users[uid].readerModel.updatedAt = 0;
  }
  if (!state.userBooks[uid]) {
    state.userBooks[uid] = { bookIds: [] };
  }
}

// Stage 14.3 Stage 1: profile reader. Returns the uid's profile object
// (ensureUser-seeded { displayNameOverride, penName }). Tolerates a
// never-seeded uid by returning a fresh empty-fields object rather than
// undefined, so callers can read .displayNameOverride / .penName
// unconditionally.
// =====================================================================
// R10 S1 (GROUNDS) -- the value-object shim. profile.values entries are
// OBJECTS { id, name, statement, statementRevisedAt, statementHistory[],
// declaredAt }. Legacy string entries wrap to objects on READ (getProfile,
// the single chokepoint) and are normalized on WRITE (setProfile, MERGE-BY-
// NAME). NON-DESTRUCTIVE: stored strings upgrade lazily; no migrate/schema
// change. `id` is a stable slug derived once from the name; marks are NOT
// re-keyed (valueMarks[].value stays a name string -- see :421).
// =====================================================================
function valueSlug(name) {
  var s = ('' + (name == null ? '' : name)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s || 'value';
}
function valueIdFor(name) { return valueSlug(name); }
// L4b-1 hotfix (H4) -- heal a value entry broken by the old coercion bug (the
// one the R10 S1 notes above and in intros.js describe: an object written where
// a name belongs, stored as the text "[object Object]"). Returns the entry to
// keep, or null to drop it. Two shapes are healed: a name that IS that text is
// dropped (no real name survives in it), and a name that is itself a value
// object is unwrapped to that object when it carries a real name. Every other
// entry is returned untouched (same object), so statements are never lost.
function healValueEntry(entry) {
  if (entry && typeof entry === 'object' && entry.name && typeof entry.name === 'object') {
    if (typeof entry.name.name === 'string' && entry.name.name) { entry = entry.name; }
    else { return null; }
  }
  var nm = (entry && typeof entry === 'object') ? entry.name : entry;
  nm = ('' + (nm == null ? '' : nm)).replace(/^\s+|\s+$/g, '');
  if (nm === '[object Object]') { return null; }
  return entry;
}
function normalizeValue(entry) {
  if (entry && typeof entry === 'object') {
    var onm = ('' + (entry.name == null ? '' : entry.name)).replace(/^\s+|\s+$/g, '');
    return {
      id:                 (typeof entry.id === 'string' && entry.id) ? entry.id : valueSlug(onm),
      name:               onm,
      statement:          (typeof entry.statement === 'string') ? entry.statement : '',
      statementRevisedAt: (typeof entry.statementRevisedAt === 'number') ? entry.statementRevisedAt : 0,
      statementHistory:   (entry.statementHistory instanceof Array) ? entry.statementHistory : [],
      declaredAt:         (typeof entry.declaredAt === 'number') ? entry.declaredAt : 0
    };
  }
  var nm = ('' + (entry == null ? '' : entry)).replace(/^\s+|\s+$/g, '');
  return { id: valueSlug(nm), name: nm, statement: '', statementRevisedAt: 0, statementHistory: [], declaredAt: 0 };
}
// Names-only projection (array of value objects OR legacy strings -> names).
// The bare-string read sites (yumi-brain, mark-register vocab, onboarding chips)
// route through this or read `.name` directly.
function valueNamesFromArr(arr) {
  var out = [], i;
  if (!(arr instanceof Array)) { return out; }
  for (i = 0; i < arr.length; i = i + 1) {
    var e = arr[i];
    out.push((e && typeof e === 'object') ? ('' + (e.name || '')) : ('' + (e == null ? '' : e)));
  }
  return out;
}
function valueNamesFor(uid) { return valueNamesFromArr(getProfile(uid).values); }

function getProfile(uid) {
  if (uid && state.users[uid] && state.users[uid].profile) {
    var pr = state.users[uid].profile;
    // R10 S1 read-shim: lazily wrap legacy string entries into value objects,
    // IN PLACE (idempotent; a well-formed object passes through untouched, so
    // object identity + authored statements are preserved). Persists on the next
    // saveState -- no destructive rewrite.
    if (pr.values instanceof Array) {
      // L4b-1 hotfix (H4): heal first (healValueEntry), then wrap. The array is
      // rebuilt IN PLACE, so its identity and every kept object's identity hold.
      var _vi, _vkeep = [];
      for (_vi = 0; _vi < pr.values.length; _vi = _vi + 1) {
        var _ve = healValueEntry(pr.values[_vi]);
        if (_ve === null) { continue; }
        if (!(_ve && typeof _ve === 'object' && typeof _ve.id === 'string')) {
          _ve = normalizeValue(_ve);
        }
        _vkeep.push(_ve);
      }
      pr.values.length = 0;
      for (_vi = 0; _vi < _vkeep.length; _vi = _vi + 1) { pr.values.push(_vkeep[_vi]); }
    }
    return pr;
  }
  return { displayNameOverride: '', penName: '', onboardingSeen: false, tagline: '', yumiReadsAlong: true, yumiReaderModel: false, yumiWebGrounding: false, voiceOn: false, talkMode: 'push-to-talk', values: [], statement: '', carryingQuestion: '', yumiYes: '', yumiYesAt: 0, dictationAsked: '', dictationAskedAt: 0, readAloudAsked: '', sendErrorCounts: false };
}

// Stage 14.3 Stage 1: profile mutator. Writes the two string fields
// (only when present in fields) and persists via saveState. ensureUser
// guarantees the slot exists before assignment. String-coerced via
// concatenation to keep the stored shape strictly { string, string }.
function setProfile(uid, fields) {
  if (!uid) return;
  ensureUser(uid);
  var p = state.users[uid].profile;
  if (fields && typeof fields.displayNameOverride !== 'undefined') {
    p.displayNameOverride = '' + fields.displayNameOverride;
  }
  if (fields && typeof fields.penName !== 'undefined') {
    p.penName = '' + fields.penName;
  }
  // #8 Stage 4b: additive one-line self-description (tagline). String-coerced
  // like the others; default-on-read handles records saved before this field.
  if (fields && typeof fields.tagline !== 'undefined') {
    p.tagline = '' + fields.tagline;
  }
  // 6.2b: first-run greeting flag. Boolean-coerced so the stored shape
  // stays strict; set true only at onboarding (Beat F) completion.
  if (fields && typeof fields.onboardingSeen !== 'undefined') {
    p.onboardingSeen = fields.onboardingSeen === true;
  }
  // N-epic: master consent switch. Boolean-coerced; default-true is handled
  // on read (getProfile / ensureUser), so only an explicit value writes here.
  if (fields && typeof fields.yumiReadsAlong !== 'undefined') {
    p.yumiReadsAlong = fields.yumiReadsAlong === true;
  }
  // yumi-intelligence Stage I: reader-model opt-in. Boolean-coerced; default-
  // false is handled on read (getProfile / ensureUser), so only an explicit
  // value writes here.
  if (fields && typeof fields.yumiReaderModel !== 'undefined') {
    p.yumiReaderModel = fields.yumiReaderModel === true;
  }
  // yumi-intelligence Stage III: live-web grounding opt-in. Boolean-coerced;
  // default-false is handled on read (getProfile / ensureUser), so only an
  // explicit value writes here.
  if (fields && typeof fields.yumiWebGrounding !== 'undefined') {
    p.yumiWebGrounding = fields.yumiWebGrounding === true;
  }
  // Alive Yumi: voice-out opt-in. Boolean-coerced; default-false on read.
  if (fields && typeof fields.voiceOn !== 'undefined') {
    p.voiceOn = fields.voiceOn === true;
  }
  // Alive Yumi: talk-mode. Validated to the two values; anything else -> the
  // push-to-talk default.
  if (fields && typeof fields.talkMode !== 'undefined') {
    p.talkMode = (fields.talkMode === 'hands-free') ? 'hands-free' : 'push-to-talk';
  }
  // L3.1 consent: the one yes + the two asks ('' | 'granted' | 'not-now'), their
  // when-stamps, and the error-counts switch. Coerced so the stored shape stays strict.
  if (fields && typeof fields.yumiYes !== 'undefined') { p.yumiYes = consentAnswer(fields.yumiYes); }
  if (fields && typeof fields.yumiYesAt === 'number') { p.yumiYesAt = fields.yumiYesAt; }
  if (fields && typeof fields.dictationAsked !== 'undefined') { p.dictationAsked = consentAnswer(fields.dictationAsked); }
  if (fields && typeof fields.dictationAskedAt === 'number') { p.dictationAskedAt = fields.dictationAskedAt; }
  if (fields && typeof fields.readAloudAsked !== 'undefined') { p.readAloudAsked = consentAnswer(fields.readAloudAsked); }
  if (fields && typeof fields.sendErrorCounts !== 'undefined') { p.sendErrorCounts = fields.sendErrorCounts === true; }
  // Portrait Stage 1: declared values (the "stones"). Sanitized to an array of
  // trimmed, non-empty strings; DECLARED by the reader, never inferred. Only an
  // explicit array writes (absent -> the default-on-read [] stands).
  if (fields && fields.values instanceof Array) {
    // R10 S1 write-normalizer -- MERGE BY NAME. An incoming entry (bare string
    // from the onboarding/editor declared-list, or an object from the Firestore
    // sign-in merge, integrations.js:565) whose name matches an existing declared
    // value resolves TO that existing object -- statement/statementHistory/
    // declaredAt preserved, NEVER flattened. A genuinely new name mints a fresh
    // object. This kills the old "('' + entry).trim()" flatten (which corrupted
    // an object to "[object Object]" and, on the sign-in merge, wiped statements).
    var _existing = {}, _ei;
    var _cur = (p.values instanceof Array) ? p.values : [];
    for (_ei = 0; _ei < _cur.length; _ei = _ei + 1) {
      var _ch = healValueEntry(_cur[_ei]);   // L4b-1 hotfix (H4)
      if (_ch === null) { continue; }
      var _co = normalizeValue(_ch);
      if (_co.name) { _existing[_co.name] = _co; }
    }
    var vv = [], vi, _seen = {};
    for (vi = 0; vi < fields.values.length; vi = vi + 1) {
      var _ih = healValueEntry(fields.values[vi]);   // L4b-1 hotfix (H4): a broken entry never comes back in
      if (_ih === null) { continue; }
      var _inc = normalizeValue(_ih);
      if (!_inc.name || _seen[_inc.name]) { continue; }
      _seen[_inc.name] = 1;
      if (_existing[_inc.name]) {
        var _keep = _existing[_inc.name];
        // resolve to existing; adopt an incoming authored statement ONLY when the
        // existing carries none (so a remote sign-in doc's prose is never lost,
        // and existing authored prose is never overwritten).
        if (!_keep.statement && _inc.statement) {
          _keep.statement = _inc.statement;
          _keep.statementHistory = _inc.statementHistory;
          _keep.statementRevisedAt = _inc.statementRevisedAt;
          if (!_keep.declaredAt) { _keep.declaredAt = _inc.declaredAt; }
        }
        vv.push(_keep);
      } else {
        if (!_inc.declaredAt) { _inc.declaredAt = Date.now(); }
        vv.push(_inc);
      }
    }
    p.values = vv;
  }
  // R9a (AM8): the values-statement prose. String-coerced + trimmed + capped at
  // 600 chars (generous for 2-3 sentences). Only an explicit value writes; absent
  // -> the default-on-read '' stands. DECLARED by the reader (Settings), never
  // inferred.
  if (fields && typeof fields.statement !== 'undefined') {
    var stTrim = ('' + fields.statement).trim();
    if (stTrim.length > 600) { stTrim = stTrim.slice(0, 600); }
    p.statement = stTrim;
  }
  saveState();
}

// R10 S1: per-value living-statement writer. Resolves the value by id (or name),
// writes the new statement, and -- only when REVISING an existing statement --
// archives the prior version { text, date } onto statementHistory. First-ever
// write sets no history (nothing was revised), so the page shows no "revised"
// line. Returns the updated value object (or null when unresolved).
function setValueStatement(uid, valueId, text) {
  if (!uid) { return null; }
  ensureUser(uid);
  var p = state.users[uid].profile;
  var vals = (p.values instanceof Array) ? p.values : [];
  var i, v = null;
  for (i = 0; i < vals.length; i = i + 1) {
    vals[i] = normalizeValue(vals[i]);
    if (vals[i].id === valueId || vals[i].name === valueId) { v = vals[i]; }
  }
  if (!v) { return null; }
  var next = ('' + (text == null ? '' : text)).replace(/^\s+|\s+$/g, '');
  if (next.length > 2000) { next = next.slice(0, 2000); }
  if (next === v.statement) { return v; }
  if (v.statement) {
    if (!(v.statementHistory instanceof Array)) { v.statementHistory = []; }
    v.statementHistory.push({ text: v.statement, date: v.statementRevisedAt || v.declaredAt || Date.now() });
  }
  v.statement = next;
  v.statementRevisedAt = Date.now();
  saveState();
  return v;
}

// =====================================================================
// yumi-intelligence Stage I: reader-model accessors + MANUAL CRUD.
// The reader-model is { threads:[...], profile:{summary,updatedAt}, updatedAt }
// nested per-user under state.users[uid].readerModel (mirrors yumiMemory).
// Stage I writers are the panel's manual CRUD ONLY -- NOTICE->NAME auto-write
// and the profile auto-refresh are Stage II. Every mutator persists locally via
// saveState; the /userReaderModel Firestore mirror is driven by the UI caller
// (views.js), exactly as the master switch calls saveProfileToFirestore after
// setProfile. A thread row matches the locked schema: id (genThreadId, never an
// index), label, oneLine, status ('noticed'|'named'|'dismissed'), memberNoteIds,
// arcId (single derived arc, null until named), subTheoryId (null until named),
// createdAt, updatedAt.
// =====================================================================

// Reader-model reader. Returns the uid's readerModel object (ensureUser-seeded).
// Tolerates a never-seeded uid by returning a fresh default shape rather than
// undefined, so callers can read .threads / .profile unconditionally.
function getReaderModel(uid) {
  if (uid && state.users[uid] && state.users[uid].readerModel) {
    return state.users[uid].readerModel;
  }
  return { threads: [], profile: { summary: '', updatedAt: 0 }, updatedAt: 0 };
}

// Manual thread add (panel "Add a theme"). status 'named' (a manual add is
// reader-affirmed by construction); memberNoteIds [] (no NOTICE cluster behind
// a manual add); arcId / subTheoryId null (Stage II links those). Returns the
// new thread, or null on an empty label. Persists via saveState.
function addReaderThread(uid, label) {
  if (!uid) { return null; }
  var clean = (typeof label === 'string') ? label.replace(/^\s+|\s+$/g, '') : '';
  if (clean === '') { return null; }
  ensureUser(uid);
  var now = Date.now();
  var thread = {
    id:            genThreadId(),
    label:         clean,
    oneLine:       '',
    status:        'named',
    memberNoteIds: [],
    arcId:         null,
    subTheoryId:   null,
    createdAt:     now,
    updatedAt:     now
  };
  state.users[uid].readerModel.threads.push(thread);
  state.users[uid].readerModel.updatedAt = now;
  saveState();
  return thread;
}

// Manual thread label edit. Writes the trimmed label when non-empty; an empty
// edit is rejected (the caller reverts to the original). Returns true on commit.
function editReaderThread(uid, threadId, label) {
  if (!uid || !threadId) { return false; }
  var clean = (typeof label === 'string') ? label.replace(/^\s+|\s+$/g, '') : '';
  if (clean === '') { return false; }
  ensureUser(uid);
  var threads = state.users[uid].readerModel.threads;
  var i;
  for (i = 0; i < threads.length; i = i + 1) {
    if (threads[i] && threads[i].id === threadId) {
      threads[i].label = clean;
      threads[i].updatedAt = Date.now();
      state.users[uid].readerModel.updatedAt = threads[i].updatedAt;
      saveState();
      return true;
    }
  }
  return false;
}

// Manual thread delete. Removes the thread with the given id. Returns true if a
// thread was removed. Persists via saveState. Available even when consent is OFF
// (the reader always controls their own data).
function deleteReaderThread(uid, threadId) {
  if (!uid || !threadId) { return false; }
  ensureUser(uid);
  var threads = state.users[uid].readerModel.threads;
  var kept = [];
  var removed = false;
  var i;
  for (i = 0; i < threads.length; i = i + 1) {
    if (threads[i] && threads[i].id === threadId) { removed = true; }
    else { kept.push(threads[i]); }
  }
  if (removed) {
    state.users[uid].readerModel.threads = kept;
    state.users[uid].readerModel.updatedAt = Date.now();
    saveState();
  }
  return removed;
}

// Dismissal tombstone (Slice 8 / REQ#1c, F-D REMEMBERED): "Set aside" flips a
// thread to status 'dismissed' IN PLACE -- FORWARD-ONLY (no un-dismiss, F-B). The
// record survives + syncs (replaceReaderModel coerces it on load; threads sync
// wholesale) so the match is remembered per-match, and the read-filter hides it.
// By-id (NOT overlap-keyed: a manual thread's memberNoteIds is empty). Idempotent;
// available regardless of consent (reader controls own data). Persists via saveState.
function dismissReaderThread(uid, threadId) {
  if (!uid || !threadId) { return false; }
  ensureUser(uid);
  var threads = state.users[uid].readerModel.threads;
  var i;
  for (i = 0; i < threads.length; i = i + 1) {
    if (threads[i] && threads[i].id === threadId && threads[i].status !== 'dismissed') {
      threads[i].status = 'dismissed';
      threads[i].updatedAt = Date.now();
      state.users[uid].readerModel.updatedAt = threads[i].updatedAt;
      saveState();
      return true;
    }
  }
  return false;
}

// Reading-profile prose setter (the "arc you're building" block). String-
// coerced + trimmed; persists via saveState. An empty string clears it. This
// is the ONLY writer of profile.summary in Stage I (the auto-refresh is II).
function setReaderProfile(uid, summary) {
  if (!uid) { return; }
  ensureUser(uid);
  var clean = (typeof summary === 'string') ? summary.replace(/^\s+|\s+$/g, '') : '';
  var now = Date.now();
  state.users[uid].readerModel.profile.summary = clean;
  state.users[uid].readerModel.profile.updatedAt = now;
  // yumi-intelligence Stage II: a hand-edit flips provenance to 'edited' so the
  // auto-refresh STOPS touching the prose -- a refresh must never silently
  // clobber a hand-edit. Reset to 'auto' only on clearReaderModel (forget).
  state.users[uid].readerModel.profile.source = 'edited';
  state.users[uid].readerModel.updatedAt = now;
  saveState();
}

// "Forget everything": wipe the reader-model DATA (threads + profile prose)
// locally. Leaves the consent flag to the caller -- the covenant is a data
// clear, not a forced opt-out. The /userReaderModel Firestore wipe is driven by
// the UI caller (it re-saves the now-empty model). Persists via saveState.
function clearReaderModel(uid) {
  if (!uid) { return; }
  ensureUser(uid);
  var now = Date.now();
  state.users[uid].readerModel.threads = [];
  // Stage II: forget resets provenance to 'auto' so the auto-refresh may
  // repopulate the cleared prose (a wipe clears the hand-edit lock too).
  state.users[uid].readerModel.profile = { summary: '', updatedAt: now, source: 'auto' };
  state.users[uid].readerModel.updatedAt = now;
  saveState();
}

// REPLACE-on-found setter for the Firestore loader (integrations.js). Sanitizes
// a remote readerModel doc into the locked shape -- defensive against a doc
// written by a newer/older client -- then assigns + persists. KEEP-on-absent is
// the caller's job (it simply does not call this on 'absent'/'error').
function replaceReaderModel(uid, remote) {
  if (!uid) { return; }
  ensureUser(uid);
  var src = (remote && typeof remote === 'object') ? remote : {};
  var rawThreads = (src.threads instanceof Array) ? src.threads : [];
  var threads = [];
  var i;
  for (i = 0; i < rawThreads.length; i = i + 1) {
    var t = rawThreads[i];
    if (!t || typeof t !== 'object') { continue; }
    threads.push({
      id:            (typeof t.id === 'string' && t.id) ? t.id : genThreadId(),
      label:         (typeof t.label === 'string') ? t.label : '',
      oneLine:       (typeof t.oneLine === 'string') ? t.oneLine : '',
      status:        (t.status === 'noticed' || t.status === 'named' || t.status === 'dismissed') ? t.status : 'named',
      memberNoteIds: (t.memberNoteIds instanceof Array) ? t.memberNoteIds : [],
      arcId:         (typeof t.arcId === 'string') ? t.arcId : null,
      subTheoryId:   (typeof t.subTheoryId === 'string') ? t.subTheoryId : null,
      createdAt:     (typeof t.createdAt === 'number') ? t.createdAt : 0,
      updatedAt:     (typeof t.updatedAt === 'number') ? t.updatedAt : 0
    });
  }
  var prof = (src.profile && typeof src.profile === 'object') ? src.profile : {};
  state.users[uid].readerModel = {
    threads: threads,
    profile: {
      summary:   (typeof prof.summary === 'string') ? prof.summary : '',
      updatedAt: (typeof prof.updatedAt === 'number') ? prof.updatedAt : 0,
      // Stage II: provenance survives the round-trip so a hand-edit lock made on
      // one device is honored on another (default 'auto' on absence).
      source:    (prof.source === 'edited') ? 'edited' : 'auto'
    },
    updatedAt: (typeof src.updatedAt === 'number') ? src.updatedAt : 0,
    // L4.2 (lens-contract §3): the reader's words to a lens they let go. A
    // SEPARATE array -- the thread schema and its status machine are untouched.
    lensWords: sanitizeLensWords(src.lensWords)
  };
  saveState();
}

// L4.2: lensWords = [{ id, lensName, lines:[{t, at}], at }] -- shape-checked, capped.
function sanitizeLensWords(arr) {
  var out = [], i, j, w, lines;
  if (!(arr instanceof Array)) { return out; }
  for (i = 0; i < arr.length; i++) {
    w = arr[i];
    if (!w || typeof w !== 'object' || typeof w.id !== 'string') { continue; }
    lines = [];
    if (w.lines instanceof Array) {
      for (j = 0; j < w.lines.length && lines.length < LENS_SAID_MAX; j++) {
        if (w.lines[j] && typeof w.lines[j].t === 'string') {
          lines.push({ t: w.lines[j].t.substring(0, LENS_SAID_LEN), at: (typeof w.lines[j].at === 'number') ? w.lines[j].at : 0 });
        }
      }
    }
    out.push({ id: w.id, lensName: (typeof w.lensName === 'string') ? w.lensName : '', lines: lines, at: (typeof w.at === 'number') ? w.at : 0 });
  }
  return out;
}

// yumi-intelligence Stage II HARDENING: the SINGLE content-aware provenance
// resolver. An explicit source field wins; else a NON-EMPTY summary resolves to
// 'edited' (a profile hand-authored in Stage I predates the source field --
// protect it; never let the auto-refresh silently clobber it); else (empty
// summary) 'auto' (nothing to clobber). The refresh write-guard routes through
// this -- do NOT scatter the content-aware comparison across call sites.
function readerProfileSource(profile) {
  var s = (profile && profile.summary) ? profile.summary : '';
  s = s.replace(/^\s+|\s+$/g, '');
  return (profile && profile.source) ? profile.source : (s ? 'edited' : 'auto');
}

// yumi-intelligence Stage II: the auto-refresh's profile writer. WRITE-GUARDED:
// writes the summary + stamps 'auto' ONLY when the effective provenance (via
// readerProfileSource) is 'auto'. A hand-authored profile -- explicit 'edited',
// OR a non-empty Stage I summary with no source field -- is left UNTOUCHED, so a
// refresh never silently clobbers a hand-typed read. Persists via saveState.
function setReaderProfileAuto(uid, summary) {
  if (!uid) { return; }
  ensureUser(uid);
  if (readerProfileSource(state.users[uid].readerModel.profile) !== 'auto') { return; }
  var clean = (typeof summary === 'string') ? summary.replace(/^\s+|\s+$/g, '') : '';
  var now = Date.now();
  state.users[uid].readerModel.profile.summary = clean;
  state.users[uid].readerModel.profile.updatedAt = now;
  state.users[uid].readerModel.profile.source = 'auto';
  state.users[uid].readerModel.updatedAt = now;
  saveState();
}

// yumi-intelligence Stage II: minimum shared member ids for two clusters to be
// "the same thread" (matches NOTICE_OVERLAP_MIN). Used by the auto-write below.
var READER_THREAD_OVERLAP_MIN = 2;

// yumi-intelligence Stage II: the NOTICE->NAME auto-write. On a CONFIRMED name,
// write the thread into the reader-model: status 'named', the member note ids
// from the NOTICE cluster, the derived arcId, and the produced subTheoryId.
// IDEMPOTENT -- if a thread already shares >= READER_THREAD_OVERLAP_MIN member
// ids (a re-confirmation of the same cluster), UPDATE it in place rather than
// duplicate. The CALLER gates on consent (yumiReaderModel && yumiReadsAlong);
// the Firestore mirror is the UI caller's job. Returns the written thread, or
// null on bad input. Persists via saveState.
function addReaderThreadFromName(uid, fields) {
  if (!uid || !fields) { return null; }
  var label = (typeof fields.label === 'string') ? fields.label.replace(/^\s+|\s+$/g, '') : '';
  if (label === '') { return null; }
  var members = (fields.memberNoteIds instanceof Array) ? fields.memberNoteIds : [];
  var oneLine = (typeof fields.oneLine === 'string') ? fields.oneLine.replace(/^\s+|\s+$/g, '') : '';
  var arcId = (typeof fields.arcId === 'string') ? fields.arcId : null;
  var subTheoryId = (typeof fields.subTheoryId === 'string') ? fields.subTheoryId : null;
  ensureUser(uid);
  var now = Date.now();
  var threads = state.users[uid].readerModel.threads;
  var i, a, b;
  for (i = 0; i < threads.length; i = i + 1) {
    var ex = threads[i];
    if (!ex || !(ex.memberNoteIds instanceof Array)) { continue; }
    var shared = 0;
    for (a = 0; a < members.length; a = a + 1) {
      for (b = 0; b < ex.memberNoteIds.length; b = b + 1) {
        if (members[a] === ex.memberNoteIds[b]) { shared = shared + 1; break; }
      }
    }
    if (shared >= READER_THREAD_OVERLAP_MIN) {
      // idempotent update-in-place: same cluster re-confirmed, never duplicate.
      ex.label = label;
      ex.oneLine = oneLine;
      ex.status = 'named';
      ex.memberNoteIds = members.slice(0);
      ex.arcId = arcId;
      ex.subTheoryId = subTheoryId;
      ex.updatedAt = now;
      state.users[uid].readerModel.updatedAt = now;
      saveState();
      return ex;
    }
  }
  var thread = {
    id:            genThreadId(),
    label:         label,
    oneLine:       oneLine,
    status:        'named',
    memberNoteIds: members.slice(0),
    arcId:         arcId,
    subTheoryId:   subTheoryId,
    createdAt:     now,
    updatedAt:     now
  };
  threads.push(thread);
  state.users[uid].readerModel.updatedAt = now;
  saveState();
  return thread;
}

// yumi-intelligence Stage II: the profile-refresh budget -- its OWN small daily
// counter + a cooldown, SEPARATE from the gate budget (praxis_yumi_gate_budget)
// so a refresh can never starve the gate. ls-backed + date-stamped (resets
// daily). PROFILE_REFRESH_* are EDITABLE tunables.
var PROFILE_REFRESH_DAILY_CAP   = 4;
var PROFILE_REFRESH_COOLDOWN_MS = 1800000;  // >= 30 min between refreshes
function _yumiProfileBudgetSpend() {
  var rec = ls('praxis_yumi_profile_budget', { day: '', count: 0 });
  var now = new Date();
  var day = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  if (!rec || rec.day !== day) { rec = { day: day, count: 0 }; }
  if (rec.count >= PROFILE_REFRESH_DAILY_CAP) { sv('praxis_yumi_profile_budget', rec); return false; }
  rec.count = rec.count + 1;
  sv('praxis_yumi_profile_budget', rec);
  return true;
}
function _yumiProfileCooldownOk() {
  var last = ls('praxis_yumi_profile_cooldown', 0);
  return (Date.now() - (typeof last === 'number' ? last : 0)) >= PROFILE_REFRESH_COOLDOWN_MS;
}
function _markProfileRefresh() { sv('praxis_yumi_profile_cooldown', Date.now()); }

// P1 Item 3 (2026-09-03): exportWorkspace() -- the Stage 14.3 serializer -- was DELETED.
// It had had no caller since e5671d1 and omitted userThemes, bookArtifacts, the reader
// model and the notebook photos. The export now lives in integrations.js
// (buildExportBundle + prepareExport / deliverExport) and is built from the SAME
// eight Firestore payload builders the sync writes, so it equals the cloud record.

// L3.2 (i) NEW ACCOUNTS START EMPTY (twelfth r14). The shared '__praxis_seed__' worked
// example is minted LOCALLY by migrate() into any empty bucket (anon and every new uid)
// and carries into a first sign-in; nothing fetches it. So it is removed here, on a
// signed-in account the allowlist says is NOT the owner (integrations.js calls this only
// on an affirmative list answer, never from the cached stamp, never on an error).
// Removes every sentinel-owned arc / sub-theory / artifact / note and every seed book
// no shelf owns; keeps state.seeds.pedagogyOfDesire with attempted + contentSeeded so
// migrate() never re-mints it into this bucket. Local only: seed records never sync.
// Idempotent; returns how many records it removed.
function purgeSharedSeed() {
  var removed = 0, k, i;
  var sd = (state.seeds && state.seeds.pedagogyOfDesire) ? state.seeds.pedagogyOfDesire : null;
  var owned = {}, uk;
  if (state.userBooks) {
    for (uk in state.userBooks) {
      if (state.userBooks.hasOwnProperty(uk) && state.userBooks[uk] && state.userBooks[uk].bookIds instanceof Array) {
        for (i = 0; i < state.userBooks[uk].bookIds.length; i = i + 1) { owned[state.userBooks[uk].bookIds[i]] = true; }
      }
    }
  }
  var seedBookIds = (sd && sd.bookIds instanceof Array) ? sd.bookIds : [];
  for (i = 0; i < seedBookIds.length; i = i + 1) {
    if (state.books && state.books[seedBookIds[i]] && !owned[seedBookIds[i]]) { delete state.books[seedBookIds[i]]; removed = removed + 1; }
  }
  var maps = ['arcs', 'subTheories', 'bookArtifacts', 'notebookEntries'], m, src;
  for (m = 0; m < maps.length; m = m + 1) {
    src = state[maps[m]];
    if (!src || typeof src !== 'object') { continue; }
    for (k in src) {
      if (src.hasOwnProperty(k) && src[k] && src[k].userId === '__praxis_seed__') { delete src[k]; removed = removed + 1; }
    }
  }
  if (!state.seeds) { state.seeds = {}; }
  if (!state.seeds.pedagogyOfDesire) { state.seeds.pedagogyOfDesire = {}; }
  state.seeds.pedagogyOfDesire.attempted = true;
  state.seeds.pedagogyOfDesire.contentSeeded = true;
  state.seeds.pedagogyOfDesire.purged = true;
  if (removed > 0) { saveState(); }
  return removed;
}

function clearUserState() {
  state.currentBookId = null;
  state.currentArcId = null;
  state.currentSubTheoryId = null;
  state.users = {};
  state.userBooks = {};
  state.notebooks = {};
  // W12 S10: PRESERVE the shared '__praxis_seed__' worked example (the Pedagogy
  // of Desire arc + its books / sub-theories / notes / artifact) across the wipe.
  // These records are public and global -- never per-user -- so a sign-out or a
  // signed-out onAuthStateChanged resolution (integrations.js:507, ~1s after
  // load) must NOT drop them, or the signed-out worked example vanishes just
  // after it paints. Every REAL-user record is still wiped: only sentinel-owned
  // records survive. Mirrors the '__praxis_seed__' open-check used in
  // renderArcDetail / renderSubTheoryPage / marginaliaForBook. Seed books carry
  // no userId, so they are retained by id from the existing seeds bookkeeping.
  var seedBookIds = (state.seeds && state.seeds.pedagogyOfDesire && state.seeds.pedagogyOfDesire.bookIds)
    ? state.seeds.pedagogyOfDesire.bookIds : [];
  var keepBooks = {}, kbi;
  for (kbi = 0; kbi < seedBookIds.length; kbi = kbi + 1) {
    if (state.books && state.books[seedBookIds[kbi]]) { keepBooks[seedBookIds[kbi]] = state.books[seedBookIds[kbi]]; }
  }
  state.books = keepBooks;
  var seedMaps = ['arcs', 'subTheories', 'bookArtifacts', 'notebookEntries'];
  var smi, kept, rk, srcMap;
  for (smi = 0; smi < seedMaps.length; smi = smi + 1) {
    kept = {};
    srcMap = state[seedMaps[smi]];
    if (srcMap && typeof srcMap === 'object') {
      for (rk in srcMap) {
        if (srcMap.hasOwnProperty(rk) && srcMap[rk] && srcMap[rk].userId === '__praxis_seed__') {
          kept[rk] = srcMap[rk];
        }
      }
    }
    state[seedMaps[smi]] = kept;
  }
  state.SCHEMA_VERSION = '1.9.3';
  // F-DL4: also reset the cloud-sync latches (arcs/notebook/subTheories/themes/
  // artifacts/books/profile/readerModel *Loaded + profile/readerModel *WritePending)
  // so a same-tab account switch does not carry account A's "loaded / write-pending"
  // state into B -- B's first outgoing .set() would otherwise clobber B's un-loaded
  // remote data. The latches are module-global vars in integrations.js (loaded AFTER
  // state.js), so this is a runtime-only typeof-guarded call, never referenced at
  // parse/define time. Mirrors the getCurrentUser cross-file pattern (typeof-guarded runtime call).
  if (typeof resetSyncLatches === 'function') { resetSyncLatches(); }
}

// P1 Item 2 (2026-09-03): wipeActiveUserLocal (Stage 14.3 Stage 3) was DELETED with its
// only caller, the old deleteAccount. It cleared ONE key (praxis_state_<uid>) and left
// every other per-uid key -- pending sets, merge tombstones, the gather draft's prose --
// on the device. Its successor is wipeAccountLocal (integrations.js): a sweep of every
// localStorage key carrying the uid, the global caches, this uid's noticed map, and the
// notebook photos its entries reference (per record, never deleteDatabase), then
// clearUserState.

// 3.8 arc data layer. createArc / addBookToArc / addEntryToArc are
// pure in-memory mutators: they write into state.arcs (and, for
// addEntryToArc, into the entry-side back-reference state.notebook-
// Entries[eid].arcIds). They do NOT call saveState() -- callers
// (Stage 2 views.js) own persistence and re-render, matching the
// established state.js pattern (ensureUser / ensureOneArtifact / the
// migrate steps are all caller-persisted). The userId arg matches the
// in-file mutator precedent (ensureUser/ensureOneArtifact take uid);
// state.js stays a pure data layer and does not reach into
// integrations.js for getCurrentUser().
//
// Membership shape from 3.8 onward: arc.bookIds and arc.entryIds are
// arrays of { id: string, addedAt: number }. addedAt is when the
// member was attached to THIS arc, not the member's own creation
// time. Idempotency is gated on a linear .id scan -- arc memberships
// are short by design, so an O(n) duplicate check is the right cost
// for the simplest code. entry.arcIds (entry-side back-reference)
// stays `array of plain string`.
//
// 3.9 adds deleteArc(arcId): removes the arc AND cleans the entry-
// side back-references (every member entry's arcIds array gets the
// arcId spliced out). Books carry no back-reference (no book.arcIds
// exists by design), so the book side needs no cleanup. Tolerates a
// missing entry mid-iteration -- the arc deletion is still authoritative
// even when the back-reference cleanup is partial. No saveState() --
// caller owns persistence, matching the rest of this data layer.

// originEntryId is the OPTIONAL lineage pointer (the notebook entry this arc was
// born from). Old 3-arg callers pass undefined -> null. The blank-title guard is
// UNCHANGED here: unnamed-ember CREATION is the door's job (Slice 4); this path
// still requires a name. Renaming to blank later is updateArc's business.
function createArc(title, description, userId, originEntryId) {
  var trimmedTitle = (typeof title === 'string') ? title.trim() : '';
  if (trimmedTitle === '') return null;
  var trimmedDesc = (typeof description === 'string') ? description.trim() : '';
  var now = Date.now();
  var id = genArcId();
  var arc = {
    id:           id,
    userId:       userId,
    title:        trimmedTitle,
    description:  trimmedDesc,
    bookIds:      [],
    entryIds:     [],
    valueMarks:   [],
    status:       'ember',
    originEntryId: (typeof originEntryId === 'string') ? originEntryId : null,
    createdAt:    now,
    updatedAt:    now
  };
  state.arcs[id] = arc;
  markPendingSync('arcs', userId, id);   // FX-1: protect from the sign-in REPLACE-merge until confirmed synced
  markArcsDirty();
  return arc;
}

// R-ARC S3: the rename path F-A ships (also a REQ#6 reverse-gear act). Mirrors
// updateSubTheory exactly. UNLIKE createArc it ALLOWS a blank title -- an ember
// may be unnamed, so clearing the name is a legal rename, not a rejected one.
function updateArc(id, fields) {
  var arc = state.arcs[id];
  if (!arc) return null;
  var src = fields || {};
  if (typeof src.title === 'string') arc.title = src.title;
  if (typeof src.description === 'string') arc.description = src.description;
  arc.updatedAt = Date.now();
  markArcsDirty();
  saveState();
  return arc;
}

// R-ARC S3: graduation -- the reader's act, a status flip (earned-then-declared).
// No migration, no data move; the ember becomes a full arc. Reversible via
// ungraduateArc below (S3R -- Preston's felt pass promoted un-graduate to a
// requirement: no dead ends).
function graduateArc(id) {
  var arc = state.arcs[id];
  if (!arc) return null;
  arc.status = 'graduated';
  arc.updatedAt = Date.now();
  markArcsDirty();
  saveState();
  return arc;
}

// R-ARC S3R: un-graduate -- graduation's reverse gear. Promoted from a Slice-5
// candidate to a REQUIREMENT (Preston, felt pass 2026-07-16: graduated an arc,
// wanted it back, couldn't -- a dead end REQ#6 forbids). Mirror of graduateArc.
function ungraduateArc(id) {
  var arc = state.arcs[id];
  if (!arc) return null;
  arc.status = 'ember';
  arc.updatedAt = Date.now();
  markArcsDirty();
  saveState();
  return arc;
}

function addBookToArc(arcId, bookId) {
  var arc = state.arcs[arcId];
  if (!arc) return false;
  var i;
  for (i = 0; i < arc.bookIds.length; i++) {
    if (arc.bookIds[i] && arc.bookIds[i].id === bookId) {
      return false;
    }
  }
  var now = Date.now();
  arc.bookIds.push({ id: bookId, addedAt: now });
  arc.updatedAt = now;
  markArcsDirty();
  return true;
}

// Maintains the membership on the arc side (arc.entryIds carries
// {id, addedAt}) AND the back-reference on the entry side
// (entry.arcIds carries plain arcId strings). Idempotent on both
// sides: a duplicate arc-side membership returns false without
// touching the entry; an entry that already names the arcId in its
// arcIds is not pushed again. If the entry is missing from
// state.notebookEntries the arc side is still updated and the miss
// is logged -- the arc remains internally consistent even if the
// entry was deleted out from under the caller.
function addEntryToArc(arcId, entryId) {
  var arc = state.arcs[arcId];
  if (!arc) return false;
  var i;
  for (i = 0; i < arc.entryIds.length; i++) {
    if (arc.entryIds[i] && arc.entryIds[i].id === entryId) {
      return false;
    }
  }
  var now = Date.now();
  arc.entryIds.push({ id: entryId, addedAt: now });
  arc.updatedAt = now;
  markArcsDirty();
  markNotebookDirty();
  var entry = state.notebookEntries[entryId];
  if (!entry) {
    console.warn('addEntryToArc: entry not found ' + entryId
      + ' (arc side updated, entry back-ref skipped)');
    return true;
  }
  if (!entry.arcIds) entry.arcIds = [];
  var j;
  var present = false;
  for (j = 0; j < entry.arcIds.length; j++) {
    if (entry.arcIds[j] === arcId) {
      present = true;
      break;
    }
  }
  if (!present) {
    entry.arcIds.push(arcId);
  }
  return true;
}

function deleteArc(arcId) {
  var arc = state.arcs[arcId];
  if (!arc) return false;
  // Back-reference cleanup: for every entry member, splice this arcId
  // out of the entry's arcIds back-reference array. Tolerate a missing
  // entry, a missing/empty arcIds field, and duplicate arcId strings
  // (defensive -- addEntryToArc dedupes on write, but state can be
  // console-edited). Reverse iteration so splicing does not skip
  // indices. Books carry no back-reference; no book-side cleanup.
  var i;
  for (i = 0; i < arc.entryIds.length; i++) {
    var m = arc.entryIds[i];
    if (!m || !m.id) continue;
    var entry = state.notebookEntries[m.id];
    if (!entry) continue;
    if (!entry.arcIds || entry.arcIds.length === 0) continue;
    var j;
    for (j = entry.arcIds.length - 1; j >= 0; j--) {
      if (entry.arcIds[j] === arcId) {
        entry.arcIds.splice(j, 1);
      }
    }
  }
  // P1 Item 4b (reference symmetry): the arc's sub-theories are the reader's
  // authored prose and are NEVER cascade-deleted. They are RE-HOMED -- arcId
  // becomes null explicitly (not a dangling pointer at a dead arc) -- and keep
  // rendering where orphaned sub-theories already render: the Arcs field's
  // orphan seat (_afBuildOrphanSeat) and their own #subtheory/<id> page, both of
  // which resolve the parent by `sub.arcId && state.arcs[sub.arcId]`.
  var subsRehomed = false, rhk, rhs;
  if (state.subTheories) {
    for (rhk in state.subTheories) {
      if (!Object.prototype.hasOwnProperty.call(state.subTheories, rhk)) continue;
      rhs = state.subTheories[rhk];
      if (rhs && rhs.arcId === arcId) { rhs.arcId = null; rhs.updatedAt = Date.now(); subsRehomed = true; }
    }
  }
  if (subsRehomed && typeof markSubTheoriesDirty === 'function') { markSubTheoriesDirty(); }
  noteRecordDeleted('arcs', arc.userId, arcId);   // FX-1c + Finding C
  delete state.arcs[arcId];
  markArcsDirty();
  return true;
}

// Stage 5.7 sub-step 1: hard-delete a notebook entry.
// Walks entry.arcIds back-reference to clean up only the arcs this
// entry belongs to (O(entry-arc-count), not O(all-arcs)). For each
// such arc, splice this entryId out of arc.entryIds. Reverse iter
// so splicing doesn't skip indices. Then delete the entry itself.
// Returns true on success, false if entry missing. Caller persists
// (matches deleteArc convention).
function deleteEntry(entryId) {
  var entry = state.notebookEntries[entryId];
  if (!entry) return false;
  var i;
  var j;
  var arcIds = entry.arcIds || [];
  for (i = 0; i < arcIds.length; i++) {
    var arcId = arcIds[i];
    if (!arcId) continue;
    var arc = state.arcs[arcId];
    if (!arc || !arc.entryIds || !arc.entryIds.length) continue;
    for (j = arc.entryIds.length - 1; j >= 0; j--) {
      if (arc.entryIds[j] && arc.entryIds[j].id === entryId) {
        arc.entryIds.splice(j, 1);
      }
    }
  }
  // P1 Item 4b (reference symmetry): sub-theory evidence citing this entry
  // ({kind:'entry', refId:<entryId>}) was left dangling and only filtered at
  // read time; scrub it here, the way deleteBook scrubs {kind:'book'}.
  var evTouched = false, evk, evs, evArr, evKept, evi;
  if (state.subTheories) {
    for (evk in state.subTheories) {
      if (!Object.prototype.hasOwnProperty.call(state.subTheories, evk)) continue;
      evs = state.subTheories[evk];
      evArr = (evs && evs.evidence && typeof evs.evidence.length === 'number') ? evs.evidence : null;
      if (!evArr) continue;
      evKept = [];
      for (evi = 0; evi < evArr.length; evi++) {
        if (evArr[evi] && evArr[evi].kind === 'entry' && evArr[evi].refId === entryId) { evTouched = true; continue; }
        evKept.push(evArr[evi]);
      }
      if (evKept.length !== evArr.length) { evs.evidence = evKept; evs.updatedAt = Date.now(); }
    }
  }
  if (evTouched && typeof markSubTheoriesDirty === 'function') { markSubTheoriesDirty(); }
  noteRecordDeleted('notebook', entry.userId, entryId);   // FB-1a (FX-1c + Finding C for the notebook)
  delete state.notebookEntries[entryId];
  markArcsDirty();
  markNotebookDirty();
  return true;
}

// 9.1B sub-theory CRUD. createSubTheory mirrors createArc's guard +
// return shape (null on a bad/absent parent, otherwise the new record),
// but unlike the arc data layer these three DO call saveState() — the
// 9.1 stage design owns persistence here rather than deferring it to a
// views.js caller. No Firestore path: 9.1 is localStorage-only, so none
// of the three touch booksDirty.
function createSubTheory(arcId, fields) {
  if (typeof arcId !== 'string' || !state.arcs[arcId]) return null;
  var src = fields || {};
  var now = Date.now();
  var id = genSubTheoryId();
  var creator = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  // L4 (W10 Lane B): block a signed-out caller from minting a draft via a stale
  // #arc/<id>/new-subtheory link. Mirrors the runtime getCurrentUser auth guard -- reuse the
  // creator capture above, guard on uid, return null. The views.js redirect already
  // falls back to #arcs on a null return; no schema change, signed-in path unchanged.
  if (!creator || !creator.uid) return null;
  var subTheory = {
    id:                 id,
    arcId:              arcId,
    userId:             (creator && creator.uid) ? creator.uid : null,
    header:             (typeof src.header === 'string') ? src.header : '',
    bodyPublic:         (typeof src.bodyPublic === 'string') ? src.bodyPublic : '',
    bodyIntellectual:   (typeof src.bodyIntellectual === 'string') ? src.bodyIntellectual : '',
    evidence:           [],
    attachedMarginalia: [],
    linkedSubTheories:  [],
    valueMarks:         [],
    citationPins:       {},
    status:             'draft',
    // R-ARC S3B (the basin): lineage -- the notebook entry this basin/sub-theory
    // was born from (its origin phrase, life 1). Mirrors the arc field (S3);
    // Slice 4's door sets it, the notebook mint sets it to the first gathered note.
    originEntryId:      (typeof src.originEntryId === 'string') ? src.originEntryId : null,
    format:             '',
    publishedAt:        null,
    x:                  null,
    y:                  null,
    createdAt:          now,
    updatedAt:          now
  };
  state.subTheories[id] = subTheory;
  markPendingSync('subTheories', creator.uid, id);   // FX-1: guard until confirmed synced (creator.uid non-null, checked above)
  markSubTheoriesDirty();
  saveState();
  return subTheory;
}

// Edits only the three text fields, and only when a string is supplied
// for that field. status, the three arrays, publishedAt, and createdAt
// are deliberately left alone — later stages own those transitions.
// updatedAt is always bumped. Returns the record, or null if absent.
function updateSubTheory(id, fields) {
  var subTheory = state.subTheories[id];
  if (!subTheory) return null;
  var src = fields || {};
  if (typeof src.header === 'string') subTheory.header = src.header;
  if (typeof src.bodyPublic === 'string') subTheory.bodyPublic = src.bodyPublic;
  if (typeof src.bodyIntellectual === 'string') subTheory.bodyIntellectual = src.bodyIntellectual;
  subTheory.updatedAt = Date.now();
  markSubTheoriesDirty();
  saveState();
  return subTheory;
}

// F-MA1 (R5): the shared '__praxis_seed__' worked example is a READ-ONLY
// exhibit -- no real signed-in user owns it, so its sub-theories must never be
// dragged, linked, or unlinked into a persisted mutation (a signed-out or
// non-owner viewer could otherwise corrupt the shared seed). A record is
// seed-locked when it carries the sentinel userId AND the current user is not
// that sentinel (always true for real users and for signed-out viewers).
function _subSeedLocked(sub) {
  if (!sub || sub.userId !== '__praxis_seed__') { return false; }
  var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  return !(u && u.uid === '__praxis_seed__');
}

// 9.6c.2: position writer for the workspace drag layer. Writes the
// existing 9.6a x/y fields and self-persists, mirroring createSubTheory/
// deleteSubTheory. Deliberately separate from updateSubTheory, which owns
// only the three text fields and ignores x/y. A finite number is stored
// as-is; anything else (including null, NaN, Infinity) coerces to null,
// which restores the radial default in _stRadialLayout -- so Reset passes
// null to clear a placement. Bumps updatedAt so the Firestore by-reference
// copy picks the move up. No new schema. Returns the record, or null if
// the sub-theory is absent.
function setSubTheoryPosition(id, x, y) {
  var subTheory = state.subTheories[id];
  if (!subTheory) return null;
  if (_subSeedLocked(subTheory)) { return subTheory; } // F-MA1: seed field is read-only
  subTheory.x = (typeof x === 'number' && isFinite(x)) ? x : null;
  subTheory.y = (typeof y === 'number' && isFinite(y)) ? y : null;
  subTheory.updatedAt = Date.now();
  markSubTheoriesDirty();
  saveState();
  return subTheory;
}

// THE ARC STANDARD S3 (orphan seat, ruling 5a): adopt an UNROOTED sub-theory
// into an arc. An orphan is a sub-theory whose arcId resolves to no arc (7 of
// them on Preston's real account, confirmed on the snapshot) -- a real, today-
// invisible data condition. This is the repair: set its arcId to a real arc the
// user owns, and persist. Guards: the sub and the target arc must exist, the
// sub must not be seed-locked, and the target arc must be one the current user
// owns (never adopt into the shared seed exhibit, and never across users). No
// schema change -- arcId already exists on every sub-theory. Returns the
// updated record, or null if the move is refused.
function adoptSubTheoryIntoArc(subId, arcId) {
  var sub = state.subTheories[subId];
  if (!sub || _subSeedLocked(sub)) { return null; }
  var arc = state.arcs[arcId];
  if (!arc) { return null; }
  var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!u || !u.uid || arc.userId !== u.uid) { return null; }
  sub.arcId = arcId;
  sub.updatedAt = Date.now();
  markSubTheoriesDirty();
  saveState();
  return sub;
}

// THE ARC STANDARD S4 — the mark composer's ONLY writer (G3-as-built). The
// composed identity (silhouette / treatment / pigment) is written HERE and
// nowhere else; migration derives, the composer writes. Pass an ident object
// {sil, treat, pig} to set it, or null to clear back to the derived auto mark.
// Guards: the sub must exist and not be seed-locked; the three axes must be
// members of the shipped vocabularies (window.ST_SILS / ST_TREATS / ST_PIGS,
// exported by arc-constellation.js). No schema beyond these three string fields.
function setMarkIdentity(subId, ident) {
  var sub = state.subTheories[subId];
  if (!sub || _subSeedLocked(sub)) { return null; }
  if (ident === null) {
    delete sub.markSilhouette; delete sub.markTreatment; delete sub.markPigment;
  } else if (ident && typeof ident === 'object') {
    // FAIL-CLOSED (red-team NOTE): the write is refused unless the axis
    // vocabularies are present AND the value is a member. A missing list (a
    // load-order break, a partial script load) refuses rather than accepting an
    // unvalidated identity. Unreachable today (called only at interaction time,
    // long after arc-constellation.js exports these), but honest either way.
    if (typeof window === 'undefined' || !window.ST_SILS || !window.ST_TREATS || !window.ST_PIGS) { return null; }
    if (!_stInList(ident.sil, window.ST_SILS)) { return null; }
    if (!_stInList(ident.treat, window.ST_TREATS)) { return null; }
    if (!_stInList(ident.pig, window.ST_PIGS)) { return null; }
    sub.markSilhouette = ident.sil;
    sub.markTreatment = ident.treat;
    sub.markPigment = ident.pig;
  } else { return null; }
  sub.updatedAt = Date.now();
  markSubTheoriesDirty();
  saveState();
  return sub;
}
function _stInList(v, list) {
  var i; for (i = 0; i < list.length; i = i + 1) { if (list[i] === v) { return true; } }
  return false;
}

// Hard-delete WITH cascade. Resonance links exist since 9.5, so a delete must
// drop this id from every partner's linkedSubTheories or a dangling half-edge
// survives (the old "no cascade" note was stale). Reuses unlinkSubTheories for
// the symmetric removal -- it needs BOTH subs to exist, so it runs BEFORE the
// record is removed, over a SNAPSHOT of the partner ids (unlinkSubTheories
// splices the array we'd otherwise be iterating). Also clears a dangling
// currentSubTheoryId pointer. Returns true on success, false if absent.
function deleteSubTheory(id) {
  var subTheory = state.subTheories[id];
  if (!subTheory) return false;
  var partners = Array.isArray(subTheory.linkedSubTheories)
    ? subTheory.linkedSubTheories.slice() : [];
  var i;
  for (i = 0; i < partners.length; i = i + 1) {
    unlinkSubTheories(id, partners[i]);
  }
  noteRecordDeleted('subTheories', subTheory.userId, id);   // FX-1c + Finding C
  delete state.subTheories[id];
  if (state.currentSubTheoryId === id) { state.currentSubTheoryId = null; }
  markSubTheoriesDirty();
  saveState();
  return true;
}

// R-ARC S5 (REVERSE GEAR, REQ#6): dissolve a basin back to loose motes. A basin is an
// UNNAMED draft sub-theory whose contents are evidence REFERENCES to notebook entries;
// forming it never touches those notes, so they stay independently in the notebook.
// Dissolving removes ONLY the basin record -- motes already loose; nothing lost. Reverse
// gear of forming, NOT a delete: permitted only on a basin with NO author-authored
// content -- no prose (bodyPublic/bodyIntellectual) AND no valueMarks (their .why is
// author-typed and stored only on this record) -- so the covenant ("nothing
// unrecoverable", F-B) holds; anything authored keeps the terminal deleteSubTheory.
// Guards read record fields (no _stIsBasin dependency).
function dissolveBasin(id) {
  var sub = state.subTheories && state.subTheories[id];
  if (!sub) { return false; }
  var header = (typeof sub.header === 'string') ? sub.header.replace(/\s+/g, '') : '';
  if (header !== '' || sub.status === 'published') { return false; }
  var pub = (typeof sub.bodyPublic === 'string') ? sub.bodyPublic.replace(/\s+/g, '') : '';
  var intel = (typeof sub.bodyIntellectual === 'string') ? sub.bodyIntellectual.replace(/\s+/g, '') : '';
  if (pub !== '' || intel !== '') { return false; }
  // Red-team BLOCK (S5): valueMarks[].why is author-typed, stored only on this record.
  if (Array.isArray(sub.valueMarks) && sub.valueMarks.length !== 0) { return false; }
  return deleteSubTheory(id);
}

// Stage 7 (manual themes): id generator for the user-theme overlay, shaped
// like genArcId / genSubTheoryId; the 'theme_' prefix avoids cross-collection
// id collisions.
function genThemeId() {
  return 'theme_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
}

// Stage 7 (manual themes): a user-owned overlay of named book collections,
// kept OFF the book record (membership lives here as bookIds) so themes never
// entangle the seed-books-in-state split or force a book-schema migration.
// Private to the user by design (userId-scoped; never read into Yumi's
// context). localStorage-first via saveState; mirrored to /userThemes/{uid}
// on the markThemesDirty chokepoint, like the arc / sub-theory collections.
// MANUAL only -- no Yumi naming or noticing.
// fixedId (Y3, optional): a deep lens's own id (lensDeepId), so two devices that keep the same card make one lens.
function createUserTheme(name, fixedId) {
  var trimmed = (typeof name === 'string') ? name.trim() : '';
  if (trimmed === '') { return null; }
  var creator = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  var now = Date.now();
  var id = (typeof fixedId === 'string' && fixedId) ? fixedId : genThemeId();
  if (id === fixedId && creator && creator.uid) { clearPendingDelete('themes', creator.uid, [id]); }   // Y3
  var theme = {
    id:        id,
    userId:    (creator && creator.uid) ? creator.uid : null,
    name:      trimmed,
    bookIds:   [],
    createdAt: now,
    updatedAt: now
  };
  if (!state.userThemes) { state.userThemes = {}; }
  state.userThemes[id] = theme;
  markPendingSync('themes', theme.userId, id);   // FX-1: guard until confirmed synced (no-op if userId null / signed out)
  markThemesDirty();
  saveState();
  return theme;
}

// Add a book to a theme (idempotent; a no-op call writes nothing). Membership
// is the book's id, never a field on the book.
function assignBookToTheme(themeId, bookId) {
  if (typeof themeId !== 'string' || typeof bookId !== 'string') { return false; }
  var theme = state.userThemes && state.userThemes[themeId];
  if (!theme) { return false; }
  if (!Array.isArray(theme.bookIds)) { theme.bookIds = []; }
  if (theme.bookIds.indexOf(bookId) !== -1) { return false; }
  theme.bookIds.push(bookId);
  theme.updatedAt = Date.now();
  markThemesDirty();
  saveState();
  return true;
}

// Remove a book from a theme (idempotent). The theme persists when emptied.
function unassignBookFromTheme(themeId, bookId) {
  if (typeof themeId !== 'string' || typeof bookId !== 'string') { return false; }
  var theme = state.userThemes && state.userThemes[themeId];
  if (!theme || !Array.isArray(theme.bookIds)) { return false; }
  var ix = theme.bookIds.indexOf(bookId);
  if (ix === -1) { return false; }
  theme.bookIds.splice(ix, 1);
  theme.updatedAt = Date.now();
  markThemesDirty();
  saveState();
  return true;
}

// Rename a theme/lens (S4 lens panel). Trims; rejects empty; no-op (no write)
// when unchanged. Bumps updatedAt and persists on a real change.
function renameUserTheme(themeId, name) {
  if (typeof themeId !== 'string') { return false; }
  var theme = state.userThemes && state.userThemes[themeId];
  if (!theme) { return false; }
  var trimmed = (typeof name === 'string') ? name.trim() : '';
  if (trimmed === '') { return false; }
  if (theme.name === trimmed) { return false; }
  theme.name = trimmed;
  theme.updatedAt = Date.now();
  markThemesDirty();
  saveState();
  return true;
}

// Delete a theme/lens entirely (S4 lens panel "Not this"). Membership lives
// on the theme record, so removing it removes the lens and its bookIds; no
// book record is touched.
function deleteUserTheme(themeId) {
  if (typeof themeId !== 'string') { return false; }
  if (!state.userThemes || !state.userThemes[themeId]) { return false; }
  noteRecordDeleted('themes', state.userThemes[themeId].userId, themeId);   // FX-1c + Finding C
  // Y3: letting a deep lens go is the reader's newest decision on its card: the mark says kept again, later than
  // any 'later' or 'declined' under it, so no merge brings the card back (settle removes, never makes, on 'kept').
  var goneDeep = state.userThemes[themeId].deep;
  if (goneDeep) { lensDeepMark(state.userThemes[themeId].userId, goneDeep.reading, goneDeep.i, 'kept'); }
  delete state.userThemes[themeId];
  markThemesDirty();
  saveState();
  return true;
}

// =====================================================================
// L4.2 -- THE LENS OFFERS + THE LENS WRITERS (lens-contract §1-§3; engine
// contract §2 + §5). Yumi's offers not yet kept live in ONE per-reader doc,
// /userLensOffers/{uid} = { offers: { <id>: offer }, lastReadAt,
// lastReadBookCount }, mirrored per uid in state.userLensOffers[uid] (a per-uid
// bucket: an account switch can never show A's offers to B). Additive only
// (lens-contract rule 1): every writer mutates in place and never drops a field
// it does not know. sameLens (yumi-brain.js) is the single re-offer guard.
// =====================================================================
var LENS_SAID_MAX = 4;       // said[]: three readings + one "say more"
var LENS_SAID_LEN = 500;
var LENS_WHY_LEN  = 200;
var LENS_OFFER_FLOOR = 5;    // no lens call under five books (seventh r4)

function genLensOfferId() {
  return 'loff_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1679616).toString(36);
}

function ensureLensOfferFields(o) {
  if (!o || typeof o !== 'object') { return false; }
  var changed = false, k;
  var S = { name: '', lead: '', close: '', q: '', reading: '' };
  for (k in S) { if (S.hasOwnProperty(k) && typeof o[k] !== 'string') { o[k] = S[k]; changed = true; } }
  var A = ['bookIds', 'leftOuts', 'themes', 'said', 'names'];
  for (k = 0; k < A.length; k++) { if (!Array.isArray(o[A[k]])) { o[A[k]] = []; changed = true; } }
  if (!o.clauses || typeof o.clauses !== 'object' || Array.isArray(o.clauses)) { o.clauses = {}; changed = true; }
  if (o.state !== 'open' && o.state !== 'later' && o.state !== 'declined') { o.state = 'open'; changed = true; }
  if (typeof o.round !== 'number') { o.round = 1; changed = true; }
  if (o.look === undefined || (o.look !== null && typeof o.look !== 'object')) { o.look = null; changed = true; }
  if (typeof o.createdAt !== 'number') { o.createdAt = 0; changed = true; }
  if (typeof o.decidedAt !== 'number') { o.decidedAt = 0; changed = true; }
  return changed;
}

// The uid's offers bucket (created on first touch).
function lensOffersDoc(uid) {
  if (!uid) { return null; }
  if (!state.userLensOffers || typeof state.userLensOffers !== 'object') { state.userLensOffers = {}; }
  var d = state.userLensOffers[uid];
  if (!d || typeof d !== 'object') { d = { offers: {}, lastReadAt: 0, lastReadBookCount: 0 }; state.userLensOffers[uid] = d; }
  if (!d.offers || typeof d.offers !== 'object') { d.offers = {}; }
  if (typeof d.lastReadAt !== 'number') { d.lastReadAt = 0; }
  if (typeof d.lastReadBookCount !== 'number') { d.lastReadBookCount = 0; }
  if (!Array.isArray(d.readings)) { d.readings = []; }   // Y2b: the kept deep readings (deep-read.js deepReadKeep)
  return d;
}

// Y2b (ruled F2, 15 Dec 2026): the kept deep readings are the newest LENS_READINGS_KEEP, oldest
// first, by ranAt then id; one copy of each id (the first one seen is kept). Used by the keep and
// by the sign-in merge, so two devices settle on the same five.
var LENS_READINGS_KEEP = 5;
function lensReadingsKeep(list) {
  var by = {}, out = [], i, r;
  for (i = 0; i < list.length; i++) {
    r = list[i];
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || by.hasOwnProperty('r:' + r.id)) { continue; }
    by['r:' + r.id] = true;
    out.push(r);
  }
  out.sort(function (a, b) {
    var x = (typeof a.ranAt === 'number') ? a.ranAt : 0, y = (typeof b.ranAt === 'number') ? b.ranAt : 0;
    if (x !== y) { return x - y; }
    return (a.id < b.id) ? -1 : ((a.id > b.id) ? 1 : 0);
  });
  return (out.length > LENS_READINGS_KEEP) ? out.slice(out.length - LENS_READINGS_KEEP) : out;
}

// Offers in the given state(s), oldest first.
function lensOfferList(uid, which) {
  var d = lensOffersDoc(uid), out = [], k, o;
  if (!d) { return out; }
  var want = (which instanceof Array) ? which : [which];
  for (k in d.offers) {
    if (!d.offers.hasOwnProperty(k)) { continue; }
    o = d.offers[k];
    if (!o) { continue; }
    ensureLensOfferFields(o);
    if (want.indexOf(o.state) !== -1) { out.push(o); }
  }
  out.sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  return out;
}

// Contract §1 item 3: every open, Later and declined name rides the next call.
function lensOfferNamesForPrompt(uid) {
  var l = lensOfferList(uid, ['open', 'later', 'declined']), out = [], i;
  for (i = 0; i < l.length; i++) { if (l[i].name) { out.push(l[i].name); } }
  return out;
}

// The reader's kept lenses (userThemes they own), in kept order.
function lensKeptThemes(uid) {
  var out = [], k, t;
  if (!uid || !state.userThemes) { return out; }
  for (k in state.userThemes) {
    if (!state.userThemes.hasOwnProperty(k)) { continue; }
    t = state.userThemes[k];
    if (t && t.userId === uid) { ensureThemeFields(t); out.push(t); }
  }
  out.sort(function (a, b) { return ((a.keptAt || a.createdAt || 0) - (b.keptAt || b.createdAt || 0)) || ((a.id < b.id) ? -1 : 1); });
  return out;
}

// The sameLens set for the eval: kept lenses + every offer (excludeId skipped).
function lensAgainstList(uid, excludeId) {
  var out = [], kept = lensKeptThemes(uid), offers = lensOfferList(uid, ['open', 'later', 'declined']), i;
  for (i = 0; i < kept.length; i++) { if (kept[i].id !== excludeId) { out.push({ name: kept[i].name, bookIds: kept[i].bookIds, kind: 'kept' }); } }
  for (i = 0; i < offers.length; i++) { if (offers[i].id !== excludeId) { out.push({ name: offers[i].name, bookIds: offers[i].bookIds, kind: offers[i].state }); } }
  return out;
}

// Engine contract §3 step 9: the looks already in the sky (kept + open + Later).
function lensSkyLooks(uid) {
  var out = [], kept = lensKeptThemes(uid), offers = lensOfferList(uid, ['open', 'later']), i;
  for (i = 0; i < kept.length; i++) { if (kept[i].look && typeof kept[i].look.pi === 'number') { out.push(kept[i].look); } }
  for (i = 0; i < offers.length; i++) { if (offers[i].look && typeof offers[i].look.pi === 'number') { out.push(offers[i].look); } }
  return out;
}
// Y5a (ruled 31 Dec 2026): two near colours read as one. The garden's 17 colours (hand.js GARDEN, locked) in eight families, by place:
// 0 gold, 1 red and orange, 2 purple, 3 blue, 4 pink and wine, 5 teal, 6 green, 7 cream. A NEW lens takes a colour of a family not yet
// in the sky while there is one, else what hand.js gives today. A look already stored is never made again.
var LENS_HUES = [0, 1, 2, 3, 4, 5, 1, 4, 6, 7, 1, 2, 3, 6, 2, 3, 0];
function lensMakeLook(name, looks) {
  var H = window.PraxisHand, used = {}, near = [], i, lk;
  if (!H || typeof H.makeLook !== 'function') { return null; }
  for (i = 0; looks && i < looks.length; i++) { if (looks[i] && typeof looks[i].pi === 'number') { used['h' + LENS_HUES[looks[i].pi]] = true; } }
  for (i = 0; i < LENS_HUES.length; i++) { if (used['h' + LENS_HUES[i]]) { near.push({ pi: i }); } }
  lk = (near.length && near.length < LENS_HUES.length) ? H.makeLook(name, looks.concat(near)) : null;
  return lk || H.makeLook(name, looks);
}

// A kept lens with NO look derives one ONCE and stores it (contract §2: stored,
// never re-derived). An old {hue, L, ...} look is left exactly as it is -- it
// still draws (lens-contract §1). Returns true if any changed.
function ensureLensLooks(uid) {
  var kept = lensKeptThemes(uid), looks = lensSkyLooks(uid), i, lk, changed = false;
  for (i = 0; i < kept.length; i++) {
    if (kept[i].look) { continue; }
    lk = lensMakeLook(kept[i].name, looks);
    if (!lk) { return false; }
    kept[i].look = lk;
    looks.push(lk);
    changed = true;
  }
  // L4 hotfix R4: worked out in memory always; SAVED only after this session's
  // themes load succeeded (integrations.js themesLoadOk). Fails closed.
  if (changed && typeof themesLoadOk !== 'undefined' && themesLoadOk) { markThemesDirty(); saveState(); }
  return changed;
}

// The reading string (back-compat): lead + clauses in book order (left-outs
// excluded) + close.
function lensReadingOf(rec) {
  var parts = [], i, ids = (rec && rec.bookIds instanceof Array) ? rec.bookIds : [];
  for (i = 0; i < ids.length; i++) { if (rec.clauses && typeof rec.clauses[ids[i]] === 'string' && rec.clauses[ids[i]]) { parts.push(rec.clauses[ids[i]]); } }
  return (rec.lead || '') + (parts.length ? ' ' + parts.join(' ') : '') + (rec.close ? ' ' + rec.close : '');
}

// Turn eval survivors into OPEN offers (contract §2). A survivor that is the
// same lens as an open or Later offer is not re-created, so its colour stands.
// Each new offer takes a Garden look distinct from the sky's (makeLook).
function createLensOffers(uid, survivors) {
  var d = lensOffersDoc(uid), made = [], i, j, s, o, id, looks, title, bid, dup, live;
  if (!d || !(survivors instanceof Array)) { return made; }
  looks = lensSkyLooks(uid);
  live = lensOfferList(uid, ['open', 'later']);
  for (i = 0; i < survivors.length; i++) {
    s = survivors[i];
    if (!s || !(s.bookIds instanceof Array) || s.bookIds.length !== s.books.length || s.bookIds.length < 2) { continue; }
    dup = false;
    for (j = 0; j < live.length; j++) {
      if (window.YumiBrain && window.YumiBrain.sameLens && window.YumiBrain.sameLens({ name: s.name, bookIds: s.bookIds }, live[j])) { dup = true; break; }
    }
    if (dup) { continue; }
    var clauses = {};
    for (j = 0; j < s.books.length; j++) {
      title = s.books[j]; bid = s.bookIds[j];
      if (s.clauses && typeof s.clauses[title] === 'string') { clauses[bid] = s.clauses[title]; }
    }
    id = genLensOfferId();
    o = {
      id: id, userId: uid, name: s.name, bookIds: s.bookIds.slice(0), leftOuts: [],
      lead: s.lead || '', clauses: clauses, close: s.close || '', q: s.q || '',
      themes: (s.themes instanceof Array) ? s.themes.slice(0, 3) : [],
      reading: s.reading || '', round: 1, said: [], names: [s.name],
      look: lensMakeLook(s.name, looks), state: 'open', createdAt: Date.now() + i, decidedAt: 0
    };
    if (o.look) { looks.push(o.look); }
    d.offers[id] = o;
    live.push(o);
    markPendingSync('lensOffers', uid, id);   // FX-1: survive the sign-in REPLACE until confirmed synced
    made.push(o);
  }
  if (made.length) { markLensOffersDirty(); saveState(); }
  return made;
}

function lensOfferById(uid, id) {
  var d = lensOffersDoc(uid);
  return (d && d.offers[id]) ? d.offers[id] : null;
}

// L4c (engine contract §2): an offer is UNREAD when its lead is the empty string
// and its clauses object is empty -- a two-step NAMES survivor before its READING.
// No stored field marks it; this is the whole rule, whatever made the offer.
function lensOfferUnread(o) {
  if (!o || typeof o !== 'object') { return false; }
  if (o.lead !== '') { return false; }
  var k, c = o.clauses;
  if (c && typeof c === 'object') { for (k in c) { if (c.hasOwnProperty(k)) { return false; } } }
  return true;
}

// L4c: write a READING (lensApplyReading's fields) onto an offer. Written only if
// the offer still exists, is not declined, and is still unread (a reading another
// device already wrote is never overwritten). Never touches name, q, names, look,
// state, round or said. Pending-sync + dirty + save, as createLensOffers does.
function applyLensOfferReading(uid, id, f) {
  var o = lensOfferById(uid, id);
  if (!o || !f || o.state === 'declined' || !lensOfferUnread(o)) { return false; }
  o.lead = f.lead; o.close = f.close; o.clauses = f.clauses;
  o.themes = (f.themes instanceof Array) ? f.themes : [];
  o.reading = f.reading;
  if (f.bookIds instanceof Array && f.bookIds.length >= 2) { o.bookIds = f.bookIds.slice(0); }
  markPendingSync('lensOffers', uid, id);   // FX-1: survive the sign-in REPLACE until confirmed synced
  markLensOffersDirty(); saveState();
  return true;
}

// Later: never expires (Preston, 17 Oct).
function setLensOfferLater(uid, id) {
  var o = lensOfferById(uid, id);
  if (!o) { return false; }
  o.state = 'later'; o.decidedAt = o.deep ? lensDeepMark(uid, o.deep.reading, o.deep.i, 'later') : Date.now();   // Y3: the mark's own date
  markPendingSync('lensOffers', uid, id);   // FX-1: a decision survives a stale cloud copy until synced
  markLensOffersDirty(); saveState();
  return true;
}

// Not this: remembered, never re-offered while its books are on the shelf.
// Returns the prior state for the 6-second Undo (held in memory by the caller).
function lensOfferNotThis(uid, id) {
  var o = lensOfferById(uid, id);
  if (!o) { return null; }
  var prev = { id: id, state: o.state, decidedAt: o.decidedAt };
  o.state = 'declined'; o.decidedAt = o.deep ? lensDeepMark(uid, o.deep.reading, o.deep.i, 'declined') : Date.now();   // Y3
  markPendingSync('lensOffers', uid, id);   // FX-1
  markLensOffersDirty(); saveState();
  return prev;
}
function undoLensOfferNotThis(uid, prev) {
  var o = prev ? lensOfferById(uid, prev.id) : null;
  if (!o) { return false; }
  o.state = prev.state; o.decidedAt = prev.decidedAt;
  // Y3: a deep lens goes back to where it was as a NEW decision, so the newer mark wins the merge (rule c)
  if (o.deep && o.state !== 'open') { o.decidedAt = lensDeepMark(uid, o.deep.reading, o.deep.i, o.state); }
  markPendingSync('lensOffers', uid, prev.id);   // FX-1
  markLensOffersDirty(); saveState();
  return true;
}

// Remove an offer (forget a declined one; or after it is taken up). Returns the
// record for Undo.
function removeLensOffer(uid, id) {
  var d = lensOffersDoc(uid);
  if (!d || !d.offers[id]) { return null; }
  var snap = d.offers[id];
  noteRecordDeleted('lensOffers', uid, id);   // FX-1c: a stale cloud copy cannot resurrect it
  delete d.offers[id];
  markLensOffersDirty(); saveState();
  return snap;
}
function restoreLensOffer(uid, snap) {
  var d = lensOffersDoc(uid);
  if (!d || !snap || !snap.id) { return false; }
  d.offers[snap.id] = snap;
  if (snap.deep && snap.state !== 'open') { snap.decidedAt = lensDeepMark(uid, snap.deep.reading, snap.deep.i, snap.state); }   // Y3
  clearPendingDelete('lensOffers', uid, [snap.id]);
  markPendingSync('lensOffers', uid, snap.id);
  markLensOffersDirty(); saveState();
  return true;
}

// Take it up: the offer becomes a kept lens (origin 'hers') carrying every part
// of her reading; the offer is removed.
function takeUpLensOffer(uid, id) {
  var o = lensOfferById(uid, id);
  if (!o || typeof createUserTheme !== 'function') { return null; }
  if (lensOfferUnread(o)) { return null; }   // L4c: no path keeps a lens without a reading
  // Y3: a deep lens marks its card 'kept' BEFORE the first save, so mark and lens are stored together; a card that
  // already has a kept lens (another device kept it) is not kept twice.
  var dp = o.deep || null, dl = null, was = null, at = 0, have = null;
  if (dp) {
    have = lensDeepTheme(uid, dp.reading, dp.i);
    if (have) { removeLensOffer(uid, id); return have; }
    dl = lensDeepLens(uid, dp.reading, dp.i); was = dl ? dl.d : null;
    at = lensDeepMark(uid, dp.reading, dp.i, 'kept');
  }
  var t = dp ? createUserTheme(o.name, 'theme_d_' + lensDeepId(dp.reading, dp.i)) : createUserTheme(o.name);
  if (!t) {
    if (dl) { if (was) { dl.d = was; } else { delete dl.d; } }
    return null;
  }
  t.bookIds = o.bookIds.slice(0);
  t.origin = 'hers'; t.hersName = o.name; t.q = o.q; t.reading = o.reading;
  t.lead = o.lead; t.clauses = o.clauses; t.close = o.close;
  t.themes = o.themes; t.leftOuts = o.leftOuts.slice(0); t.said = o.said.slice(0);
  t.names = o.names.slice(0); t.look = o.look; t.why = '';
  t.keptAt = Date.now(); t.updatedAt = t.keptAt;
  if (dp) { t.deep = dp; t.keptAt = at; }   // Y3: her explanation and what it rests on, in their own field
  markThemesDirty();
  removeLensOffer(uid, id);   // saves
  return t;
}

// =====================================================================
// Y3 (v3.361) -- THE CARDS OF A DEEP READING (docs/checkpoints/y3-lens-cards.md). The five shown lenses of the
// NEWEST kept reading (deep-read.js deepReadKeep) are cards the reader decides: Keep it, Later, Not this.
//   * the decision is a dated mark on the reading's own lens: lens.d = { st: 'kept' | 'later' | 'declined' | 'open', at };
//     no d = never decided; 'open' (v3.363) = decided once, then reopened by the reader (forgotten, or Undo of Not this):
//     undecided again, by a dated mark, so an older refusal on another device cannot come back;
//   * Later / Not this are also an ordinary offer, and Keep it an ordinary kept lens (takeUpLensOffer). Their ids are
//     made from the reading and the lens, so two devices never make two of one;
//   * each carries `deep`: her explanation x and what it rests on, which nothing later overwrites (a say-back writes lead).
// THE MERGE'S ORDER, ONE RULE (ruled 23 Dec 2026):
//   a. A KEPT LENS BEATS EVERYTHING. A lens that stands in userThemes for a card stays kept through any merge and
//      shows once. The mark may record a newer decision; no merge removes a kept lens, only the reader's own hand.
//   b. OTHERWISE A LENS WITH A MARK BEATS ONE NEVER DECIDED, whatever the dates say.
//   c. OTHERWISE, BETWEEN TWO MARKS, THE NEWER WINS, 'open' too (equal dates: kept, later, declined, open, so both sides agree).
// =====================================================================
var LENS_DEEP_RANK = { kept: 3, later: 2, declined: 1, open: 0 };
function lensDeepId(rid, i) { return rid + '_' + i; }
function lensDeepMarkOf(l) {
  var d = l ? l.d : null;
  return (d && typeof d === 'object' && LENS_DEEP_RANK.hasOwnProperty(d.st) && typeof d.at === 'number' && isFinite(d.at)) ? d : null;
}
// Rule c, for two marks (or { st, at } of an offer): does b win over a?
function lensDeepNewer(b, a) { return b.at > a.at || (b.at === a.at && LENS_DEEP_RANK[b.st] > LENS_DEEP_RANK[a.st]); }
function lensDeepReadingById(uid, rid) {
  var d = lensOffersDoc(uid), i;
  for (i = 0; d && i < d.readings.length; i++) { if (d.readings[i] && d.readings[i].id === rid) { return d.readings[i]; } }
  return null;
}
function lensDeepLens(uid, rid, i) {
  var r = lensDeepReadingById(uid, rid);
  return (r && Array.isArray(r.lenses) && r.lenses[i] && typeof r.lenses[i] === 'object') ? r.lenses[i] : null;
}
// The one writer of a reader's own decision. Always later than the mark it replaces, so a device whose clock is behind
// still orders its own decisions and any it has seen. Returns the date (the caller stores it on the offer or the lens).
// v: 2 on a refusal says this build (v3.363 on) made it: with no offer it LOST its offer (settle makes it again). A refusal
// without v and without an offer was forgotten under an older build (C7: settle reopens it).
function lensDeepMark(uid, rid, i, st) {
  var l = lensDeepLens(uid, rid, i), was = lensDeepMarkOf(l), at = Date.now();
  if (was && at <= was.at) { at = was.at + 1; }
  if (l) { l.d = { st: st, at: at }; if (st === 'declined') { l.d.v = 2; } markLensOffersDirty(); }
  return at;
}

// The whole shape of a reading, checked before anything is drawn from it. A reading made before Y3 has no x and fails.
function lensDeepShapeOk(r) {
  var i, j, l, b, th, t;
  function num(n) { return typeof n === 'number' && n >= 1 && n <= r.books.length && Math.floor(n) === n; }
  function strs(a) { var k; if (!Array.isArray(a)) { return false; } for (k = 0; k < a.length; k++) { if (typeof a[k] !== 'string') { return false; } } return true; }
  if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !r.id || typeof r.ranAt !== 'number') { return false; }
  if (!Array.isArray(r.books) || !Array.isArray(r.answers) || !Array.isArray(r.lenses) || typeof deepReadSplit !== 'function') { return false; }
  for (i = 0; i < r.books.length; i++) {
    b = r.books[i];
    if (!b || typeof b.id !== 'string' || typeof b.title !== 'string' || typeof b.author !== 'string') { return false; }
  }
  for (i = 0; i < r.answers.length; i++) { if (!r.answers[i] || typeof r.answers[i].text !== 'string') { return false; } }
  th = lensDeepThoughts(r);
  for (i = 0; i < r.lenses.length; i++) {
    l = r.lenses[i];
    if (!l || typeof l !== 'object' || typeof l.name !== 'string' || !l.name || (l.source !== 'said' && l.source !== 'books')) { return false; }
    if (typeof l.tie !== 'string' || typeof l.q !== 'string' || !strs(l.said) || !strs(l.notes) || !Array.isArray(l.books) || !Array.isArray(l.ideas)) { return false; }
    for (j = 0; j < l.books.length; j++) { if (!num(l.books[j])) { return false; } }
    for (j = 0; j < l.ideas.length; j++) { t = l.ideas[j]; if (!t || !num(t.i) || typeof t.idea !== 'string') { return false; } }
    for (j = 0; j < l.said.length; j++) { if (!th.hasOwnProperty('t:' + l.said[j])) { return false; } }
    if (l.shown === true && !lensDeepHasX(l)) { return false; }
  }
  return true;
}
// Y5a: a held lens (shown: false) with no explanation is passed over; only a shown one without it fails the reading (above).
function lensDeepHasX(l) { return typeof l.x === 'string' && /\S/.test(l.x); }
// The saved answers split again into the thoughts the lenses cite: exact slices of what the reader typed.
function lensDeepThoughts(r) {
  var th = {}, i, j, p;
  for (i = 0; i < r.answers.length; i++) { p = deepReadSplit(r.answers[i].text, i + 1); for (j = 0; j < p.length; j++) { th['t:' + p[j].id] = p[j].text; } }
  return th;
}
// One lens of a checked reading, as its card: its books on the shelf (a doubled book once), the reader's sentences, their
// notes that sit on one of those books, up to four ideas. The reading is only read.
function lensDeepCard(uid, r, i) {
  var l = r.lenses[i], on = {}, ids = (state.userBooks && state.userBooks[uid] && Array.isArray(state.userBooks[uid].bookIds)) ? state.userBooks[uid].bookIds : [],
      c = { reading: r.id, i: i, name: l.name, source: l.source, x: l.x, q: l.q, tie: l.tie, books: [], said: [], notes: [], ideas: [] },
      seen = {}, has = {}, th = lensDeepThoughts(r), j, k, b, bid, key, e;
  for (j = 0; j < ids.length; j++) { on['b:' + ids[j]] = true; }
  for (j = 0; j < l.books.length; j++) {
    bid = r.books[l.books[j] - 1].id; b = state.books ? state.books[bid] : null;
    if (!b || !on.hasOwnProperty('b:' + bid)) { continue; }
    key = (typeof bookIdentityKey === 'function') ? bookIdentityKey(b.title || '', b.author || '') : bid;
    if (seen.hasOwnProperty('k:' + key)) { continue; }
    seen['k:' + key] = true; has['b:' + bid] = true;
    c.books.push(bid);
  }
  for (j = 0; j < l.said.length; j++) { c.said.push({ id: l.said[j], text: th['t:' + l.said[j]] }); }
  for (j = 0; j < l.notes.length; j++) {
    e = state.notebookEntries ? state.notebookEntries[l.notes[j]] : null;
    if (!e || e.userId !== uid || !Array.isArray(e.bookIds)) { continue; }
    for (k = 0; k < e.bookIds.length; k++) { if (has.hasOwnProperty('b:' + e.bookIds[k])) { c.notes.push(l.notes[j]); break; } }
  }
  for (j = 0; j < l.ideas.length && c.ideas.length < 4; j++) {
    b = r.books[l.ideas[j].i - 1];
    if (has.hasOwnProperty('b:' + b.id)) { c.ideas.push({ book: b.id, author: b.author, title: b.title, idea: l.ideas[j].idea }); }
  }
  return c;
}
// THE CARDS: null (today's page, unchanged) or { reading, cards, held }. Which cards draw never depends on a decision.
// cards: the first round, the reading's first five. held (Y5a): the second round, the lenses Yumi held back (shown: false), three at
// most. "Held and undecided" is the second round's whole state: it lives in the marks, for a merge keeps no other new field (lensMarksJoin).
function lensDeepCards(uid) {
  var d = lensOffersDoc(uid), r = (d && d.readings.length) ? d.readings[d.readings.length - 1] : null, out = [], held = [], i, n = 0, h = 0, c, first;
  if (!r || typeof isYumiYesGranted !== 'function' || !isYumiYesGranted(uid) || lensShelfCount(uid) < LENS_OFFER_FLOOR || !lensDeepShapeOk(r)) { return null; }
  for (i = 0; i < r.lenses.length; i++) {
    first = r.lenses[i].shown === true;
    if (first ? n >= 5 : (h >= 3 || !lensDeepHasX(r.lenses[i]))) { continue; }
    if (first) { n++; } else { h++; }
    c = lensDeepCard(uid, r, i);
    if (c.books.length >= 2) { (first ? out : held).push(c); }
  }
  return out.length ? { reading: r, cards: out, held: held } : null;
}
// A card of either round by its place in the reading, or null.
function lensDeepCardAt(D, i) {
  var L = D ? D.cards.concat(D.held) : [], j;
  for (j = 0; j < L.length; j++) { if (L[j].i === i) { return L[j]; } }
  return null;
}
// The kept lens that stands for a card, or null. An older app keeps a set-aside deep lens without `deep`: then hers, by
// the name she gave it, kept after the reading was made.
function lensDeepTheme(uid, rid, i) {
  var kept = lensKeptThemes(uid), j, t, r, l, B = [], k;
  for (j = 0; j < kept.length; j++) { if (kept[j].deep && kept[j].deep.reading === rid && kept[j].deep.i === i) { return kept[j]; } }
  r = lensDeepReadingById(uid, rid); l = lensDeepLens(uid, rid, i);
  if (!l) { return null; }
  for (j = 0; j < kept.length; j++) {
    t = kept[j];
    if (t.deep || t.origin !== 'hers' || t.hersName !== l.name) { continue; }
    if (t.keptAt) { if (t.keptAt >= r.ranAt) { return t; } continue; }
    for (k = 0; k < l.books.length; k++) { B.push(r.books[l.books[k] - 1].id); }
    if (window.YumiBrain && window.YumiBrain.sameLens && window.YumiBrain.sameLens({ name: l.name, bookIds: B }, t)) { return t; }
    B = [];
  }
  return null;
}
function lensDeepOfferOf(uid, rid, i) { return lensOfferById(uid, 'loff_d_' + lensDeepId(rid, i)); }
// '' = undecided (never decided, or reopened); else 'kept' | 'later' | 'declined', in the merge's own order.
function lensDeepState(uid, rid, i) {
  var m, o;
  if (lensDeepTheme(uid, rid, i)) { return 'kept'; }
  m = lensDeepMarkOf(lensDeepLens(uid, rid, i));
  if (m) { return (m.st === 'open') ? '' : m.st; }
  o = lensDeepOfferOf(uid, rid, i);
  return (o && (o.state === 'later' || o.state === 'declined')) ? o.state : '';
}
// How many cards wait for the reader's word: the first round's, or with two (Y5a) the second's.
function lensDeepWaiting(uid, two) {
  var D = lensDeepCards(uid), L = D ? (two ? D.held : D.cards) : [], n = 0, i;
  for (i = 0; i < L.length; i++) { if (!lensDeepState(uid, D.reading.id, L[i].i)) { n++; } }
  return n;
}
// The one maker of a deep offer: its fixed id, out of the pending deletes and into the pending sync. The caller saves.
function lensDeepOffer(uid, c, bookIds, st, at, look) {
  var d = lensOffersDoc(uid), id = 'loff_d_' + lensDeepId(c.reading, c.i);
  var o = { id: id, userId: uid, name: c.name, bookIds: bookIds.slice(0), leftOuts: [], lead: c.x, clauses: {}, close: '', q: c.q, themes: [],
            reading: c.x, round: 1, said: [], names: [c.name], look: look || lensMakeLook(c.name, lensSkyLooks(uid)), state: st, createdAt: Date.now(), decidedAt: at,
            deep: { reading: c.reading, i: c.i, source: c.source, x: c.x, q: c.q, tie: c.tie, said: c.said, notes: c.notes, ideas: c.ideas } };
  d.offers[id] = o;
  clearPendingDelete('lensOffers', uid, [id]);
  markPendingSync('lensOffers', uid, id);
  markLensOffersDirty();
  return o;
}
// The reader's own decision on a card: 'kept' | 'later' | 'declined'. Returns the kept lens, the offer, or null (nothing done).
function lensDeepDecide(uid, rid, i, st, look) {
  var D = lensDeepCards(uid), c = lensDeepCardAt(D, i), o, t;
  if (!c || D.reading.id !== rid) { return null; }
  t = lensDeepTheme(uid, rid, i);
  if (t) { return (st === 'kept') ? t : null; }
  o = lensDeepOfferOf(uid, rid, i) || lensDeepOffer(uid, c, c.books, 'open', 0, look);
  if (st === 'kept') { return takeUpLensOffer(uid, o.id); }
  if (st === 'later') { setLensOfferLater(uid, o.id); } else { lensOfferNotThis(uid, o.id); }
  return o;
}
// Is this offer's lens one of the cards drawn now? Then forgetting it brings a card back (the toast and the fold say so).
function lensDeepDrawn(uid, o) {
  var D = (o && o.deep) ? lensDeepCards(uid) : null;
  return !!D && D.reading.id === o.deep.reading && !!lensDeepCardAt(D, o.deep.i);
}
// "Let her forget this" on a refused deep lens: undecided again, by a newer mark, and its offer removed, in one save. A lens
// of an older reading takes the same mark and is never drawn. Returns what Undo needs: the offer and this mark's date.
function lensDeepForget(uid, id) {
  var o = lensOfferById(uid, id), at;
  if (!o || !o.deep) { return null; }
  at = lensDeepMark(uid, o.deep.reading, o.deep.i, 'open');
  return { offer: removeLensOffer(uid, id), at: at };   // saves
}
// Its Undo: the refusal back, only for the same reader and only while nothing has been decided on the lens since.
function lensDeepUnforget(uid, was) {
  var cu = (typeof getCurrentUser === 'function') ? getCurrentUser() : null, o = was ? was.offer : null, l, m;
  if (!o || !o.deep || !cu || cu.uid !== uid || lensDeepState(uid, o.deep.reading, o.deep.i)) { return false; }
  l = lensDeepLens(uid, o.deep.reading, o.deep.i); m = lensDeepMarkOf(l);
  if (l && (!m || m.at !== was.at)) { return false; }
  return restoreLensOffer(uid, o);
}
// Undo of Not this in the sky room: the card is undecided again (an 'open' mark, no offer).
function lensDeepUndecide(uid, rid, i) {
  var l = lensDeepLens(uid, rid, i), m = lensDeepMarkOf(l);
  if (!m || m.st !== 'declined' || lensDeepTheme(uid, rid, i)) { return false; }
  lensDeepMark(uid, rid, i, 'open');
  if (!removeLensOffer(uid, 'loff_d_' + lensDeepId(rid, i))) { saveState(); }
  return true;
}

// ---- the merge (integrations.js applyLensOffersLoad and the themes load call these three) ----
// Fold this device's marks into the cloud's copy of the same reading: rule b, then rule c. True when the copy changed.
function lensMarksJoin(cloudR, localR) {
  var A = (cloudR && Array.isArray(cloudR.lenses)) ? cloudR.lenses : [], B = (localR && Array.isArray(localR.lenses)) ? localR.lenses : [], i, a, b, ch = false;
  for (i = 0; i < A.length && i < B.length; i++) {
    if (!A[i] || !B[i] || A[i].name !== B[i].name) { continue; }
    a = lensDeepMarkOf(A[i]); b = lensDeepMarkOf(B[i]);
    if (b && (!a || lensDeepNewer(b, a))) { A[i].d = { st: b.st, at: b.at }; if (b.v) { A[i].d.v = b.v; } ch = true; }
    else if (b && b.v && !a.v && b.st === a.st && b.at === a.at) { a.v = b.v; ch = true; }   // the same refusal: the side that knows who made it is believed
  }
  return ch;
}
// A pending delete on a kept deep lens is this device's own Let it go. It stands, unless the lens in the cloud was kept
// again after it (another device kept the same card): a kept lens is never removed by a merge (rule a).
function lensDeepKeptSince(uid, t) {
  var m = (t && t.deep) ? lensDeepMarkOf(lensDeepLens(uid, t.deep.reading, t.deep.i)) : null;
  return !!(m && typeof t.keptAt === 'number' && t.keptAt >= m.at);
}
// Offers and marks brought to agree, in the rule's order. Runs once BOTH the offers and the themes have loaded, after
// whichever comes second, and again after the books and the notebook, for the reader signed in now. It copies dates, never makes one; it writes only what differs.
function lensDeepSettle(uid) {
  var cu = (typeof getCurrentUser === 'function') ? getCurrentUser() : null, d, ri, r, i, l, t, o, m, c, B, k, om, ch = false, id, full;
  if (!uid || !cu || cu.uid !== uid || typeof lensOffersLoaded === 'undefined' || !lensOffersLoaded || typeof themesLoaded === 'undefined' || !themesLoaded) { return false; }
  // The account's documents can arrive while the page's scripts are still loading (deep-read.js loads after integrations.js, and hand.js
  // later still: without it a remade offer was saved with no look): then this waits for the last of them (found by the rig, 23 and 31 Dec 2026).
  if (typeof deepReadSplit !== 'function' || !window.PraxisHand) {
    if (typeof document !== 'undefined' && document.addEventListener) { document.addEventListener('DOMContentLoaded', function () { lensDeepSettle(uid); }); }
    return false;
  }
  // What a card rests on is copied from the shelf and the notebook, so nothing is copied until both are in (their loads
  // call this again). The newest reading goes first: a lens an older app kept, named alike in two readings, is the newest's.
  full = (typeof booksLoaded === 'undefined' || booksLoaded) && (typeof notebookLoaded === 'undefined' || notebookLoaded);
  d = lensOffersDoc(uid);
  for (ri = d.readings.length - 1; ri >= 0; ri--) {
    r = d.readings[ri];
    if (!lensDeepShapeOk(r)) { continue; }
    for (i = 0; i < r.lenses.length; i++) {
      l = r.lenses[i];
      if (!lensDeepHasX(l)) { continue; }                                 // Y5a: the held lenses too; one without an explanation is no card
      id = 'loff_d_' + lensDeepId(r.id, i);
      t = lensDeepTheme(uid, r.id, i); o = lensOfferById(uid, id); m = lensDeepMarkOf(l);
      if (t) {                                                            // a. a kept lens beats everything
        if (!t.deep) {
          if (!full) { continue; }
          c = lensDeepCard(uid, r, i);
          t.deep = { reading: r.id, i: i, source: c.source, x: c.x, q: c.q, tie: c.tie, said: c.said, notes: c.notes, ideas: c.ideas };
          markThemesDirty(); ch = true;
        }
        if (!m) { l.d = { st: 'kept', at: t.keptAt || r.ranAt }; markLensOffersDirty(); ch = true; }
        if (o) { removeLensOffer(uid, id); ch = true; }
        continue;
      }
      if (o) {
        om = (o.state === 'later' || o.state === 'declined') ? { st: o.state, at: o.decidedAt } : null;
        if (!om && !m) { removeLensOffer(uid, id); ch = true; continue; }
        if (om && (!m || (om.st !== m.st && lensDeepNewer(om, m)))) {     // b, then c: the offer is the newer
          if (om.st === 'declined') { om.v = 2; }                         // seen WITH its offer: if that is lost later, it was not forgotten
          l.d = om; markLensOffersDirty(); ch = true;
        } else if (!om || om.st !== m.st) {                               // the mark is the newer
          if (m.st === 'kept' || m.st === 'open') { removeLensOffer(uid, id); }   // kept, then let go; or reopened: nothing stands
          else { o.state = m.st; o.decidedAt = m.at; markPendingSync('lensOffers', uid, id); markLensOffersDirty(); }
          ch = true;
        }
      } else if (m && m.st === 'declined' && !m.v) {                      // C7: forgotten under an older build, so a card again; the same date on every device
        l.d = { st: 'open', at: m.at + 1 }; markLensOffersDirty(); ch = true;
      } else if (m && (m.st === 'later' || m.st === 'declined') && full) {        // set aside or refused, and its offer was lost: made again
        c = lensDeepCard(uid, r, i); B = c.books.slice(0);                // #89: the card's own list: on the shelf, a doubled book once; under two, the whole list
        for (k = 0; c.books.length < 2 && k < l.books.length; k++) { if (B.indexOf(r.books[l.books[k] - 1].id) === -1) { B.push(r.books[l.books[k] - 1].id); } }
        lensDeepOffer(uid, c, B, m.st, m.at, null); ch = true;
      }
    }
  }
  if (ch) { saveState(); }
  return ch;
}

// Prune: a declined offer whose books have ALL left the shelf is forgotten
// (lens-contract §2). Runs only once the shelf is known (books loaded, >0). Never a deep lens's: its refusal is the
// reader's own mark, and without its offer it would read as forgotten (C7).
function pruneDeclinedOffers(uid) {
  var ids = (uid && state.userBooks && state.userBooks[uid] && state.userBooks[uid].bookIds) ? state.userBooks[uid].bookIds : null;
  if (!ids || !ids.length) { return 0; }
  if (typeof booksLoaded !== 'undefined' && !booksLoaded) { return 0; }
  var on = {}, i, j, n = 0, l = lensOfferList(uid, 'declined'), any;
  for (i = 0; i < ids.length; i++) { on[ids[i]] = true; }
  for (i = 0; i < l.length; i++) {
    any = !!l[i].deep;
    for (j = 0; j < l[i].bookIds.length; j++) { if (on[l[i].bookIds[j]]) { any = true; break; } }
    if (!any) { removeLensOffer(uid, l[i].id); n++; }
  }
  return n;
}

// The shelf count the floor and the re-read bound measure.
function lensShelfCount(uid) {
  var u = (uid && state.userBooks && state.userBooks[uid]) ? state.userBooks[uid] : null;
  return (u && u.bookIds instanceof Array) ? u.bookIds.length : 0;
}

// Engine contract §5: the automatic re-read bound. Yes granted AND shelf >= 5
// AND (never read, or the shelf moved by >=5 books or >=10%) AND >=24h since
// the last read. Called only when the Lenses page or Home renders -- never on
// a timer. fromHome: the FIRST read never fires from Home (it waits for the
// Lenses page's first open).
function mayAutoReRead(uid, fromHome) {
  if (!uid || typeof isYumiYesGranted !== 'function' || !isYumiYesGranted(uid)) { return false; }
  var n = lensShelfCount(uid);
  if (n < LENS_OFFER_FLOOR) { return false; }
  // Never before the offers doc has loaded: the first read would run against an empty local
  // bucket (no sameLens memory) and could duplicate offers the cloud already holds.
  if (typeof lensOffersLoaded !== 'undefined' && !lensOffersLoaded) { return false; }
  var d = lensOffersDoc(uid);
  if (d.lastReadAt === 0) { return !fromHome; }
  if (Date.now() - d.lastReadAt < 86400000) { return false; }
  var moved = Math.abs(n - d.lastReadBookCount);
  return moved >= 5 || (d.lastReadBookCount > 0 && moved >= d.lastReadBookCount * 0.1);
}
function markLensRead(uid) {
  var d = lensOffersDoc(uid);
  if (!d) { return; }
  d.lastReadAt = Date.now();
  d.lastReadBookCount = lensShelfCount(uid);
  markLensOffersDirty(); saveState();
}

// ---- the kept-lens writers (the lens sheet) --------------------------------
function lensThemeById(themeId) {
  var t = (typeof themeId === 'string' && state.userThemes) ? state.userThemes[themeId] : null;
  if (t) { ensureThemeFields(t); }
  return t || null;
}

// Leave out of this lens: the cover stays on the sheet (dimmed), the book leaves
// bookIds for leftOuts. A lens rests on at least two books.
function lensLeaveOut(themeId, bookId) {
  var t = lensThemeById(themeId);
  if (!t || t.bookIds.length <= 2) { return false; }
  var ix = t.bookIds.indexOf(bookId);
  if (ix === -1) { return false; }
  t.bookIds.splice(ix, 1);
  if (t.leftOuts.indexOf(bookId) === -1) { t.leftOuts.push(bookId); }
  t.updatedAt = Date.now();
  markThemesDirty(); saveState();
  return true;
}
// at (optional, L4b-2a hotfix 1): the index in bookIds to return the book to (its
// slot, worked out by the caller from the order it remembers in memory). Without
// it, or out of range, the book goes to the end, as before.
function lensPutBack(themeId, bookId, at) {
  var t = lensThemeById(themeId);
  if (!t) { return false; }
  var ix = t.leftOuts.indexOf(bookId);
  if (ix === -1) { return false; }
  t.leftOuts.splice(ix, 1);
  if (t.bookIds.indexOf(bookId) === -1) {
    if (typeof at === 'number' && at >= 0 && at <= t.bookIds.length) { t.bookIds.splice(at, 0, bookId); }
    else { t.bookIds.push(bookId); }
  }
  t.updatedAt = Date.now();
  markThemesDirty(); saveState();
  return true;
}

// "Let her forget this" (said lines on a kept lens). Returns the lines for Undo.
function lensForgetSaid(themeId) {
  var t = lensThemeById(themeId);
  if (!t) { return null; }
  var prev = t.said.slice(0);
  t.said = []; t.updatedAt = Date.now();
  markThemesDirty(); saveState();
  return prev;
}
function lensRestoreSaid(themeId, prev) {
  var t = lensThemeById(themeId);
  if (!t || !(prev instanceof Array)) { return false; }
  t.said = prev.slice(0); t.updatedAt = Date.now();
  markThemesDirty(); saveState();
  return true;
}
function lensSetWhy(themeId, text) {
  var t = lensThemeById(themeId);
  if (!t) { return false; }
  t.why = (typeof text === 'string') ? text.replace(/^\s+|\s+$/g, '').substring(0, LENS_WHY_LEN) : '';
  t.updatedAt = Date.now();
  markThemesDirty(); saveState();
  return true;
}

// The say-back, kept (eleventh r4; tenth r1): rounds = [{ t, at, name, lead,
// close, q }] in order. Each line joins said[] (<=4, <=500 each); her name per
// round joins names[]; the last round's lead/close/q become the lens's (q = the
// round it was kept in). newName renames (the look stays). kind 'theme'|'offer'.
function lensKeepExchange(kind, uid, id, rounds, newName) {
  var rec = (kind === 'theme') ? lensThemeById(id) : lensOfferById(uid, id);
  if (!rec || !(rounds instanceof Array) || !rounds.length) { return false; }
  var i, r, base = (typeof rec.round === 'number') ? rec.round : 1;
  for (i = 0; i < rounds.length; i++) {
    r = rounds[i];
    rec.said.push({ t: String(r.t || '').substring(0, LENS_SAID_LEN), at: r.at || Date.now(), round: base + i + 1 });
    if (r.name) { rec.names.push(r.name); }
  }
  while (rec.said.length > LENS_SAID_MAX) { rec.said.shift(); }
  r = rounds[rounds.length - 1];
  if (r.lead) { rec.lead = r.lead; }
  if (r.close) { rec.close = r.close; }
  if (r.q) { rec.q = r.q; }
  rec.round = base + rounds.length;
  rec.reading = lensReadingOf(rec);
  var nm = (typeof newName === 'string') ? newName.replace(/^\s+|\s+$/g, '') : '';
  if (kind === 'theme') {
    rec.updatedAt = Date.now();
    markThemesDirty();
    if (nm && nm !== rec.name && typeof renameUserTheme === 'function') { renameUserTheme(id, nm); }
    saveState();
  } else {
    if (nm) { rec.name = nm; }
    markPendingSync('lensOffers', uid, id);   // FX-1: the kept exchange survives a stale cloud copy
    markLensOffersDirty(); saveState();
  }
  return true;
}

// Let it go (lens-contract §3): the lens leaves userThemes, its books stay. With
// the yes granted its said lines move into readerModel.lensWords; without it
// they are deleted with the lens. Returns an Undo token.
function letGoLens(themeId) {
  var t = lensThemeById(themeId);
  if (!t) { return null; }
  var uid = t.userId, wordsId = null;
  if (uid && t.said.length && typeof isYumiYesGranted === 'function' && isYumiYesGranted(uid)) {
    ensureUser(uid);
    var rm = state.users[uid].readerModel;
    if (!(rm.lensWords instanceof Array)) { rm.lensWords = []; }
    var lines = [], i;
    for (i = 0; i < t.said.length; i++) { lines.push({ t: t.said[i].t, at: t.said[i].at }); }
    wordsId = 'lw_' + Date.now().toString(36);
    rm.lensWords.push({ id: wordsId, lensName: t.name, lines: lines, at: Date.now() });
    rm.updatedAt = Date.now();
    lensSaveReaderModel(uid);
  }
  deleteUserTheme(themeId);
  return { theme: t, uid: uid, wordsId: wordsId };
}
function undoLetGoLens(tok) {
  if (!tok || !tok.theme || !tok.theme.id) { return false; }
  var id = tok.theme.id;
  state.userThemes[id] = tok.theme;
  clearPendingDelete('themes', tok.uid, [id]);
  markPendingSync('themes', tok.uid, id);
  if (tok.wordsId) { forgetLensWords(tok.uid, tok.wordsId); }
  markThemesDirty(); saveState();
  return true;
}
function lensWordsOf(uid) {
  var rm = (uid && state.users && state.users[uid]) ? state.users[uid].readerModel : null;
  return (rm && rm.lensWords instanceof Array) ? rm.lensWords : [];
}
// What Yumi Sees: forget one lensWords entry. Returns it (with its index) for Undo.
function forgetLensWords(uid, wordsId) {
  var w = lensWordsOf(uid), i;
  for (i = 0; i < w.length; i++) {
    if (w[i].id === wordsId) {
      var gone = w.splice(i, 1)[0];
      state.users[uid].readerModel.updatedAt = Date.now();
      lensSaveReaderModel(uid);
      return { entry: gone, at: i };
    }
  }
  return null;
}
function restoreLensWords(uid, tok) {
  if (!tok || !tok.entry || !uid) { return false; }
  ensureUser(uid);
  var rm = state.users[uid].readerModel;
  if (!(rm.lensWords instanceof Array)) { rm.lensWords = []; }
  rm.lensWords.splice(Math.min(tok.at, rm.lensWords.length), 0, tok.entry);
  rm.updatedAt = Date.now();
  lensSaveReaderModel(uid);
  return true;
}
function lensSaveReaderModel(uid) {
  saveState();
  if (typeof saveReaderModelToFirestore === 'function' && typeof getReaderModel === 'function') {
    saveReaderModelToFirestore(uid, getReaderModel(uid), function () {});
  }
}

// 9.5 Stage 1: resonance links between two sub-theories. linkSubTheories
// records a symmetric edge — each id is added to the other's
// linkedSubTheories array — and bumps updatedAt on both; unlinkSubTheories
// reverses it. Both guard that BOTH sub-theories exist (return false
// otherwise) so a dangling half-edge can never be written, and a self-link
// (aId === bId) is rejected. Membership is deduped on a linear indexOf
// scan, matching addBookToArc's idempotency style — link arrays are short
// by design. A call that changes nothing (already linked / already
// unlinked) returns false WITHOUT a write, so the no-op path stays cheap;
// the mutating path bumps updatedAt on both and persists. localStorage-
// only, mirroring the rest of the 9.x sub-theory CRUD — no Firestore path,
// no booksDirty.
function linkSubTheories(aId, bId) {
  if (typeof aId !== 'string' || typeof bId !== 'string') return false;
  if (aId === bId) return false;
  var a = state.subTheories[aId];
  var b = state.subTheories[bId];
  if (!a || !b) return false;
  if (_subSeedLocked(a) || _subSeedLocked(b)) return false; // F-MA1: seed field is read-only
  if (!Array.isArray(a.linkedSubTheories)) a.linkedSubTheories = [];
  if (!Array.isArray(b.linkedSubTheories)) b.linkedSubTheories = [];
  var changed = false;
  if (a.linkedSubTheories.indexOf(bId) === -1) {
    a.linkedSubTheories.push(bId);
    changed = true;
  }
  if (b.linkedSubTheories.indexOf(aId) === -1) {
    b.linkedSubTheories.push(aId);
    changed = true;
  }
  if (!changed) return false;
  var now = Date.now();
  a.updatedAt = now;
  b.updatedAt = now;
  markSubTheoriesDirty();
  saveState();
  return true;
}

function unlinkSubTheories(aId, bId) {
  if (typeof aId !== 'string' || typeof bId !== 'string') return false;
  var a = state.subTheories[aId];
  var b = state.subTheories[bId];
  if (!a || !b) return false;
  if (_subSeedLocked(a) || _subSeedLocked(b)) return false; // F-MA1: seed field is read-only
  var changed = false;
  if (Array.isArray(a.linkedSubTheories)) {
    var ia = a.linkedSubTheories.indexOf(bId);
    if (ia !== -1) {
      a.linkedSubTheories.splice(ia, 1);
      changed = true;
    }
  }
  if (Array.isArray(b.linkedSubTheories)) {
    var ib = b.linkedSubTheories.indexOf(aId);
    if (ib !== -1) {
      b.linkedSubTheories.splice(ib, 1);
      changed = true;
    }
  }
  if (!changed) return false;
  var now = Date.now();
  a.updatedAt = now;
  b.updatedAt = now;
  markSubTheoriesDirty();
  saveState();
  return true;
}

// 9.2 evidence layer. Appends one well-formed evidence element to a
// sub-theory's evidence[] array. kind is validated to the three legal
// values ('book' | 'entry' | 'external'); anything else is rejected
// with a null return. refId is the bookId (book) or entryId (entry),
// and null for external. external is the {title, author} pair for an
// external source, and null otherwise. quote and annotation are
// optional free text, normalized to strings. Bumps updatedAt and
// persists (localStorage-only, mirroring the sub-theory CRUD above --
// no Firestore path, no booksDirty). Returns the new element, or null
// on a bad/absent record or invalid kind. proseAnchor / in-prose
// citation is deferred to Stage 10; evidence stays un-cited-in-prose.
function addEvidence(subTheoryId, fields) {
  var subTheory = state.subTheories[subTheoryId];
  if (!subTheory) return null;
  var src = fields || {};
  if (src.kind !== 'book' && src.kind !== 'entry' && src.kind !== 'external') {
    return null;
  }
  var refId = null;
  if (src.kind === 'book' || src.kind === 'entry') {
    refId = (typeof src.refId === 'string') ? src.refId : null;
  } else if (src.kind === 'external') {
    // 10.3: external evidence gets a stable id of its own so 10.2 can link
    // an italicized external title back to this element. The refId is
    // generated here, never supplied by the caller.
    refId = genEvidenceId();
  }
  var external = null;
  if (src.kind === 'external') {
    var extSrc = src.external || {};
    external = {
      title:  (typeof extSrc.title === 'string') ? extSrc.title : '',
      author: (typeof extSrc.author === 'string') ? extSrc.author : ''
    };
  }
  if (!Array.isArray(subTheory.evidence)) {
    subTheory.evidence = [];
  }
  var element = {
    id:         genEvidenceId(),
    kind:       src.kind,
    refId:      refId,
    external:   external,
    quote:      (typeof src.quote === 'string') ? src.quote : '',
    annotation: (typeof src.annotation === 'string') ? src.annotation : '',
    addedAt:    Date.now()
  };
  subTheory.evidence.push(element);
  subTheory.updatedAt = Date.now();
  markSubTheoriesDirty();
  saveState();
  return element;
}

// ROOM-2 (D5): durable note-body edit -- closes MARG-EDIT. Body only;
// woven evidence[].quote snapshots are NEVER retro-edited (ruled).
function updateNotebookEntryBody(entryId, body) {
  var en = state.notebookEntries[entryId];
  if (!en || typeof body !== 'string') { return false; }
  if (en.body === body) { return true; }  // no touch-writes (red-team N3)
  en.body = body;
  en.updatedAt = Date.now();
  markNotebookDirty();
  saveState();
  return true;
}

// ROOM-1: persist one field-card position (normalized, clamped; drag-end
// discrete -> direct save). T11: arrangement data, never Yumi's.
function setEvidenceLayout(subTheoryId, evId, x, y) {
  var st = state.subTheories[subTheoryId];
  if (!st || typeof evId !== 'string' || evId === '') { return false; }
  if (typeof x !== 'number' || typeof y !== 'number') { return false; }
  if (x !== x || y !== y) { return false; }  // NaN passes typeof 'number'
  if (!st.evidenceLayout || typeof st.evidenceLayout !== 'object') { st.evidenceLayout = {}; }
  if (x < 0) { x = 0; } if (x > 1) { x = 1; }
  if (y < 0) { y = 0; } if (y > 1) { y = 1; }
  st.evidenceLayout[evId] = { x: x, y: y };
  st.updatedAt = Date.now();
  markSubTheoriesDirty();
  saveState();
  return true;
}

// 10.1 read helper. True if the sub-theory already carries an evidence
// element of this kind + refId. Used to power the picker's checkmark
// and the dedupe guard in addEvidenceToSubTheory. Tolerant of a
// missing/absent record or a non-array evidence field (returns false).
// kind/refId are compared exactly; refId for 'book'/'entry' is the
// bookId/entryId string. external evidence (refId null) is not a
// dedupe target here -- 10.3 owns external attachment.
function isEvidenceAttached(subTheoryId, kind, refId) {
  var subTheory = state.subTheories[subTheoryId];
  if (!subTheory || !Array.isArray(subTheory.evidence)) return false;
  if (typeof refId !== 'string' || refId.length === 0) return false;
  var i;
  for (i = 0; i < subTheory.evidence.length; i = i + 1) {
    var el = subTheory.evidence[i];
    if (el && el.kind === kind && el.refId === refId) {
      return true;
    }
  }
  return false;
}

// 10.1 attach path. Thin dedupe wrapper over addEvidence -- the single
// canonical append. Validates kind to the two attachable values
// ('book' | 'entry'; 'external' is 10.3's modal, not this picker) and a
// non-empty refId. On a kind+refId already present, returns
// {status:'already-attached'} WITHOUT appending or persisting (so the
// picker can show a checkmark with no second write). Otherwise delegates
// to addEvidence -- which owns id-gen, push, markSubTheoriesDirty, and
// saveState -- and returns {status:'added', element}. A delegate that
// returns null (bad/absent record) surfaces as {status:'error'}.
function addEvidenceToSubTheory(subTheoryId, item) {
  var src = item || {};
  if (src.kind !== 'book' && src.kind !== 'entry') {
    return { status: 'error' };
  }
  if (typeof src.refId !== 'string' || src.refId.length === 0) {
    return { status: 'error' };
  }
  if (isEvidenceAttached(subTheoryId, src.kind, src.refId)) {
    return { status: 'already-attached' };
  }
  var element = addEvidence(subTheoryId, {
    kind:  src.kind,
    refId: src.refId,
    quote: (typeof src.quote === 'string') ? src.quote : ''
  });
  if (!element) {
    return { status: 'error' };
  }
  return { status: 'added', element: element };
}

function stateKey() {
  var u = ls('praxis_user', null);
  if (u && u.uid) {
    return 'praxis_state_' + u.uid;
  }
  return 'praxis_state_anon';
}

function loadState() {
  var stored = ls(stateKey(), null);
  if (stored === null) {
    // Stage 5.3 Stage 3a: cold-open path now runs migrate(state) too,
    // so the Pedagogy of Desire seed migration step (1.9.3 -> 1.10.0)
    // fires on first load for new users. The pre-3a behavior returned
    // the default state untouched, which would leave a brand-new user
    // without the worked example until a saveState + reload cycle
    // promoted the default state into localStorage and a second
    // loadState ran migrate. Calling migrate on the default `state`
    // object is safe: it walks the same version chain a stored state
    // does (1.9.3 is the default), and migrate steps that are
    // version-stamp no-ops (e.g. 1.4.0 -> 1.5.0) are skipped because
    // the default SCHEMA_VERSION default literal is the ANCHOR for
    // fresh state, intentionally pinned at the earliest documented
    // schema (1.9.3) so a brand-new user walks through EVERY
    // migration step including the seed migration (e.g., the
    // Pedagogy of Desire seed at 1.9.3 → 1.10.0). Do NOT bump this
    // default literal when adding a new schema version. New
    // migration steps land in the migrate() chain only. The chain
    // does the work; the default literal stays the anchor.
    //
    // 14.2.2: per-uid keying. stateKey() now buckets the blob by uid.
    // On a signed-in user's FIRST cold-open under the new scheme, adopt
    // the legacy shared praxis_state blob into this uid's bucket, then
    // consume (null) it so a second user on the same browser can't adopt
    // the first user's data. The for-in copy intentionally inherits the
    // legacy SCHEMA_VERSION stamp (no anchor reset here) so the seed
    // ladder does NOT re-run and duplicate seeded arcs.
    var legacy = ls('praxis_state', null);
    if (legacy !== null && stateKey() !== 'praxis_state_anon') {
      var migratedLegacy = migrate(legacy);
      for (var lk in migratedLegacy) {
        if (Object.prototype.hasOwnProperty.call(migratedLegacy, lk)) {
          state[lk] = migratedLegacy[lk];
        }
      }
      sv(stateKey(), state);
      sv('praxis_state', null);
      return state;
    }
    state = migrate(state);
    return state;
  }
  var migrated = migrate(stored);
  for (var k in migrated) {
    if (Object.prototype.hasOwnProperty.call(migrated, k)) {
      state[k] = migrated[k];
    }
  }
  return state;
}

function saveState() {
  // Synchronous localStorage write -- the durability guarantee.
  // Unchanged from the pre-Firestore behavior; bulk-add's per-entry
  // saveState crash-consistency contract is preserved (a mid-import
  // tab close leaves localStorage consistent).
  var ok = sv(stateKey(), state);
  // 2.0 hardening (batch 1): localStorage is the durability guarantee, but
  // sv() returns false on a failed write (quota exceeded, or setItem throwing
  // in private mode) and every caller invokes saveState() without checking the
  // result -- so a failed local save was fully silent. Surface it through the
  // app's existing toast idiom, guarded by typeof (mirroring the getCurrentUser
  // cross-file pattern below; a no-op until views.js has defined showToast).
  // The success path is unchanged.
  if (!ok && typeof showToast === 'function') {
    showToast('Could not save your change. Your browser storage may be full or unavailable.');
  }
  // Firestore Stage 2: if a book mutation marked the flag, fire a
  // fire-and-forget per-user-doc write. localStorage is already
  // durable; the Firestore write is a best-effort remote mirror.
  // The forward references (getCurrentUser / buildUserBookDoc /
  // saveBooksToFirestore live in integrations.js, loaded after
  // state.js) resolve at call time -- saveState only runs post-
  // DOMContentLoaded, by which time integrations.js has evaluated.
  // The typeof guards mirror the existing `typeof ensureUser`
  // idiom in views.js: if integrations.js failed to load for any
  // reason, saveState still does its localStorage write and does
  // not throw.
  if (booksDirty) {
    booksDirty = false;
    var user = (typeof getCurrentUser === 'function')
      ? getCurrentUser()
      : null;
    if (user && user.uid &&
        typeof saveBooksToFirestore === 'function' &&
        typeof buildUserBookDoc === 'function') {
      var payload = buildUserBookDoc(user.uid);
      var d1aBooksSent = (typeof d1aSend === 'function') ? d1aSend('books', user.uid, payload) : null;   // D1a: measured, and its prints taken, as it is SENT
      saveBooksToFirestore(user.uid, payload, function (result) {
        if (result && result.status === 'ok') {
          console.log('saveBooksToFirestore: ok');
          if (d1aBooksSent && typeof d1aConfirmed === 'function') { d1aConfirmed('books', user.uid, d1aBooksSent); }   // D1a: confirmed only on the cloud's answer
          // P0: this snapshot is now durable on the server -- clear exactly
          // its ids from the pending-sync set (ids added AFTER the snapshot
          // stay pending so a later add is still protected).
          if (typeof clearPendingBookSync === 'function') {
            clearPendingBookSync(user.uid, payload.bookIds);
          }
        } else {
          console.warn(
            'saveBooksToFirestore: failed',
            result ? result.error : null
          );
          // P0 (Stage 3): the push failed -- re-dirty so the NEXT saveState
          // (a later mutation, or the page-hide flush) retries. pendingBookSync
          // is intentionally NOT cleared (clear only on success), so the books
          // stay protected from the REPLACE merge until they confirm.
          booksDirty = true;
          if (typeof d1aRefused === 'function') { d1aRefused(result ? result.error : null); }   // D1a: refused for size -> the second line
        }
      });
    }
  }
  if (arcsDirty) {
    arcsDirty = false;
    var arcUser = (typeof getCurrentUser === 'function')
      ? getCurrentUser()
      : null;
    if (arcUser && arcUser.uid &&
        typeof saveArcsToFirestore === 'function' &&
        typeof buildUserArcsDoc === 'function') {
      var arcPayload = buildUserArcsDoc(arcUser.uid);
      var d1aArcsSent = (typeof d1aSend === 'function') ? d1aSend('arcs', arcUser.uid, arcPayload) : null;   // D1a (see books)
      saveArcsToFirestore(arcUser.uid, arcPayload, function (result) {
        if (result && result.status === 'ok') {
          console.log('saveArcsToFirestore: ok');
          if (d1aArcsSent && typeof d1aConfirmed === 'function') { d1aConfirmed('arcs', arcUser.uid, d1aArcsSent); }
          // FX-1: this snapshot is durable -> clear exactly its ids from the
          // pending-sync set (ids created AFTER the snapshot stay protected).
          clearPendingSync('arcs', arcUser.uid, mapIdList(arcPayload.arcs));
        } else {
          console.warn(
            'saveArcsToFirestore: failed',
            result ? result.error : null
          );
          // 2.0 hardening (batch 1): mirror the books failure handler -- re-dirty
          // so the next saveState retries instead of silently dropping the write.
          arcsDirty = true;
          if (typeof d1aRefused === 'function') { d1aRefused(result ? result.error : null); }
        }
      });
      // W6.5 write-through: a freshness:"live" published arc rewrites its public
      // projection on this same save. GUARD IS CHEAP-FIRST -- republishLiveArcs
      // iterates the in-memory arc map and touches Firestore ONLY for arcs
      // flagged published===true && freshness==="live"; unpublished or frozen
      // arcs incur zero reads and zero writes here. Fire-and-forget; it never
      // calls saveState (no recursion) and never re-renders.
      // FB-1a: NOT while the arcs or the sub-theories load has not succeeded. The
      // projection is built from BOTH; on a device that has not read them it can
      // show a live arc with no finished sub-theory, and republishLiveArcs then
      // unpublishes it and deletes its public copy. With the latches able to stay
      // shut (FB-1a) this branch is also reached on every save, not only on an arc
      // edit. A call skipped here is OWED and is paid just below, at the first save
      // after both loads have succeeded. (typeof: the harnesses that load this file
      // alone have no latches.)
      if (typeof republishLiveArcs === 'function') {
        if (typeof arcsLoaded === 'undefined' || typeof subTheoriesLoaded === 'undefined' || (arcsLoaded && subTheoriesLoaded)) {
          fb1aRepublishOwed = false;
          republishLiveArcs(arcUser.uid);
        } else {
          fb1aRepublishOwed = true;
        }
      }
    }
  }
  // FB-1a: pay a republish the gate above skipped. The arcs change itself was saved
  // (or is still marked dirty) then; only its public copy is behind. The found and
  // the absent branch of the sub-theories load both call saveState with the latch
  // already open, so the debt is paid there.
  if (fb1aRepublishOwed && typeof republishLiveArcs === 'function' &&
      typeof arcsLoaded !== 'undefined' && typeof subTheoriesLoaded !== 'undefined' && arcsLoaded && subTheoriesLoaded) {
    var owedUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    fb1aRepublishOwed = false;
    if (owedUser && owedUser.uid) { republishLiveArcs(owedUser.uid); }
  }
  if (notebookDirty) {
    notebookDirty = false;
    var nbUser = (typeof getCurrentUser === 'function')
      ? getCurrentUser()
      : null;
    if (nbUser && nbUser.uid &&
        typeof saveNotebookToFirestore === 'function' &&
        typeof buildUserNotebookDoc === 'function') {
      var nbPayload = buildUserNotebookDoc(nbUser.uid);
      var d1aNotesSent = (typeof d1aSend === 'function') ? d1aSend('notebook', nbUser.uid, nbPayload) : null;   // D1a (see books)
      saveNotebookToFirestore(nbUser.uid, nbPayload, function (result) {
        if (result && result.status === 'ok') {
          console.log('saveNotebookToFirestore: ok');
          if (d1aNotesSent && typeof d1aConfirmed === 'function') { d1aConfirmed('notebook', nbUser.uid, d1aNotesSent); }
          // FB-1a (FX-1b): this snapshot is durable -> clear exactly its ids from the
          // notebook's pending-sync set (notes written AFTER the snapshot stay protected).
          clearPendingSync('notebook', nbUser.uid, mapIdList(nbPayload.notebookEntries));
        } else {
          console.warn(
            'saveNotebookToFirestore: failed',
            result ? result.error : null
          );
          // 2.0 hardening (batch 1): mirror the books failure handler -- re-dirty
          // so the next saveState retries instead of silently dropping the write.
          notebookDirty = true;
          if (typeof d1aRefused === 'function') { d1aRefused(result ? result.error : null); }
        }
      });
    }
  }
  if (subTheoriesDirty) {
    subTheoriesDirty = false;
    var stUser = (typeof getCurrentUser === 'function')
      ? getCurrentUser()
      : null;
    if (stUser && stUser.uid &&
        typeof saveSubTheoriesToFirestore === 'function' &&
        typeof buildUserSubTheoriesDoc === 'function') {
      var stPayload = buildUserSubTheoriesDoc(stUser.uid);
      var d1aSubsSent = (typeof d1aSend === 'function') ? d1aSend('subTheories', stUser.uid, stPayload) : null;   // D1a (see books)
      saveSubTheoriesToFirestore(stUser.uid, stPayload, function (result) {
        if (result && result.status === 'ok') {
          console.log('saveSubTheoriesToFirestore: ok');
          if (d1aSubsSent && typeof d1aConfirmed === 'function') { d1aConfirmed('subTheories', stUser.uid, d1aSubsSent); }
          clearPendingSync('subTheories', stUser.uid, mapIdList(stPayload.subTheories));   // FX-1
        } else {
          console.warn(
            'saveSubTheoriesToFirestore: failed',
            result ? result.error : null
          );
          // 2.0 hardening (batch 1): mirror the books failure handler -- re-dirty
          // so the next saveState retries instead of silently dropping the write.
          subTheoriesDirty = true;
          if (typeof d1aRefused === 'function') { d1aRefused(result ? result.error : null); }
        }
      });
    }
  }
  if (themesDirty) {
    themesDirty = false;
    var thUser = (typeof getCurrentUser === 'function')
      ? getCurrentUser()
      : null;
    if (thUser && thUser.uid &&
        typeof saveThemesToFirestore === 'function' &&
        typeof buildUserThemesDoc === 'function') {
      var thPayload = buildUserThemesDoc(thUser.uid);
      var d1aThemesSent = (typeof d1aSend === 'function') ? d1aSend('themes', thUser.uid, thPayload) : null;   // D1a (see books)
      saveThemesToFirestore(thUser.uid, thPayload, function (result) {
        if (result && result.status === 'ok') {
          console.log('saveThemesToFirestore: ok');
          if (d1aThemesSent && typeof d1aConfirmed === 'function') { d1aConfirmed('themes', thUser.uid, d1aThemesSent); }
          clearPendingSync('themes', thUser.uid, mapIdList(thPayload.userThemes));   // FX-1
        } else {
          console.warn(
            'saveThemesToFirestore: failed',
            result ? result.error : null
          );
          // 2.0 hardening (batch 1): mirror the books failure handler -- re-dirty
          // so the next saveState retries instead of silently dropping the write.
          themesDirty = true;
          if (typeof d1aRefused === 'function') { d1aRefused(result ? result.error : null); }
        }
      });
    }
  }
  // L4.2: the lens-offers doc, mirroring the themes block above.
  if (lensOffersDirty) {
    lensOffersDirty = false;
    var loUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    if (loUser && loUser.uid &&
        typeof saveLensOffersToFirestore === 'function' &&
        typeof buildUserLensOffersDoc === 'function') {
      var loPayload = buildUserLensOffersDoc(loUser.uid);
      saveLensOffersToFirestore(loUser.uid, loPayload, function (result) {
        if (result && result.status === 'ok') {
          console.log('saveLensOffersToFirestore: ok');
          clearPendingSync('lensOffers', loUser.uid, mapIdList(loPayload.offers));   // FX-1
        } else if (result && result.status === 'deferred') {
          // held behind the load latch (lens-contract rule 4); already re-dirtied
        } else {
          console.warn('saveLensOffersToFirestore: failed', result ? result.error : null);
          lensOffersDirty = true;   // re-dirty: the next saveState retries
        }
      });
    }
  }
  if (artifactsDirty) {
    artifactsDirty = false;
    var artUser = (typeof getCurrentUser === 'function')
      ? getCurrentUser()
      : null;
    if (artUser && artUser.uid &&
        typeof saveArtifactsToFirestore === 'function' &&
        typeof buildUserArtifactsDoc === 'function') {
      var artPayload = buildUserArtifactsDoc(artUser.uid);
      var d1aArtsSent = (typeof d1aSend === 'function') ? d1aSend('artifacts', artUser.uid, artPayload) : null;   // D1a (see books)
      saveArtifactsToFirestore(artUser.uid, artPayload, function (result) {
        if (result && result.status === 'ok') {
          console.log('saveArtifactsToFirestore: ok');
          if (d1aArtsSent && typeof d1aConfirmed === 'function') { d1aConfirmed('artifacts', artUser.uid, d1aArtsSent); }
          clearPendingSync('artifacts', artUser.uid, mapIdList(artPayload.bookArtifacts));   // FX-1
        } else {
          console.warn(
            'saveArtifactsToFirestore: failed',
            result ? result.error : null
          );
          // 2.0 hardening (batch 1 pattern): re-dirty so the next saveState
          // retries instead of silently dropping the write.
          artifactsDirty = true;
          if (typeof d1aRefused === 'function') { d1aRefused(result ? result.error : null); }
        }
      });
    }
  }
  return ok;
}

// 3.10i: rewrite leading-http:// coverUrls in a books map to https://.
// Shared by migrate()'s 1.9.1 -> 1.9.2 step (over stored.books) and
// by loadBooksFromFirestore's 'found' branch (over the remote payload
// before replace-merge into state.books). Anchored leading-position
// test via the codebase's .indexOf(prefix) === 0 idiom -- a URL that
// merely contains 'http://' deeper in the string (e.g. inside a query
// param) is left untouched. Returns true ONLY when at least one
// record was rewritten; false when the map is empty/missing, when
// every coverUrl is already https://, when coverUrl is null/empty/not
// a string, or when http:// appears at non-zero position. The boolean
// is set inside the rewrite branch -- callers use it to decide
// whether to trigger a Firestore write-back, so it must reflect
// actual changes, not loop execution. Plain function declaration (no
// strict mode in this file) makes it globally accessible to
// integrations.js, matching the markBooksDirty / ensureUser / etc.
// cross-file exposure pattern.
function normalizeCoverUrlsToHttps(booksMap) {
  var changed = false;
  if (!booksMap) return changed;
  var bid;
  for (bid in booksMap) {
    if (Object.prototype.hasOwnProperty.call(booksMap, bid)) {
      var book = booksMap[bid];
      if (book && typeof book.coverUrl === 'string' &&
          book.coverUrl.indexOf('http://') === 0) {
        book.coverUrl = 'https://' + book.coverUrl.slice(7);
        changed = true;
      }
      // AES-5a · THE DOG-EAR, healed for covers ALREADY STORED. The fetch-side
      // strips (integrations.js) only protect covers saved from now on; books
      // added before this ship keep `&edge=curl` baked into their saved URL, so
      // the fold would persist for exactly the books that showed it. This is the
      // same rewrite class this function already performs on the same field --
      // an idempotent string normalisation of coverUrl, flushed by the same
      // caller via the same `changed` flag. NOT a new write class: no new field,
      // no new record, no new save path.
      if (book && typeof book.coverUrl === 'string' &&
          book.coverUrl.indexOf('edge=curl') !== -1) {
        book.coverUrl = book.coverUrl.replace('&edge=curl', '').replace('?edge=curl', '');
        changed = true;
      }
    }
  }
  return changed;
}

// Migration hook. Reads stored.SCHEMA_VERSION and applies forward
// transforms in order before loadState merges into the live state
// object. Each step mutates 'stored' in place and bumps its version
// stamp. Unknown / future versions are passed through untouched so a
// newer client's data does not get clobbered by an older client.
function migrate(stored) {
  if (!stored.SCHEMA_VERSION) {
    stored.SCHEMA_VERSION = '1.0.0';
  }
  if (stored.SCHEMA_VERSION === '1.0.0') {
    if (!stored.notebookEntries) stored.notebookEntries = {};
    if (!stored.bookArtifacts)   stored.bookArtifacts   = {};
    if (!stored.arcs)            stored.arcs            = {};
    stored.SCHEMA_VERSION = '1.1.0';
  }
  if (stored.SCHEMA_VERSION === '1.1.0') {
    stored.SCHEMA_VERSION = '1.2.0';
  }
  if (stored.SCHEMA_VERSION === '1.2.0') {
    if (stored.users) {
      var uid;
      for (uid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, uid)) {
          if (!stored.users[uid].yumiMemory) {
            stored.users[uid].yumiMemory = { summary: '', updatedAt: 0 };
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.3.0';
  }
  if (stored.SCHEMA_VERSION === '1.3.0') {
    if (stored.users) {
      var uid;
      for (uid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, uid)) {
          if (stored.users[uid].yumiMemory) {
            if (!stored.users[uid].yumiMemory.recentTurns) {
              stored.users[uid].yumiMemory.recentTurns = [];
            }
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.4.0';
  }
  if (stored.SCHEMA_VERSION === '1.4.0') {
    // No-op on shape: yumiMemory.summary already exists from 1.3.0;
    // 1.5.0 marks the point where summarization rollover
    // operationalizes in yumi-brain.js (2.7b-ii-b). Existing summary
    // content preserved verbatim; only the version marker changes.
    stored.SCHEMA_VERSION = '1.5.0';
  }
  if (stored.SCHEMA_VERSION === '1.5.0') {
    var eid;
    if (stored.notebookEntries) {
      for (eid in stored.notebookEntries) {
        if (Object.prototype.hasOwnProperty.call(stored.notebookEntries, eid)) {
          if (stored.notebookEntries[eid] &&
              Object.prototype.hasOwnProperty.call(stored.notebookEntries[eid], 'notebookId')) {
            delete stored.notebookEntries[eid].notebookId;
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.6.0';
  }
  if (stored.SCHEMA_VERSION === '1.6.0') {
    var eid;
    if (stored.notebookEntries) {
      for (eid in stored.notebookEntries) {
        if (Object.prototype.hasOwnProperty.call(stored.notebookEntries, eid)) {
          var entry = stored.notebookEntries[eid];
          if (entry) {
            if (typeof entry.register !== 'string') {
              entry.register = 'journal';
            }
            if (typeof entry.isPrivate !== 'boolean') {
              entry.isPrivate = false;
            }
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.7.0';
  }
  if (stored.SCHEMA_VERSION === '1.7.0') {
    if (stored.users) {
      var uid;
      for (uid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, uid)) {
          if (!stored.users[uid].registerDefaults) {
            stored.users[uid].registerDefaults = {
              journal:    false,
              marginalia: false
            };
          }
        }
      }
    }
    if (stored.notebookEntries) {
      var eid2;
      for (eid2 in stored.notebookEntries) {
        if (Object.prototype.hasOwnProperty.call(stored.notebookEntries, eid2)) {
          var entry2 = stored.notebookEntries[eid2];
          if (entry2 && typeof entry2.isPrivate !== 'boolean') {
            var ownerUid = entry2.userId;
            var reg = entry2.register;
            var def = false;
            if (ownerUid &&
                stored.users &&
                stored.users[ownerUid] &&
                stored.users[ownerUid].registerDefaults &&
                typeof stored.users[ownerUid].registerDefaults[reg] === 'boolean') {
              def = stored.users[ownerUid].registerDefaults[reg];
            }
            entry2.isPrivate = def;
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.8.0';
  }
  if (stored.SCHEMA_VERSION === '1.8.0') {
    // 3.5a: state.books gains status + genre. Backfill every existing
    // record with safe defaults aligned to the add-book radio default
    // ('reading') and an empty genre string. Books created post-1.9.0
    // carry these fields from creation; the loop is a no-op on them
    // because both fields will already be the correct type.
    if (stored.books) {
      var bid;
      for (bid in stored.books) {
        if (Object.prototype.hasOwnProperty.call(stored.books, bid)) {
          var book = stored.books[bid];
          if (book) {
            if (typeof book.status !== 'string') {
              book.status = 'reading';
            }
            if (typeof book.genre !== 'string') {
              book.genre = '';
            }
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.9.0';
  }
  if (stored.SCHEMA_VERSION === '1.9.0') {
    // 3.7: state.books gains finishedAt. Stamp null on every existing
    // record so downstream readers see a present-but-null field rather
    // than undefined. The mark-finished button writes Date.now() on
    // click; everything else leaves it as null. No backfill for
    // bookArtifacts.title -- pre-3.7 there were no real Artifacts.
    if (stored.books) {
      var bid2;
      for (bid2 in stored.books) {
        if (Object.prototype.hasOwnProperty.call(stored.books, bid2)) {
          var book2 = stored.books[bid2];
          if (book2 && typeof book2.finishedAt === 'undefined') {
            book2.finishedAt = null;
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.9.1';
  }
  if (stored.SCHEMA_VERSION === '1.9.1') {
    // 3.10i: rewrite any leading-http:// coverUrl in stored.books to
    // https://. Mirrors the read-path fix at both Google Books read
    // sites in integrations.js. The helper's return value is ignored
    // here -- migrate() must not touch booksDirty (consistent with
    // every other migrate step); persistence to localStorage happens
    // via the boot loadState -> saveState pair in app.js. The
    // Firestore replace-merge replay-undo is handled separately in
    // loadBooksFromFirestore's 'found' branch (Stage 2B), which calls
    // the same helper on the remote payload and conditionally flushes
    // back when the helper returns true.
    normalizeCoverUrlsToHttps(stored.books);
    stored.SCHEMA_VERSION = '1.9.2';
  }
  if (stored.SCHEMA_VERSION === '1.9.2') {
    // 3.8: arc.bookIds / arc.entryIds move from id-string arrays to
    // {id, addedAt} object arrays. No arcs exist in any code-created
    // state (Stage 0 verified zero write sites), so this is a
    // version-bump no-op. New shape applies to writes from 3.8 forward.
    stored.SCHEMA_VERSION = '1.9.3';
  }
  if (stored.SCHEMA_VERSION === '1.9.3') {
    // Stage 5.3 Stage 3a: seed the "A Pedagogy of Desire" worked-
    // example arc + five book records. Idempotent on two layers:
    // (1) this migration step only fires when stored is exactly at
    // 1.9.3, after which the version stamp bumps to 1.10.0 and the
    // step is skipped on every subsequent load; and (2) the
    // belt-and-braces early-return checks stored.seeds.pedagogyOfDesire
    // .attempted -- protects against accidental version regression
    // (e.g. a future migration that re-writes 1.10.0 -> 1.9.3 for
    // some reason). The 'attempted' marker survives a user deleting
    // the seeded arc, so deleteArc on the seed is permanent --
    // re-seeding requires clearing localStorage entirely.
    //
    // Books go into stored.books only (NOT stored.userBooks) -- the
    // example must not pollute any user's shelf. coverUrl: null on
    // every seeded book; app.js fires fetchAndApplyCover asynchronously
    // after loadState. Null-as-retry: any future load whose seed-book
    // coverUrl is still null re-attempts the OL fetch automatically.
    //
    // The arc is owned by the sentinel userId '__praxis_seed__' so
    // it is global, not per-user. Stage 3b patches renderArcDetail's
    // user-filter check to allow seed-owned arcs through; until that
    // patch ships, the seeded arc is reachable in state but not
    // rendered by #arc/<id>. The arc's id is non-deterministic
    // (genArcId uses Date.now + random) so Stage 3b reads it from
    // stored.seeds.pedagogyOfDesire.arcId rather than hardcoding.
    //
    // Inline writes against stored.books / stored.arcs because
    // createArc / addBookToArc operate on the live `state` object,
    // not the migration-local `stored` arg. The arc shape mirrors
    // createArc's output (state.js:362-371) byte-for-byte.
    if (!stored.seeds) stored.seeds = {};
    if (!stored.seeds.pedagogyOfDesire ||
        !stored.seeds.pedagogyOfDesire.attempted) {
      if (!stored.books) stored.books = {};
      if (!stored.arcs)  stored.arcs  = {};

      var seedNow = Date.now();
      // Cleanup post-7.1B: tradition baked into seed literal so the
      // constellation renders 5 visible glyphs on fresh state without
      // a per-book user override. ensureBookFields' string-guard
      // (state.js:373-385) sees `tradition` already set and skips the
      // derive-from-genre fallback, so genre stays '' (no false
      // shelf-theme assignment) while tradition carries the intended
      // intrinsic value. Existing accounts already have tradition
      // 'unassigned' persisted -- they're unaffected by this change.
      var seedBooks = [
        { title:     'Zombie Politics and Culture in the Age of Casino ' +
                     'Capitalism',
          author:    'Henry Giroux',
          isbn:      '9781433127199',
          tradition: 'theory' },
        { title:     'Yearning: Race, Gender, and Cultural Politics',
          author:    'bell hooks',
          isbn:      '9781138821750',
          tradition: 'memoir' },
        { title:     'Hidden Potential',
          author:    'Adam Grant',
          isbn:      '9780593653142',
          tradition: 'empirical' },
        { title:     'Range: Why Generalists Triumph in a Specialized World',
          author:    'David Epstein',
          isbn:      '9780735214507',
          tradition: 'empirical' },
        { title:     'Their Eyes Were Watching God',
          author:    'Zora Neale Hurston',
          isbn:      '9780061120060',
          tradition: 'novel' }
      ];

      var seedBookIds = [];
      var si;
      for (si = 0; si < seedBooks.length; si++) {
        var sb = seedBooks[si];
        var sbid = genBookId();
        stored.books[sbid] = {
          id:         sbid,
          title:      sb.title,
          author:     sb.author,
          isbn:       sb.isbn,
          addedAt:    seedNow,
          status:     'reading',
          genre:      '',
          tradition:  sb.tradition,
          finishedAt: null,
          coverUrl:   null
        };
        seedBookIds.push(sbid);
      }

      var seedArcId = genArcId();
      var seedArc = {
        id:          seedArcId,
        userId:      '__praxis_seed__',
        title:       'A Pedagogy of Desire',
        description: 'Five books on desire as a pedagogical force — ' +
                     'what it shapes us toward when we follow it, ' +
                     'and who we become when we don\'t.',
        bookIds:     [],
        entryIds:    [],
        createdAt:   seedNow,
        updatedAt:   seedNow
      };
      var sj;
      for (sj = 0; sj < seedBookIds.length; sj++) {
        seedArc.bookIds.push({
          id:      seedBookIds[sj],
          addedAt: seedNow
        });
      }
      stored.arcs[seedArcId] = seedArc;

      stored.seeds.pedagogyOfDesire = {
        attempted: true,
        arcId:     seedArcId,
        bookIds:   seedBookIds,
        seededAt:  seedNow
      };
    }
    stored.SCHEMA_VERSION = '1.10.0';
  }
  // 5.6 sub-step 1: state.books gains tradition + traditionOverride.
  // Delegated to the ensureBookFieldsAll chokepoint so the migration
  // logic and the runtime write-path logic (Firestore merge in
  // integrations.js, new-book creation in views.js) share a single
  // source of truth. ensureBookFieldsAll is idempotent — re-running
  // it on already-migrated state is a no-op.
  if (stored.SCHEMA_VERSION === '1.10.0') {
    if (stored.books) {
      ensureBookFieldsAll(stored.books);
    }
    stored.SCHEMA_VERSION = '1.11.0';
  }
  // 9.1A: introduce the subTheories map and its schema fields.
  // Delegated to the ensureSubTheoryFieldsAll chokepoint so the
  // migration logic and future runtime write paths share a single
  // source of truth, mirroring the 1.10.0 -> 1.11.0 step.
  // ensureSubTheoryFieldsAll is idempotent — re-running on already-
  // migrated state is a no-op.
  if (stored.SCHEMA_VERSION === '1.11.0') {
    if (!stored.subTheories) stored.subTheories = {};
    ensureSubTheoryFieldsAll(stored.subTheories);
    stored.SCHEMA_VERSION = '1.12.0';
  }
  // 14.1c-fix: sub-theory ownership moves from transitive (via parent arc)
  // to a direct userId field. Backfill existing records from their parent
  // arc's owner so the new st.userId filter does not regress already-synced
  // sub-theories. Orphans left unset (were not syncing). Default literal
  // (1.9.3) is unchanged -- new users still walk the whole chain.
  if (stored.SCHEMA_VERSION === '1.12.0') {
    if (!stored.subTheories) stored.subTheories = {};
    backfillSubTheoryUserId(stored.subTheories, stored.arcs);
    stored.SCHEMA_VERSION = '1.13.0';
  }
  // 9.6a: sub-theories gain persisted x/y (number|null) for the
  // workspace layout. null = unset; renderer falls back to the radial
  // slot until a drag (9.6c) stamps a real position. Delegated to the
  // ensureSubTheoryFieldsAll chokepoint, mirroring the 1.11.0 -> 1.12.0
  // step; idempotent, so re-running is a no-op. Default literal (1.9.3)
  // unchanged -- new users still walk the whole chain.
  if (stored.SCHEMA_VERSION === '1.13.0') {
    if (!stored.subTheories) stored.subTheories = {};
    ensureSubTheoryFieldsAll(stored.subTheories);
    stored.SCHEMA_VERSION = '1.14.0';
  }
  if (stored.SCHEMA_VERSION === '1.14.0') {
    // 6.2c-pre: journal becomes private-by-default (honesty fix -- Yumi's
    // Beat E promise that the journal stays private). Two retroactive
    // moves, both touching ONLY isPrivate / the journal registerDefault:
    //   (1) flip every existing user's journal registerDefault to true so
    //       NEW journal entries are born private (ensureUser only seeds
    //       defaults when ABSENT, so an existing false would otherwise
    //       stick);
    //   (2) set isPrivate=true on every existing journal-register entry.
    // Marginalia is deliberately untouched -- it is the notes-attached-to-
    // a-book Yumi is meant to see. Idempotent via the version stamp; the
    // merge-boundary normalizer in integrations.js closes the Firestore-
    // bypass gap for remote entries that never walk migrate().
    if (stored.users) {
      var pjuid;
      for (pjuid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, pjuid) &&
            stored.users[pjuid] && stored.users[pjuid].registerDefaults) {
          stored.users[pjuid].registerDefaults.journal = true;
        }
      }
    }
    if (stored.notebookEntries) {
      var pjeid;
      for (pjeid in stored.notebookEntries) {
        if (Object.prototype.hasOwnProperty.call(stored.notebookEntries, pjeid)) {
          var pjent = stored.notebookEntries[pjeid];
          if (pjent && pjent.register === 'journal') {
            pjent.isPrivate = true;
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.15.0';
  }
  if (stored.SCHEMA_VERSION === '1.15.0') {
    // 10.3: external evidence items gain a stable refId (a fresh id) so
    // inline citation (10.2) can link an italicized external title to its
    // evidence element. Pre-10.3 externals were created with refId null;
    // backfill assigns each one an id. Idempotent two ways -- the version
    // stamp AND a null-guard, so only null/absent refIds are filled and a
    // re-run touches nothing. Books/entries are untouched: their refId is
    // the bookId/entryId and was never null.
    if (stored.subTheories) {
      var exstk;
      for (exstk in stored.subTheories) {
        if (Object.prototype.hasOwnProperty.call(stored.subTheories, exstk)) {
          var exst = stored.subTheories[exstk];
          if (exst && Array.isArray(exst.evidence)) {
            var exi;
            for (exi = 0; exi < exst.evidence.length; exi = exi + 1) {
              var exel = exst.evidence[exi];
              if (exel && exel.kind === 'external' &&
                  (typeof exel.refId !== 'string' || exel.refId.length === 0)) {
                exel.refId = genEvidenceId();
              }
            }
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.16.0';
  }
  if (stored.SCHEMA_VERSION === '1.16.0') {
    // 10.5.7: every sub-theory gains a citationPins map (lowercased phrase ->
    // evidence id) so author pin choices persist and route the read-only
    // render. Backfill {} where absent; idempotent (only sets when missing).
    // ensureSubTheoryFields also guarantees the field on every write path.
    if (stored.subTheories) {
      var cpstk;
      for (cpstk in stored.subTheories) {
        if (Object.prototype.hasOwnProperty.call(stored.subTheories, cpstk)) {
          var cpst = stored.subTheories[cpstk];
          if (cpst && (!cpst.citationPins || typeof cpst.citationPins !== 'object')) {
            cpst.citationPins = {};
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.17.0';
  }
  if (stored.SCHEMA_VERSION === '1.17.0') {
    // Stage 7 (manual themes): the user-theme overlay collection. Backfill {}
    // where absent; records are flat (id / name / userId / bookIds / stamps),
    // so no per-record field ensure is needed.
    if (!stored.userThemes) { stored.userThemes = {}; }
    stored.SCHEMA_VERSION = '1.18.0';
  }
  if (stored.SCHEMA_VERSION === '1.18.0') {
    // Notebook N-epic: three additive fields. NONE reads or writes isPrivate
    // (F5 -- the migration must not change any existing entry's visibility).
    //   (1) entry.filed (boolean): false = Inbox (untriaged capture), true =
    //       placed (a book bank, or the Journal section). Backfilled TRUE on
    //       every existing entry -- Inbox did not exist pre-epic, so no legacy
    //       entry is an untriaged capture; true keeps book-attached marginalia
    //       in its book bank and leaves Inbox empty for legacy data. (A flat
    //       false-backfill would dump every existing marginalia into Inbox.)
    //   (2) registerDefaults.question (boolean): the new third register's
    //       visibility default -- false (visible to Yumi, like marginalia).
    //   (3) profile.yumiReadsAlong (boolean): the master consent switch,
    //       default true (the pre-epic behavior -- Yumi reads visible writing).
    if (stored.notebookEntries) {
      var nfeid;
      for (nfeid in stored.notebookEntries) {
        if (Object.prototype.hasOwnProperty.call(stored.notebookEntries, nfeid)) {
          var nfent = stored.notebookEntries[nfeid];
          if (nfent && typeof nfent.filed !== 'boolean') {
            // Book-aware: journal is always placed (routes by register); a
            // non-journal note is placed (true) only if it has a book, else it
            // lands in Inbox (false). A flat true would make a bookless
            // non-journal note match NO tab (invisible). isPrivate untouched.
            nfent.filed = (nfent.register === 'journal') ? true
              : !!(nfent.bookIds && nfent.bookIds.length > 0);
          }
        }
      }
    }
    if (stored.users) {
      var nuuid;
      for (nuuid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, nuuid)) {
          var nurec = stored.users[nuuid];
          if (nurec) {
            if (nurec.registerDefaults &&
                typeof nurec.registerDefaults.question !== 'boolean') {
              nurec.registerDefaults.question = false;
            }
            if (nurec.profile &&
                typeof nurec.profile.yumiReadsAlong !== 'boolean') {
              nurec.profile.yumiReadsAlong = true;
            }
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.19.0';
  }
  if (stored.SCHEMA_VERSION === '1.19.0') {
    // Phase 1: additive bibliographic fields (pageCount, publisher, year,
    // description, rating, dateRead) backfilled onto every existing book via
    // ensureBookFieldsAll. ADDITIVE ONLY -- does NOT touch read-status
    // (existing statuses preserved per the build non-goal; status normalizes
    // on read). Idempotent (ensureBookFields only stamps missing fields).
    if (stored.books) {
      ensureBookFieldsAll(stored.books);
    }
    stored.SCHEMA_VERSION = '1.20.0';
  }
  if (stored.SCHEMA_VERSION === '1.20.0') {
    // N2b photo capture: every notebook entry gains images:[] -- an array of
    // {id, idbKey, w, h, caption} REFS only (the photo blobs live in IndexedDB,
    // never in state or the /userNotebook Firestore doc). ADDITIVE ONLY: never
    // touches isPrivate (F5) or any existing field. Idempotent -- only stamps a
    // missing / non-array images.
    if (stored.notebookEntries) {
      var nbeId;
      for (nbeId in stored.notebookEntries) {
        if (Object.prototype.hasOwnProperty.call(stored.notebookEntries, nbeId)) {
          var nbe = stored.notebookEntries[nbeId];
          if (nbe && !(nbe.images instanceof Array)) { nbe.images = []; }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.21.0';
  }
  if (stored.SCHEMA_VERSION === '1.21.0') {
    // yumi-intelligence Stage I: two additive per-user fields, both default-on-
    // absence so legacy data is never broken or silently opted in.
    //   (1) profile.yumiReaderModel (boolean): the reader-model opt-in, default
    //       FALSE -- the reader-model is strictly opt-in, so a pre-build user is
    //       NOT enrolled by the migration.
    //   (2) users[*].readerModel (object): the reader-model store, backfilled to
    //       the empty default shape { threads:[], profile:{summary,updatedAt},
    //       updatedAt }. ADDITIVE ONLY -- never touches isPrivate (F5), the
    //       profile's other fields, yumiMemory, or any existing field.
    if (stored.users) {
      var rmuid;
      for (rmuid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, rmuid)) {
          var rmrec = stored.users[rmuid];
          if (rmrec) {
            if (rmrec.profile &&
                typeof rmrec.profile.yumiReaderModel !== 'boolean') {
              rmrec.profile.yumiReaderModel = false;
            }
            if (!rmrec.readerModel || typeof rmrec.readerModel !== 'object') {
              rmrec.readerModel = { threads: [], profile: { summary: '', updatedAt: 0 }, updatedAt: 0 };
            }
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.22.0';
  }
  if (stored.SCHEMA_VERSION === '1.22.0') {
    // yumi-intelligence Stage III: one additive per-user field, default-on-
    // absence so legacy data is never broken or silently opted in.
    //   profile.yumiWebGrounding (boolean): the live-web grounding opt-in,
    //   default FALSE -- reaching outside the app is a distinct consent, so a
    //   pre-build user is NOT enrolled by the migration. Lives in profile{} so
    //   it mirrors via /userProfiles next to yumiReaderModel. ADDITIVE ONLY --
    //   never touches isPrivate (F5), readerModel, or any existing field.
    if (stored.users) {
      var wguid;
      for (wguid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, wguid)) {
          var wgrec = stored.users[wguid];
          if (wgrec && wgrec.profile &&
              typeof wgrec.profile.yumiWebGrounding !== 'boolean') {
            wgrec.profile.yumiWebGrounding = false;
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.23.0';
  }
  if (stored.SCHEMA_VERSION === '1.23.0') {
    // Alive Yumi: two additive per-user voice prefs, default-on-absence so
    // legacy data is never broken or silently opted in.
    //   profile.voiceOn (boolean): TTS read-aloud opt-in, default FALSE.
    //   profile.talkMode (string): 'push-to-talk' (default) | 'hands-free'.
    // Live in profile{} so they mirror via /userProfiles next to
    // yumiWebGrounding. ADDITIVE ONLY -- never touches any existing field.
    if (stored.users) {
      var vouid;
      for (vouid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, vouid)) {
          var vorec = stored.users[vouid];
          if (vorec && vorec.profile) {
            if (typeof vorec.profile.voiceOn !== 'boolean') {
              vorec.profile.voiceOn = false;
            }
            if (vorec.profile.talkMode !== 'push-to-talk' &&
                vorec.profile.talkMode !== 'hands-free') {
              vorec.profile.talkMode = 'push-to-talk';
            }
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.24.0';
  }
  if (stored.SCHEMA_VERSION === '1.24.0') {
    // Portrait Stage 1: one additive per-user field, default-on-absence so
    // legacy data is never broken or silently populated.
    //   profile.values (array of strings): the reader's DECLARED values (the
    //   account "stones"), default []. Declared, never inferred -- Yumi does not
    //   write here. Lives in profile{} so it mirrors via /userProfiles next to
    //   talkMode. ADDITIVE ONLY -- never touches any existing field.
    if (stored.users) {
      var pvuid;
      for (pvuid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, pvuid)) {
          var pvrec = stored.users[pvuid];
          if (pvrec && pvrec.profile &&
              !(pvrec.profile.values instanceof Array)) {
            pvrec.profile.values = [];
          }
        }
      }
    }
    stored.SCHEMA_VERSION = '1.25.0';
  }
  // Stage 2 (shelf categories): state.books gains category + rawCategories.
  // Delegated to the ensureBookFieldsAll chokepoint -- the same single source
  // of truth the Firestore merge and new-book creation use -- so the migration
  // and runtime write paths never drift. Idempotent: a re-run is a no-op.
  if (stored.SCHEMA_VERSION === '1.25.0') {
    if (stored.books) {
      ensureBookFieldsAll(stored.books);
    }
    stored.SCHEMA_VERSION = '1.26.0';
  }
  if (stored.SCHEMA_VERSION === '1.26.0') {
    // W12 S10: complete the "A Pedagogy of Desire" worked example. The 1.9.3->
    // 1.10.0 step seeded the arc + 5 books; this step adds the sub-theories,
    // marginalia + journal notes, and the finished-piece artifact -- all under
    // the same '__praxis_seed__' sentinel, written INLINE (createSubTheory /
    // captureNote / ensureOneArtifact stamp the live uid, so they cannot mint
    // seed-owned content). Pure-local like the arc: every Firestore build
    // filters userId===uid, so none of this ever syncs; no rules change. Books
    // and arc are EXTENDED, never rewritten -- notes/sub-theories/artifact
    // attach to the existing seed ids read from stored.seeds.pedagogyOfDesire.
    // Idempotent on two layers: the version stamp (fires once at 1.26.0) and
    // the pod.contentSeeded guard (survives a version regression).
    var pod = stored.seeds && stored.seeds.pedagogyOfDesire;
    if (pod && pod.arcId && pod.bookIds && pod.bookIds.length === 5 && !pod.contentSeeded) {
      if (!stored.subTheories)     stored.subTheories     = {};
      if (!stored.notebookEntries) stored.notebookEntries = {};
      if (!stored.bookArtifacts)   stored.bookArtifacts   = {};
      var podNow = Date.now();
      var podArcId = pod.arcId;
      var podBk = pod.bookIds; // [0]Giroux [1]hooks [2]Grant [3]Epstein [4]Hurston

      // --- Marginalia notes (register 'marginalia', book-scoped, visible) ---
      var podMarg = [
        { b: 0, t: 'The zombie is the anti-becoming — a public life that consumes and moves but does not think or feel, the opposite of a self coming awake. Giroux\'s move is to insist this deadening is manufactured, a politics, not an accident.' },
        { b: 0, t: 'His "disimagination machine" names the systems that make imagining otherwise feel impossible. Every other book in this arc is, in its way, a refusal of that machine. Desire begins where its grip slips.' },
        { b: 1, t: 'hooks\'s "homeplace": the home as a site of resistance and repair, not retreat. Desire for home is desire for a place to become. Repair is not the opposite of struggle — it is what struggle is for.' },
        { b: 1, t: 'She insists yearning can be shared — that longing crosses race and class and can become a meeting ground. This is the seed of the arc\'s whole method: different people, the same ache, held in one conversation.' },
        { b: 2, t: 'Grant\'s core move — talent is a starting point, not a destiny — is true, but it needs Giroux to be more than comforting. Disposability is a system deciding in advance who has potential. Grant tells you potential is buildable; Giroux tells you who is systematically denied the building.' },
        { b: 2, t: 'Hold his "scaffolding" next to hooks\'s "homeplace": both are structures that let a self grow. One is psychological, one is political. The arc needs both.' },
        { b: 3, t: 'Epstein\'s "match quality" — the fit between who you are and what you do, often found only after wandering — reframes becoming as a search rather than a straight line. You do not optimize toward a self; you find one by roaming.' },
        { b: 3, t: 'The arc is an Epstein argument made literal: knowledge built across traditions rather than down one. Breadth as the condition under which desire can even find its object — you cannot want what you have never been allowed to encounter.' },
        { b: 4, t: 'The pear tree: Janie\'s first awakening to desire is bodily — imagined through the bee and the blossom — desire as knowledge before it is language. This is Lorde\'s erotic in a single image (see Sub-theory 2).' },
        { b: 4, t: 'The horizon: the far edge Janie refuses to stop reaching for is the central question in one figure — the possibility she will not let anyone shrink. The novel opens on it, too: "Ships at a distance have every man\'s wish on board." Desire as the ship that may or may not come in, held onto regardless.' },
        { b: 4, t: 'Janie becomes herself through the marriages, the hurricane, the loss of Tea Cake, the trial — not despite the pain but through it. This is Sub-theory 3 rendered in fiction, which is why the novel anchors the arc.' }
      ];
      var podMargIds = [];
      var pmi;
      for (pmi = 0; pmi < podMarg.length; pmi = pmi + 1) {
        var pmid = genEntryId();
        stored.notebookEntries[pmid] = {
          id: pmid, userId: '__praxis_seed__', register: 'marginalia',
          isPrivate: false, body: podMarg[pmi].t,
          bookIds: [ podBk[podMarg[pmi].b] ], arcIds: [], images: [],
          filed: true, createdAt: podNow, updatedAt: podNow
        };
        podMargIds.push(pmid);
      }

      // --- Journal notes (register 'journal', book-scoped, private default) ---
      var podJour = [
        { b: 0, t: 'The sharpest use of Giroux for me is diagnostic: where in my own building does a student\'s, a colleague\'s, or my own imagination get quietly told what is realistic? Those small foreclosures are the machine running at the scale I actually touch — and the place this arc stops being theory and becomes Monday.' },
        { b: 1, t: 'I keep returning to the idea that longing is a starting point for solidarity, not just a private feeling. If I take that seriously, my classroom is not a place to manage students\' wants but a place to legitimize them — to treat what my kids yearn for as the beginning of thought rather than a distraction from it.' },
        { b: 2, t: 'The honest tension for me: I love Grant\'s optimism and I distrust where it can land. Read alone it can become bootstraps. Read through this arc it becomes a demand — that a just school would scaffold everyone\'s potential, not celebrate the few who scaffolded their own.' },
        { b: 3, t: 'Range gives me permission for the shape of my own mind — the wandering across theory and fiction and psychology that I used to treat as a lack of focus. This arc is proof the wandering was the method all along.' },
        { b: 4, t: 'Janie\'s insistence on her own horizon is the standard I want to teach toward — not "know your limits" but "refuse the fence someone drew and keep your eyes on the far edge." Everything I believe about teaching is in whether I help a kid do that or talk them out of it.' }
      ];
      var podJourIds = [];
      var pji;
      for (pji = 0; pji < podJour.length; pji = pji + 1) {
        var pjid = genEntryId();
        stored.notebookEntries[pjid] = {
          id: pjid, userId: '__praxis_seed__', register: 'journal',
          isPrivate: true, body: podJour[pji].t,
          bookIds: [ podBk[podJour[pji].b] ], arcIds: [], images: [],
          filed: true, createdAt: podNow, updatedAt: podNow
        };
        podJourIds.push(pjid);
      }

      // Hurston marginalia used as sub-theory evidence (content: pear-tree "see
      // Sub-theory 2"; struggle "Sub-theory 3 rendered in fiction"). Hurston's
      // three marginalia are the last pushed: indices 8,9,10.
      var podPear = podMargIds[8];
      var podStruggle = podMargIds[10];

      // --- Sub-theories: generate ids first so linkedSubTheories can wire ---
      var podS1 = genSubTheoryId();
      var podS2 = genSubTheoryId();
      var podS3 = genSubTheoryId();
      var podS4 = genSubTheoryId();
      var podEv = function (kind, refId, exTitle, exAuthor) {
        return {
          id: genEvidenceId(), kind: kind, refId: refId,
          external: (kind === 'external') ? { title: exTitle, author: exAuthor } : null,
          quote: '', annotation: '', addedAt: podNow
        };
      };
      var podMkSt = function (id, header, body, evidence, attached, linked) {
        return {
          id: id, arcId: podArcId, userId: '__praxis_seed__',
          header: header, bodyPublic: body, bodyIntellectual: '',
          evidence: evidence, attachedMarginalia: attached,
          linkedSubTheories: linked, citationPins: {},
          status: 'published', format: '', publishedAt: podNow,
          x: null, y: null, createdAt: podNow, updatedAt: podNow
        };
      };

      stored.subTheories[podS1] = podMkSt(podS1,
        'Desire as Political Refusal',
        'A social order governs people in part by governing what they are allowed to want. It sets the horizon of the possible and calls everything past it unrealistic, immature, or naive. In that setting, desire that exceeds the permitted is not private feeling — it is refusal. To want what the system has declared impossible for someone like you is to reject the map it drew of your life. Wanting becomes the first political act.\n\nKelley grounds this. In Freedom Dreams he treats the radical imagination as the wellspring of movements: freedom is dreamed before it is built, and the dreaming is not decoration but the source. Lorde sharpens it to the body — the erotic, our deep knowledge of what genuinely satisfies, is a form of power the dominant order teaches us to distrust; reclaiming it, refusing to live numbed to our own wanting, is political work. Love carries it into schools: the demand to thrive, not merely survive, is itself a refusal of institutions built to grind mattering out of children. And Giroux names what refusal is up against — a culture engineered to make imagining otherwise feel impossible.\n\nThe pedagogical turn is the point. Refusal here is not tantrum and it is not despair. It is the first thing a liberatory teacher cultivates — in themselves and in their students — the capacity to want beyond the given, and to treat that wanting as legitimate knowledge rather than a problem to be managed. Lorde\'s warning haunts the whole sub-theory: "the master\'s tools will never dismantle the master\'s house." A desire borrowed from the system that caged you cannot free you; the refusal has to reach for something the system did not issue.',
        [ podEv('external', null, 'Freedom Dreams', 'Robin D.G. Kelley'),
          podEv('external', null, 'Uses of the Erotic', 'Audre Lorde'),
          podEv('external', null, 'We Want to Do More Than Survive', 'Bettina Love'),
          podEv('book', podBk[0]) ],
        [], [ podS2 ]);

      stored.subTheories[podS2] = podMkSt(podS2,
        'Eros in the Classroom',
        'hooks argues that education has tried to sever the mind from the body and passion from thought — to produce a bloodless classroom where the teacher is a delivery mechanism and the students are containers. That severing is not neutral; it kills the very thing that makes learning transformative. Eros — passion, care, the whole embodied self, the willingness to be moved — is not a distraction from rigorous teaching. It is the condition of it. Education becomes what she calls "the practice of freedom" only when the people in the room are permitted to be fully present, desiring, and alive.\n\nThis is the same insight as Lorde\'s erotic, moved into the classroom. For Lorde the erotic is a source of energy and honesty the institution wants suppressed, because a suppressed person is easier to manage; it is not the pornographic (sensation without feeling) but its opposite — feeling that refuses to be numbed. To teach with eros is to bring desire back into the room as a force for becoming: to let students want their own education, and to let yourself want theirs.\n\nThe link to the arc\'s question is direct. If desire is the engine of becoming, then a pedagogy that suppresses desire cannot help anyone become. Eros in the classroom is desire refusing to be schooled out of learning — and it is the daily, sustainable form of the political refusal in Sub-theory 1, small enough to practice every period, radical enough to change what a classroom is for.',
        [ podEv('external', null, 'Teaching to Transgress', 'bell hooks'),
          podEv('external', null, 'Uses of the Erotic', 'Audre Lorde'),
          podEv('entry', podPear) ],
        [ podPear ], [ podS1, podS3 ]);

      stored.subTheories[podS3] = podMkSt(podS3,
        'Pain and Struggle on the Path of Liberation',
        'The dominant culture hands us a comfortable, pre-furnished picture of the world — a "metaspace" that tells us what is real, what is possible, and who we are, so that we never have to build any of it ourselves. This sub-theory\'s claim is that the pain of being pulled out of that comfort is not the threat to the self — it is the condition under which a real self gets built. The tensions that remove us from the hegemonic comfort zone, rather than places to flee, are where our deepest authenticity and our self-actualization become possible.\n\nPalmer makes the same case at the level of knowing itself, and gives it its sharpest language. He names two ways of staying safe. Objectivism keeps the knower at a controlling distance and reduces what is known to an object to be mastered — this is the "imperialism," knowledge as domination. Subjectivism, or relativism, retreats the other direction into it is only my private truth, where nothing is really at stake and nothing can change you. Both are comfortable precisely because neither costs you anything. Palmer\'s third way — knowing as troth, as love, as obedience to the reality of the other — is generative exactly because it changes the knower. You have to be willing to be undone a little. The transformation lives on the far side of a real cost. That is desire and becoming in the register of epistemology: the comfort is the trap, and you become yourself only by letting what you encounter change you, which hurts.\n\nThe distinction that makes this defensible, not romantic. This is not "suffering is redemptive." Critical pedagogy is rightly allergic to that, because it can valorize imposed suffering and slide into bootstraps logic. The claim is narrower and truer: it is the chosen, conscientizing struggle of leaving hegemonic comfort — Freire\'s kind of pain, the ache of seeing clearly — that is generative, not pain as such. Imposed suffering deforms; chosen struggle forms. Naming that line explicitly is what keeps the sub-theory from being read as the thing it is not.\n\nThe grounding. I did not learn this from Palmer first — I learned it in my first years teaching at Miami Northwestern, and found Palmer later putting words to it. I arrived with a picture of what a good teacher was and what a classroom was supposed to feel like — a picture I had been handed and never had to build, and so had never had to question. That picture did not survive contact. The gap between what I expected and what was actually in front of me pulled the floor out from under the comfortable version of myself I had walked in as. It would have been easier to protect that self, to blame the kids or the building or the odds, to retreat into either the objectivism of "I know how this is supposed to go" or the relativism of "everyone has their own truth and mine is fine." What I did instead — what the work demanded — was let the comfortable self come apart. The teacher I actually became, and the sense of purpose that has organized everything since, was forged in exactly the disorientation I would have avoided if I could. The pain was not the obstacle to becoming a teacher. It was the making of one.',
        [ podEv('external', null, 'To Know as We Are Known', 'Parker Palmer'),
          podEv('entry', podStruggle) ],
        [ podStruggle ], [ podS2, podS4 ]);

      stored.subTheories[podS4] = podMkSt(podS4,
        'Radical Self-Actualization',
        'If refusal, eros, and struggle are the path, this is where the path arrives. The arc\'s account of self-actualization is deliberately not the liberal one — not the individualist self-improvement the popular-press books can imply on their own. It is a radical self-actualization: coming into one\'s fullest self as a political and communal act, not a private optimization.\n\nThis is where Grant and Epstein finally do their real work in the arc. Read alone, "hidden potential" and "range" are self-help. Read through Giroux and hooks and Love, they become questions about liberation. Potential is no longer an individual asset to maximize but something a just world would scaffold for everyone; the arc turns Grant\'s psychology into Love\'s politics — from you can build your potential to a free society builds everyone\'s. Range stops being a career hack and becomes the freedom to grow across the whole of who you are, unbounded by the single track the system assigned — Epstein\'s breadth married to Kelley\'s freedom dreams. The arc does not reject the optimistic books. It reclaims their optimism from bootstraps and gives it a politics.\n\nRadical self-actualization, then, is what desire is for — not endless wanting, but becoming most fully oneself in a way that also refuses the order that tried to prevent it. It is Janie pulling in her horizon: a self she was told was not for her, built anyway, out of desire that would not shrink to the size she was handed. The arc\'s spine, in one line: desire → refusal → eros → struggle → a self the given world did not plan for.',
        [ podEv('book', podBk[2]), podEv('book', podBk[3]) ],
        [], [ podS3 ]);

      // --- Artifact on Their Eyes Were Watching God (book 4) ---
      var podArtKey = artifactKey('__praxis_seed__', podBk[4]);
      stored.bookArtifacts[podArtKey] = {
        userId: '__praxis_seed__', bookId: podBk[4],
        title: 'On Their Eyes Were Watching God, and the horizon',
        body: 'Janie Crawford spends the whole novel wanting something the people around her keep telling her is not for her — a love that meets her as an equal, a voice that is her own, a life measured against the far edge of what is possible rather than the near fence of what is allowed. The novel knows from its first line that this is what it is about: "Ships at a distance have every man\'s wish on board." Janie\'s ship is the self she can already feel under the pear tree before she has the words for it. She reaches it, but never cleanly, and never without cost — three marriages, a hurricane, and the loss of the one love that answered her teach her what it costs to keep wanting what she wants.\n\nWhat makes the novel the heart of this arc is that Janie does not become herself despite the pain. She becomes herself through it. The losses are not detours from her becoming; they are its ground. By the end, when she draws the horizon in like a great fish-net, she has not been given a self. She has built one, out of desire that refused to shrink to the size she was handed.\n\nThat is the arc\'s whole question in one woman: desire as the pull toward a self not permitted, becoming as what happens when you are willing to pay for it. Every sub-theory in this arc — the refusal, the eros, the struggle, the self on the far side — is already alive in Janie before a single theorist names it.',
        createdAt: podNow, updatedAt: podNow
      };

      // --- Bookkeeping: EXTEND stored.seeds.pedagogyOfDesire, never replace ---
      pod.contentSeeded   = true;
      pod.subTheoryIds    = [ podS1, podS2, podS3, podS4 ];
      pod.entryIds        = podMargIds.concat(podJourIds);
      pod.artifactKeys    = [ podArtKey ];
      pod.contentSeededAt = podNow;
    }
    stored.SCHEMA_VERSION = '1.27.0';
  }
  if (stored.SCHEMA_VERSION === '1.27.0') {
    // R7 (book detail): additive per-book fields categoryOverride ('') + movedMe
    // (false) backfilled onto every existing book via the ensureBookFieldsAll
    // chokepoint. ADDITIVE ONLY; idempotent (ensureBookFields only stamps missing
    // fields). Anchor literal (1.9.3) stays pinned; the chain does the work.
    if (stored.books) {
      ensureBookFieldsAll(stored.books);
    }
    stored.SCHEMA_VERSION = '1.28.0';
  }
  if (stored.SCHEMA_VERSION === '1.28.0') {
    // R8 (values): additive per-object valueMarks:[] backfilled onto every
    // existing book / arc / sub-theory via the ensure*FieldsAll chokepoints. Those
    // same chokepoints run on the integrations.js Firestore merge (books :787,
    // arcs :221, subTheories :278), so the field is merge-safe too. ADDITIVE ONLY;
    // idempotent (ensure*Fields only stamps a missing/mistyped field). Anchor
    // literal (1.9.3) stays pinned; the chain does the work.
    if (stored.books)       { ensureBookFieldsAll(stored.books); }
    if (stored.arcs)        { ensureArcFieldsAll(stored.arcs); }
    if (stored.subTheories) { ensureSubTheoryFieldsAll(stored.subTheories); }
    stored.SCHEMA_VERSION = '1.29.0';
  }
  if (stored.SCHEMA_VERSION === '1.29.0') {
    // R9a (AM8): additive profile.statement:'' backfilled onto every existing user
    // profile. Profile has no ensure*FieldsAll chokepoint (it flows through
    // ensureUser / getProfile / setProfile), so this backfill iterates
    // stored.users directly. The Firestore-merge twin is carried by integrations.js
    // (the load-merge setProfile default + the write .set() list), so a doc synced
    // from a legacy client that bypasses migrate() is stamped too. ADDITIVE ONLY;
    // idempotent (stamps only a missing/mistyped field). Anchor literal (1.9.3)
    // stays pinned; the chain does the work.
    if (stored.users) {
      var pfUid;
      for (pfUid in stored.users) {
        if (Object.prototype.hasOwnProperty.call(stored.users, pfUid) &&
            stored.users[pfUid] && stored.users[pfUid].profile &&
            typeof stored.users[pfUid].profile.statement !== 'string') {
          stored.users[pfUid].profile.statement = '';
        }
      }
    }
    stored.SCHEMA_VERSION = '1.30.0';
  }
  return stored;
}

console.log('state.js loaded');
