// =====================================================================
// yumi-ui.js -- Yumi chat panel UI
// Stage 2.3: chat panel scaffold. Empty state with rotating greeting,
// message list area, input field + send (logs only), inert voice
// button, Cmd/Ctrl+J toggle, persistent floating toggle button.
// No brain wiring, no proxy call, no real voice input -- those land
// in 2.4 and beyond.
// =====================================================================

'use strict';

var YUMI_GREETINGS = [
  'Good to see you again. Nice to be here with you.',
  'It is nice to be in your presence today.',
  'What theory have you made since our last talk?',
  'It is nice to be in your presence today. What theory have you made since our last talk?',
  'It is nice to be in your presence today. What are you reading right now — not what you should be, what is actually open?'
];

var YUMI_PANEL_ID  = 'yumi-panel';
var YUMI_BLOOM_ID  = 'yumi-bloom';
var YUMI_PANEL_BLOOM_ID = 'yumi-panel-bloom';
var YUMI_INPUT_ID  = 'yumi-input';
var YUMI_BODY_ID   = 'yumi-panel-body';

var yumiPanelEl    = null;
var yumiLensViewEl = null;   // L4.3: the say-back overlay inside the panel
var yumiInputRowEl = null;   // L4.3: the chat input row (hidden while a lens is pinned)
var yumiSayBack    = null;   // L4.3: the pinned say-back, in memory until Keep it
var yumiBloomEl    = null;
var yumiPanelBloomEl = null;
var yumiInputEl    = null;
var yumiBodyEl     = null;
var yumiSendBtnEl  = null;
var yumiMicBtnEl   = null;
var yumi_request_in_flight = false;
var yumi_handsfree_active = false;
var _voiceController = null;

function isYumiPanelOpen() {
  return ls('praxis_yumi_open', false) === true;
}

// 6.2c: the Yumi panel is a fixed bottom-right overlay (z-9998). On an arc's
// constellation Web view it parks over the sub-theory marks and swallows
// Connect clicks (a click resolves to the panel, handleConnectClick disarms).
// Onboarding parked it two ways -- auto-open and the persisted praxis_yumi_open
// flag it sets. Rule: never PARK the panel over the constellation. While an arc
// route is active the panel stays closed; the toggle is untouched, so the user
// can still open Yumi there deliberately -- this only suppresses a panel carried
// in from a prior page / the persisted flag / onboarding.
function isArcRoute() {
  return location.hash.indexOf('#arc/') === 0;
}

function suppressYumiOnArc() {
  if (isArcRoute() && yumiPanelEl) {
    yumiPanelEl.classList.remove('yumi-panel-open');
  }
}

function pickYumiGreeting() {
  if (YUMI_GREETINGS.length <= 1) {
    return YUMI_GREETINGS[0] || '';
  }
  var last = ls('praxis_yumi_last_greeting_idx', -1);
  var next = Math.floor(Math.random() * YUMI_GREETINGS.length);
  while (next === last) {
    next = Math.floor(Math.random() * YUMI_GREETINGS.length);
  }
  sv('praxis_yumi_last_greeting_idx', next);
  return YUMI_GREETINGS[next];
}

// =====================================================================
// THE Yumi GLYPH (Umebloom crest) -- the ONE static Yumi mark, shared by
// every surface the animated nav Bloom cannot reach: the favicon
// (assets/icon.svg, a literal-hex twin kept in sync), the lens-panel
// header, the in-flight "thinking" line, proposed-lens cards, adopted-
// lens cards, and the chat empty-state greeting. Design-locked geometry
// (viewBox 0 0 100 100): a --br-deep ring, five --gold petals at 72-deg
// steps, a --gold-light core. Token rule: NO literal hex -- colours are
// var(--token), or currentColor when mono is true so the surface owns
// the colour. size is the rendered px (width == height; default 28).
// This function is the single in-app source of the glyph markup -- no
// other surface inlines its own copy.
// =====================================================================
var YUMI_GLYPH_PETAL =
  'M50,38 C40,34 36,18 43,10 Q47,7 50,12 Q53,7 57,10 C64,18 60,34 50,38 Z';
var YUMI_GLYPH_ROT = [0, 72, 144, 216, 288];

function yumiGlyph(size, mono) {
  var px = (size && size > 0) ? size : 28;
  var ringFill  = mono ? 'currentColor' : 'var(--br-deep)';
  var petalFill = mono ? 'currentColor' : 'var(--gold)';
  var coreFill  = mono ? 'currentColor' : 'var(--gold-light)';
  var petals = '';
  var i;
  for (i = 0; i < YUMI_GLYPH_ROT.length; i++) {
    petals = petals +
      '<path d="' + YUMI_GLYPH_PETAL + '" fill="' + petalFill +
      '" transform="rotate(' + YUMI_GLYPH_ROT[i] + ' 50 50)"/>';
  }
  return '<svg class="yumi-glyph" viewBox="0 0 100 100" width="' + px +
    '" height="' + px + '" focusable="false" aria-hidden="true">' +
    '<circle cx="50" cy="50" r="46" fill="none" stroke="' + ringFill +
    '" stroke-width="2.4"/>' + petals +
    '<circle cx="50" cy="50" r="11" fill="' + coreFill + '"/>' +
    '</svg>';
}

// One-time stylesheet for the shared glyph -- injected from JS (not
// components.css) to hold this build's blast radius to yumi-ui.js +
// assets/icon.svg + sw.js. Colour stays in the SVG token fills; this only
// carries layout helpers + a reduced-motion-safe "thinking" pulse (under
// prefers-reduced-motion: reduce the keyframes rule is absent, so the crest
// stays static). No hex.
var yumiGlyphStyleDone = false;
function ensureGlyphStyle() {
  if (yumiGlyphStyleDone || document.getElementById('praxis-yumi-glyph-style')) {
    yumiGlyphStyleDone = true;
    return;
  }
  var st = document.createElement('style');
  st.id = 'praxis-yumi-glyph-style';
  // .yumi-empty is flex (row by default); the 5th-surface crest must stack
  // ABOVE the greeting, so this flips that one container to a column (its
  // only children are the crest block + the greeting). Runtime-appended, so
  // it wins over the linked components.css at equal specificity.
  st.textContent =
    '.yumi-glyph-host{display:inline-flex;vertical-align:middle;line-height:0}' +
    '.yumi-glyph-lead{margin-right:.5em}' +
    '.yumi-glyph-block{display:flex;justify-content:center;margin-bottom:.55em}' +
    '.yumi-empty{flex-direction:column}' +
    '@media (prefers-reduced-motion: no-preference){' +
    '@keyframes praxisGlyphPulse{0%,100%{opacity:1}50%{opacity:.55}}' +
    '.yumi-glyph-pulse{animation:praxisGlyphPulse 1.6s ease-in-out infinite}}';
  (document.head || document.documentElement).appendChild(st);
  yumiGlyphStyleDone = true;
}

// DOM convenience: a host span carrying the shared glyph at the given size,
// plus any extra classes. Every in-app surface builds its mark through this
// so the glyph markup has exactly one source. Decorative: aria-hidden host.
function yumiGlyphNode(size, extraClass) {
  ensureGlyphStyle();
  var host = document.createElement('span');
  host.className = extraClass ? ('yumi-glyph-host ' + extraClass) : 'yumi-glyph-host';
  host.setAttribute('aria-hidden', 'true');
  host.innerHTML = yumiGlyph(size, false);
  return host;
}

function renderYumiEmptyState() {
  if (!yumiBodyEl) { return; }
  var greeting = pickYumiGreeting();
  yumiBodyEl.innerHTML = '';
  var wrap = document.createElement('div');
  wrap.className = 'yumi-empty';
  // 5th surface: the shared crest sits above the rotating greeting -- the
  // static Yumi mark for the chat empty state (Bloom is the nav FAB, which
  // cannot reach inside the panel body).
  wrap.appendChild(yumiGlyphNode(32, 'yumi-glyph-block'));
  var line = document.createElement('div');
  line.className = 'yumi-greeting';
  line.textContent = greeting;
  wrap.appendChild(line);
  yumiBodyEl.appendChild(wrap);
}

// F-PX1 Stage 1f: the signed-out sign-in prompt for the Yumi panel body. Reuses
// the shared buildSignedOutPrompt idiom (views.js) that the Shelf / Notebook /
// Search already render in-place. typeof-guarded because views.js loads AFTER
// yumi-ui.js -- the call only fires at interaction time, when it is defined.
function renderYumiSignedOut() {
  if (!yumiBodyEl) { return; }
  yumiBodyEl.innerHTML = '';
  if (typeof buildSignedOutPrompt === 'function') {
    yumiBodyEl.appendChild(buildSignedOutPrompt(
      'Yumi is private',
      'Sign in to think with Yumi — she reads along with your books, your notes, and the arcs you build.'
    ));
  } else {
    var wrap = document.createElement('div');
    wrap.className = 'yumi-empty';
    var line = document.createElement('div');
    line.className = 'yumi-greeting';
    line.textContent = 'Sign in to think with Yumi.';
    wrap.appendChild(line);
    yumiBodyEl.appendChild(wrap);
  }
}

function renderUserMessage(text) {
  if (!yumiBodyEl) { return; }
  // Wave 7 A5: a quiet mono "You" eyebrow above the right-aligned bubble (mock .msg.you .who).
  var wrap = document.createElement('div');
  wrap.className = 'yumi-msg-userwrap';
  var who = document.createElement('div');
  who.className = 'yumi-msg-who';
  who.textContent = 'You';
  wrap.appendChild(who);
  var msg = document.createElement('div');
  msg.className = 'yumi-msg yumi-msg-user';
  msg.textContent = text;
  wrap.appendChild(msg);
  yumiBodyEl.appendChild(wrap);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

// yumi-intelligence Stage III: the live-web grounding indicator. Builds the two
// quiet chips (web source + optional reader-model theme) + an honest source line
// that sits ABOVE Yumi's reply. DOM-safe by construction: all text via
// textContent / createTextNode; the source link's href is validated to http(s)
// only (rel noopener/nofollow) -- web-derived strings are NEVER innerHTML'd. The
// chip shows ONLY when web actually ran (grounding.web present). Returns a node.
function buildGroundingChips(grounding) {
  var wrap = document.createElement('div');
  var chips = document.createElement('div');
  chips.className = 'ground-chips';
  var webChip = document.createElement('span');
  webChip.className = 'ground-chip web';
  var wdot = document.createElement('span');
  wdot.className = 'gdot';
  webChip.appendChild(wdot);
  webChip.appendChild(document.createTextNode(' informed by a current source'));
  chips.appendChild(webChip);
  if (grounding && grounding.theme) {
    var themeChip = document.createElement('span');
    themeChip.className = 'ground-chip theme';
    var tdot = document.createElement('span');
    tdot.className = 'gdot';
    themeChip.appendChild(tdot);
    themeChip.appendChild(document.createTextNode(' drawn from a theme you keep returning to'));
    chips.appendChild(themeChip);
  }
  wrap.appendChild(chips);
  var src = document.createElement('p');
  src.className = 'ground-source';
  var web = (grounding && grounding.web) ? grounding.web : {};
  var title = (typeof web.title === 'string' && web.title.replace(/^\s+|\s+$/g, '') !== '')
    ? web.title : 'a current source';
  src.appendChild(document.createTextNode('Source — '));
  var url = (typeof web.url === 'string' && /^https?:\/\//i.test(web.url)) ? web.url : '';
  if (url !== '') {
    var a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer nofollow';
    a.textContent = title;
    src.appendChild(a);
  } else {
    var em = document.createElement('em');
    em.textContent = title;
    src.appendChild(em);
  }
  src.appendChild(document.createTextNode('. Yumi referenced it to angle the question, not to answer it.'));
  wrap.appendChild(src);
  return wrap;
}

function renderYumiMessage(text, grounding, opts) {
  if (!yumiBodyEl) { return; }
  // Stage III: prepend the grounding chip ONLY when web actually informed this
  // move (grounding.web present). All other render paths pass no grounding.
  if (grounding && grounding.web) {
    yumiBodyEl.appendChild(buildGroundingChips(grounding));
  }
  var msg = document.createElement('div');
  msg.className = 'yumi-msg yumi-msg-yumi';
  msg.textContent = text;
  yumiBodyEl.appendChild(msg);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
  // Voice-out (opt-in): speak ONLY the gated normal-chat line (opts.speak) AND
  // only when the reader has voice on. Replayed history, onboarding, acks and
  // move surfaces pass no speak flag, so they are never spoken; a gate-
  // suppressed reply never reaches here, so silence is preserved. Bloom moves
  // to speaking when audio begins and back to resting (or listening in
  // hands-free) when it ends.
  if (opts && opts.speak === true && isVoiceOn() && typeof playLine === 'function') {
    // L3.1 (F-D1 + RT-8): read-aloud asks ONCE, at the first line she would speak
    // -- so a reader who already had voice on is asked too. Until "Read aloud" is
    // tapped nothing goes to ElevenLabs (playLine refuses as well).
    if (!readAloudGranted()) {
      renderReadAloudAsk(text);
      if (yumi_handsfree_active) { handsFreeReArm(); }   // RT-10: an unanswered ask never stalls the listening loop
      return;
    }
    playLine(text, function () {
      setBloomState('speaking');
    }, function () {
      // Audio finished. In hands-free, re-arm listening (the out->in loop);
      // otherwise settle to rest.
      if (yumi_handsfree_active) { setBloomState('listening'); handsFreeReArm(); }
      else { setBloomState('resting'); }
    });
  }
}

// L3.1 READ ALOUD — the first-use ask (consent sheet "Read aloud", ruled 25 Oct
// as Call A). One card in her thread: "Read aloud" records the answer and speaks
// the line it was asked over; "Not now" records not-now and turns voice off, so
// the speaker stays quiet and the ask returns the next time voice is turned on.
function readAloudGranted() {
  var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  var p = (u && u.uid && typeof getProfile === 'function') ? getProfile(u.uid) : null;
  return !!(p && p.readAloudAsked === 'granted');
}
function renderReadAloudAsk(pendingText) {
  if (!yumiBodyEl) { return; }
  var old = yumiBodyEl.querySelector('.yumi-ask');
  if (old && old.parentNode) { old.parentNode.removeChild(old); }
  var card = document.createElement('div');
  card.className = 'yumi-ask';
  card.setAttribute('role', 'group');
  var p = document.createElement('p');
  p.className = 'yumi-ask-body';
  p.textContent = 'Her words go to ElevenLabs to be spoken, including any of your notes she quotes.';
  card.appendChild(p);
  var acts = document.createElement('div');
  acts.className = 'yumi-ask-acts';
  var yes = document.createElement('button');
  yes.type = 'button';
  yes.className = 'yumi-ask-yes';
  yes.textContent = 'Read aloud';
  var no = document.createElement('button');
  no.type = 'button';
  no.className = 'yumi-ask-no';
  no.textContent = 'Not now';
  acts.appendChild(yes);
  acts.appendChild(no);
  card.appendChild(acts);
  function answer(v) {
    var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    if (!u || !u.uid || typeof setProfile !== 'function') { return; }
    var f = { readAloudAsked: v };
    if (v === 'not-now') { f.voiceOn = false; }
    setProfile(u.uid, f);
    if (typeof saveProfileToFirestore === 'function') { saveProfileToFirestore(u.uid, getProfile(u.uid), function () {}); }
    if (card.parentNode) { card.parentNode.removeChild(card); }
  }
  yes.addEventListener('click', function () {
    answer('granted');
    if (pendingText && typeof playLine === 'function') {
      playLine(pendingText, function () { setBloomState('speaking'); }, function () {
        if (yumi_handsfree_active) { setBloomState('listening'); handsFreeReArm(); }
        else { setBloomState('resting'); }
      });
    }
  });
  no.addEventListener('click', function () { answer('not-now'); });
  yumiBodyEl.appendChild(card);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

// L3.2 (l) NEVER SILENT (twelfth r23a; words ruled 25 Oct from Day Three). When her
// reply fails her own voice check the line is still never shown, but the reader is
// told and can try again. "Try again" resends the SAME text as the same turn
// (sendMessage retry: no second user turn). The instrument first (RT-11): the layer
// that held the line is logged, so the cause of a blank reply can be read.
// L3.2b (F-L3.2-b, ruled 26 Oct): a reply held back always shows SOMETHING (never
// silent), but the "Let me try that again" card speaks only when her OWN CHECK held
// it. The grader's own non-answers -- no candidate ('empty'), its daily budget spent
// ('budget'), its call failing ('error'), an answer it could not read ('unknown',
// ruled 26 Oct, R-L3-26) -- are not her check: they get the panel's existing error
// line. Every silent result goes through here, so there is one fork.
function renderYumiHeld(text, layer) {
  if (layer === 'empty' || layer === 'budget' || layer === 'error' || layer === 'unknown' || !layer) {
    if (window.console && console.info) { console.info('[yumi] reply not checked, layer=' + layer); }
    renderError();
    return;
  }
  renderYumiRetry(text, layer);
}

function renderYumiRetry(text, layer) {
  if (!yumiBodyEl) { return; }
  if (window.console && console.info) { console.info('[yumi] reply held by her check, layer=' + (layer || 'unknown')); }
  var old = yumiBodyEl.querySelector('.yumi-retry');
  if (old && old.parentNode) { old.parentNode.removeChild(old); }
  var card = document.createElement('div');
  card.className = 'yumi-retry';
  card.setAttribute('role', 'status');
  var s = document.createElement('span');
  s.textContent = 'Let me try that again. What I had didn’t pass my own check.';
  card.appendChild(s);
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'yumi-retry-btn';
  b.textContent = 'Try again';
  b.addEventListener('click', function () {
    if (yumi_request_in_flight) { return; }
    if (card.parentNode) { card.parentNode.removeChild(card); }
    yumi_request_in_flight = true;
    if (yumiSendBtnEl) { yumiSendBtnEl.disabled = true; }
    renderTypingIndicator();
    window.YumiBrain.sendMessage(text, { retry: true }).then(function (result) {
      removeTypingIndicator();
      if (result && result.silent) { renderYumiHeld(text, result.layer); }
      else { renderYumiMessage(result.text, null, { speak: true }); }
      if (yumi_handsfree_active) { handsFreeReArm(); }
    }, function (err) {
      removeTypingIndicator();
      yumiRenderProxyError(err);
      if (yumi_handsfree_active) { handsFreeReArm(); }
    }).then(retryDone, retryDone);   // RT-7: unlock even if a handler above threw
  });
  function retryDone() {
    yumi_request_in_flight = false;
    if (yumiSendBtnEl) { yumiSendBtnEl.disabled = false; }
  }
  card.appendChild(b);
  yumiBodyEl.appendChild(card);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

function renderTypingIndicator() {
  if (!yumiBodyEl) { return; }
  removeTypingIndicator();
  // Wave 7 A7: the mock's "still reaching Yumi" + 3 pulsing dots (mock .reaching).
  var msg = document.createElement('div');
  msg.className = 'yumi-msg yumi-msg-typing';
  msg.appendChild(document.createTextNode('still reaching Yumi'));
  var tdots = document.createElement('span');
  tdots.className = 'yumi-typing-dots';
  tdots.setAttribute('aria-hidden', 'true');
  tdots.innerHTML = '<i></i><i></i><i></i>';
  msg.appendChild(tdots);
  yumiBodyEl.appendChild(msg);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
  // Bloom reflects the in-flight request: thinking while a reply is pending.
  setBloomState('thinking');
}

function removeTypingIndicator() {
  if (!yumiBodyEl) { return; }
  var el = yumiBodyEl.querySelector('.yumi-msg-typing');
  if (el && el.parentNode) {
    el.parentNode.removeChild(el);
  }
  // Request settled (resolve or error): Bloom returns to rest. A later voice
  // stage may move it on to speaking when audio begins.
  setBloomState('resting');
}

function renderError(customText) {
  if (!yumiBodyEl) { return; }
  var text;
  if (typeof customText === 'string' && customText.length > 0) {
    text = customText;
  } else {
    text = 'Something went wrong reaching Yumi. Try again.';
  }
  var msg = document.createElement('div');
  msg.className = 'yumi-msg yumi-msg-error';
  msg.textContent = text;
  yumiBodyEl.appendChild(msg);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

// P1 Item 1: name the proxy's answer instead of a generic error. A ceiling
// refusal (429 daily_limit) renders the honest line with the reset in local
// time; a rejected/absent token renders a sign-in line; everything else keeps
// the generic copy. Never "Yumi is thinking", never silence.
function yumiRenderProxyError(err) {
  var code = (err && typeof err.code === 'string') ? err.code : '';
  if (code === 'consent_required') { openYumiYesFromChrome(); return; }   // L3.1: the answer to "not yet" is the yes
  if (code === 'daily_limit' && typeof aiLimitMessage === 'function') { renderError(aiLimitMessage(err)); return; }
  if (code === 'unauthenticated' || code === 'sign_in_required') { renderError('Please sign in again to think with Yumi.'); return; }
  if (code === 'ceiling_unconfigured' || code === 'ceiling_unavailable') { renderError('Yumi is unavailable right now — the usage ceiling could not be checked. Try again in a moment.'); return; }
  renderError();
}

// Stage B-2.2: ZERO-LLM co-write guard (string check only, no model call). A
// reply is woven into the pending complicate note ONLY when it reads as
// substantive engagement. It FALLS THROUGH to normal chat (no weave) when the
// reply is too short to be a reflection (< 3 words), a short
// clarifying-question-back (ends with '?' and <= 8 words, e.g. "what do you
// mean?"), or an explicit refusal. Bias: when unsure, do NOT weave.
function isSubstantiveReflection(reply) {
  var t = (typeof reply === 'string') ? reply.replace(/^\s+|\s+$/g, '') : '';
  if (t === '') { return false; }
  var words = t.split(/\s+/);
  if (words.length < 3) { return false; }
  if (t.charAt(t.length - 1) === '?' && words.length <= 8) { return false; }
  var low = t.toLowerCase().replace(/[.!?,;:]+$/, '');
  var refusals = ['no', 'nope', 'not now', 'not really', 'nevermind',
    'never mind', 'skip', 'skip it', 'stop', 'pass', 'leave it', 'idk',
    'i don\'t know', 'i dont know', 'dunno', 'no thanks', 'not sure'];
  var i;
  for (i = 0; i < refusals.length; i = i + 1) {
    if (low === refusals[i]) { return false; }
  }
  return true;
}

// Stage B-3: the inline NAME-proposal control -- an editable name field +
// Accept / Reject, rendered into the panel beneath the NAME utterance. INERT
// until Accept (nothing is written before that). Styled with existing theme
// tokens via inline CSS-var references -- no new design system, no CSS file.
function mountNameProposal(proposal) {
  if (!yumiBodyEl || !proposal || !proposal.memberIds) { return; }
  var wrap = document.createElement('div');
  wrap.className = 'yumi-name-proposal';
  wrap.style.cssText = 'margin:6px 0 10px; padding:10px; border:1px solid var(--border); ' +
    'border-radius:var(--radius-md); background:var(--surface-2);';
  var field = document.createElement('input');
  field.type = 'text';
  field.value = proposal.name || '';
  field.setAttribute('aria-label', 'Sub-theory name');
  field.style.cssText = 'width:100%; box-sizing:border-box; padding:7px 9px; ' +
    'font-family:var(--font-serif); font-size:15px; color:var(--ink); ' +
    'background:var(--glass-2); border:1px solid var(--line-2); border-radius:var(--radius-sm);';
  var row = document.createElement('div');
  row.style.cssText = 'display:flex; gap:8px; margin-top:8px;';
  var accept = document.createElement('button');
  accept.type = 'button';
  accept.textContent = 'Accept';
  accept.style.cssText = 'flex:0 0 auto; padding:6px 14px; border:none; cursor:pointer; ' +
    'font-family:var(--font-body); font-size:13px; color:var(--text-on-dark); ' +
    'background:var(--grad); border-radius:var(--radius-pill);';
  var reject = document.createElement('button');
  reject.type = 'button';
  reject.textContent = 'Reject';
  reject.style.cssText = 'flex:0 0 auto; padding:6px 14px; cursor:pointer; ' +
    'font-family:var(--font-body); font-size:13px; color:var(--ink-2); ' +
    'background:transparent; border:1px solid var(--line-2); border-radius:var(--radius-pill);';
  accept.addEventListener('click', function () {
    var finalName = (field.value || '').replace(/^\s+|\s+$/g, '');
    if (finalName === '') { finalName = proposal.name || ''; }
    if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); }
    // R-ARC S4 (fork S4-6 FOLD): the proposal folds INTO the one door. Pre-gather the
    // notes + offer the name in the notebook gather bar; the READER picks the arc and
    // creates. Yumi proposes, the reader acts (the name is an offer, never sticky).
    var ok = (typeof notebookGatherFromThread === 'function')
      ? notebookGatherFromThread(proposal.memberIds, finalName) : false;
    renderYumiMessage(ok
      ? ('I\'ve gathered those notes in your notebook — pick an arc and create the sub-theory when you\'re ready.')
      : 'I could not gather those notes just now.');
  });
  reject.addEventListener('click', function () {
    if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); }
    if (window.YumiBrain && YumiBrain.recordThreadDismissed) {
      YumiBrain.recordThreadDismissed(proposal.memberIds);
    }
  });
  row.appendChild(accept);
  row.appendChild(reject);
  wrap.appendChild(field);
  wrap.appendChild(row);
  yumiBodyEl.appendChild(wrap);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

// ===== Alive Yumi -- Prompt 3: the COMMAND ACTION LAYER (NAV / OPEN only) =====
// Reached only for a COMMAND/AMBIGUOUS/DESTRUCTIVE verdict from the router; the
// command lane is READ-ONLY (it navigates and opens, never writes or thinks).
// NAV uses the EXISTING routes via location.hash (no renderRoute change). OPEN
// scans the keyed maps for a title match (no lookup helper exists). The acting
// Bloom + a takeover sweep are the recognized-command cue. DESTRUCTIVE is a
// dormant scaffold (the router never emits it in v1).

var YUMI_NAV_LABELS = {
  home: 'home', books: 'your shelf', arcs: 'your arcs', account: 'your account',
  notebook: 'your notebook', about: 'About Praxis', 'yumi-sees': 'what I see'
};
var _yumiCmdChipEl = null;

function showCommandChip(text) {
  hideCommandChip();
  var el = document.createElement('div');
  el.className = 'yumi-cmd-chip';
  el.textContent = text;
  document.body.appendChild(el);
  void el.offsetWidth;            // force reflow so the transition runs
  el.classList.add('is-on');
  _yumiCmdChipEl = el;
}
function hideCommandChip() {
  if (_yumiCmdChipEl && _yumiCmdChipEl.parentNode) {
    _yumiCmdChipEl.parentNode.removeChild(_yumiCmdChipEl);
  }
  _yumiCmdChipEl = null;
}
function playTakeoverSweep() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
  var sweep = document.createElement('div');
  sweep.className = 'yumi-takeover-sweep';
  document.body.appendChild(sweep);
  void sweep.offsetWidth;
  sweep.classList.add('is-sweep');
  setTimeout(function () { if (sweep.parentNode) { sweep.parentNode.removeChild(sweep); } }, 700);
}

// The shared NAV/OPEN takeover: chip + acting Bloom + sweep, then navigate to an
// EXISTING route and close the panel so the destination is revealed.
function commandTakeover(chipText, destHash) {
  showCommandChip(chipText);
  setBloomState('acting');
  playTakeoverSweep();
  setTimeout(function () {
    hideCommandChip();
    setBloomState('resting');
    location.hash = destHash;
    closeYumiPanel();
  }, 560);
}

// OPEN-by-name: scan the keyed maps (no lookup helper exists). Match book.title /
// arc.title / subTheory.header (exact or title-contains-query). Returns
// [{ id, title, hash }].
function _openTitleMatch(title, q) {
  var t = (typeof title === 'string') ? title.toLowerCase().replace(/^\s+|\s+$/g, '') : '';
  return t !== '' && (t === q || t.indexOf(q) !== -1);
}
function scanOpenTargets(query) {
  var q = (typeof query === 'string') ? query.toLowerCase().replace(/^\s+|\s+$/g, '') : '';
  var out = [];
  if (q === '' || !window.state) { return out; }
  var id, rec;
  for (id in state.books) {
    if (Object.prototype.hasOwnProperty.call(state.books, id)) {
      rec = state.books[id];
      if (rec && _openTitleMatch(rec.title, q)) { out.push({ id: id, title: rec.title, hash: '#book/' + id }); }
    }
  }
  for (id in state.arcs) {
    if (Object.prototype.hasOwnProperty.call(state.arcs, id)) {
      rec = state.arcs[id];
      if (rec && _openTitleMatch(rec.title, q)) { out.push({ id: id, title: rec.title, hash: '#arc/' + id }); }
    }
  }
  for (id in state.subTheories) {
    if (Object.prototype.hasOwnProperty.call(state.subTheories, id)) {
      rec = state.subTheories[id];
      if (rec && _openTitleMatch(rec.header, q)) { out.push({ id: id, title: rec.header, hash: '#subtheory/' + id }); }
    }
  }
  return out;
}

// AMBIGUOUS: ask which to open. With candidates -> disambiguation chips; with a
// referent-less open ("open this") -> ask for the title (no action taken).
function askWhichToOpen(matches) {
  if (!yumiBodyEl) { return; }
  if (!matches || matches.length === 0) {
    renderYumiMessage('Which one would you like to open? Tell me the title.');
    return;
  }
  var wrap = document.createElement('div');
  wrap.className = 'yumi-cmd-ask';
  var q = document.createElement('div');
  q.className = 'yumi-cmd-ask-q';
  q.textContent = 'Which one?';
  wrap.appendChild(q);
  var rowEl = document.createElement('div');
  rowEl.className = 'yumi-cmd-ask-row';
  var i;
  for (i = 0; i < matches.length; i = i + 1) {
    (function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'yumi-cmd-pick';
      b.textContent = m.title;
      b.addEventListener('click', function () {
        if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); }
        commandTakeover('Opening ' + m.title + ' →', m.hash);
      });
      rowEl.appendChild(b);
    })(matches[i]);
  }
  wrap.appendChild(rowEl);
  yumiBodyEl.appendChild(wrap);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

// DORMANT confirm-before-change scaffold (Prompt 3). The v1 command lane never
// writes, so the router never returns DESTRUCTIVE and this is never shown live.
// It is the wired skeleton for the deferred add-book-to-arc fast-follow.
function mountCommandConfirm(label, onConfirm) {
  if (!yumiBodyEl) { return; }
  var wrap = document.createElement('div');
  wrap.className = 'yumi-cmd-confirm';
  var q = document.createElement('div');
  q.className = 'yumi-cmd-ask-q';
  q.textContent = label + ' I’ll only do it if you say go.';
  wrap.appendChild(q);
  var rowEl = document.createElement('div');
  rowEl.className = 'yumi-cmd-ask-row';
  var go = document.createElement('button');
  go.type = 'button';
  go.className = 'yumi-cmd-go';
  go.textContent = 'Go ahead';
  go.addEventListener('click', function () {
    if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); }
    if (typeof onConfirm === 'function') { onConfirm(); }
  });
  var no = document.createElement('button');
  no.type = 'button';
  no.className = 'yumi-cmd-no';
  no.textContent = 'Not yet';
  no.addEventListener('click', function () {
    if (wrap.parentNode) { wrap.parentNode.removeChild(wrap); }
    renderYumiMessage('Left exactly as it was.');
  });
  rowEl.appendChild(go);
  rowEl.appendChild(no);
  wrap.appendChild(rowEl);
  yumiBodyEl.appendChild(wrap);
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

// The dispatch for a router verdict (called from the send handler).
function routeCommand(verdict) {
  if (!verdict || !verdict.lane) { return; }
  if (verdict.lane === 'COMMAND' && verdict.kind === 'nav') {
    var target = verdict.target;
    commandTakeover('Taking you to ' + (YUMI_NAV_LABELS[target] || target) + ' →', '#' + target);
    return;
  }
  if (verdict.lane === 'COMMAND' && verdict.kind === 'open') {
    var matches = scanOpenTargets(verdict.query);
    if (matches.length === 0) {
      renderYumiMessage('I couldn’t find “' + verdict.query + '” on your shelf or in your arcs.');
      return;
    }
    if (matches.length === 1) {
      commandTakeover('Opening ' + matches[0].title + ' →', matches[0].hash);
      return;
    }
    askWhichToOpen(matches);     // 2+ -> disambiguate, no action yet
    return;
  }
  if (verdict.lane === 'AMBIGUOUS') {
    askWhichToOpen(null);        // referent-less open -> ask for the title
    return;
  }
  if (verdict.lane === 'DESTRUCTIVE') {
    // DORMANT: the v1 command lane does not write. Honor the covenant by
    // declining here (the confirm scaffold above is wired but unreached).
    renderYumiMessage('I can take you places and open things, but I can’t change your library from here — tell me about it instead.');
    return;
  }
}

// ===== Alive Yumi -- voice-in (push-to-talk + hands-free) =====
// Both modes go through VoiceInput.listen (the single SpeechRecognition site).
// talkMode (Stage-5 pref, default push-to-talk) selects the interaction; text
// input stays available regardless.

// Read the talk-mode pref. Defaults to push-to-talk until the pref exists.
function getTalkMode() {
  var uid = (typeof resolveActiveUid === 'function') ? resolveActiveUid() : null;
  if (uid && typeof getProfile === 'function') {
    var prof = getProfile(uid);
    if (prof && prof.talkMode === 'hands-free') { return 'hands-free'; }
  }
  return 'push-to-talk';
}

function setMicListening(on) {
  if (!yumiMicBtnEl) { return; }
  if (on) { yumiMicBtnEl.classList.add('yumi-mic-listening'); }
  else { yumiMicBtnEl.classList.remove('yumi-mic-listening'); }
}

function setMicHandsFree(on) {
  if (!yumiMicBtnEl) { return; }
  if (on) { yumiMicBtnEl.classList.add('yumi-mic-handsfree'); }
  else { yumiMicBtnEl.classList.remove('yumi-mic-handsfree'); }
}

// Put a recognized utterance into the input and send it via the normal chat
// path -- the send button owns the in-flight / onboarding / co-write / NAME
// guards, so voice reuses every protection text input has.
function sendVoiceUtterance(text) {
  if (!yumiInputEl || typeof text !== 'string') { return; }
  var t = text.replace(/^\s+|\s+$/g, '');
  if (t === '') { return; }
  yumiInputEl.value = t;
  if (yumiSendBtnEl) { yumiSendBtnEl.click(); }
}

// Soft voice-error surface: stay quiet on no-speech (normal silence); else use
// the existing guidance lines.
function voiceErrorSoft(reason) {
  if (reason === 'no-speech') { return; }
  handleVoiceError(reason);
}

// --- push-to-talk: listen while held, auto-send on release ---
function startPushToTalk() {
  if (yumi_request_in_flight || _voiceController) { return; }
  _voiceController = window.VoiceInput.listen({
    onStart:      function () { setMicListening(true); setBloomState('listening'); },
    onTranscript: function (text) { sendVoiceUtterance(text); },
    onError:      function (reason) { _voiceController = null; setMicListening(false); if (!yumi_request_in_flight) { setBloomState('resting'); } voiceErrorSoft(reason); },
    onEnd:        function () { _voiceController = null; setMicListening(false); if (!yumi_request_in_flight) { setBloomState('resting'); } }
  });
}

function stopPushToTalk() {
  if (_voiceController) { _voiceController.stop(); }
}

// --- hands-free: listen -> auto-send -> reply (+TTS) -> re-arm on audio end ---
// Re-arm is guarded: only while voice is on, the panel is open, the mode is
// still hands-free, and the loop hasn't been stopped (degrades to text on a
// denied mic / unsupported engine).
function handsFreeCanRun() {
  return yumi_handsfree_active && isVoiceOn() && isYumiPanelOpen() &&
    !!(window.VoiceInput && window.VoiceInput.isSupported && window.VoiceInput.isSupported()) &&
    getTalkMode() === 'hands-free';
}

function handsFreeListen() {
  if (!handsFreeCanRun() || yumi_request_in_flight || _voiceController) { return; }
  _voiceController = window.VoiceInput.listen({
    onStart:      function () { setMicListening(true); setBloomState('listening'); },
    onTranscript: function (text) { sendVoiceUtterance(text); },
    onError:      function (reason) {
      _voiceController = null;
      setMicListening(false);
      if (reason === 'denied' || reason === 'unsupported') { stopHandsFree(); voiceErrorSoft(reason); return; }
      handsFreeReArm();   // transient (no-speech / recognition) -> keep looping
    },
    onEnd:        function () { _voiceController = null; setMicListening(false); }
  });
}

function handsFreeReArm() {
  if (!handsFreeCanRun()) { return; }
  // a small beat so an instantly-ending session doesn't spin the loop.
  setTimeout(function () { handsFreeListen(); }, 350);
}

function startHandsFree() {
  if (!isVoiceOn()) { renderError('Turn Yumi\'s voice on to use hands-free.'); return; }
  yumi_handsfree_active = true;
  setMicHandsFree(true);
  handsFreeListen();
}

function stopHandsFree() {
  yumi_handsfree_active = false;
  setMicHandsFree(false);
  setMicListening(false);
  if (_voiceController) { _voiceController.abort(); _voiceController = null; }
  setBloomState('resting');
}

function toggleHandsFree() {
  if (yumi_handsfree_active) { stopHandsFree(); } else { startHandsFree(); }
}

function handleVoiceError(reason) {
  if (reason === 'unsupported') {
    renderError('Voice input is not available in this browser. Try Chrome or Safari.');
  } else if (reason === 'denied') {
    renderError('Microphone access blocked. Enable it in your browser settings to use voice input.');
  } else {
    renderError('Could not catch that. Try again.');
  }
}

// =====================================================================
// 6.2b: first-run Yumi greeting -- six scripted beats, NO LLM calls.
// Copy is FROZEN (comp spec); reproduced character-for-character below.
// The state machine intercepts the send handler when active: the user's
// text routes here (rendered as a user bubble) instead of YumiBrain, and
// Yumi's lines are painted client-side via renderYumiMessage. Only the
// three Q&A pairs are appended to memory (6 turns -- under the >10
// summarizer trigger). The flag is set at Beat F completion.
// =====================================================================
var ONB_A       = 'Hello. I\'m Yumi — I\'ll be reading alongside you here. Before we put anything on a shelf, I\'d like to know a little about how you read. Three questions, and there\'s no right answer to any of them.';
var ONB_Q1      = 'First — are you usually in the middle of one book at a time, or a few at once?';
var ONB_ACK     = 'Good — that tells me the shape your shelf is likely to take.';
var ONB_Q2      = 'When a line or an idea stops you mid-page — do you mark it, write it down somewhere, or let it go and keep reading?';
var ONB_FOLLOW  = 'Here, the things that stop you have a place — the notebook. Only if you want them there.';
var ONB_Q3      = 'And — what are you reading for, right now? Whatever comes to mind.';
var ONB_RECEIVE = 'Thank you. I\'ll hold onto that.';
var ONB_E1      = 'One thing before we start. Your notebook here is yours. I can see the notes you choose to attach to a book — that\'s how I stay useful — and you can check exactly what I can see whenever you like. Anything you keep in your journal stays private unless you decide otherwise.';
var ONB_E2      = 'Now — tell me one book. Something you\'re reading now, or one you mean to start.';

// Module onboarding state. beat = which input the next Send maps to:
// 'q1'|'q2'|'q3' = the three stance answers, 'book' = the Beat-E title.
// transcript holds rendered bubbles so a close/reopen resumes in place.
// onboardingStartedThisSession is the idempotency guard for the dual
// trigger (profile + books callbacks); it resets on reload, so a reload
// before completion correctly restarts at Beat A.
var onb = { active: false, beat: '', transcript: [], lastTitle: '' };
var onboardingStartedThisSession = false;

function onbYumi(text) {
  renderYumiMessage(text);
  onb.transcript.push({ who: 'yumi', text: text });
}

function onbUser(text) {
  renderUserMessage(text);
  onb.transcript.push({ who: 'user', text: text });
}

function renderOnboardingTranscript() {
  if (!yumiBodyEl) { return; }
  yumiBodyEl.innerHTML = '';
  var i;
  for (i = 0; i < onb.transcript.length; i++) {
    var t = onb.transcript[i];
    if (t.who === 'user') {
      renderUserMessage(t.text);
    } else {
      renderYumiMessage(t.text);
    }
  }
  yumiBodyEl.scrollTop = yumiBodyEl.scrollHeight;
}

// Open the panel into Beat A WITHOUT the rotating empty-state line. Also
// the exported test entry point (ungated); maybeStartOnboarding calls it
// after the gate passes.
function startOnboarding() {
  onboardingStartedThisSession = true;
  onb.active = true;
  onb.beat = 'q1';
  onb.transcript = [];
  onb.lastTitle = '';
  if (!yumiPanelEl) { renderYumiPanel(); }
  sv('praxis_yumi_open', true);
  if (yumiPanelEl) { yumiPanelEl.classList.add('yumi-panel-open'); }
  if (yumiBodyEl) { yumiBodyEl.innerHTML = ''; }
  onbYumi(ONB_A);
  onbYumi(ONB_Q1);
  if (yumiInputEl) { yumiInputEl.focus(); }
}

// Advance on a trimmed, non-empty answer. appendTurn ONLY the three Q&A
// pairs so Yumi's memory carries the reading stance; the greeting, acks,
// transparency, and close are never appended.
function advanceOnboarding(text) {
  if (onb.beat === 'q1') {
    if (typeof appendTurn === 'function') {
      appendTurn('assistant', ONB_Q1);
      appendTurn('user', text);
    }
    onbYumi(ONB_ACK);
    onbYumi(ONB_Q2);
    onb.beat = 'q2';
  } else if (onb.beat === 'q2') {
    if (typeof appendTurn === 'function') {
      appendTurn('assistant', ONB_Q2);
      appendTurn('user', text);
    }
    onbYumi(ONB_FOLLOW);
    onbYumi(ONB_Q3);
    onb.beat = 'q3';
  } else if (onb.beat === 'q3') {
    if (typeof appendTurn === 'function') {
      appendTurn('assistant', ONB_Q3);
      appendTurn('user', text);
    }
    onbYumi(ONB_RECEIVE);
    onbYumi(ONB_E1);
    onbYumi(ONB_E2);
    onb.beat = 'book';
  } else if (onb.beat === 'book') {
    finishOnboarding(text);
  }
}

// Beat E placement + Beat F close. Route to #books FIRST so the existing
// bulk path's trailing renderShelf paints the correct surface (the shelf
// host is #app; rendering it while on #home would clobber home). The Yumi
// panel is body-level, so it survives the route render. Title echoes the
// user's trimmed input (plain -- the renderer is textContent-only, so the
// frozen *italics* render plain with the asterisks dropped). Flag is set
// and persisted only here, at completion.
function finishOnboarding(title) {
  onb.lastTitle = title;
  if (location.hash !== '#books') {
    location.hash = '#books';
  }
  if (typeof processBulkLines === 'function') {
    processBulkLines(title);
  }
  onbYumi(title + ' is on your Reading shelf.');
  onbYumi('Then I\'ll leave you to it — ' + title + ' is waiting whenever you are.');
  var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (u && u.uid && typeof setProfile === 'function') {
    setProfile(u.uid, { onboardingSeen: true });
    if (typeof saveProfileToFirestore === 'function') {
      saveProfileToFirestore(u.uid, getProfile(u.uid), function () {});
    }
  }
  onb.active = false;
  onb.beat = 'done';
}

// Gated entry, called by the profile + books auth callbacks. Idempotent
// (the session guard + the active check), so the dual trigger fires the
// greeting at most once. Gate: signed-in AND empty shelf AND flag unset.
function maybeStartOnboarding(uid) {
  if (onboardingStartedThisSession || onb.active) { return; }
  var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!u || !u.uid || u.uid !== uid) { return; }
  if (!state.userBooks[uid] || state.userBooks[uid].bookIds.length !== 0) { return; }
  if (getProfile(uid).onboardingSeen === true) { return; }
  // 6.2c: do not auto-open the greeting onto an arc surface (it would park the
  // panel over the constellation -- see isArcRoute / suppressYumiOnArc above).
  if (isArcRoute()) { return; }
  // W9: the guided journey REPLACES the scripted Yumi-chat greeting. Same gate,
  // same call sites (the profile + books auth callbacks); the journey sets
  // onboardingSeen on completion (markSeenAndClose), so this stays fire-once.
  if (window.Intros && Intros.startJourney) {
    onboardingStartedThisSession = true;
    Intros.startJourney();
    return;
  }
  if (!yumiYesOk()) { return; }   // L3.1: the scripted Yumi greeting is Yumi speaking -- not before the yes
  startOnboarding();
}

// 6.2b.1: repaint the body-level Yumi panel on an auth change. A route
// repaint never touches the panel, so without this a stale onboarding
// transcript can survive an in-app re-auth. force=true (sign-out) is a
// definitive end-of-session: abandon any in-progress onboarding and reset
// the session-start guard so a half-finished transcript never survives
// for the next user and a later sign-in begins clean. Without force
// (sign-in) it is a no-op while onboarding is active, so a freshly-started
// Beat A is not stomped. Either way the panel resets to idle (empty-state
// when open, cleared when closed).
function refreshYumiPanelForAuthChange(force) {
  // R-POLISH B1 · CO-1 SAFETY (red-team finding 1) -- THE IDENTITY RESET.
  // CO-1 retired openLensPanel's per-open reset so a re-open re-renders stored
  // proposals instead of re-billing. That reset was ALSO, accidentally, the only
  // thing scrubbing lens state between two users sharing one tab: the state is
  // module-scoped here (not in `state`), so clearUserState()'s "14.2 account
  // switch" wipe -- which exists precisely so A's data cannot leak into B's
  // session -- never reached it. Without this, user B could open the panel and
  // see proposals generated from user A's library, and adopting one would write
  // a theme named from A's books into B's account.
  //
  // So the reset moves from per-OPEN to per-IDENTITY-CHANGE: the stored-once law
  // holds for a session, and the cache dies the moment the user does. This runs
  // on BOTH directions -- sign-in (integrations.js:124) and sign-out
  // (integrations.js:626, force) -- and sits ABOVE both early returns below, so
  // an onboarding-active session or a never-yet-built panel cannot skip it.
  // L4.3: the module-scoped proposal cache is retired. Offers now live per uid
  // (state.userLensOffers[uid]) and the Lenses page's generation state is keyed
  // by uid (views.js lxGenFor), so nothing of A's can reach B. A say-back still
  // pinned to A's lens closes here.
  if (typeof closeLensSayBack === 'function') { closeLensSayBack(); }
  if (typeof closeLensPanel === 'function' && lensPanelEl &&
      lensPanelEl.classList.contains('lens-panel-open')) {
    closeLensPanel();   // never leave a panel of the previous user's proposals on screen
  }
  if (force) {
    onb.active = false;
    onb.beat = '';
    onboardingStartedThisSession = false;
  } else if (onb.active) {
    return;
  }
  if (!yumiBodyEl) { return; }
  if (isYumiPanelOpen()) {
    renderYumiEmptyState();
  } else {
    yumiBodyEl.innerHTML = '';
  }
}

// R-POLISH B1 · L5 + AMB-1 -- THE CAPTION FAMILY IS RETIRED. The seven
// per-route Bloom lines (YUMI_BLOOM_LINES over 8 route keys), their default,
// the route reader (yumiBloomLineFor) and the hashchange painter
// (updateYumiBloomLine) are all gone, with the module-scoped yumiBloomLineEl
// handle and the .yumi-bloom-line markup + CSS. Under the corner law the
// flower carries ONE ruled size and glow and NOTHING captions her -- the orb
// IS the affordance. No accessible name is lost: the FAB's own
// aria-label="Talk to Yumi" (set in buildYumiBloom below) was always the
// assistive-tech name; the visible line was decoration on top of it.

// Build a Bloom. Default = the global FAB launcher (body-level, z-9999). When
// inPanel is true, build the stateful in-chat presence that lives in the panel
// head (decorative -- no launcher line, no toggle click); setBloomState drives
// it. Both share this one SVG so the mark stays identical; a per-instance
// gradient-id prefix (the FAB keeps the original ids) avoids duplicate element
// ids. The hidden overlay layers (pulse/ripple/swirl/comet) stay inert until a
// yumi-bloom--<state> class activates them; resting = the base motion.
function buildYumiBloom(inPanel) {
  var btn = document.createElement('button');
  btn.setAttribute('type', 'button');
  if (inPanel) {
    btn.id = YUMI_PANEL_BLOOM_ID;
    btn.className = 'yumi-bloom yumi-bloom--in-panel';
    btn.setAttribute('aria-hidden', 'true');
    btn.setAttribute('tabindex', '-1');
  } else {
    btn.id = YUMI_BLOOM_ID;
    btn.className = 'yumi-bloom';
    btn.setAttribute('aria-label', 'Talk to Yumi');
  }
  // Petal-rays: eight amber ellipses radiating from Bloom's centre (32,32),
  // each rotated around it. CSS spins the group slowly (yumi-bloom-spin).
  var petals = '';
  var pa;
  for (pa = 0; pa < 360; pa = pa + 45) {
    petals = petals +
      '<ellipse cx="32" cy="15" rx="3.4" ry="9.6" transform="rotate(' + pa + ' 32 32)"/>';
  }
  // Bloom sits on the warm surface -- NO dark vessel. Legibility comes from
  // her internal range (white-hot core -> amber petals) + warm halo + motion.
  // Token colours go straight into fill/stop-color attributes, matching the
  // constellation's SVG pattern (arc-constellation.js:597-601, 938-942).
  var pfx = inPanel ? 'yumi-bloom-p' : 'yumi-bloom';
  var svg =
    '<svg viewBox="0 0 64 64" width="56" height="56" role="img" focusable="false">' +
    '<defs>' +
    '<radialGradient id="' + pfx + '-core" cx="50%" cy="50%" r="50%">' +
    '<stop offset="0%" stop-color="var(--text-on-dark)"/>' +
    '<stop offset="42%" stop-color="var(--gold-light)"/>' +
    '<stop offset="100%" stop-color="var(--gold)"/>' +
    '</radialGradient>' +
    '<radialGradient id="' + pfx + '-petal" cx="50%" cy="28%" r="72%">' +
    '<stop offset="0%" stop-color="var(--tradition-wisdom-halo)"/>' +
    '<stop offset="58%" stop-color="var(--gold-light)"/>' +
    '<stop offset="100%" stop-color="var(--gold)"/>' +
    '</radialGradient>' +
    '<radialGradient id="' + pfx + '-halo" cx="50%" cy="50%" r="50%">' +
    '<stop offset="0%" stop-color="var(--tradition-theory-halo)" stop-opacity="0.55"/>' +
    '<stop offset="55%" stop-color="var(--tradition-empirical-halo)" stop-opacity="0.20"/>' +
    '<stop offset="100%" stop-color="var(--tradition-empirical-halo)" stop-opacity="0"/>' +
    '</radialGradient>' +
    '</defs>' +
    '<circle class="yumi-bloom-halo" cx="32" cy="32" r="31" fill="url(#' + pfx + '-halo)"/>' +
    // alive: outward pulse rings (speaking)
    '<g class="bloom-pulse" fill="none" stroke="var(--gold-light)" stroke-width="1.4">' +
    '<circle cx="32" cy="32" r="13"/><circle cx="32" cy="32" r="13"/></g>' +
    // alive: inward ripple rings (listening)
    '<g class="bloom-ripple" fill="none" stroke="var(--marginalia-color)" stroke-width="1.3" opacity="0.9">' +
    '<circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="14"/></g>' +
    // alive: swirl arc (thinking)
    '<g class="bloom-swirl"><circle cx="32" cy="32" r="20" fill="none" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="10 86" stroke-linecap="round" opacity="0.85"/></g>' +
    '<g class="yumi-bloom-petals" fill="url(#' + pfx + '-petal)" opacity="0.9">' +
    petals +
    '</g>' +
    '<g class="yumi-bloom-core">' +
    '<circle cx="32" cy="32" r="9" fill="url(#' + pfx + '-core)"/>' +
    '<circle cx="32" cy="32" r="3.4" fill="var(--text-on-dark)" opacity="0.92"/>' +
    '</g>' +
    // alive: directed comet (acting)
    '<g class="bloom-comet"><circle cx="40" cy="24" r="2.4" fill="var(--text-on-dark)"/>' +
    '<ellipse cx="35" cy="29" rx="6" ry="1.6" fill="var(--gold-light)" opacity="0.7" transform="rotate(-45 35 29)"/></g>' +
    '<circle class="yumi-bloom-ember yumi-bloom-ember-a" cx="49" cy="17" r="1.7" fill="var(--gold-light)"/>' +
    '<circle class="yumi-bloom-ember yumi-bloom-ember-b" cx="15" cy="47" r="1.4" fill="var(--gold-light)"/>' +
    '</svg>';
  // L5: the orb alone -- the caption span that rode beside it is retired.
  btn.innerHTML = '<span class="yumi-bloom-orb" aria-hidden="true">' + svg + '</span>';
  if (!inPanel) {
    btn.addEventListener('click', function() {
      toggleYumiPanel();
    });
  }
  return btn;
}

// Bloom presence state. Toggles a single yumi-bloom--<state> class on the
// in-chat Bloom (the body FAB stays at rest). 'resting' clears the class (base
// motion). thinking couples to the in-flight request (the typing-indicator
// signal); listening/speaking are driven by the voice stages; acting is fired
// by the command lane (Prompt 3). CSS owns every state's motion.
var YUMI_BLOOM_STATES = ['listening', 'thinking', 'speaking', 'acting'];
function setBloomState(state) {
  if (!yumiPanelBloomEl) { return; }
  var i;
  for (i = 0; i < YUMI_BLOOM_STATES.length; i++) {
    yumiPanelBloomEl.classList.remove('yumi-bloom--' + YUMI_BLOOM_STATES[i]);
  }
  if (state && state !== 'resting') {
    yumiPanelBloomEl.classList.add('yumi-bloom--' + state);
  }
}

// Voice-out consent. True only when the reader has turned voice on (Stage 5
// pref, default false). Until the flag exists the profile read is undefined,
// so this is false and no TTS ever fires.
function isVoiceOn() {
  var uid = (typeof resolveActiveUid === 'function') ? resolveActiveUid() : null;
  if (!uid || typeof getProfile !== 'function') { return false; }
  var prof = getProfile(uid);
  return !!(prof && prof.voiceOn === true);
}

function buildYumiPanel() {
  var panel = document.createElement('div');
  panel.id = YUMI_PANEL_ID;
  // Wave 7 · Surface A: the .lum-amber-deep atmosphere supplies --lum-bg for the
  // reskin override (components.css); the slide-over base + open class are unchanged.
  panel.className = 'yumi-panel lum-amber-deep';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Yumi');

  var header = document.createElement('div');
  header.className = 'yumi-panel-head';

  // The crest slot now hosts the stateful in-chat Bloom (the living presence),
  // subsuming the former static glyph. setBloomState drives it; resting is the
  // default. Sized to the crest in CSS (.yumi-panel-head #panel-crest .yumi-bloom).
  var crest = document.createElement('span');
  crest.id = 'panel-crest';
  crest.setAttribute('aria-hidden', 'true');
  yumiPanelBloomEl = buildYumiBloom(true);
  crest.appendChild(yumiPanelBloomEl);
  header.appendChild(crest);

  var titleBlock = document.createElement('div');
  var title = document.createElement('div');
  title.className = 'yumi-panel-title';
  title.textContent = 'Yumi';
  titleBlock.appendChild(title);
  var sub = document.createElement('div');
  sub.className = 'yumi-panel-sub';
  sub.textContent = '由美 · reasoned beauty';
  titleBlock.appendChild(sub);
  header.appendChild(titleBlock);

  // "What Yumi sees" -- folds the shared transparency view INTO the panel
  // (mock), shown OVER the body so the conversation is preserved underneath;
  // falls back to the #yumi-sees page if the builder is unavailable. (Decision
  // logged in the forensic block.) Wiring lives after the body is built.
  var sightBtn = document.createElement('button');
  sightBtn.type = 'button';
  sightBtn.className = 'yumi-panel-sight';
  sightBtn.textContent = 'What Yumi sees';
  header.appendChild(sightBtn);

  var closeBtn = document.createElement('button');
  closeBtn.className = 'yumi-panel-close';
  closeBtn.setAttribute('type', 'button');
  closeBtn.setAttribute('aria-label', 'Close');
  closeBtn.textContent = '×';
  closeBtn.addEventListener('click', function() {
    closeYumiPanel();
  });
  header.appendChild(closeBtn);
  panel.appendChild(header);

  var body = document.createElement('div');
  body.id = YUMI_BODY_ID;
  body.className = 'yumi-panel-body';
  panel.appendChild(body);
  yumiBodyEl = body;

  // In-panel "What Yumi sees" view (the mock fold): an overlay built from the
  // SAME buildTransparencyContent the #yumi-sees page uses, shown OVER the body
  // so the conversation is PRESERVED (hidden, not cleared). Back returns to chat.
  var sightView = document.createElement('div');
  sightView.className = 'yumi-panel-sight-view';
  sightView.style.display = 'none';
  panel.appendChild(sightView);

  // L4.3 (eleventh r4): the say-back lives in HER panel with the lens pinned -- an
  // overlay like the sight view, so the conversation underneath is preserved.
  var lensView = document.createElement('div');
  lensView.className = 'yumi-panel-lens-view lx';
  lensView.style.display = 'none';
  panel.appendChild(lensView);
  yumiLensViewEl = lensView;
  function closeSightView() {
    sightView.style.display = 'none';
    sightView.innerHTML = '';
    body.style.display = '';
  }
  sightBtn.addEventListener('click', function() {
    if (typeof buildTransparencyContent !== 'function' ||
        !(window.YumiBrain && YumiBrain.getContextSnapshot)) {
      location.hash = 'yumi-sees';
      return;
    }
    sightView.innerHTML = '';
    var sightBack = document.createElement('button');
    sightBack.type = 'button';
    sightBack.className = 'yumi-panel-sight-back';
    sightBack.textContent = '← Back to chat';
    sightBack.addEventListener('click', closeSightView);
    sightView.appendChild(sightBack);
    sightView.appendChild(buildTransparencyContent(YumiBrain.getContextSnapshot(), 'panel'));
    body.style.display = 'none';
    sightView.style.display = '';
  });

  var row = document.createElement('div');
  row.className = 'yumi-panel-input';
  yumiInputRowEl = row;   // L4.3: hidden while a lens is pinned

  var label = document.createElement('label');
  label.setAttribute('for', YUMI_INPUT_ID);
  label.className = 'yumi-visually-hidden';
  label.textContent = 'Message Yumi';
  row.appendChild(label);

  var input = document.createElement('input');
  input.id = YUMI_INPUT_ID;
  input.type = 'text';
  input.className = 'yumi-input';
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('placeholder', 'Think out loud with Yumi…');
  row.appendChild(input);
  yumiInputEl = input;

  var micBtn = document.createElement('button');
  micBtn.className = 'yumi-mic-btn yumi-icon-btn';
  micBtn.setAttribute('type', 'button');
  micBtn.setAttribute('aria-label', 'Voice input');
  micBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">' +
    '<path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/>' +
    '</svg>';
  yumiMicBtnEl = micBtn;
  row.appendChild(micBtn);
  // Voice-in: push-to-talk = press-and-hold; hands-free = click toggles the
  // loop. Both read talkMode at interaction time and go through
  // VoiceInput.listen, so the engine stays the single SpeechRecognition site.
  // The click that follows a push-release is a no-op (mode !== hands-free).
  if (window.VoiceInput && window.VoiceInput.isSupported && window.VoiceInput.isSupported()) {
    micBtn.addEventListener('pointerdown', function (e) {
      if (getTalkMode() === 'push-to-talk') { e.preventDefault(); startPushToTalk(); }
    });
    micBtn.addEventListener('pointerup',     function () { if (getTalkMode() === 'push-to-talk') { stopPushToTalk(); } });
    micBtn.addEventListener('pointerleave',  function () { if (getTalkMode() === 'push-to-talk') { stopPushToTalk(); } });
    micBtn.addEventListener('pointercancel', function () { if (getTalkMode() === 'push-to-talk') { stopPushToTalk(); } });
    micBtn.addEventListener('click',         function () { if (getTalkMode() === 'hands-free')   { toggleHandsFree(); } });
  } else {
    micBtn.disabled = true;
    micBtn.classList.add('yumi-mic-disabled');
  }

  var sendBtn = document.createElement('button');
  sendBtn.className = 'yumi-send-btn yumi-icon-btn yumi-send';
  sendBtn.setAttribute('type', 'button');
  sendBtn.setAttribute('aria-label', 'Send message');
  sendBtn.textContent = '↑';
  yumiSendBtnEl = sendBtn;
  sendBtn.addEventListener('click', function () {
    if (yumi_request_in_flight) { return; }
    var raw = yumiInputEl ? yumiInputEl.value : '';
    var trimmed = raw.replace(/^\s+|\s+$/g, '');
    if (trimmed === '') { return; }

    if (yumiBodyEl) {
      var emptyEl = yumiBodyEl.querySelector('.yumi-empty');
      if (emptyEl && emptyEl.parentNode) {
        emptyEl.parentNode.removeChild(emptyEl);
      }
    }

    // 6.2b: when onboarding is active, the answer drives the scripted
    // state machine instead of YumiBrain -- no fetch, no typing indicator.
    // Empty input is already filtered above, so it never advances a beat.
    if (onb.active) {
      if (yumiInputEl) { yumiInputEl.value = ''; }
      onbUser(trimmed);
      advanceOnboarding(trimmed);
      return;
    }

    // F-PX1 Stage 1f: gate the signed-out FAB send path. Onboarding (the seed-arc
    // visitor script) is handled above and never reaches the proxy, so it stays
    // untouched. Free-form chat, though, would fire classifyUtterance +
    // sendMessage onto the billable claude-proxy with no signed-in user -- so a
    // signed-out send makes ZERO network call: it renders the in-place sign-in
    // prompt (the buildSignedOutPrompt idiom, like the Shelf/Notebook) and
    // returns. The FAB chrome is untouched; only the send is gated. TTS is
    // already uid-gated (isVoiceOn). Every send path (click, Enter, voice) funnels
    // through this handler, so this one check covers them all.
    var _yumiUser = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
    if (!_yumiUser) {
      if (yumiInputEl) { yumiInputEl.value = ''; }
      renderYumiSignedOut();
      return;
    }
    // L3.1: before the yes, nothing is rendered, remembered or sent -- the words
    // stay in the field and the yes sheet opens (RT-10: never appendTurn first).
    if (!yumiYesOk()) { openYumiYesFromChrome(); return; }

    renderUserMessage(trimmed);
    if (yumiInputEl) { yumiInputEl.value = ''; }

    // Stage B-2.2: co-write interception, BEFORE sendMessage. If a complicate
    // is pending, the next panel reply is consumed EITHER WAY. Substantive
    // engagement weaves into THAT note (+ a fixed claim-free ack, no LLM) and
    // does NOT call sendMessage; a short question-back / refusal falls through
    // to the normal chat path below (no weave, no ack). Pending is cleared
    // either way (consumed). The onboarding branch above is the precedent.
    if (window.YumiBrain && YumiBrain.pendingComplicate) {
      var _pc = YumiBrain.pendingComplicate();
      if (_pc && _pc.entryId) {
        YumiBrain.clearPendingComplicate();
        if (isSubstantiveReflection(trimmed)) {
          if (typeof integrateReflection === 'function') {
            integrateReflection(_pc.entryId, trimmed);
          }
          renderYumiMessage('Thank you — I\'ve folded that into your note.');
          return;
        }
      }
    }

    // Stage B-3: NAME interception, also BEFORE sendMessage (mutually exclusive
    // with the co-write -- only one pending slot is ever set). If a NOTICE is
    // pending, the reply runs NAME (async, 2 proxy calls). A gated proposal
    // surfaces with the inline editable Accept/Reject control and does NOT call
    // sendMessage; a rejection/deflection dismisses the thread (recorded in
    // considerName) and FALLS THROUGH to a normal chat reply. Consumed either way.
    if (window.YumiBrain && YumiBrain.pendingNotice) {
      var _pn = YumiBrain.pendingNotice();
      if (_pn && _pn.memberIds) {
        YumiBrain.clearPendingNotice();
        yumi_request_in_flight = true;
        if (yumiSendBtnEl) { yumiSendBtnEl.disabled = true; }
        renderTypingIndicator();
        YumiBrain.considerName(_pn, trimmed).then(function (r) {
          if (r && r.surface) {
            removeTypingIndicator();
            renderYumiMessage(r.text);
            mountNameProposal(r.proposal);
            yumi_request_in_flight = false;
            if (yumiSendBtnEl) { yumiSendBtnEl.disabled = false; }
            return;
          }
          // none / gate-fail -> normal chat (the dismissal is recorded in considerName)
          return window.YumiBrain.sendMessage(trimmed).then(function (result) {
            removeTypingIndicator();
            if (!(result && result.silent)) { renderYumiMessage(result.text); }
            else { renderYumiHeld(trimmed, result.layer); }   // L3.2 (l): never silent
            yumi_request_in_flight = false;
            if (yumiSendBtnEl) { yumiSendBtnEl.disabled = false; }
          });
        }).then(null, function (err) {
          console.error('[yumi] considerName failed', err);
          removeTypingIndicator();
          yumiRenderProxyError(err);
          yumi_request_in_flight = false;
          if (yumiSendBtnEl) { yumiSendBtnEl.disabled = false; }
        });
        return;
      }
    }

    yumi_request_in_flight = true;
    if (yumiSendBtnEl) { yumiSendBtnEl.disabled = true; }
    renderTypingIndicator();

    // The existing pedagogical chat path, UNCHANGED. Reached for CONVERSATION
    // (the default) and -- by the covenant -- for ALL intellectual labor and
    // mutations, which the router routes here, never to the command lane.
    function runChat() {
      window.YumiBrain.sendMessage(trimmed).then(function (result) {
        removeTypingIndicator();
        // Fail-closed gate: a suppressed utterance is never SHOWN -- but L3.2 (l)
        // (twelfth r23a, "never silent"): the reader is told, in Day Three's words,
        // and can try again. The line that failed is still never rendered.
        if (result && result.silent) {
          renderYumiHeld(trimmed, result.layer);
          if (yumi_handsfree_active) { handsFreeReArm(); }
          return;
        }
        // The ONLY spoken site: the gated normal-chat reply. { speak: true }
        // opts renderYumiMessage into voice-out (behind the voiceOn pref).
        renderYumiMessage(result.text, null, { speak: true });
      }).catch(function (err) {
        console.error('[yumi] sendMessage failed', err);
        removeTypingIndicator();
        yumiRenderProxyError(err);
        if (yumi_handsfree_active) { handsFreeReArm(); }
      }).finally(function () {
        yumi_request_in_flight = false;
        if (yumiSendBtnEl) { yumiSendBtnEl.disabled = false; }
      });
    }

    // Prompt 3 ROUTER: classify the utterance first. A COMMAND/AMBIGUOUS verdict
    // is handled by the action layer (NAV/OPEN, read-only) and NEVER reaches
    // sendMessage; CONVERSATION falls through to runChat. classifyUtterance
    // fail-closes to CONVERSATION, and the rejection arm also routes to chat,
    // so the reader's message is never dropped.
    window.YumiBrain.classifyUtterance(trimmed).then(function (verdict) {
      var lane = (verdict && verdict.lane) ? verdict.lane : 'CONVERSATION';
      if (lane !== 'CONVERSATION') {
        removeTypingIndicator();
        yumi_request_in_flight = false;
        if (yumiSendBtnEl) { yumiSendBtnEl.disabled = false; }
        routeCommand(verdict);
        return;
      }
      runChat();
    }, function () {
      runChat();
    });
  });
  row.appendChild(sendBtn);

  // R#3: Enter sends, mirroring the Send button. Single-line <input>, so no
  // newline to preserve; .click() reuses the button's in-flight/empty/onboarding guards.
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (yumiSendBtnEl) { yumiSendBtnEl.click(); }
    }
  });

  // Wave 7 A8: the reassurance line between the thread and the compose (mock .note).
  var note = document.createElement('div');
  note.className = 'yumi-note';
  note.textContent = 'She’ll never tell you what to think. The thread is yours to take where you want.';
  panel.appendChild(note);

  panel.appendChild(row);
  return panel;
}

// L3.1 THE ONE YES, in the chrome. Until the reader says yes, Yumi is quiet: no
// Bloom, no panel, no first-run greeting -- every door to her opens the yes sheet
// instead (views.js openYumiYesSheet; the Home dock and What Yumi Sees carry it).
function yumiYesOk() {
  return typeof isYumiYesGranted === 'function' && isYumiYesGranted();
}
function openYumiYesFromChrome() {
  if (window.views && typeof window.views.openYumiYesSheet === 'function') { window.views.openYumiYesSheet('chrome'); }
}
// Re-read the yes and set the chrome to match: body.yumi-quiet hides the Bloom
// (components.css); a panel left open from before is closed. Called on every
// panel render and on every route render, so the yes and a not-now land at once.
function syncYumiYes() {
  var quiet = !yumiYesOk();
  if (document.body && document.body.classList) { document.body.classList.toggle('yumi-quiet', quiet); }
  if (quiet && yumiPanelEl && yumiPanelEl.classList.contains('yumi-panel-open')) {
    yumiPanelEl.classList.remove('yumi-panel-open');
  }
  return !quiet;
}

function renderYumiPanel() {
  if (!yumiBloomEl) {
    yumiBloomEl = buildYumiBloom();
    document.body.appendChild(yumiBloomEl);
    yumiSeatBoot();      // R-ARC S9: clear the per-session hand (boot-clear only;
                         // the ripe-backlog raise runs post-loadState from app.js,
                         // since this init fires BEFORE state is loaded).
  }
  if (!yumiPanelEl) {
    yumiPanelEl = buildYumiPanel();
    document.body.appendChild(yumiPanelEl);
  }
  if (isYumiPanelOpen() && !isArcRoute() && yumiYesOk()) {
    yumiPanelEl.classList.add('yumi-panel-open');
    renderYumiEmptyState();
  } else {
    yumiPanelEl.classList.remove('yumi-panel-open');
  }
  syncYumiYes();
}

function openYumiPanel() {
  if (!yumiYesOk()) { openYumiYesFromChrome(); return; }   // L3.1: the door to her is the yes
  if (!yumiPanelEl) { renderYumiPanel(); }
  sv('praxis_yumi_open', true);
  yumiPanelEl.classList.add('yumi-panel-open');
  // 6.2b: if onboarding is mid-flow, resume by re-rendering its transcript
  // instead of the rotating empty-state line (which would wipe the beats).
  if (onb.active) {
    renderOnboardingTranscript();
  } else {
    renderYumiEmptyState();
  }
  if (yumiInputEl) {
    yumiInputEl.focus();
  }
  deliverRaisedHand();   // R-ARC S9: Door 1 -- opening delivers the held move, then lowers
}

function closeYumiPanel() {
  if (yumiSayBack) { closeLensSayBack(); }   // L4.3: closing the panel ends a pinned say-back (nothing kept)
  sv('praxis_yumi_open', false);
  if (yumiPanelEl) {
    yumiPanelEl.classList.remove('yumi-panel-open');
  }
  // Closing the panel stops any hands-free loop (and aborts a live capture).
  if (typeof stopHandsFree === 'function' && yumi_handsfree_active) { stopHandsFree(); }
}

function toggleYumiPanel() {
  // 6.2c: key off the VISIBLE state, not the persisted flag. On an arc the
  // panel is suppressed (class stripped) while the flag may still read open;
  // a flag-based toggle would "close" an already-hidden panel (a dead first
  // click). The class is the source of truth for what the user actually sees.
  var visiblyOpen = !!(yumiPanelEl && yumiPanelEl.classList.contains('yumi-panel-open'));
  if (visiblyOpen) {
    closeYumiPanel();
  } else {
    openYumiPanel();
  }
}

// Stage B-1: the VISIBLE open state -- the panel's open marker, not the
// persisted praxis_yumi_open flag (which reads open even when the marker is
// stripped on an arc route). The Yumi-moves orchestrator surfaces only when
// this is true.
function isYumiPanelVisiblyOpen() {
  return !!(yumiPanelEl && yumiPanelEl.classList &&
            yumiPanelEl.classList.contains('yumi-panel-open'));
}

function isYumiKeyboardEventEligible(e) {
  // Allow shortcut from inside the Yumi panel (so the user can close
  // it while focused in its own input). Block when focus is in any
  // other text input, textarea, select, or contenteditable surface
  // outside the panel -- those should keep their typing semantics.
  var target = e.target;
  if (!target) { return true; }
  if (yumiPanelEl && yumiPanelEl.contains(target)) { return true; }
  var tag = target.tagName ? target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return false;
  }
  if (target.isContentEditable) { return false; }
  return true;
}

function onYumiKeydown(e) {
  if (!(e.metaKey || e.ctrlKey)) { return; }
  var key = (e.key || '').toLowerCase();
  if (key !== 'j') { return; }
  if (!isYumiKeyboardEventEligible(e)) { return; }
  e.preventDefault();
  if (!yumiYesOk()) { openYumiYesFromChrome(); return; }   // L3.1 (RT-10)
  toggleYumiPanel();
}

function initYumiUI() {
  renderYumiPanel();
  document.addEventListener('keydown', onYumiKeydown);
  // 6.2c: close the panel when navigating into an arc, so an open Yumi carried
  // in from a prior page never parks over the constellation.
  window.addEventListener('hashchange', suppressYumiOnArc);
  // L5: the per-route caption painter that rode this event is retired.
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initYumiUI);
} else {
  initYumiUI();
}

// =====================================================================
// R-ARC Slice 9 — THE RAISED-HAND SEAT (display + ls-session).
// A genuine noticing raises a HAND, never speech: the body FAB brightens
// (setBloomRaised -> the static .yumi-bloom--raised class, SR-1) and stays
// still. The hand is per-session state, ls-backed under YUMI_HAND_KEY and
// CLEARED once at boot (yumiSeatBoot) -- so leaving/reloading lowers the hand
// WITHOUT spending the noticing (SR-3 / YG-6); the thread re-raises next
// session if still ripe. SINGLE SLOT (a boolean, never a queue). LAZY COMPOSE:
// while closed the raise costs only handEligible (no proxy); the real
// scan+gate+compose runs on OPEN via deliverRaisedHand. Opened = spent.
// Per-session RAISE CAP = 3 (scan cooldown + grader budget throttle further).
// The seat NEVER speaks unbidden and NEVER touches the T2 gate or the RD-6
// hint chip (deferred to R-POLISH L5).
// =====================================================================
var YUMI_HAND_KEY  = 'praxis_yumi_hand';
var YUMI_HAND_CAP  = 3;
var yumiSeatBooted = false;

function _handState() {
  var h = ls(YUMI_HAND_KEY, null);
  if (!h || typeof h !== 'object') { h = {}; }
  if (typeof h.raised !== 'boolean') { h.raised = false; }
  if (typeof h.raises !== 'number')  { h.raises = 0; }
  if (typeof h.done !== 'boolean')   { h.done = false; }
  return h;
}
function _saveHand(h) { sv(YUMI_HAND_KEY, h); }

// "Session" = one app boot. Clear the hand ONCE per load, before any raise.
// (done = the hand has already looked and found nothing this session -- see
// deliverRaisedHand; it rests rather than re-raise at barren material, YG-12.)
function yumiSeatBoot() {
  if (yumiSeatBooted) { return; }
  yumiSeatBooted = true;
  _saveHand({ raised: false, raises: 0, done: false });
  setBloomRaised(false);
}

// SR-1: the static brighten -- a class on the BODY FAB only, never
// setBloomState (that drives the in-panel crest). Color only; adds no motion.
function setBloomRaised(on) {
  if (!yumiBloomEl) { return; }
  if (on) { yumiBloomEl.classList.add('yumi-bloom--raised'); }
  else { yumiBloomEl.classList.remove('yumi-bloom--raised'); }
}

// Raise the hand when Yumi holds a genuine noticing AND the panel is closed.
// Cheap (handEligible = no proxy) and idempotent -- safe on every note-write
// and on boot. Honors the single slot, the per-session cap, and consent.
function maybeRaiseHand() {
  if (!yumiBloomEl || isYumiPanelVisiblyOpen()) { return; }
  if (onb && onb.active) { return; }   // no glow mid-onboarding
  var h = _handState();
  if (h.raised || h.done || h.raises >= YUMI_HAND_CAP) { return; }
  if (!(window.YumiBrain && YumiBrain.handEligible)) { return; }
  var uid = (typeof resolveActiveUid === 'function') ? resolveActiveUid() : null;
  if (!uid || !YumiBrain.handEligible(uid)) { return; }
  h.raised = true;
  h.raises = h.raises + 1;
  _saveHand(h);
  setBloomRaised(true);
}

// Door 1 (FELT CANON #3): opening the Bloom delivers the held move -- and ONLY
// here. Lazy compose runs NOW; the gated line renders into the panel; the hand
// lowers. Opened = spent: the hand lowers whether or not a move surfaces (a
// quiet result just opens the panel -- the graceful fallback). Skipped during
// onboarding (the hand waits for a later open). Inline solicits never call
// this, so the hand persists through a solicit. Fire-and-forget; never blocks.
function deliverRaisedHand() {
  if (onb && onb.active) { return; }
  var h = _handState();
  if (!h.raised) { return; }
  h.raised = false;
  _saveHand(h);
  setBloomRaised(false);
  if (!(window.YumiBrain && YumiBrain.considerHeldNotice)) { return; }
  var uid = (typeof resolveActiveUid === 'function') ? resolveActiveUid() : null;
  if (!uid) { return; }
  YumiBrain.considerHeldNotice(uid).then(function (r) {
    if (r && r.surface && typeof renderYumiMessage === 'function') {
      renderYumiMessage(r.text, r);
    } else {
      // The hand looked and found nothing gate-worthy (no thread / gate-fail /
      // consent-off): REST for the session -- do not re-raise at barren
      // material (YG-12 anti-coercion; bounds speculative proxy spend to <=1
      // open per session). A genuine thread returns next session, or live via
      // the open-panel considerMove path. Cross-session re-try is intentional.
      var hh = _handState();
      hh.done = true;
      _saveHand(hh);
    }
  });
}

// Rig/read helper: is the hand currently raised (the class is the truth)?
function isHandRaised() {
  return !!(yumiBloomEl && yumiBloomEl.classList &&
            yumiBloomEl.classList.contains('yumi-bloom--raised'));
}

// =====================================================================
// L4.3 -- THE SAY-BACK (eleventh r4; tenth r1-r2; S16). Her panel with the lens
// PINNED: her first reading stays at the head as it stood; she asks what the
// books are for; the reader writes ONE line (140); she re-reads the SAME books
// through it (one call; the eval runs first), quoting it once as "You told me:
// ..."; ONE chip "Call it <name>" beside "Name it yourself", on the last reading
// only; after her first reading and two re-readings the name line opens empty.
// Nothing is written until Keep it or a name: then said[] (<=4) keeps the
// exchange (state.js lensKeepExchange) and the reader returns to the sheet.
// =====================================================================
function sbEl(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) { e.className = cls; }
  if (typeof text === 'string') { e.textContent = text; }
  return e;
}
function sbBtn(cls, text, fn) { var b = sbEl('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
function sbSeedTurn(text) {
  var t = sbEl('div', 'lx-turn y');
  var s = sbEl('span', 'seedbox');
  s.setAttribute('aria-hidden', 'true');
  if (window.PraxisHand && PraxisHand.yumiSeed) { s.innerHTML = PraxisHand.yumiSeed(); }
  t.appendChild(s);
  var p = sbEl('p');
  if (typeof text === 'string') { p.textContent = text; }
  t.appendChild(p);
  return { turn: t, p: p };
}
function sbRec(S) {
  return (S.target.kind === 'theme') ? lensThemeById(S.target.id) : lensOfferById(S.target.uid, S.target.id);
}
function closeLensSayBack() {
  yumiSayBack = null;
  if (yumiLensViewEl) { yumiLensViewEl.style.display = 'none'; yumiLensViewEl.innerHTML = ''; }
  var body = document.getElementById(YUMI_BODY_ID);
  if (body) { body.style.display = ''; }
  if (yumiInputRowEl) { yumiInputRowEl.style.display = ''; }
}
function openLensSayBack(target) {
  if (!target || !target.uid || !target.id) { return; }
  var rec = (target.kind === 'theme') ? lensThemeById(target.id) : lensOfferById(target.uid, target.id);
  if (!rec) { return; }
  if (!yumiYesOk()) { openYumiYesFromChrome(); return; }
  // The floor (engine contract §9 proof 9): no lens call of any kind under five books.
  if (typeof lensShelfCount === 'function' && lensShelfCount(target.uid) < LENS_OFFER_FLOOR) { return; }
  if (!yumiPanelEl) { renderYumiPanel(); }
  if (!yumiPanelEl || !yumiLensViewEl) { return; }
  // Opened directly, NOT via openYumiPanel: a pinned say-back must not spend a
  // held raised-hand move (that is delivered only by opening the Bloom).
  sv('praxis_yumi_open', true);
  yumiPanelEl.classList.add('yumi-panel-open');
  yumiSayBack = {
    target: target,
    first: { name: rec.name, lead: lensHers(rec, rec.lead), close: rec.close, q: lensHers(rec, rec.q), look: rec.look, n: rec.bookIds.length },
    prior: Math.max(0, (typeof rec.round === 'number' ? rec.round : 1) - 1),   // re-readings already kept
    rounds: [], busy: false, err: '', naming: false
  };
  var body = document.getElementById(YUMI_BODY_ID);
  if (body) { body.style.display = 'none'; }
  if (yumiInputRowEl) { yumiInputRowEl.style.display = 'none'; }
  var sight = yumiPanelEl.querySelector('.yumi-panel-sight-view');
  if (sight) { sight.style.display = 'none'; }
  yumiLensViewEl.style.display = '';
  renderLensSayBack();
}
function sayBackDone(name) {
  var S = yumiSayBack;
  if (!S) { return; }
  var nm = (typeof name === 'string') ? name.replace(/^\s+|\s+$/g, '').substring(0, 60) : '';
  var t = S.target, rec = sbRec(S);
  if (rec && S.rounds.length) {
    lensKeepExchange(t.kind, t.uid, t.id, S.rounds, nm);
  } else if (rec && nm) {
    if (t.kind === 'theme') { renameUserTheme(t.id, nm); }
    else { rec.name = nm; markPendingSync('lensOffers', t.uid, t.id); markLensOffersDirty(); saveState(); }   // FX-1
  }
  var said = (S.rounds.length || nm);
  closeYumiPanel();
  if (said && window.views && window.views.lxToast) {
    window.views.lxToast(nm ? ('Kept as ' + nm + '. What you said back stays with the lens.') : 'Kept. What you said back stays with the lens.');
  }
  if (typeof t.onDone === 'function') { t.onDone(); }
}
function sayBackBack() {
  var S = yumiSayBack;
  if (!S) { return; }
  var t = S.target;
  closeYumiPanel();
  if (typeof t.onDone === 'function') { t.onDone(); }
}
function sayBackSend(line) {
  var S = yumiSayBack;
  var v = (typeof line === 'string') ? line.replace(/^\s+|\s+$/g, '').substring(0, 140) : '';
  if (!S || !v || S.busy) { return; }
  var rec = sbRec(S);
  if (!rec || !(window.YumiBrain && YumiBrain.generateLensReReading)) { return; }
  if (typeof lensShelfCount === 'function' && lensShelfCount(S.target.uid) < LENS_OFFER_FLOOR) {   // the floor, re-checked at the call
    S.err = 'Lenses come once your shelf holds five books. It holds ' + lensShelfCount(S.target.uid) + '.';
    renderLensSayBack();
    return;
  }
  var cur = S.rounds.length ? S.rounds[S.rounds.length - 1] : S.first;
  S.busy = true; S.err = '';
  renderLensSayBack();
  YumiBrain.generateLensReReading({ themeLensNames: [cur.name] },
    { name: cur.name, lead: cur.lead, close: cur.close, q: cur.q, bookIds: rec.bookIds }, v).then(function (res) {
    if (yumiSayBack !== S) { return; }   // closed meanwhile
    var titles = [], i;
    for (i = 0; i < res.bookMeta.books.length; i++) { titles.push(res.bookMeta.books[i].title); }
    var s = YumiBrain.evalLensResponse(res.text, titles, null, { reReading: true, titleToId: res.bookMeta.titleToId, against: [] });
    S.busy = false;
    if (!s.length) { S.err = 'Yumi couldn’t reach for lenses just now.'; }
    else { S.rounds.push({ t: v, at: Date.now(), name: s[0].name, lead: s[0].lead, close: s[0].close, q: s[0].q }); }
    renderLensSayBack();
  }, function (err) {
    if (yumiSayBack !== S) { return; }
    S.busy = false;
    S.err = (err && err.code === 'daily_limit' && typeof aiLimitMessage === 'function') ? aiLimitMessage(err) : 'Yumi couldn’t reach for lenses just now.';
    renderLensSayBack();
  });
}
function renderLensSayBack() {
  var S = yumiSayBack, v = yumiLensViewEl;
  if (!S || !v) { return; }
  v.innerHTML = '';
  var total = S.prior + S.rounds.length, i, r, t, focusEl = null;
  // the pinned head: her FIRST reading, as it stood
  var head = sbEl('div', 'lx-phead');
  var pin = sbEl('div', 'lx-pin');
  var mk = sbEl('span', 'mark still');
  mk.setAttribute('aria-hidden', 'true');
  if (S.first.look && window.PraxisHand && PraxisHand.formSvg) { mk.innerHTML = PraxisHand.formSvg(S.first.look, PraxisHand.hash(S.first.name), '-38 -38 76 76'); }
  pin.appendChild(mk);
  var pw = sbEl('div');
  pw.appendChild(sbEl('em', '', S.first.name));
  pw.appendChild(sbEl('small', '', S.first.n + (S.first.n === 1 ? ' BOOK' : ' BOOKS') + ' · HER FIRST READING, AS IT STOOD'));
  pin.appendChild(pw);
  head.appendChild(pin);
  head.appendChild(sbEl('p', 'lx-first', (S.first.lead || '') + (S.first.close ? ' ' + S.first.close : '')));
  v.appendChild(head);
  var conv = sbEl('div', 'lx-conv');
  conv.appendChild(sbSeedTurn('What are these books for, to you?').turn);
  for (i = 0; i < S.rounds.length; i++) {
    r = S.rounds[i];
    var me = sbEl('div', 'lx-turn');
    var bub = sbEl('div', 'lx-me');
    bub.appendChild(sbEl('p', '', '“' + r.t + '”'));
    me.appendChild(bub);
    conv.appendChild(me);
    t = sbSeedTurn();
    t.p.appendChild(document.createTextNode(r.lead + ' ' + r.close));
    t.p.appendChild(sbEl('em', 'lx-yq2', r.q));
    if (i === S.rounds.length - 1 && total < 2 && !S.naming) {
      var chips = sbEl('div', 'lx-chips');
      var call = sbBtn('lx-chip gold', 'Call it ', (function (nm) { return function () { sayBackDone(nm); }; })(r.name));
      call.appendChild(sbEl('em', '', r.name));
      chips.appendChild(call);
      chips.appendChild(sbBtn('lx-chip', 'Name it yourself', function () { S.naming = true; renderLensSayBack(); }));
      var wrapT = sbEl('div');
      wrapT.appendChild(t.p);
      wrapT.appendChild(chips);
      t.turn.appendChild(wrapT);
    }
    conv.appendChild(t.turn);
  }
  if (total >= 2 || S.naming) {
    if (total >= 2) {
      conv.appendChild(sbSeedTurn('Three readings is enough from me. The name is yours.' + (total === 2 ? ' Her last question is held with the lens.' : '')).turn);
    }
    var nl = sbEl('div', 'lx-line');
    var ni = sbEl('input');
    ni.type = 'text'; ni.maxLength = 60;
    ni.setAttribute('placeholder', 'Name it…');
    ni.setAttribute('aria-label', 'Name this lens');
    ni.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sayBackDone(ni.value); }
      if (e.key === 'Escape') { e.preventDefault(); sayBackBack(); }
    });
    nl.appendChild(ni);
    var nb = sbBtn('', '', function () { sayBackDone(ni.value); });
    nb.setAttribute('aria-label', 'Keep this name');
    nb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
    nl.appendChild(nb);
    conv.appendChild(nl);
    focusEl = ni;
  } else {
    if (S.busy) { conv.appendChild(sbSeedTurn('Reading across these books…').turn); }
    if (S.err) { conv.appendChild(sbSeedTurn(S.err).turn); }
    var ln = sbEl('div', 'lx-line');
    var inp = sbEl('input');
    inp.type = 'text'; inp.maxLength = 140;
    inp.setAttribute('placeholder', total ? 'Say more…' : 'Write back, one line…');
    inp.setAttribute('aria-label', 'Write back to Yumi');
    if (S.busy) { inp.disabled = true; }
    var cnt = sbEl('span', 'lx-n', '0/140');
    inp.addEventListener('input', function () { cnt.textContent = inp.value.length + '/140'; });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sayBackSend(inp.value); }
      if (e.key === 'Escape') { e.preventDefault(); sayBackBack(); }
    });
    ln.appendChild(inp);
    ln.appendChild(cnt);
    var send = sbBtn('', '', function () { sayBackSend(inp.value); });
    send.setAttribute('aria-label', 'Say it back');
    send.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    if (S.busy) { send.disabled = true; }
    ln.appendChild(send);
    conv.appendChild(ln);
    focusEl = inp;
  }
  conv.appendChild(sbEl('p', 'lx-fine', 'Her claims stay about the books. What you write is kept with the lens; you can forget it on What Yumi Sees.'));
  v.appendChild(conv);
  var foot = sbEl('div', 'lx-pfoot');
  foot.appendChild(sbBtn('pill', 'Keep it', function () { sayBackDone(''); }));
  foot.appendChild(sbBtn('ghost', 'Back to the lens', sayBackBack));
  v.appendChild(foot);
  if (focusEl && !S.busy) { focusEl.focus(); }
}

window.YumiUI = {
  render:               renderYumiPanel,
  open:                 openYumiPanel,
  close:                closeYumiPanel,
  toggle:               toggleYumiPanel,
  isOpen:               isYumiPanelOpen,
  visiblyOpen:          isYumiPanelVisiblyOpen,
  maybeRaiseHand:       maybeRaiseHand,
  handRaised:           isHandRaised,
  greetings:            YUMI_GREETINGS,
  // 6.2b: maybeStartOnboarding is the gated entry called by the auth
  // callbacks; startOnboarding is the ungated beginner (also the Phase C
  // verification entry point).
  maybeStartOnboarding: maybeStartOnboarding,
  startOnboarding:      startOnboarding,
  // 6.2b.1: called by the auth callbacks to keep the body-level panel from
  // showing a stale onboarding transcript across an in-app re-auth.
  refreshPanelForAuth:  refreshYumiPanelForAuthChange,
  // L3.1: re-read the one yes into the chrome (Bloom / panel); views.renderRoute
  // and the yes sheet call it.
  syncYes:              syncYumiYes,
  // L4.3: the say-back -- her panel with a lens pinned (eleventh r4)
  openLensSayBack:      openLensSayBack,
  closeLensSayBack:     closeLensSayBack
};

// =====================================================================
// LENS PANEL (S4) -- opened by the shelf's "Ask Yumi for more lenses".
// Yumi at the head, the user's hand-made lenses as cards (Rename / Not
// this), an "or name one yourself" input (reuses createUserTheme), and the
// covenant line. AI-PROPOSED lenses are a feature-flagged STUB (default
// off) -- live generation is the gated SEC follow-on. Esc / backdrop /
// close dismiss; focus is saved on open and restored on close.
// =====================================================================
var LENS_PANEL_ID    = 'lens-panel';
var lensPanelEl      = null;
var lensPanelBodyEl  = null;
var lensPanelLastFocus = null;

// L4.3: the S3 suggestion machinery (the flag, the generator call, adopt/dismiss/
// rename, the retry, the proposed card) is retired -- the Lenses page (views.js)
// owns Yumi's reading now, through the one generation path (lensRunGeneration).

// The signed-in user's hand-made lenses (userThemes), name-sorted.
function lensPanelUserThemes() {
  var u = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  var out = [];
  if (u && u.uid && state.userThemes) {
    var k;
    for (k in state.userThemes) {
      if (Object.prototype.hasOwnProperty.call(state.userThemes, k) &&
          state.userThemes[k] && state.userThemes[k].userId === u.uid) {
        out.push(state.userThemes[k]);
      }
    }
  }
  out.sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
  return out;
}

function buildLensCard(theme) {
  var card = document.createElement('div');
  card.className = 'lens-card';
  card.setAttribute('data-lens-id', theme.id);

  var main = document.createElement('div');
  main.className = 'lens-card-main';
  var name = document.createElement('span');
  name.className = 'lens-card-name';
  // S5: the shared crest sits in the kept-lens icon slot (one source).
  name.appendChild(yumiGlyphNode(16, 'yumi-glyph-lead'));
  name.appendChild(document.createTextNode(theme.name));
  main.appendChild(name);
  var meta = document.createElement('span');
  meta.className = 'lens-card-meta';
  var n = Array.isArray(theme.bookIds) ? theme.bookIds.length : 0;
  meta.textContent = n + (n === 1 ? ' book' : ' books');
  main.appendChild(meta);
  card.appendChild(main);

  var actions = document.createElement('div');
  actions.className = 'lens-card-actions';
  var renameBtn = document.createElement('button');
  renameBtn.type = 'button';
  renameBtn.className = 'lens-card-action';
  renameBtn.textContent = 'Rename';
  renameBtn.addEventListener('click', function () { lensCardRename(theme.id); });
  actions.appendChild(renameBtn);
  var dropBtn = document.createElement('button');
  dropBtn.type = 'button';
  dropBtn.className = 'lens-card-action lens-card-action-drop';
  dropBtn.textContent = 'Not this';
  dropBtn.addEventListener('click', function () {
    if (typeof deleteUserTheme === 'function' && deleteUserTheme(theme.id)) {
      lensPanelRefresh();
    }
  });
  actions.appendChild(dropBtn);
  card.appendChild(actions);
  return card;
}

// Inline rename: swap the card for an input + Save. Enter commits, Escape
// cancels (and is stopped from bubbling to the panel's Escape-to-close).
function lensCardRename(themeId) {
  if (!lensPanelBodyEl) { return; }
  var card = lensPanelBodyEl.querySelector('[data-lens-id="' + themeId + '"]');
  var theme = state.userThemes && state.userThemes[themeId];
  if (!card || !theme) { return; }
  card.innerHTML = '';
  var inp = document.createElement('input');
  inp.type = 'text';
  inp.className = 'lens-card-rename-input';
  inp.value = theme.name;
  inp.setAttribute('autocomplete', 'off');
  card.appendChild(inp);
  var save = document.createElement('button');
  save.type = 'button';
  save.className = 'lens-card-action';
  save.textContent = 'Save';
  function commit() {
    if (typeof renameUserTheme === 'function') { renameUserTheme(themeId, inp.value); }
    lensPanelRefresh();
  }
  save.addEventListener('click', commit);
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    else if (e.key === 'Escape') { e.stopPropagation(); lensPanelRefresh(); }
  });
  card.appendChild(save);
  inp.focus();
  inp.select();
}

// Re-render the panel body and, if the shelf is the current route, refresh
// its Lenses rail so a create/rename/delete shows immediately.
function lensPanelRefresh() {
  renderLensPanelBody();
  var route = location.hash.replace(/^#/, '').split('/')[0];
  if (route === 'books' && typeof renderShelf === 'function') {
    renderShelf();
  }
}

function renderLensPanelBody() {
  if (!lensPanelBodyEl) { return; }
  lensPanelBodyEl.innerHTML = '';

  // L4.3 (engine contract §4, §7): Yumi's lens suggestions have left this panel --
  // her reading and her offers live on the Lenses page (ruling 86), and the one
  // yes is the only switch (the old per-device suggestions flag is retired). One row goes there.
  var sug = document.createElement('div');
  sug.className = 'lens-panel-section';
  var toLenses = document.createElement('button');
  toLenses.type = 'button';
  toLenses.className = 'lens-panel-lenses-row';
  toLenses.appendChild(document.createTextNode('Lenses'));
  var toChev = document.createElement('span');
  toChev.className = 'chev';
  toChev.setAttribute('aria-hidden', 'true');
  toChev.textContent = '›';
  toLenses.appendChild(toChev);
  toLenses.addEventListener('click', function () { closeLensPanel(); location.hash = '#lenses'; });
  sug.appendChild(toLenses);
  lensPanelBodyEl.appendChild(sug);

  // Your hand-made lenses.
  var mine = document.createElement('div');
  mine.className = 'lens-panel-section';
  var mineLabel = document.createElement('div');
  mineLabel.className = 'lens-panel-section-label';
  mineLabel.textContent = 'Your lenses';
  mine.appendChild(mineLabel);
  var list = lensPanelUserThemes();
  if (list.length === 0) {
    var none = document.createElement('p');
    none.className = 'lens-panel-stub';
    none.textContent = 'No hand-made lenses yet — name one below.';
    mine.appendChild(none);
  } else {
    var i;
    for (i = 0; i < list.length; i++) {
      mine.appendChild(buildLensCard(list[i]));
    }
  }
  lensPanelBodyEl.appendChild(mine);

  // Name your own -- reuses the existing createUserTheme write path.
  var make = document.createElement('div');
  make.className = 'lens-panel-make';
  var makeLabel = document.createElement('label');
  makeLabel.className = 'lens-panel-make-label';
  makeLabel.setAttribute('for', 'lens-panel-make-input');
  makeLabel.textContent = 'or name one yourself';
  make.appendChild(makeLabel);
  var row = document.createElement('div');
  row.className = 'lens-panel-make-row';
  var input = document.createElement('input');
  input.type = 'text';
  input.id = 'lens-panel-make-input';
  input.className = 'lens-panel-make-input';
  input.setAttribute('placeholder', 'e.g. Books that changed my mind');
  input.setAttribute('autocomplete', 'off');
  row.appendChild(input);
  var addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = 'lens-panel-make-btn';
  addBtn.textContent = 'Create lens';
  function doCreate() {
    var v = input.value.replace(/^\s+|\s+$/g, '');
    if (v === '') { return; }
    if (typeof createUserTheme === 'function' && createUserTheme(v)) {
      input.value = '';
      lensPanelRefresh();
      var again = lensPanelEl ? lensPanelEl.querySelector('#lens-panel-make-input') : null;
      if (again) { again.focus(); }
    }
  }
  addBtn.addEventListener('click', doCreate);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); doCreate(); }
  });
  row.appendChild(addBtn);
  make.appendChild(row);
  lensPanelBodyEl.appendChild(make);

  // Covenant.
  var cov = document.createElement('p');
  cov.className = 'lens-panel-covenant';
  cov.textContent = 'Yumi works only from what your books are — never from what’s inside them, and never from your private notes.';
  lensPanelBodyEl.appendChild(cov);
}

function buildLensPanel() {
  var overlay = document.createElement('div');
  overlay.id = LENS_PANEL_ID;
  overlay.className = 'lens-panel-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Lenses');

  var backdrop = document.createElement('div');
  backdrop.className = 'lens-panel-backdrop';
  backdrop.addEventListener('click', function () { closeLensPanel(); });
  overlay.appendChild(backdrop);

  var panel = document.createElement('div');
  panel.className = 'lens-panel';

  var header = document.createElement('div');
  header.className = 'lens-panel-header';
  var glyph = document.createElement('span');
  glyph.className = 'lens-panel-glyph';
  glyph.setAttribute('aria-hidden', 'true');
  // S6: the panel-head crest routes through the single shared source so
  // there is ONE glyph geometry app-wide (the .lens-panel-glyph CSS sizes it).
  glyph.innerHTML = yumiGlyph(40, false);
  header.appendChild(glyph);
  var headtext = document.createElement('div');
  headtext.className = 'lens-panel-headtext';
  var title = document.createElement('h2');
  title.className = 'lens-panel-title';
  title.textContent = 'Lenses';
  var sub = document.createElement('p');
  sub.className = 'lens-panel-sub';
  sub.textContent = 'Ways of reading across your shelf.';
  headtext.appendChild(title);
  headtext.appendChild(sub);
  header.appendChild(headtext);
  var close = document.createElement('button');
  close.type = 'button';
  close.className = 'lens-panel-close';
  close.setAttribute('aria-label', 'Close');
  close.textContent = '×';
  close.addEventListener('click', function () { closeLensPanel(); });
  header.appendChild(close);
  panel.appendChild(header);

  var body = document.createElement('div');
  body.className = 'lens-panel-body';
  body.id = 'lens-panel-body';
  panel.appendChild(body);
  lensPanelBodyEl = body;

  overlay.appendChild(panel);
  return overlay;
}

function onLensPanelKeydown(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeLensPanel(); return; }
  if (e.key === 'Tab' && lensPanelEl) {
    var f = lensPanelEl.querySelectorAll('button, input, [tabindex]');
    if (f.length) {
      var first = f[0];
      var last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
}

function openLensPanel() {
  if (!lensPanelEl) {
    lensPanelEl = buildLensPanel();
    document.body.appendChild(lensPanelEl);
  }
  lensPanelLastFocus = document.activeElement;
  // L4.3: opening the panel never calls Yumi (CO-1's stored-once law, kept). Her
  // reading moved to the Lenses page, where it runs only by the bound or a tap.
  renderLensPanelBody();
  lensPanelEl.classList.add('lens-panel-open');
  document.addEventListener('keydown', onLensPanelKeydown);
  var inp = lensPanelEl.querySelector('#lens-panel-make-input');
  if (inp) { inp.focus(); }
}

function closeLensPanel() {
  if (lensPanelEl) { lensPanelEl.classList.remove('lens-panel-open'); }
  document.removeEventListener('keydown', onLensPanelKeydown);
  // Restore focus to the opener. A create/rename/delete re-renders the shelf
  // rail, which detaches the original "Ask Yumi" button; fall back to the
  // live one (or leave focus alone) so close never throws into a dead node.
  var restore = lensPanelLastFocus;
  if (!restore || !document.body.contains(restore)) {
    restore = document.querySelector('.shelf-lens-ask');
  }
  if (restore && restore.focus) { restore.focus(); }
  lensPanelLastFocus = null;
}

window.PraxisLensPanel = {
  open:  openLensPanel,
  close: closeLensPanel
};

console.log('yumi-ui.js loaded');
