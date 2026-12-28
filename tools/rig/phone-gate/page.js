// Praxis rig -- phone-gate/page.js: the phone gate's page side (PG, 16 Dec 2026; docs/gate-design-note.md sections A
// and C). Loaded into a device by the phone-gate suite (tools/rig/scenarios/phone-gate.js) after the device opens:
//   await d.ev("(async function () { (0, eval)(await (await fetch('/__rig/phone-gate/page.js', { cache: 'no-store' })).text()); return 1; })()");
// It defines window.__pg and nothing else. It holds the gate's two page-side switches (section A) and the probes the
// suite's seven checks read. It changes no app file: everything here is done from the test side, in the device.
//
// THE TWO SWITCHES
//   __pg.notch(on)   the NOTCH SWITCH. The rig's iframe answers env(safe-area-inset-*) with 0, so its flower and its
//                    tab bar sit lower than on an iPhone (--tabbar-h, assets/components.css:17763). On: every stylesheet
//                    declaration block and every inline style that names env(safe-area-inset-*) is rewritten with
//                    47 px top, 34 px bottom, 0 left and right (an iPhone with a notch, upright); its own text is kept.
//                    It is called again before every measurement, so an inline style the app writes later (js/views.js
//                    sets one on a button's bottom) is rewritten too. Off: every rewritten text put back.
//                    It never touches a media rule's text or matchMedia (tools/checks.ps1's motion guard).
//   __pg.catchErrors()  the CONSOLE.ERROR CATCH: console.error still prints, and each call is kept in __pg.errs.
//                    The bridge (tools/rig/bridge.js) already carries uncaught errors and rejections to the driver.
//                    Known limit: a console.error the app makes while it loads, before this file is in, is not caught.
//
// THE PROBES (one call each; every answer is plain data the suite turns into fault lines)
//   __pg.probe()     checks 1 to 4 at the current scroll: fields under 16 px, fixed and sticky layers, targets under
//                    44 px, sideways scroll (section A's definitions; see each below).
//   __pg.flower()    check 5: the flower hidden a moment, elementFromPoint at its centre and four corners; a control
//                    found there counts only if it is still there with every scroller under that point at its end
//                    (choice 5: the reader cannot scroll it out from under).
//   __pg.tapAt / __pg.tap   a hit-tested tap (L19): the element drawn at the point is what is clicked.
// A "thing" is named by tag and class, never by pixels: tag#id when it has an id, else tag.firstclass, else the
// nearest named ancestor then " > " and the tag.
// Rig code, not app code: the app's ES3 rule does not bind it.
(function () {
  if (window.__pg) { return; }
  var PG = window.__pg = { errs: [], notchOn: false };

  // ---------------------------------------------------------------- naming
  function cls(e) {
    var c = e.className;
    if (c && typeof c === 'object' && typeof c.baseVal === 'string') { c = c.baseVal; }
    c = (typeof c === 'string') ? c.replace(/^\s+|\s+$/g, '') : '';
    return c ? c.split(/\s+/)[0] : '';
  }
  function own(e) {
    var t = e.tagName.toLowerCase();
    if (e.id && !/\d{5,}/.test(e.id)) { return t + '#' + e.id; }   // an id holding a long number is made at run time: not a name
    var c = cls(e);
    return c ? t + '.' + c : '';
  }
  PG.name = function (e) {
    if (!e || !e.tagName) { return 'none'; }
    var n = own(e);
    if (n) { return n; }
    var p = e.parentElement;
    while (p && p !== document.documentElement) { var pn = own(p); if (pn) { return pn + ' > ' + e.tagName.toLowerCase(); } p = p.parentElement; }
    return e.tagName.toLowerCase();
  };
  function r1(v) { return Math.round(v * 10) / 10; }

  // ---------------------------------------------------------------- the notch switch
  var INSET = { top: '47px', bottom: '34px', left: '0px', right: '0px' };
  var RE_ENV = /env\(\s*safe-area-inset-(top|bottom|left|right)\s*(,[^()]*(\([^()]*\))?[^()]*)?\)/g;
  function sub(t) { return t.replace(RE_ENV, function (m, side) { return INSET[side]; }); }
  var rewritten = [];   // { s: a CSSStyleDeclaration, t: its own text }
  function known(s) { for (var i = 0; i < rewritten.length; i++) { if (rewritten[i].s === s) { return true; } } return false; }
  function walk(rules) {
    var n = 0, j, r;
    for (j = 0; j < rules.length; j++) {
      r = rules[j];
      if (r.style && r.style.cssText && r.style.cssText.indexOf('safe-area-inset') !== -1 && !known(r.style)) {
        rewritten.push({ s: r.style, t: r.style.cssText }); r.style.cssText = sub(r.style.cssText); n++;
      }
      if (r.cssRules) { n += walk(r.cssRules); }
    }
    return n;
  }
  PG.notch = function (on) {
    var k, n = 0, m = 0, l, i, s;
    if (on) {
      for (k = 0; k < document.styleSheets.length; k++) { try { n += walk(document.styleSheets[k].cssRules); } catch (e) {} }
      l = document.querySelectorAll('[style*="safe-area-inset"]');
      for (i = 0; i < l.length; i++) { s = l[i].style; if (!known(s)) { rewritten.push({ s: s, t: s.cssText }); } s.cssText = sub(s.cssText); m++; }
    } else {
      for (i = 0; i < rewritten.length; i++) { rewritten[i].s.cssText = rewritten[i].t; }
      rewritten = [];
    }
    PG.notchOn = !!on;
    return { on: !!on, rules: n, inline: m, kept: rewritten.length };
  };
  // what the notch switch moved, read off the page: the tab bar's height and the flower's gap to the bottom
  PG.notchRead = function () {
    var t = document.getElementById('tabbar'), f = document.getElementById('yumi-bloom'), tr = t && t.getBoundingClientRect(), fr = f && f.getBoundingClientRect();
    return { tabbar: tr ? Math.round(tr.height) : null, flowerGap: (fr && fr.height) ? Math.round(innerHeight - fr.bottom) : null };
  };
  // is the switch in force? The app's own tab bar height token, read off the page (it names the bottom inset)
  PG.notchHeld = function () { return getComputedStyle(document.documentElement).getPropertyValue('--tabbar-h').indexOf('34px') !== -1; };
  // the page's state, printed when the switch is found not in force
  PG.notchState = function () {
    var t = document.getElementById('tabbar'), cs = t ? getComputedStyle(t) : null;
    return { tabbarH: getComputedStyle(document.documentElement).getPropertyValue('--tabbar-h'), height: cs && cs.height, display: cs && cs.display,
      phone: matchMedia('(max-width: 759px)').matches, width: innerWidth, sheets: document.styleSheets.length, kept: rewritten.length, hash: location.hash };
  };

  // ---------------------------------------------------------------- the console.error catch
  PG.catchErrors = function () {
    if (PG._caught) { return 'again'; }
    PG._caught = true;
    var o = console.error;
    console.error = function () {
      var a = [], i;
      for (i = 0; i < arguments.length; i++) { try { a.push((arguments[i] && arguments[i].stack) ? String(arguments[i].stack).split('\n')[0] : String(arguments[i])); } catch (e) { a.push('?'); } }
      PG.errs.push(a.join(' '));
      return o.apply(console, arguments);
    };
    return 'caught';
  };

  // ---------------------------------------------------------------- what is shown, and where
  function shown(e) {
    var r = e.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) { return null; }
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true })) { return null; }
    var cs = getComputedStyle(e);
    if (cs.visibility !== 'visible') { return null; }
    return r;
  }
  function inFixed(e) { var a = e; while (a && a !== document.documentElement) { if (getComputedStyle(a).position === 'fixed') { return true; } a = a.parentElement; } return false; }
  // on screen: a fixed thing (or one inside a fixed thing) where the screen is; anything else where the page reaches,
  // and not cut away by a box that hides its overflow (a box that scrolls can bring it into view: that counts)
  function onScreen(e, r) {
    var vw = document.documentElement.clientWidth, vh = innerHeight, de = document.scrollingElement || document.documentElement;
    if (inFixed(e)) { if (r.right <= 0 || r.bottom <= 0 || r.left >= vw || r.top >= vh) { return false; } }
    else if (r.bottom + scrollY <= 0 || r.top + scrollY >= de.scrollHeight || r.right + scrollX <= 0 || r.left + scrollX >= de.scrollWidth) { return false; }
    var a = e.parentElement, cs, ar;
    while (a && a !== document.body && a !== document.documentElement) {
      cs = getComputedStyle(a);
      if (/(hidden|clip)/.test(cs.overflowX + ' ' + cs.overflowY) && !/(auto|scroll)/.test(cs.overflowX + ' ' + cs.overflowY)) {
        ar = a.getBoundingClientRect();
        if (r.right <= ar.left || r.left >= ar.right || r.bottom <= ar.top || r.top >= ar.bottom) { return false; }
      }
      a = a.parentElement;
    }
    return true;
  }
  var FIELD = 'input:not([type="hidden"]), textarea, select, [contenteditable=""], [contenteditable="true"]';
  var TARGET = 'a[href], button, input:not([type="hidden"]), textarea, select, summary, [contenteditable=""], [contenteditable="true"], [role="button"], [role="link"], [role="tab"], [role="switch"]';
  // a link in running text: drawn inline, with words of its own block beside it
  function inText(e) {
    if (e.tagName !== 'A' || getComputedStyle(e).display !== 'inline') { return false; }
    var p = e.parentElement, n;
    if (!p) { return false; }
    for (n = p.firstChild; n; n = n.nextSibling) { if (n !== e && n.nodeType === 3 && /\S/.test(n.nodeValue)) { return true; } }
    return false;
  }

  // checks 1 to 4, at the current scroll; looked counts the fields and targets it measured (so a probe that finds nothing to
  // measure shows as nothing, never as a pass)
  PG.probe = function () {
    var out = { fields: [], layers: [], targets: [], sideways: null, looked: { fields: 0, targets: 0 } }, seen = {}, l, i, e, r, fs, cs;
    // 1. a field under 16 px: computed font-size of each visible, on-screen field
    l = document.querySelectorAll(FIELD);
    for (i = 0; i < l.length; i++) {
      e = l[i]; r = shown(e); if (!r || !onScreen(e, r)) { continue; }
      out.looked.fields++; fs = parseFloat(getComputedStyle(e).fontSize);
      if (fs < 16) { out.fields.push({ thing: PG.name(e), m: r1(fs) + ' px (needs 16)' }); }
    }
    // 2. a fixed layer: every rendered element whose computed position is fixed or sticky (rendered: it has a box,
    //    whether or not it is on the screen; a closed layer is a layer)
    l = document.body.getElementsByTagName('*');
    for (i = 0; i < l.length; i++) {
      e = l[i]; cs = getComputedStyle(e);
      if (cs.position !== 'fixed' && cs.position !== 'sticky') { continue; }
      if (!e.getClientRects().length) { continue; }
      var nm = PG.name(e);
      if (seen['L' + nm]) { continue; }
      seen['L' + nm] = 1; r = e.getBoundingClientRect();
      out.layers.push({ thing: nm, m: cs.position + ' ' + Math.round(r.width) + ' x ' + Math.round(r.height) + ' at ' + Math.round(r.left) + ',' + Math.round(r.top) });
    }
    // 3. a target under 44 px: visible, on-screen controls; either side under 44; a link in running text excused
    l = document.querySelectorAll(TARGET);
    for (i = 0; i < l.length; i++) {
      e = l[i]; r = shown(e); if (!r || !onScreen(e, r) || inText(e)) { continue; }
      out.looked.targets++;
      if (r.width < 44 || r.height < 44) {
        var tn = PG.name(e);
        if (seen['T' + tn]) { continue; }
        seen['T' + tn] = 1;
        out.targets.push({ thing: tn, m: r1(r.width) + ' x ' + r1(r.height) + ' (needs 44)' });
      }
    }
    // 4. sideways: scrollWidth > clientWidth + 1; names the widest element no scroller clips (and no fixed box holds)
    var de = document.scrollingElement || document.documentElement, cw = de.clientWidth, sw = de.scrollWidth;
    if (sw > cw + 1) {
      var best = null, bestR = 0, a, clip, ar2, c2;
      l = document.body.getElementsByTagName('*');
      for (i = 0; i < l.length; i++) {
        e = l[i]; r = e.getBoundingClientRect();
        if (!(r.width > 0) || r.right + scrollX <= cw + 1 || r.right <= bestR + 0.5) { continue; }
        clip = false; a = e;
        while (a && a !== document.body) {
          c2 = getComputedStyle(a);
          if (c2.position === 'fixed') { clip = true; break; }
          if (a !== e && c2.overflowX !== 'visible') { ar2 = a.getBoundingClientRect(); if (ar2.right + scrollX <= cw + 1) { clip = true; break; } }
          a = a.parentElement;
        }
        if (!clip) { best = e; bestR = r.right; }
      }
      out.sideways = { thing: best ? PG.name(best) : 'none', m: (best ? Math.round(bestR + scrollX) : sw) + ' px (page ' + cw + ')' };
    }
    return out;
  };

  // ---------------------------------------------------------------- check 5: the flower over a control
  var CONTROL = 'a[href], button, input:not([type="hidden"]), textarea, select, summary, label, [contenteditable=""], [contenteditable="true"], [role="button"], [role="link"], [role="tab"], [role="switch"], [role="radio"], [role="checkbox"], [role="menuitem"], [role="option"], [tabindex]:not([tabindex="-1"])';
  function controlAt(x, y) {
    var h = document.elementFromPoint(x, y);
    return (h && h.closest) ? h.closest(CONTROL) : null;
  }
  function scrollersUnder(x, y) {
    var h = document.elementFromPoint(x, y), o = [], a = h, cs;
    while (a && a !== document.body && a !== document.documentElement) {
      cs = getComputedStyle(a);
      if (/(auto|scroll)/.test(cs.overflowY) && a.scrollHeight > a.clientHeight + 1) { o.push(a); }
      a = a.parentElement;
    }
    o.push(document.scrollingElement || document.documentElement);
    return o;
  }
  PG.flower = function () {
    var f = document.getElementById('yumi-bloom');
    if (!f) { return { flower: 'none', hits: [] }; }
    var fr = f.getBoundingClientRect(), fcs = getComputedStyle(f);
    if (!(fr.width > 0 && fr.height > 0) || fcs.visibility !== 'visible' || fcs.display === 'none' || (f.checkVisibility && !f.checkVisibility({ opacityProperty: true, checkOpacity: true }))) {
      return { flower: 'hidden', hits: [] };
    }
    var pts = [['centre', fr.left + fr.width / 2, fr.top + fr.height / 2], ['top left', fr.left + 1, fr.top + 1],
      ['top right', fr.right - 1, fr.top + 1], ['bottom left', fr.left + 1, fr.bottom - 1], ['bottom right', fr.right - 1, fr.bottom - 1]];
    var hits = [], i, c, sc, was, j, c2, done = {};
    // hidden a moment, the flower and every part of it (a part may set its own visibility), and out of hit-testing
    var hide = document.createElement('style');
    hide.textContent = '#yumi-bloom, #yumi-bloom * { visibility: hidden !important; pointer-events: none !important; }';
    document.head.appendChild(hide);
    try {
      for (i = 0; i < pts.length; i++) {
        c = controlAt(pts[i][1], pts[i][2]);
        if (!c) { continue; }
        // can the reader scroll it out from under? every scroller under the point to its end, then look again
        sc = scrollersUnder(pts[i][1], pts[i][2]); was = [];
        for (j = 0; j < sc.length; j++) { was.push(sc[j].scrollTop); sc[j].scrollTop = sc[j].scrollHeight; }
        c2 = controlAt(pts[i][1], pts[i][2]);
        for (j = sc.length - 1; j >= 0; j--) { sc[j].scrollTop = was[j]; }
        if (!c2) { continue; }
        var nm = PG.name(c2);
        if (done[nm]) { continue; }
        done[nm] = 1;
        var cr = c2.getBoundingClientRect();
        hits.push({ thing: nm, m: 'under the flower at its ' + pts[i][0] + ' (' + Math.round(pts[i][1]) + ',' + Math.round(pts[i][2]) + '), the control ' + Math.round(cr.width) + ' x ' + Math.round(cr.height) });
      }
    } finally { if (hide.parentNode) { hide.parentNode.removeChild(hide); } }
    return { flower: 'shown', rect: [Math.round(fr.left), Math.round(fr.top), Math.round(fr.width), Math.round(fr.height)], hits: hits };
  };

  // ---------------------------------------------------------------- a hit-tested tap (L19)
  PG.tapAt = function (x, y) {
    var h = document.elementFromPoint(x, y);
    if (!h) { return null; }
    h.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window }));
    return h;
  };
  // tap e at its centre, scrolled into view first; "ok" only when e (or what it holds) is what is drawn there
  PG.tap = function (e) {
    if (!e) { return 'none'; }
    try { e.scrollIntoView({ block: 'center' }); } catch (x) {}
    var r = e.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) { return 'no size'; }
    var x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, h = document.elementFromPoint(x0, y0);
    if (!h || !(h === e || e.contains(h))) { return 'covered by ' + (h ? PG.name(h) : 'nothing'); }
    PG.tapAt(x0, y0);
    return 'ok';
  };
  // tap the control e where its label is drawn (part of e: a way on Capture's circle is a third of a ring, so its own
  // centre may be the ring's middle); "ok" only when the tap lands inside e
  PG.tapLabel = function (e, label) {
    if (!e) { return 'none'; }
    var l = (label && e.querySelector(label)) || e, r = l.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) { return 'no size'; }
    var x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, h = document.elementFromPoint(x0, y0);
    if (!h || !(h === e || e.contains(h))) { return 'covered by ' + (h ? PG.name(h) : 'nothing'); }
    PG.tapAt(x0, y0);
    return 'ok';
  };
  // settled: two frames, then no node added or removed, no text and no class (or hidden, open, aria-expanded) changed
  // for 150 ms, at most 2.5 s; a promise d.ev() waits on. (Style and the sky's own attributes are not watched: the sky
  // moves for as long as the machine lets it, and reduced motion is forced on for everything else.)
  PG.settle = function () {
    return new Promise(function (res) {
      var last = Date.now(), t0 = last, mo = new MutationObserver(function () { last = Date.now(); });
      mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-expanded'] });
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        (function poll() {
          var now = Date.now();
          if (now - last >= 150 || now - t0 >= 2500) { mo.disconnect(); res(now - t0); return; }
          setTimeout(poll, 30);
        })();
      }); });
    });
  };
})();
