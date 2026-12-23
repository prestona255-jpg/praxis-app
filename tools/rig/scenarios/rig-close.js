// Praxis rig -- suite rig-close (D1A-RIG-RACE, ruled A1 on 21 Dec 2026): what the rig's d.close() and its signal mean.
// A message is answered by the signal its page had when it SENT it. A write sent with signal just before the page closed
// still reaches the cloud, as a real phone's request already on its way does. A write sent with no signal never lands,
// even when the cloud handles it after the page closed and the signal came back (the race that failed d1a d1 and d3
// now and then: docs/checkpoints/d1a-flake.md). Each case holds the phone's next notebook write and closes the phone
// before the cloud takes it, so the order is forced, not left to timing.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite rig-close -Tree . -Label HEAD -Out <log>
// Imitates behaviour 5 of the README (the app closed before a write lands). Rig code, not app code: the ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  const U = 'rig-close-reader';
  const LATCHES = 'booksLoaded === true && notebookLoaded === true';
  print('== rig-close on ' + LABEL + ' ==');
  let P = null, hold = null;
  // The phone's next set to one collection: the phone is closed (and, with signalBack, the signal given back) just before
  // the cloud takes it. The page sent it before it closed, with whatever signal it had then.
  const base = rig.cloud.handle.bind(rig.cloud);
  rig.cloud.handle = function (dev, op, path, body) {
    if (hold && dev === 'phone' && op === 'set' && path.indexOf(hold.col + '/') === 0) {
      const h = hold; hold = null;
      P.close();
      if (h.signalBack) { rig.cloud.offline.delete('phone'); }
      h.done('held');
    }
    return base(dev, op, path, body);
  };
  const holdNext = (col, signalBack) => new Promise((r) => { hold = { col: col, signalBack: signalBack, done: r }; });
  const within = (p, ms) => Promise.race([p, sleep(ms).then(() => 'timed out')]);
  async function reopen(d) { d.close(); await d.open(); await d.waitFor(LATCHES, 40000); await d.wait(800); return d; }
  const inCloud = (id) => get(rig.cloud.notes(U), id);
  const gone = () => (typeof GONE === 'undefined') ? { offline: 0, signal: 0 } : GONE;   // the core.js before A1 kept no count

  await stage('C0', 'the phone signs in and writes a note with signal');
  P = await (await rig.device('phone').open()).sign_in(U);
  await P.waitFor(LATCHES, 40000);
  const n1 = await P.ev("T.note('note one, written with signal')"); await P.wait(800);
  check('C0 the note is in the cloud', inCloud(n1), 'note one, written with signal');

  await stage('C1', 'a write sent WITH signal, the page closed before the cloud took it');
  let g = { offline: gone().offline, signal: gone().signal };
  let held = holdNext('userNotebook', false);
  const n2 = await P.ev("T.note('note two, sent with signal just before the close')");
  check('C1 the write was held and the phone closed before the cloud took it', await within(held, 10000), 'held');
  await sleep(600);
  check('C1 it still reaches the cloud', inCloud(n2), 'note two, sent with signal just before the close');
  print('        reading: from the gone page, ' + (gone().offline - g.offline) + ' answered offline, ' + (gone().signal - g.signal) + ' with the signal');
  check('C1 it is counted as a message from a gone page answered with the signal', gone().signal - g.signal >= 1, true);

  await stage('C2', 'a write sent with NO signal, the page closed and the signal given back before the cloud took it');
  await reopen(P);
  rig.cloud.offline.add('phone');
  g = { offline: gone().offline, signal: gone().signal };
  held = holdNext('userNotebook', true);
  const n3 = await P.ev("T.note('note three, sent with no signal')");
  check('C2 the write was held, the phone closed and the signal given back before the cloud took it', await within(held, 10000), 'held');
  await sleep(600);
  check('C2 it does not land: the cloud never had it', n3 in rig.cloud.notes(U), false);
  print('        reading: from the gone page, ' + (gone().offline - g.offline) + ' answered offline, ' + (gone().signal - g.signal) + ' with the signal');
  check('C2 it is counted as a message from a gone page answered offline', gone().offline - g.offline >= 1, true);
  await reopen(P);
  check('C2 reopened with the signal: the note is kept on the phone and sent at the load', [get(await P.ev('T.notes()'), n3), inCloud(n3)],
    ['note three, sent with no signal', 'note three, sent with no signal']);

  await stage('C3', 'the signal cut again before it came back stays cut; given back, the open phone\'s write lands');
  rig.cloud.offline.add('phone'); rig.cloud.offline.delete('phone'); rig.cloud.offline.add('phone');
  const n4 = await P.ev("T.note('note four, written after the signal was cut again')"); await P.wait(800);
  check('C3 cut again at once: nothing lands', n4 in rig.cloud.notes(U), false);
  rig.cloud.offline.delete('phone'); await P.wait(1200);
  check('C3 given back: the open phone\'s waiting write lands', inCloud(n4), 'note four, written after the signal was cut again');

  await stage('C9', 'no page errors');
  const errs = [].concat(...rig.devs.map((d) => d.errors));
  for (const t of TRACE) { print('        page error ' + t.replace(/\n/g, '\n            ')); }
  check('page errors across every device', errs, []);
});
