// Praxis rig -- suite forgotten-clock-behind: a forgotten lens, the laptop's clock a day behind (lost-send build 2, v3.363;
// docs/checkpoints/lost-send-recon.md, C). What it checks, and why, is in tools/rig/fixtures/y3/lens-merge.js.
// Run: powershell -NoProfile -ExecutionPolicy Bypass -File tools/rig/run.ps1 -Suite forgotten-clock-behind -Tree . -Label HEAD -Out <log>
// Rig code, not app code: the app's ES3 rule does not bind it.
'use strict';

rigSuite(async function () {
  for (const f of ['lens-kit', 'lens-merge']) { (0, eval)(await (await fetch('/__rig/fixtures/y3/' + f + '.js', { cache: 'no-store' })).text()); }
  print('== A FORGOTTEN LENS, the laptop\'s clock a day behind, on ' + LABEL + ' ==');
  await LensClock('behind');
});
