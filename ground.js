// Walking the grounds: a height map of everything you can stand on or bump into, and a route finder over it.
const WALK = new Set(['deck', 'stone', 'grass', 'sand', 'courtB', 'courtG', 'courtO', 'line', 'taupeStep']), STEP = 1.7, PAD = .8, C = 1.25;
// edge of the plot, in the units of the site drawing
const PLOT = [[574, 640], [509, 780], [446, 1010], [391, 1150], [364, 1290], [368, 1350], [412, 1384], [1392, 1384], [1392, 884], [1500, 884], [1768, 800], [1768, 200], [1415, 212], [965, 268], [800, 292], [700, 330], [640, 470]];
export function makeGround(solids, site) {
  const P = PLOT.map(p => site(...p)), xs = P.map(p => p[0]), zs = P.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), W = Math.ceil((Math.max(...xs) - x0) / C), H = Math.ceil((Math.max(...zs) - z0) / C), top = new Float32Array(W * H), no = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) { const z = z0 + (j + .5) * C, X = []; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const [a, b] = P[i], [c, d] = P[k]; if (b > z !== d > z) X.push((c - a) * (z - b) / (d - b) + a); } X.sort((a, b) => a - b); for (let i = 0; i < W; i++) { const x = x0 + (i + .5) * C; let n = 0; for (const q of X) if (q < x) n++; no[j * W + i] = n % 2 ? 0 : 1; } }
  for (const [a, b, c, d, lo, hi, k] of solids) { // feet; lo and hi are heights
    if (lo > 6 || hi < .05) continue; const w = WALK.has(k) || hi < .5, p = w ? 0 : PAD;
    const i0 = Math.max(0, Math.round((a - p - x0) / C - (w ? 0 : .3))), i1 = Math.min(W - 1, Math.round((c + p - x0) / C + (w ? 0 : .3)) - 1), j0 = Math.max(0, Math.round((b - p - z0) / C - (w ? 0 : .3))), j1 = Math.min(H - 1, Math.round((d + p - z0) / C + (w ? 0 : .3)) - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * W + i; if (w) top[q] = Math.max(top[q], hi); else no[q] = 1; }
  }
  const at = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; }, pos = k => [x0 + (k % W + .5) * C, z0 + ((k / W | 0) + .5) * C], ok = (a, b) => !no[b] && Math.abs(top[a] - top[b]) <= STEP;
  const nav = { W, H, no, top, x0, z0, C };
  nav.height = (x, z) => { const k = at(x, z); return k < 0 ? 0 : top[k]; };
  nav.free = (x, z, px, pz) => { const k = at(x, z), p = at(px, pz); return k >= 0 && !no[k] && (p < 0 || no[p] || Math.abs(top[p] - top[k]) <= STEP); };
  const near = (x, z, r = 40) => { const ci = (x - x0) / C - .5, cj = (z - z0) / C - .5; let b = -1, bd = 1e9; for (let j = Math.max(0, cj - r | 0); j <= Math.min(H - 1, cj + r); j++) for (let i = Math.max(0, ci - r | 0); i <= Math.min(W - 1, ci + r); i++) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd && !no[j * W + i]) { bd = d; b = j * W + i; } } return b; };
  nav.keep = (x, z) => { // only ground you can reach from here stays open
    const s = near(x, z), on = new Uint8Array(W * H), q = [s]; on[s] = 1; while (q.length) { const k = q.pop(), i = k % W; for (const n of [i ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) if (n >= 0 && n < W * H && !on[n] && ok(k, n)) { on[n] = 1; q.push(n); } } let c = 0; for (let k = 0; k < W * H; k++) if (!on[k]) no[k] = 1; else c++; return nav.open = c; };
  nav.snap = (x, z) => { const k = near(x, z); return k < 0 ? null : pos(k); };
  const clear = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .5); let a = at(...p); for (let i = 1; i <= n; i++) for (const s of [-.5, 0, .5]) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), b = at(p[0] + (q[0] - p[0]) * i / n - (q[1] - p[1]) / L * s, p[1] + (q[1] - p[1]) * i / n + (q[0] - p[0]) / L * s); if (b < 0 || no[b] || Math.abs(top[a] - top[b]) > STEP) return false; if (!s) a = b; } return true; };
  nav.path = (A, B) => {
    const s = near(...A, 12), e = near(...B); if (s < 0 || e < 0) return null; const G = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), h = k => Math.hypot(k % W - e % W, (k / W | 0) - (e / W | 0)), Q = []; // binary heap of [score, cell]
    const push = v => { let i = Q.push(v) - 1; while (i) { const p = i - 1 >> 1; if (Q[p][0] <= v[0]) break; Q[i] = Q[p]; i = p; } Q[i] = v; }, pop = () => { const r = Q[0], v = Q.pop(), n = Q.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= v[0]) break; Q[i] = Q[c]; i = c; } Q[i] = v; } return r; };
    G[s] = 0; push([h(s), s]);
    while (Q.length) { const [f, k] = pop(); if (k === e) break; if (f > G[k] + h(k) + 1e-3) continue; const i = k % W, j = k / W | 0; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const x = i + di, y = j + dj, q = y * W + x; if ((!di && !dj) || x < 0 || y < 0 || x >= W || y >= H || !ok(k, q) || (di && dj && (!ok(k, j * W + x) || !ok(k, y * W + i)))) continue; const c = G[k] + Math.hypot(di, dj) + Math.abs(top[q] - top[k]) * 2; if (c < G[q] - 1e-4) { G[q] = c; from[q] = k; push([c + h(q), q]); } } }
    if (e !== s && from[e] < 0) return null; const R = []; for (let k = e; k >= 0; k = from[k]) R.unshift(pos(k)); const out = [R[0]]; let i = 0; while (i < R.length - 1) { let j = Math.min(R.length - 1, i + 90); while (j > i + 1 && !clear(R[i], R[j])) j--; out.push(R[j]); i = j; } return out;
  };
  nav.hit = (o, d, max = 260) => { for (let t = 1; t < max; t += .4) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, k = at(x, z); if (k >= 0 && y <= top[k] + .05) return [x, z]; if (y < -1) return null; } return null; }; // where a tap meets the ground
  return nav;
}
