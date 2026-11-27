import { FALLBACK } from './circuit-data.js';

/**
 * Every real circuit is smoothed to 2560 points: Chaikin corner cutting, five passes (80 points become 2560), so the
 * bends round off. Applied once when the module loads, to the embedded circuit data. Imported by track.js before the
 * circuit list is built. The source points in circuit-data.js are unchanged.
 */
const PASSES = 5;

function chaikin(pts, passes) {
  let p = pts;
  for (let n = 0; n < passes; n++) {
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      out.push([a[0] + 0.25 * (b[0] - a[0]), a[1] + 0.25 * (b[1] - a[1])]);
      out.push([a[0] + 0.75 * (b[0] - a[0]), a[1] + 0.75 * (b[1] - a[1])]);
    }
    p = out;
  }
  return p;
}

for (const id of Object.keys(FALLBACK)) {
  const pts = FALLBACK[id];
  if (Array.isArray(pts) && pts.length >= 3 && pts.length < 2560) FALLBACK[id] = chaikin(pts, PASSES);
}
