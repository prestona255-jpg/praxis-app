// deep-read-sweep.mjs -- Y1a: deletes every held deep-read job older than 15
// minutes (ruling 1: "A leftover is deleted after 15 minutes"). Scheduled in
// netlify.toml (every 5 minutes) -- the toml schedule is documented for this
// function style, and it needs no package. It cannot be called by URL, and it runs
// only on the published deploy. The work is ./lib/deep-read.js sweepNow, which
// never throws. (Starts also sweep, so a leftover is gone at the next start too.)
import deepRead from './lib/deep-read.js';

export default async function () {
  var n = await deepRead.sweepNow(Date.now());
  console.log('deep-read-sweep: ' + n);
  return new Response('', { status: 200 });
}
