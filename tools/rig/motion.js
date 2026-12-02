// Praxis rig -- motion.js: THE one reduced-motion switch (TOOLING, 1 Dec 2026). Every suite that needs reduced motion
// on or off uses motion() from here and keeps no copy of its own: tools/checks.ps1's "guard one-motion-switch" check
// fails if a second copy appears anywhere else under tools/rig/.
//
// Why: two pushes in a row (B2, then B3) turned Checks red because GitHub's Windows machine has reduced motion ON, and
// each suite switched it its own way. The rig cannot set the media feature itself, so this switches the app from the
// test side, in the device:
//   - the stylesheets: in every @media rule whose condition names prefers-reduced-motion, the condition is rewritten
//     so it is always true or always false (the original text is kept and put back);
//   - the app's direct reads: window.matchMedia is wrapped so a query naming prefers-reduced-motion answers the forced
//     setting (views.js scanRM, capPrefersReduced, the route fade and two more, yumi-ui.js). hand.js reads it once at
//     load, before any suite can switch, so its sky keeps the machine's own setting.
// The machine's own setting is read from the REAL matchMedia on the first call, before anything is forced.
//
// motion(mode) returns JavaScript (a string) to run in a device with d.ev(...); it answers an object:
//   mode 'on'      force reduced motion ON, whatever the machine has
//   mode 'off'     force it OFF, whatever the machine has
//   mode 'machine' put everything back: every rule's own text, the real matchMedia
//   -> { mode, machine,   the machine's own setting (true = reduced motion on), read before any forcing
//        rules,           how many reduced-motion @media rules were found
//        own,             how many of them now hold their own (original) text
//        css,             what the app's stylesheets now do: true when the app-wide reduced-motion rule
//                         (components.css, L1.2b: the body's transition 0.01 ms) is in force
//        js,              what the app's own read now answers: matchMedia('(prefers-reduced-motion: reduce)').matches
//        real }           true when window.matchMedia is the browser's own again
// What a suite should expect: 'on' -> css true, js true; 'off' -> css false, js false; 'machine' -> own === rules,
// css === machine, js === machine, real true. motionTook(r) says it in one value for a check() line.
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

function motion(mode) {
  if (mode !== 'on' && mode !== 'off' && mode !== 'machine') { throw new Error('motion(mode): mode is on, off or machine; got ' + J(mode)); }
  return '(function(){ var mode = ' + J(mode) + ', i, k, s, it;' +
    // the first call: the browser's own matchMedia and the machine's own setting, before anything is forced
    ' if (!window.__rmReal) { window.__rmReal = window.matchMedia; window.__rmMachine = !!window.__rmReal.call(window, "(prefers-reduced-motion: reduce)").matches; window.__rmList = []; }' +
    ' var RE_R = /\\(\\s*prefers-reduced-motion\\s*:\\s*reduce\\s*\\)/g, RE_N = /\\(\\s*prefers-reduced-motion\\s*:\\s*no-preference\\s*\\)/g, YES = "(min-width: 0px)", NO = "(max-width: 0px)";' +
    ' function bend(t, on) { return t.replace(RE_R, on ? YES : NO).replace(RE_N, on ? NO : YES); }' +
    // every reduced-motion rule, in every sheet the page has now (a sheet added since the last call is found too)
    ' function known(r) { for (var n = 0; n < window.__rmList.length; n++) { if (window.__rmList[n].r === r) { return true; } } return false; }' +
    ' function walk(rules) { var j, r; for (j = 0; j < rules.length; j++) { r = rules[j]; if (r.media && r.cssRules) { if (/prefers-reduced-motion/.test(r.media.mediaText) && !known(r)) { window.__rmList.push({ r: r, t: r.media.mediaText }); } walk(r.cssRules); } } }' +
    ' for (k = 0; k < document.styleSheets.length; k++) { s = document.styleSheets[k]; try { walk(s.cssRules); } catch (e) {} }' +
    ' for (i = 0; i < window.__rmList.length; i++) { it = window.__rmList[i]; it.r.media.mediaText = (mode === "machine") ? it.t : bend(it.t, mode === "on"); }' +
    ' if (mode === "machine") { window.matchMedia = window.__rmReal; }' +
    ' else { window.__rmForce = (mode === "on"); window.matchMedia = function (q) { var t = String(q); if (/prefers-reduced-motion/.test(t)) { t = bend(t, window.__rmForce); } return window.__rmReal.call(window, t); }; }' +
    // The answer comes after two frames (250 ms at most), as a promise d.ev() waits on, so a suite carries on only once
    // the page has had a frame on the new setting. KNOWN LIMIT (measured 1 Dec, not solved): a <style> the page adds
    // AFTER it has loaded has its rules found and rewritten here, but Chrome did not restyle its elements after the switch
    // (motion-switch M5 checks the rewrite only). The app's own sheets do switch (M1 to M4, and `css`).
    ' function measure() { var td = parseFloat(getComputedStyle(document.body).transitionDuration), own = 0, n;' +
    '   for (n = 0; n < window.__rmList.length; n++) { if (window.__rmList[n].r.media.mediaText === window.__rmList[n].t) { own++; } }' +
    '   return { mode: mode, machine: window.__rmMachine, rules: window.__rmList.length, own: own, css: td > 0 && td < 0.001,' +
    '     js: !!window.matchMedia("(prefers-reduced-motion: reduce)").matches, real: window.matchMedia === window.__rmReal }; }' +
    ' return new Promise(function (res) { var done = false; function go() { if (!done) { done = true; res(measure()); } }' +
    '   requestAnimationFrame(function () { requestAnimationFrame(go); }); setTimeout(go, 250); }); })()';
}

// One value a check() line can compare: did the switch do what its mode says? (see the expectations above)
function motionTook(r) {
  if (!r || typeof r !== 'object') { return { took: false, got: r }; }
  const found = r.rules > 0;   // a switch that found no rule to switch has switched nothing
  if (r.mode === 'on') { return { mode: 'on', found: found, css: r.css, js: r.js }; }
  if (r.mode === 'off') { return { mode: 'off', found: found, css: r.css, js: r.js }; }
  return { mode: 'machine', found: found, own: r.own + ' of ' + r.rules, css: r.css === r.machine, js: r.js === r.machine, real: r.real };
}
// What motionTook(r) must equal. r is the same answer: only its rule count is read, for "every rule back".
function motionWant(mode, r) {
  if (mode === 'on') { return { mode: 'on', found: true, css: true, js: true }; }
  if (mode === 'off') { return { mode: 'off', found: true, css: false, js: false }; }
  const n = (r && r.rules) || 0;
  return { mode: 'machine', found: true, own: n + ' of ' + n, css: true, js: true, real: true };
}
