// Builds the outside of a tower from its bays and deck spans, one floor at a time or merged.
import * as THREE from 'three';
import { FH, BASE, CEIL } from './plan.js';
import { DECKS, BAYS, penthouse } from './blocks.js';
import { clump } from './foliage.js';
export const TOP = BASE + 12 * FH;
export const boxG = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };

// rect = [x0, z0, x1, z1] in feet, drawn to the outer edge of the decks. emit(floor, material, geometry, isTrim); floor 0 = whole tower, 13 = roof.
export function buildWing(b, i, rect, emit, perFloor, rnd) {
  const dk = DECKS[b]?.[i], D = dk ? dk[1] : 0, r = [...rect]; if (dk) ({ n: () => r[1] += D, s: () => r[3] -= D, w: () => r[0] += D, e: () => r[2] -= D })[dk[0]]();
  const [x0, z0, x1, z1] = r, ph = penthouse(b), bays = BAYS[b][i], floors = perFloor ? Array.from({ length: 12 }, (_, k) => k + 1) : [0];
  // a box on a face: a0..a1 along it, from depth p (outwards negative) to q
  const on = (F, a0, a1, p, q, y0, y1) => F === 'n' ? boxG(x0 + a0, y0, z0 + p, x0 + a1, y1, z0 + q) : F === 's' ? boxG(x0 + a0, y0, z1 - q, x0 + a1, y1, z1 - p) : F === 'w' ? boxG(x0 + p, y0, z0 + a0, x0 + q, y1, z0 + a1) : boxG(x1 - q, y0, z0 + a0, x1 - p, y1, z0 + a1);
  const col = (m, fn) => { for (const f of floors) f ? emit(f, m, fn(BASE + (f - 1) * FH - (f > 1 ? .3 : 0), BASE + f * FH - .32)) : emit(0, m, fn(BASE, TOP)); }; // full-height element
  const glass = (F, a0, a1, d, lo = BASE, hi = TOP, f0) => { const off = Math.floor(rnd() * 8) / 8, mk = (ya, yb) => { const g = on(F, a0, a1, d, d + .3, ya, yb), u = g.attributes.uv, p = g.attributes.position, ns = F === 'n' || F === 's'; for (let k = 0; k < u.count; k++) u.setXY(k, (ns ? p.getX(k) - x0 : p.getZ(k) - z0) / 24 + off, (p.getY(k) - BASE) / (4 * FH) + Math.floor(off * 4) / 4); return g; }; if (f0) emit(perFloor ? f0 : 0, 'pane', mk(lo, hi)); else col('pane', mk); };
  // inner volume
  col('dark', (a, c) => boxG(x0 + 9, a, z0 + 9, x1 - 9, c, z1 - 9));
  for (let f = 1; f <= 12; f++) { const y = BASE + (f - 1) * FH; emit(perFloor ? f : 0, 'white', boxG(x0, y - 1.06, z0, x1, y - .25, z1), true); emit(perFloor ? f : 0, 'white', boxG(x0 - .12, y - 1.12, z0 - .12, x1 + .12, y - 1.0, z1 + .12), true); }
  for (const F of 'nswe') {
    const L = F === 'n' || F === 's' ? x1 - x0 : z1 - z0, list = bays[F], k = L / list.reduce((s, q) => s + q[1], 0), main = dk && dk[0] === F, blank = list.length === 1; let a = 0;
    if (blank) { col('taupe', (p, q) => on(F, 0, L, -.3, 1, p, q + .02)); continue; }
    for (const [ty, w0] of list) {
      const w = w0 * k, c = a + w;
      if (ty === 't') col('taupe', (p, q) => on(F, a, c, w > 3 ? -.3 : main ? .5 : .4, 7, p, q + (w > 3 ? .02 : 0)));
      if (ty === 'w') { col('white', (p, q) => on(F, a, c, 0, 7, p, q)); }
      if (ty === 'g') { glass(F, a, c, 2.6); col('taupe', (p, q) => on(F, a, a + .35, 1.2, 7, p, q)); }
      if (ty === 'L') { glass(F, a, c, 5.6); }
      for (let f = 1; f <= 12; f++) {
        const y = BASE + (f - 1) * FH, E = perFloor ? f : 0, spans = main && dk[2][f] || [], out = spans.some(s => s[0] * L < c - 1 && s[1] * L > a + 1), full = spans.length === 1 && spans[0][0] === 0 && spans[0][1] === 1;
        if (ty === 'w') { const lw = Math.min(w - 1.2, 8), m = (a + c) / 2; for (let q = 0; q < 5; q++) emit(E, 'metal', on(F, m - lw / 2, m + lw / 2, -.12, .3, y + 3.9 + q * .62, y + 4.25 + q * .62)); continue; }
        if (ty === 't') continue;
        emit(E, 'wood', on(F, a, c, .3, ty === 'L' ? 5.6 : 2.6, y + CEIL - .1, y + CEIL)); // timber underside of the slab above
        emit(E, 'white', on(F, a, c, 0, .35, y - .05, y + .35), true);
        const dbl = ph && ty === 'L' && f >= 11 && (main || F === 'n' || F === 's'); if (dbl) { if (f === 11) { glass(F, a, c, .1, y + .3, y + 2 * FH - 1.2, 11); } continue; }
        for (const s of cut([a, c], spans.map(s => [s[0] * L, s[1] * L]))) for (let q = 0; q < 4; q++) emit(E, 'metal', on(F, s[0], s[1], .1, .24, y + 1.05 + q * .66, y + 1.2 + q * .66), true);
        void out; void full;
      }
      a = c;
    }
    if (main) for (const f in dk[2]) for (const [s0, s1] of dk[2][f]) { // the projecting decks
      const n = +f, y = BASE + (n - 1) * FH, E = perFloor ? n : 0, A = s0 * L, C = s1 * L, T = (m, g) => emit(E, m, g, true);
      T('white', on(F, A, C, -D, .1, y - .85, y - .05)); const pk = on(F, A + .3, C - .3, -D + .3, 5.6, y - .04, y + .02), pu = pk.attributes.uv, pp = pk.attributes.position; for (let k = 0; k < pu.count; k++) pu.setXY(k, pp.getX(k) / 4.5, pp.getZ(k) / 4.5); T('plank', pk); T('wood', on(F, A + .3, C - .3, -D + .3, 0, y - .95, y - .86));
      T('glassrail', on(F, A, C, -D + .05, -D + .15, y, y + 3.5)); T('metal', on(F, A, C, -D, -D + .2, y + 3.5, y + 3.66)); for (const [q, e] of [[A, s0], [C - .1, s1]]) { T('glassrail', on(F, q, q + .1, -D + .1, 0, y, y + 3.5)); T('metal', on(F, q - .05, q + .15, -D, 0, y + 3.5, y + 3.66)); void e; }
      if (n === 11 || rnd() < .5) { const q = C - 3 - rnd() * 3; T('white', on(F, q, q + 1.6, -D + .8, -D + 2.4, y, y + 1.3)); const bb = on(F, q, q + 1.6, -D + .8, -D + 2.4, y, y + 1.3); bb.computeBoundingBox(); const cc = bb.boundingBox.getCenter(new THREE.Vector3()), pl = clump(12, .9, 1.1, y + 2.4, 1.5); pl.translate(cc.x, 0, cc.z); T('leafy', pl); }
      if (C - A > 14) { const m = A + (C - A) * .55; for (const e of [-3.4, 3.4]) { T('linen', on(F, m + e - 1.1, m + e + 1.1, -D + 1.6, -D + 6.4, y + .8, y + 1.15)); T('linen', on(F, m + e - 1.1, m + e + 1.1, -D + 5.4, -D + 6.6, y + 1.1, y + 2.4)); T('wood', on(F, m + e - 1, m + e + 1, -D + 1.8, -D + 6.2, y + .1, y + .8)); } T('white', on(F, m - .7, m + .7, -D + 3, -D + 4.4, y, y + 1.3)); }
    }
  }
  // roof: white slab, slatted canopy over the front, stair block
  const R = (m, g) => emit(13, m, g); R('white', boxG(x0 - .2, TOP - 1.2, z0 - .2, x1 + .2, TOP + .2, z1 + .2)); for (const [p, q, s, t] of [[x0, z0, x1, z0 + .6], [x0, z1 - .6, x1, z1], [x0, z0, x0 + .6, z1], [x1 - .6, z0, x1, z1]]) R('taupe', boxG(p, TOP, q, s, TOP + 3, t));
  if (ph) for (const F of dk ? [dk[0]] : 'ns') { const L = F === 'n' || F === 's' ? x1 - x0 : z1 - z0, O = dk ? D + 1.2 : 2.4; if (BAYS[b][i][F].length === 1) continue; R('white', on(F, -.4, L + .4, -O - .5, -O, TOP - .2, TOP + .7)); for (const q of [-.4, L]) R('white', on(F, q, q + .4, -O, 0, TOP - .2, TOP + .7)); for (let q = .6; q < L; q += 1.15) R('wood', on(F, q, q + .5, -O, 0, TOP, TOP + .5)); }
}
function cut(seg, holes) { let out = [seg]; for (const [a, b] of holes) out = out.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, b), q]].filter(s => s[1] - s[0] > .3)); return out; }
