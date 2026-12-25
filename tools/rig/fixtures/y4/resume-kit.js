// Praxis rig -- resume-kit.js (Y4b): what y4-resume and y4-keep share on top of talk-kit.js. The server goes on while the app is
// closed: what it holds is taken out of the page, the page is closed, a new one opened, and it is put back BEFORE the app hears
// who is signed in (rig_auth_delay), so the pickup on reopening is the app's own. It holds no check. Rig code, not app code.
window.ResumeKit = async function (LIST) {
  'use strict';
  const K = await TalkKit(), R = { K: K, paid: [], starts: 0 };
  const BODIES = "__y1.anthropicCalls.filter(function (c) { return [DEEP_READ_STEP1, DEEP_READ_STEP2, DEEP_READ_STEP3].indexOf(c.body.system) !== -1; }).map(function (c) { return JSON.stringify(c.body); })";
  const STARTS = "__y1.clientCalls.filter(function (c) { return c.praxis_deep_read && c.praxis_deep_read.op === 'start'; }).length";
  R.HERE = STARTS;
  R.fresh = async (d, uid) => { await K.clear(d, uid); await K.ev(d, '__y1.anthropicCalls.length = 0; __y1.store = {}; return 1;'); R.paid = []; };
  // what every page of this read paid for: [calls, of which different]
  R.calls = async (d) => { const all = R.paid.concat(await K.v(d, BODIES)); return [all.length, all.filter((b, i) => all.indexOf(b) === i).length]; };
  // the app is closed. meanwhile: 'finish' = the server finishes what it had begun
  R.close = async (d, uid, meanwhile) => {
    R.paid = R.paid.concat(await K.v(d, BODIES));
    const p = await K.v(d, '__y1.pack ? __y1.pack() : { store: __y1.store, upd: __y1.upd, waiting: [] }');
    await K.ev(d, "localStorage.setItem('rig_auth_delay', '4000'); return 1;");
    d.close(); await d.open(100); await K.setup(d, LIST);
    await K.ev(d, 'var p = ' + J(p) + '; __y1.unpack(p); __y1.clientUid = ' + J(uid) + ';' + (meanwhile === 'finish' ? ' await __y1.finish();' : '') + " localStorage.removeItem('rig_auth_delay'); return 1;");
    await d.waitFor(K.LATCHES, 40000); await K.size(d, 390, 844); await d.wait(600);
  };
  R.store = (d) => K.v(d, "(function () { var S = JSON.parse(localStorage.getItem('praxis_read_' + getCurrentUser().uid) || 'null'), o = {}, k; if (!S) { return null; } for (k in S.reqs) { o[k.split(':')[0]] = (o[k.split(':')[0]] || 0) + (typeof S.reqs[k].text === 'string' ? 1 : 0); } return o; })()");
  R.sky = (d) => K.until(d, "location.hash === '#lenses/sky'", 20000);
  R.held = (d) => K.v(d, '__y1.held().length');
  return R;
};
