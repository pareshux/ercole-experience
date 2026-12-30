// The real neighbourhood of the plot: ground, buildings, houses and trees traced from OpenStreetMap.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RECT, MARKS, BLD, HOUSE, TREE } from './around-data.js';
export { MARKS };
let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;

function walls() { // two bays by four floors, tinted per building
  const W = 512, H = 512, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), e = b.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  for (let j = 0; j < 4; j++) { const y = j * 128; g.fillStyle = '#d4d1ca'; g.fillRect(0, y + 116, W, 12); for (let i = 0; i < 2; i++) { const x = i * 256;
    g.fillStyle = '#5d6a72'; g.fillRect(x + 26, y + 26, 92, 84); g.fillStyle = '#8fa1aa'; g.fillRect(x + 32, y + 34, 38, 76); g.fillStyle = '#4a555c'; g.fillRect(x + 150, y + 38, 62, 52); g.fillStyle = '#83949c'; g.fillRect(x + 154, y + 42, 26, 44); g.fillStyle = '#b9b4aa'; g.fillRect(x + 18, y + 84, 108, 30); g.fillStyle = 'rgba(40,40,38,.35)'; g.fillRect(x + 18, y + 18, 108, 8);
    for (const [p, q, r, s] of [[26, 26, 92, 58], [150, 38, 62, 52]]) if (rnd() < .5) { e.fillStyle = rnd() < .5 ? '#ffd79a' : '#e8c9a0'; e.globalAlpha = .35 + rnd() * .6; e.fillRect(x + p, y + q, r, s); } e.globalAlpha = 1; } }
  return [a, b].map(c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
}
function ring(o, i) { // rectangle o with hole i, mapped 0..1 over o
  const [x0, z0, x1, z1] = o, q = i ? [[x0, z0, x1, i[1]], [x0, i[3], x1, z1], [x0, i[1], i[0], i[3]], [i[2], i[1], x1, i[3]]] : [o], p = [], u = [], ix = [];
  q.forEach(([a, b, c, d], k) => { for (const [x, z] of [[a, b], [a, d], [c, d], [c, b]]) { p.push(x, 0, z); u.push((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0)); } const n = k * 4; ix.push(n, n + 1, n + 2, n, n + 2, n + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function makeAround(tex, detail, night) {
  const G = new THREE.Group(), put = (g, m) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; G.add(o); return o; }, B = 90000;
  put(ring(RECT.inn, RECT.site), detail(new THREE.MeshStandardMaterial({ map: tex.inn, roughness: .95 })));
  put(ring(RECT.near, RECT.inn), new THREE.MeshStandardMaterial({ map: tex.near, roughness: 1 })); put(ring(RECT.far, RECT.near), new THREE.MeshStandardMaterial({ map: tex.far, roughness: 1 })); put(ring([-B, -B, B, B], RECT.far), new THREE.MeshStandardMaterial({ color: 0xa3a184, roughness: 1 }));
  // buildings: real footprints, estimated heights
  const [wa, we] = walls(), wm = new THREE.MeshStandardMaterial({ map: wa, emissiveMap: we, emissive: 0xffffff, emissiveIntensity: 0, roughness: .85, vertexColors: true }), rm = new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: true }); night.push([wm, 1]);
  const WP = [], WN = [], WU = [], WC = [], WI = [], RP = [], RN = [], RC = [], RI = [], tint = [0xf0e9dc, 0xe6dccb, 0xdcd6cc, 0xefe3d2, 0xd9cdbd, 0xe9e6df, 0xd8c3ab].map(c => new THREE.Color(c)), roof = new THREE.Color(0xb7b3a9);
  const box = (x, z, w, d, a, h) => {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2 * c - j * d / 2 * s, z + i * w / 2 * s + j * d / 2 * c]), t = tint[rnd() * tint.length | 0];
    for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l, n = WP.length / 3, u = Math.max(1, Math.round(l / 13)) / 2, v = Math.max(1, Math.round(h / 10)) / 4; WP.push(p[0], 0, p[1], q[0], 0, q[1], q[0], h, q[1], p[0], h, p[1]); for (let k = 0; k < 4; k++) { WN.push(nx, 0, nz); WC.push(t.r, t.g, t.b); } WU.push(0, 0, u, 0, u, v, 0, v); WI.push(n, n + 2, n + 1, n, n + 3, n + 2); }
    const top = (P, y) => { const n = RP.length / 3; for (const p of P) { RP.push(p[0], y, p[1]); RN.push(0, 1, 0); RC.push(roof.r, roof.g, roof.b); } RI.push(n, n + 2, n + 1, n, n + 3, n + 2); }; top(P, h);
  };
  for (let i = 0; i < BLD.length; i += 6) { const [x, z, w, d, a, h] = BLD.slice(i, i + 6); box(x, z, w, d, a, h); if (h > 60 && Math.min(w, d) > 36) box(x, z, 16, 14, a, h + 11); }
  const mesh = (P, N, C, I, U, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); put(g, m); }; mesh(WP, WN, WC, WI, WU, wm); mesh(RP, RN, RC, RI, null, rm);
  // village houses fill the areas the map marks as settled; their exact positions are illustrative
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), v = (x, y, z) => new THREE.Vector3(x, y, z), hb = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), n = HOUSE.length / 6, H = new THREE.InstancedMesh(hb, new THREE.MeshStandardMaterial({ roughness: .95 }), n), hc = [0xe3d8c5, 0xd6c7b0, 0xc9b9a4, 0xdfe0da, 0xc4cdc9, 0xd9b79b];
  for (let i = 0; i < n; i++) { const [x, z, w, d, a, h] = HOUSE.slice(i * 6, i * 6 + 6); H.setMatrixAt(i, M.compose(v(x, 0, z), Q.setFromAxisAngle(Y, a * Math.PI / 180), v(w, h, d))); H.setColorAt(i, C.setHex(hc[rnd() * 6 | 0]).multiplyScalar(.82 + rnd() * .2)); } H.frustumCulled = false; G.add(H);
  // trees: rounder ones close by, simpler ones further off
  const blob = k => { const g = new THREE.IcosahedronGeometry(1, k), p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const key = [p.getX(i), p.getY(i), p.getZ(i)].map(q => q.toFixed(2)).join(), s = m[key] ||= .8 + rnd() * .4; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .86 + .95, p.getZ(i) * s); } g.computeVertexNormals(); return g; }, tm = new THREE.MeshStandardMaterial({ roughness: 1 }), A = [], F = [];
  for (let i = 0; i < TREE.length; i += 3) (Math.hypot(TREE[i], TREE[i + 1]) < 2600 ? A : F).push(TREE.slice(i, i + 3));
  for (const [L, k] of [[A, 1], [F, 0]]) { const T = new THREE.InstancedMesh(blob(k), tm, L.length); L.forEach(([x, z, r], i) => { T.setMatrixAt(i, M.compose(v(x, 0, z), Q.setFromAxisAngle(Y, rnd() * 6.3), v(r, r * (.9 + rnd() * .35), r))); T.setColorAt(i, C.setHSL(.24 + rnd() * .05, .26 + rnd() * .12, .2 + rnd() * .09)); }); T.frustumCulled = false; G.add(T); }
  return G;
}
