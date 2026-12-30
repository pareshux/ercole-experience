// Units are feet. Coordinates in the tables below are pixels of that page: 16.87 px = 1 ft.
// Flat 1 is the left-hand flat. Flat 2 is its mirror image, with a different south-east corner.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const S = 16.87, CX = 1134, CY = 815.5;
export const CEIL = 9.6, FH = 10.75, BASE = 13.5;   // heights are assumptions
export const floorY = n => BASE + (n - 1) * FH;

// colour, texture, roughness. "bake:0" materials get no baked light.
export const MATS = {
  wall:    { c: 0xf3efe8, r: .92 },
  accent:  { c: 0x8c7d6b, r: .9 },
  cap:     { c: 0x4a4642, bake: 0 },
  ceil:    { c: 0xfaf8f4, r: .95 },
  tile:    { c: 0xe9e3d9, r: .22, tex: 'tile', s: 4 },
  wood:    { c: 0xd2ad82, r: .5, tex: 'plank', s: 6 },
  bath:    { c: 0xb9c3c6, r: .3, tex: 'small', s: 2 },
  deck:    { c: 0xa9794d, r: .7, tex: 'plank', s: 4 },
  soffit:  { c: 0x7d5a3e, r: .6, tex: 'plank', s: 4 },
  base:    { c: 0xcfc6b8, r: .6 },
  oak:     { c: 0xb98f63, r: .5, tex: 'grain', s: 4 },
  walnut:  { c: 0x6b4a34, r: .45, tex: 'grain', s: 4 },
  white:   { c: 0xf7f5f1, r: .4 },
  stone:   { c: 0xeceae6, r: .2, tex: 'marble', s: 6 },
  sofa:    { c: 0xcfc4b3, r: .95, tex: 'cloth', s: 1.4 },
  cushion: { c: 0xd9a441, r: .95, tex: 'cloth', s: 1.4 },
  teal:    { c: 0x3f5d5a, r: .95, tex: 'cloth', s: 1.4 },
  linen:   { c: 0xf4f1ea, r: .95, tex: 'cloth', s: 1.8 },
  throwA:  { c: 0x7d2b2b, r: .95, tex: 'cloth', s: 1.4 },
  rug:     { c: 0xe4dccb, r: 1, tex: 'cloth', s: .9 },
  curtain: { c: 0xe9e2d5, r: 1, tex: 'cloth', s: 1.2 },
  metal:   { c: 0x33312f, r: .4 },
  brass:   { c: 0xc79a4b, r: .3, m: .75 },
  steel:   { c: 0xb8bcbf, r: .25, m: .8 },
  screen:  { c: 0x0c0d10, r: .12 },
  leaf:    { c: 0x4e7a3a, r: .8 },
  pot:     { c: 0xdcd6cb, r: .8 },
  mirror:  { c: 0xc8d3d6, r: .04, m: 1, bake: 0 },
  glass:   { c: 0xbfd6da, r: .04, bake: 0 },
  lamp:    { c: 0xfff1d6, bake: 0 },
  art0:    { c: 0xffffff, r: .8, tex: 'art0', s: 0 },
  art1:    { c: 0xffffff, r: .8, tex: 'art1', s: 0 },
};

const wallsCommon = [
  // axis, line, from, to, thickness, openings [from, to, type]
  ['v', 386, 286, 1345, 13, [[376, 583, 'win'], [708, 758, 'vent'], [788, 940, 'win'], [1022, 1074, 'vent']]],
  ['h', 371, 393, 739, 8, [[397, 735, 'slide']]],
  ['h', 318, 736, 1016, 9, [[767, 1008, 'win']]],
  ['v', 1016, 286, 1345, 13, [[650, 712, 'door'], [873, 1008, 'win']]],
  ['v', 739, 318, 632, 7, []],
  ['h', 629, 736, 1016, 6, [[777, 825, 'door']]],
  ['v', 827, 539, 629, 6, [[580, 625, 'door']]],
  ['h', 539, 827, 1016, 6, []],
  ['v', 987, 539, 629, 5, []],
  ['h', 663, 386, 630, 6, []],
  ['v', 548, 663, 762, 6, []],
  ['h', 762, 386, 627, 6, [[397, 441, 'door']]],
  ['v', 627, 660, 1086, 6, [[712, 757, 'door'], [788, 840, 'door']]],
  ['h', 967, 386, 627, 6, []],
  ['h', 1083, 386, 685, 6, [[540, 584, 'door'], [632, 679, 'door']]],
  ['v', 682, 1016, 1311, 6, [[1023, 1072, 'door']]],
  ['h', 1016, 679, 1016, 6, []],
  ['h', 718, 831, 1016, 6, []],
  ['v', 884, 718, 800, 5, []],
  ['h', 800, 831, 1016, 5, [[889, 932, 'door']]],
  ['v', 935, 800, 1016, 5, [[804, 852, 'door'], [866, 990, 'hatch']]],
];
const wallsSE = {
  1: [
    ['h', 1311, 386, 1016, 13, [[406, 655, 'win'], [710, 879, 'win'], [909, 960, 'vent']]],
    ['v', 907, 1016, 1311, 6, [[1056, 1104, 'door']]],
  ],
  2: [
    ['h', 1311, 386, 1016, 13, [[406, 655, 'win'], [823, 1005, 'win'], [735, 790, 'vent']]],
    ['v', 796, 1073, 1311, 6, [[1110, 1158, 'door']]],
    ['h', 1073, 682, 799, 6, []],
  ],
};
const OPEN = { door: [0, 7.4], slide: [0, 8.7], win: [.6, 8.7], vent: [5.2, 8], hatch: [3.6, 7.2] };

// Block M (pages 55 to 58) shares Block O's southern half. Its northern half is traced here, 53 px higher than on the page.
const wallsM = [
  ['v', 386, 286, 1345, 13, [[583, 631, 'vent'], [686, 734, 'vent'], [789, 942, 'win'], [1024, 1072, 'vent']]],
  ['h', 371, 682, 1016, 8, [[687, 1008, 'slide']]], ['h', 318, 386, 685, 9, [[394, 655, 'slide']]],
  ['v', 1016, 286, 1345, 13, [[632, 692, 'door'], [873, 1008, 'win']]], ['v', 682, 314, 666, 7, []],
  ['h', 547, 386, 630, 6, []], ['v', 627, 547, 663, 6, [[580, 625, 'door']]], ['h', 663, 386, 685, 6, [[633, 680, 'door']]],
];
export const wallsOf = (v, b = 'O') => (b === 'M' ? wallsM.concat(wallsCommon.filter(w => ![386, 371, 318, 1016, 739, 629, 827, 539, 987, 663].includes(w[1]) || (w[0] === 'h' && w[1] === 1016))) : wallsCommon).concat(wallsSE[v]);

const floors = {
  tile: [[393, 375, 736, 660], [736, 632, 1010, 715], [630, 660, 736, 1013], [736, 715, 831, 1013], [831, 721, 882, 797], [887, 721, 1010, 797], [831, 803, 932, 1013], [630, 1013, 679, 1080]],
  wood: [[742, 322, 1010, 536], [742, 536, 824, 626], [393, 765, 624, 964], [393, 1086, 679, 1305]],
  bath: [[830, 542, 985, 626], [393, 666, 545, 759], [551, 666, 624, 759], [393, 970, 624, 1080], [938, 803, 1010, 1013]],
  deck: [[393, 316, 736, 367]],
};
const floorsSE = {
  1: { wood: [[685, 1019, 904, 1305]], bath: [[910, 1019, 1010, 1305]] },
  2: { wood: [[685, 1019, 1010, 1070], [799, 1070, 1010, 1305]], bath: [[685, 1076, 793, 1305]] },
};

const floorsM = {
  tile: [[685, 375, 1010, 663], [630, 663, 1010, 715], [630, 715, 831, 1013], [831, 721, 882, 797], [887, 721, 1010, 797], [831, 803, 932, 1013], [630, 1013, 679, 1080]],
  wood: [[393, 322, 679, 543], [630, 543, 679, 660], [393, 765, 624, 964], [393, 1086, 679, 1305]],
  bath: [[393, 550, 624, 660], [393, 666, 545, 759], [551, 666, 624, 759], [393, 970, 624, 1080], [938, 803, 1010, 1013]], deck: [[685, 316, 1010, 367]],
};
// where Block M's big deck starts and ends on each floor, in the same pixels; null = 3 ft deck only
export const deckSpan = (v, f) => f % 2 === 0 ? null : f === 1 || f === 11 ? [380, 1023] : f === 3 || f === 9 ? (v === 1 ? [545, 1023] : [380, 858]) : (v === 1 ? [680, 1023] : [380, 685]);
const deckText = (v, f) => f % 2 === 0 ? "3' wide" : f === 1 ? "19'-4\" × 9'-0\" and 17'-4\" × 6'-0\"" : f === 3 || f === 9 ? (v === 1 ? "19'-4\" × 9'-0\" and 8'-0\" × 6'-0\"" : "27'-4\" × 6'-0\" and 19'-4\" × 3'-0\"") : v === 1 ? "19'-4\" × 9'-0\"" : "17'-0\" × 6'-0\", plus 3' off the living room";
const roomsM = (v, f) => {
  const s = roomsO(v), st = f % 2 === 0 ? [850, 343] : v === 1 || f === 1 ? [850, 268] : f === 3 || f === 9 ? [770, 268] : [530, 268];
  return s.map(q => ({
    living: ['living', 'Living room', f % 2 ? "19'-4\" × 20'-0\"" : "19'-4\" × 20'-2\"", [850, 520], [960, 640], [770, 430]], dining: ['dining', 'Dining', "12'-0\" × 11'-0\"", [730, 700], [800, 690], [655, 850]],
    bed2: ['bed2', 'Bedroom, north side', "17'-0\" × 13'-0\"", [520, 420], [655, 515], [470, 400]], deck: ['deck', 'Deck and view', deckText(v, f), [f % 2 ? st[0] : 850, f % 2 ? 268 : 343], st, [st[0] + 40, -200]],
  }[q[0]] || q));
};
export const roomsOf = (v, b = 'O', f = 2) => b === 'M' ? roomsM(v, f) : roomsO(v);
// each room's clear area on the plan, for the dimension lines
export const rectsOf = (v, b = 'O') => ({ living: b === 'M' ? [685, 378, 1010, 715] : [393, 376, 736, 660], dining: [630, 718, 831, 899], kitchen: [630, 803, 932, 1013], bed2: b === 'M' ? [393, 324, 680, 543] : [742, 324, 1010, 536], bed3: [393, 765, 624, 967], bed4: [393, 1086, 680, 1305], bed1: v === 1 ? [685, 1019, 904, 1305] : [799, 1019, 1010, 1305], bath1: v === 1 ? [910, 1019, 1010, 1305] : [685, 1076, 793, 1305] });

// id, name, size as printed, label point, standing point, look-at point
const roomsO = v => [
  ['living', 'Living room', "20'-4\" × 16'-10\"", [520, 560], [688, 628], [470, 440]],
  ['dining', 'Dining', "12'-0\" × 10'-8\"", [720, 700], [800, 690], [655, 850]],
  ['kitchen', 'Kitchen', "18'-0\" × 12'-6\"", [800, 930], [655, 905], [905, 985]],
  ['bed2', 'Bedroom, north side', "16'-0\" × 12'-6\"", [870, 440], [775, 512], [955, 385]],
  ['bed3', 'Bedroom, west side', "13'-8\" × 12'-0\"", [500, 830], [605, 800], [425, 925]],
  ['bed4', 'Corner bedroom', "17'-0\" × 13'-0\"", [530, 1180], [640, 1120], [440, 1250]],
  ['bed1', 'Main bedroom', "13'-0\" × 17'-0\"", v === 1 ? [790, 1180] : [900, 1130], v === 1 ? [725, 1095] : [835, 1085], v === 1 ? [860, 1250] : [965, 1265]],
  ['bath1', 'Main bathroom', v === 1 ? "6'-5\" × 17'-0\"" : "6'-5\" × 13'-8\"", v === 1 ? [955, 1150] : [735, 1150], v === 1 ? [955, 1090] : [745, 1135], v === 1 ? [950, 1280] : [735, 1290]],
  ['deck', 'Deck and view', "3' wide", [565, 343], [600, 345], [470, 180]],
];
export const otherSpaces = ["Three more bathrooms", "Powder room 4'-4\" × 5'-6\"", "Puja 3'-0\" × 4'-6\"", "Store 7'-4\" × 4'-6\"", "Wash 4'-9\" × 12'-6\"", "Vestibule 11'-0\" × 5'-0\""];

export function toLocal(v, px, py) {
  const x = (px - CX) / S;
  return [v === 2 ? -x : x, (py - CY) / S];
}

export function buildFlat(v, blk = 'O') {
  const isM = blk === 'M';
  const parts = {}, boxes = [], lamps = [], blockers = [];
  let patch = 0;
  const P = (x, y) => toLocal(v, x, y);
  const part = m => parts[m] || (parts[m] = { p: [], n: [], u: [], i: [], id: [] });
  const col = m => new THREE.Color(MATS[m].c);

  // a tessellated rectangle, o + a*u + b*w ; normal = u x w
  function quad(m, o, u, w, a, b, step) {
    const g = part(m), nu = Math.max(1, Math.round(a / step)), nw = Math.max(1, Math.round(b / step));
    const n = new THREE.Vector3().crossVectors(u, w), s = MATS[m].s, st = g.p.length / 3; patch++;
    for (let j = 0; j <= nw; j++) for (let i = 0; i <= nu; i++) {
      const p = o.clone().addScaledVector(u, a * i / nu).addScaledVector(w, b * j / nw);
      g.p.push(p.x, p.y, p.z); g.n.push(n.x, n.y, n.z); g.id.push(patch);
      if (s === 0) g.u.push(i / nu, j / nw);
      else if (Math.abs(n.y) > .5) g.u.push(p.x / (s || 1), p.z / (s || 1));
      else g.u.push((Math.abs(n.x) > .5 ? p.z : p.x) / (s || 1), p.y / (s || 1));
    }
    for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
      const q = st + j * (nu + 1) + i, r = q + nu + 1;
      g.i.push(q, q + 1, r + 1, q, r + 1, r);
    }
  }
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const nX = X.clone().negate(), nZ = Z.clone().negate(), nY = Y.clone().negate();
  function solid(x0, y0, z0, x1, y1, z1, m, noBlock) {
    const c = col(m);
    boxes.push([x0, y0, z0, x1, y1, z1, c.r, c.g, c.b]);
    if (!noBlock && y0 < 5.5 && y1 > .45) blockers.push([x0, z0, x1, z1]);
  }
  // world-space box
  function wbox(m, x0, y0, z0, x1, y1, z1, o = {}) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, st = o.step || 1.3, top = o.top || m, V = (a, b, c) => new THREE.Vector3(a, b, c);
    if (o.round) {
      const r = Math.min(o.round, w / 2.05, h / 2.05, d / 2.05);
      const g = new RoundedBoxGeometry(w, h, d, 2, r); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      raw(m, g); const e = Math.min(.06, r * .4);
      if (!o.ghost) solid(x0 + e, y0 + e, z0 + e, x1 - e, y1 - e, z1 - e, m, o.noBlock);
      return;
    }
    quad(m, V(x1, y0, z1), nZ, Y, d, h, st);
    quad(m, V(x0, y0, z0), Z, Y, d, h, st);
    quad(m, V(x0, y0, z1), X, Y, w, h, st);
    quad(m, V(x1, y0, z0), nX, Y, w, h, st);
    if (!o.noTop) quad(top, V(x0, y1, z1), X, nZ, w, d, st);
    if (y0 > .05) quad(m, V(x0, y0, z0), X, Z, w, d, st);
    if (!o.ghost) solid(x0, y0, z0, x1, y1, z1, m, o.noBlock);
  }
  // plan-space box: pixel rectangle, heights in feet
  function box(m, r, h0, h1, o) {
    const [a, b] = P(r[0], r[1]), [c, d] = P(r[2], r[3]); wbox(m, a, h0, b, c, h1, d, o);
  }
  // any three.js geometry
  function raw(m, geo) {
    const g = part(m), st = g.p.length / 3, s = MATS[m].s || 1; patch++;
    const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index;
    for (let i = 0; i < p.count; i++) {
      g.p.push(p.getX(i), p.getY(i), p.getZ(i)); g.n.push(n.getX(i), n.getY(i), n.getZ(i)); g.id.push(patch);
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (ay >= ax && ay >= az) g.u.push(p.getX(i) / s, p.getZ(i) / s);
      else if (ax >= az) g.u.push(p.getZ(i) / s, p.getY(i) / s); else g.u.push(p.getX(i) / s, p.getY(i) / s);
    }
    if (ix) for (let i = 0; i < ix.count; i++) g.i.push(st + ix.getX(i)); else for (let i = 0; i < p.count; i++) g.i.push(st + i);
  }
  function cyl(m, px, py, r, h0, h1, o = {}) {
    const [x, z] = P(px, py), g = new THREE.CylinderGeometry(o.r2 ?? r, r, h1 - h0, o.seg || 20, 1, !!o.open);
    g.translate(x, (h0 + h1) / 2, z); raw(m, g);
    if (!o.ghost) solid(x - r * .7, h0, z - r * .7, x + r * .7, h1, z + r * .7, m, o.noBlock);
  }
  function ball(m, px, py, h, r, sy = 1) {
    const [x, z] = P(px, py), g = new THREE.SphereGeometry(r, 18, 12); g.scale(1, sy, 1); g.translate(x, h, z); raw(m, g);
  }

  // ---------- floors and ceilings
  const fl = {}; const flo = isM ? floorsM : floors; for (const k in flo) fl[k] = flo[k].concat(floorsSE[v][k] || []);
  const rect = (r) => { const [a, b] = P(r[0], r[1]), [c, d] = P(r[2], r[3]); return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]; };
  for (const k in fl) for (const r of fl[k]) {
    const [x0, z0, x1, z1] = rect(r);
    quad(k, new THREE.Vector3(x0, 0, z1), X, nZ, x1 - x0, z1 - z0, .7);
    quad(k === 'deck' ? 'soffit' : 'ceil', new THREE.Vector3(x0, CEIL, z0), X, Z, x1 - x0, z1 - z0, .8);
  }
  { // slab under and over: closes door thresholds and blocks light
    const [x0, z0, x1, z1] = rect([380, 313, 1023, 1318]);
    quad('base', new THREE.Vector3(x0, -.02, z1), X, nZ, x1 - x0, z1 - z0, 1);
    boxes.push([x0, -1, z0, x1, -.02, z1, .62, .54, .44]); boxes.push([x0 - .8, CEIL, z0 - 1.6, x1, CEIL + 1, z1 + 1.6, .93, .91, .88]);
  }

  // ---------- walls
  function wallPiece(ax, line, a, b, t, h0, h1) {
    if (b - a < .5) return;
    const r = ax === 'v' ? [line - t / 2, a, line + t / 2, b] : [a, line - t / 2, b, line + t / 2];
    const full = h1 >= CEIL - .01;
    box('wall', r, h0, h1, { step: .8, top: full ? 'cap' : 'wall' });
  }
  for (const [ax, line, a, b, t, ops] of wallsOf(v, blk)) {
    let c = a;
    for (const [o0, o1, ty] of [...ops].sort((p, q) => p[0] - q[0])) {
      const [s, h] = OPEN[ty];
      wallPiece(ax, line, c, o0, t, 0, CEIL);
      if (s) wallPiece(ax, line, o0, o1, t, 0, s);
      wallPiece(ax, line, o0, o1, t, h, CEIL);
      const R = (p, q, w) => ax === 'v' ? [line - w / 2, p, line + w / 2, q] : [p, line - w / 2, q, line + w / 2];
      if (ty === 'door') {
        for (const [p, q] of [[o0, o0 + 2.2], [o1 - 2.2, o1]]) box('oak', R(p, q, t + 2), 0, h, { ghost: 1, step: 2 });
        box('oak', R(o0, o1, t + 2), h - .14, h, { ghost: 1, step: 2 });
      } else {
        const n = Math.max(1, Math.round((o1 - o0) / 72));
        for (let i = 0; i <= n; i++) { const p = o0 + (o1 - o0 - 2.4) * i / n; box('metal', R(p, p + 2.4, 5), s, h, { ghost: 1, step: 3 }); }
        for (const y of [s, h - .15]) box('metal', R(o0, o1, 5), y, y + .15, { ghost: 1, step: 3 });
        box('glass', R(o0, o1, .6), s, h, { ghost: 1, step: 50 });
      }
      c = o1;
    }
    wallPiece(ax, line, c, b, t, 0, CEIL);
  }

  // ---------- light fittings
  function lampAt(px, py, pw = 1, h = CEIL - .02) {
    const [x, z] = P(px, py), g = new THREE.CircleGeometry(.17, 16); g.rotateX(Math.PI / 2); g.translate(x, h - .01, z); raw('lamp', g);
    lamps.push([x, h - .15, z, pw]);
  }
  const lampGrid = (r, nx, ny, pw) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) lampAt(r[0] + (r[2] - r[0]) * (i + .5) / nx, r[1] + (r[3] - r[1]) * (j + .5) / ny, pw); };
  if (isM) { lampGrid([685, 375, 1010, 690], 3, 3, 1); lampGrid([393, 322, 679, 543], 3, 2, 1); lampGrid([393, 550, 624, 660], 2, 1, .9); lampGrid([685, 318, 1010, 367], 3, 1, .5); } else { lampGrid([393, 375, 736, 660], 3, 3, 1); lampGrid([742, 322, 1010, 536], 3, 2, 1); lampGrid([780, 650, 1000, 700], 2, 1, 1); lampGrid([830, 542, 985, 626], 2, 1, .8); lampGrid([393, 318, 736, 367], 3, 1, .5); } lampGrid([393, 765, 624, 964], 2, 2, 1.1);
  lampGrid([393, 1086, 679, 1305], 3, 2, 1); lampGrid([640, 890, 900, 1010], 3, 1, 1.2);
  lampGrid([640, 1020, 670, 1080], 1, 1, .8); lampGrid([393, 666, 545, 759], 2, 1, .8); lampGrid([551, 666, 624, 759], 1, 1, .8);
  lampGrid([393, 970, 624, 1080], 2, 1, .9); lampGrid([938, 803, 1010, 1013], 1, 2, .7); lampGrid([887, 721, 1010, 797], 1, 1, .6);
  if (v === 1) { lampGrid([685, 1019, 904, 1305], 2, 3, 1); lampGrid([910, 1060, 1010, 1300], 1, 3, .8); }
  else { lampGrid([799, 1070, 1010, 1305], 2, 2, 1.1); lampGrid([685, 1030, 1000, 1065], 2, 1, .8); lampGrid([685, 1076, 793, 1300], 1, 3, .8); }

  // ---------- furniture pieces
  function sofa(r, back) { // back: n,s,e,w
    const [x0, y0, x1, y1] = r, t = 13, hz = back === 'n' || back === 's';
    box('metal', [x0 + 4, y0 + 4, x1 - 4, y1 - 4], 0, .35, { noBlock: 1 });
    box('sofa', r, .3, 1.05, { round: .15 });
    const B = { n: [x0, y0, x1, y0 + t], s: [x0, y1 - t, x1, y1], w: [x0, y0, x0 + t, y1], e: [x1 - t, y0, x1, y1] }[back];
    box('sofa', B, .9, 2.5, { round: .25 });
    const seat = { n: [x0 + 9, y0 + t, x1 - 9, y1], s: [x0 + 9, y0, x1 - 9, y1 - t], w: [x0 + t, y0 + 9, x1, y1 - 9], e: [x0, y0 + 9, x1 - t, y1 - 9] }[back];
    const n = Math.max(1, Math.round((hz ? seat[2] - seat[0] : seat[3] - seat[1]) / 42));
    for (let i = 0; i < n; i++) {
      const f = i / n, g = (i + 1) / n;
      const q = hz ? [seat[0] + (seat[2] - seat[0]) * f, seat[1], seat[0] + (seat[2] - seat[0]) * g, seat[3]] : [seat[0], seat[1] + (seat[3] - seat[1]) * f, seat[2], seat[1] + (seat[3] - seat[1]) * g];
      box('sofa', q, 1, 1.55, { round: .2 });
    }
    for (const A of hz ? [[x0, y0, x0 + 9, y1], [x1 - 9, y0, x1, y1]] : [[x0, y0, x1, y0 + 9], [x0, y1 - 9, x1, y1]]) box('sofa', A, .3, 1.95, { round: .2 });
    const cs = 20, k = { n: [x0 + 13, y0 + t, 0], s: [x0 + 13, y1 - t - 8, 0], w: [x0 + t, y0 + 13, 1], e: [x1 - t - 8, y0 + 13, 1] }[back];
    const far = (hz ? x1 - x0 : y1 - y0) - 26 - cs;
    [['cushion', 0], ['teal', far]].forEach(([m, d]) => far > 20 && box(m, k[2] ? [k[0], k[1] + d, k[0] + 8, k[1] + d + cs] : [k[0] + d, k[1], k[0] + d + cs, k[1] + 8], 1.5, 2.65, { round: .22 }));
  }
  function armchair(r, back) {
    const [x0, y0, x1, y1] = r;
    box('teal', [x0, y0, x1, y1], .5, 1.4, { round: .3 });
    const B = { n: [x0, y0, x1, y0 + 9], s: [x0, y1 - 9, x1, y1], w: [x0, y0, x0 + 9, y1], e: [x1 - 9, y0, x1, y1] }[back];
    box('teal', B, 1, 2.7, { round: .25 });
    for (const [a, b] of [[x0 + 4, y0 + 4], [x1 - 6, y0 + 4], [x0 + 4, y1 - 6], [x1 - 6, y1 - 6]]) box('walnut', [a, b, a + 2, b + 2], 0, .6, { ghost: 1 });
  }
  function bed(r, head, throwM = 'throwA') {
    const [x0, y0, x1, y1] = r, at = (d0, d1, i = 0) => ({ // slice measured from headboard
      e: [x1 - d1, y0 + i, x1 - d0, y1 - i], w: [x0 + d0, y0 + i, x0 + d1, y1 - i], s: [x0 + i, y1 - d1, x1 - i, y1 - d0], n: [x0 + i, y0 + d0, x1 - i, y0 + d1] })[head];
    const L = (head === 'e' || head === 'w') ? x1 - x0 : y1 - y0;
    box('oak', at(3, L, 0), .25, .95); box('linen', at(5, L - 2, 2), .9, 1.75, { round: .3 });
    box('linen', at(34, L + .5, .5), 1.0, 1.95, { round: .25 });
    box(throwM, at(L - 34, L - 12, 0), 1.05, 2.02, { round: .12 });
    const hb = at(0, 4, -22); box('sofa', hb, .3, 4.1, { round: .2 });
    const hz = head === 'e' || head === 'w', w = hz ? y1 - y0 : x1 - x0;
    for (const f of [.06, .53]) {
      const p = at(8, 27), q = hz ? [p[0], y0 + w * f, p[2], y0 + w * (f + .41)] : [x0 + w * f, p[1], x0 + w * (f + .41), p[3]];
      box('linen', q, 1.7, 2.35, { round: .3 });
      const p2 = at(24, 34), q2 = hz ? [p2[0], y0 + w * (f + .06), p2[2], y0 + w * (f + .35)] : [x0 + w * (f + .06), p2[1], x0 + w * (f + .35), p2[3]];
      box('teal', q2, 1.8, 2.6, { round: .25 });
    }
  }
  function side(r, lamp = true) {
    box('walnut', r, .35, 1.75); const x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2;
    if (lamp) { cyl('brass', x, y, .06, 1.75, 2.6, { ghost: 1, seg: 8 }); cyl('linen', x, y, .42, 2.55, 3.3, { r2: .3, ghost: 1, open: 1 }); }
  }
  function tv(r, along, wallAt, c, len = 72) { // console plus screen on the wall
    box('walnut', r, .7, 1.65);
    const d = Math.sign((along === 'v' ? (r[0] + r[2]) / 2 : (r[1] + r[3]) / 2) - wallAt);
    const q = (a, b, l) => along === 'v' ? [wallAt + d * a, c - l / 2, wallAt + d * b, c + l / 2] : [c - l / 2, wallAt + d * a, c + l / 2, wallAt + d * b];
    box('screen', q(2.5, 4.5, len), 2.7, 2.7 + len / S * .56, { ghost: 1, step: 6 });
  }
  function wardrobe(r, front) { // tall unit with door lines
    box('oak', r, .25, 8.6); box('metal', r, 0, .25, { ghost: 1 });
    const [x0, y0, x1, y1] = r, hz = front === 'n' || front === 's', L = hz ? x1 - x0 : y1 - y0, n = Math.max(2, Math.round(L / 28));
    for (let i = 1; i < n; i++) {
      const p = (hz ? x0 : y0) + L * i / n, f = { n: y0, s: y1, w: x0, e: x1 }[front], e = (front === 'n' || front === 'w') ? -.25 : .25;
      box('metal', hz ? [p - .25, Math.min(f, f + e), p + .25, Math.max(f, f + e)] : [Math.min(f, f + e), p - .25, Math.max(f, f + e), p + .25], .3, 8.55, { ghost: 1, step: 9 });
    }
  }
  function chair(r, back) {
    const [x0, y0, x1, y1] = r;
    box('teal', r, 1.35, 1.62, { round: .1 });
    const B = { n: [x0, y0, x1, y0 + 3], s: [x0, y1 - 3, x1, y1], w: [x0, y0, x0 + 3, y1], e: [x1 - 3, y0, x1, y1] }[back];
    box('teal', B, 1.6, 2.9, { round: .1 });
    for (const [a, b] of [[x0 + 1, y0 + 1], [x1 - 2.6, y0 + 1], [x0 + 1, y1 - 2.6], [x1 - 2.6, y1 - 2.6]]) box('walnut', [a, b, a + 1.6, b + 1.6], 0, 1.4, { ghost: 1, step: 3 });
  }
  let seed = v * 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function plant(px, py, h = 4.5, r = .55) {
    cyl('pot', px, py, r * .8, 0, 1.3, { r2: r }); const [x, z] = P(px, py);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, l = 1 + rnd() * 1.1, up = 1.3 + (h - 1.6) * (.25 + .75 * rnd());
      const g = new THREE.SphereGeometry(1, 7, 5); g.scale(.3, .05, l * .62); g.translate(0, 0, l * .5); g.rotateX(-.75 + rnd() * .5); g.rotateY(a); g.translate(x, up, z); raw('leaf', g);
    }
    cyl('walnut', px, py, .06, 1.2, h * .8, { ghost: 1, seg: 6 });
  }
  function curtain(ax, line, a, b, h = 9) {
    const n = Math.max(8, Math.round(Math.abs(b - a) / 1.6)), pos = [], idx = [];
    for (let j = 0; j <= 5; j++) for (let i = 0; i <= n; i++) {
      const t = a + (b - a) * i / n, w = Math.sin(i * 1.25) * 2.4, q = ax === 'v' ? P(line + w, t) : P(t, line + w);
      pos.push(q[0], .08 + (h - .08) * j / 5, q[1]);
    }
    for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i, r = q + n + 1; idx.push(q, q + 1, r + 1, q, r + 1, r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); raw('curtain', g);
    const r = ax === 'v' ? [line - 1, Math.min(a, b), line + 1, Math.max(a, b)] : [Math.min(a, b), line - 1, Math.max(a, b), line + 1];
    const [p, q] = P(r[0], r[1]), [s, t] = P(r[2], r[3]); solid(Math.min(p, s), .1, Math.min(q, t), Math.max(p, s), h, Math.max(q, t), 'curtain', 1);
  }
  function wc(px, py, d) { // d: direction it faces
    const k = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[d], a = (q0, q1, w) => k[0] ? [px + Math.min(k[0] * q0, k[0] * q1), py - w, px + Math.max(k[0] * q0, k[0] * q1), py + w] : [px - w, py + Math.min(k[1] * q0, k[1] * q1), px + w, py + Math.max(k[1] * q0, k[1] * q1)];
    box('white', a(0, 26, 10), .45, 1.45, { round: .4 }); box('white', a(0, 28, 10.5), 1.42, 1.55, { round: .06, ghost: 1 }); box('steel', a(-1, 1, 6), 3, 3.5, { ghost: 1 });
  }
  function vanity(r, wallSide) {
    box('oak', r, 1.2, 2.5); box('stone', r, 2.5, 2.65); cyl('white', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, .5, 2.6, 2.95, { r2: .62, ghost: 1 });
    const [x0, y0, x1, y1] = r, m = { n: [x0 + 2, y0 - 1, x1 - 2, y0 + .6], s: [x0 + 2, y1 - .6, x1 - 2, y1 + 1], w: [x0 - 1, y0 + 2, x0 + .6, y1 - 2], e: [x1 - .6, y0 + 2, x1 + 1, y1 - 2] }[wallSide];
    box('mirror', m, 3.5, 6.8, { ghost: 1, step: 9 });
  }
  const shower = (ax, line, a, b, hx, hy) => { box('glass', ax === 'v' ? [line - .4, a, line + .4, b] : [a, line - .4, b, line + .4], .05, 7, { ghost: 1, step: 50 }); cyl('steel', hx, hy, .35, 7.2, 7.26, { ghost: 1 }); cyl('steel', hx, hy, .04, 7.2, CEIL, { ghost: 1, seg: 6 }); };
  function art(m, ax, line, c, w, h0, h1, d) {
    const [x, z] = ax === 'v' ? P(line, c) : P(c, line), hw = w / S / 2, e = .05;
    const fr = ax === 'v' ? [line, c - w / 2 - 1.5, line + d * 1.4, c + w / 2 + 1.5] : [c - w / 2 - 1.5, line, c + w / 2 + 1.5, line + d * 1.4];
    box('metal', [Math.min(fr[0], fr[2]), Math.min(fr[1], fr[3]), Math.max(fr[0], fr[2]), Math.max(fr[1], fr[3])], h0 - .09, h1 + .09, { ghost: 1, step: 9 });
    const o = 1.4 / S + e / 4;
    if (ax === 'v') { const dir = v === 2 ? -d : d; quad(m, new THREE.Vector3(x + dir * o, h0, z + dir * hw), dir > 0 ? nZ : Z, Y, hw * 2, h1 - h0, 2); }
    else quad(m, new THREE.Vector3(x - d * hw, h0, z + d * o), d > 0 ? X : nX, Y, hw * 2, h1 - h0, 2);
  }

  if (!isM) {
  // ---------- living
  box('rug', [432, 412, 613, 588], 0, .06, { step: .8, noBlock: 1, ghost: 1 });
  sofa([460, 389, 598, 434], 'n'); sofa([405, 441, 449, 578], 'w');
  box('stone', [505, 478, 569, 527], 1.05, 1.22, { round: .06 }); box('brass', [512, 485, 562, 520], 0, 1.05, { step: 2 });
  cyl('leaf', 528, 497, .22, 1.22, 1.8, { r2: .12, ghost: 1 }); box('throwA', [542, 505, 556, 516], 1.22, 1.32, { ghost: 1 });
  side([413, 396, 442, 428]);
  for (const x of [503, 573]) cyl('cushion', x, 596, 1, 0, 1.4, { r2: 1 });
  box('walnut', [729, 440, 735.5, 575], 0, CEIL, { step: 1.5 }); box('white', [713, 400, 733, 618], .6, 1.5);
  box('screen', [726.5, 467, 728.5, 549], 2.8, 5.55, { ghost: 1, step: 6 });
  plant(712, 392, 5.6); plant(412, 622, 6.2, .7); art('art0', 'h', 660, 512, 96, 3.6, 6.8, -1);
  curtain('h', 380, 397, 430); curtain('h', 380, 702, 734); curtain('v', 396, 379, 392); curtain('v', 396, 583, 606);

  } else {
    box('rug', [716, 412, 905, 606], 0, .06, { step: .8, noBlock: 1, ghost: 1 });
    sofa([745, 390, 880, 434], 'n'); sofa([690, 441, 733, 576], 'w');
    box('stone', [786, 485, 844, 534], 1.05, 1.22, { round: .06 }); box('brass', [793, 492, 837, 527], 0, 1.05, { step: 2 }); cyl('leaf', 806, 504, .22, 1.22, 1.8, { r2: .12, ghost: 1 }); box('throwA', [818, 512, 832, 523], 1.22, 1.32, { ghost: 1 });
    side([697, 394, 727, 425]); side([697, 590, 727, 621]); for (const x of [785, 850]) cyl('cushion', x, 606, 1, 0, 1.4, { r2: 1 });
    box('walnut', [1003, 400, 1009.5, 575], 0, CEIL, { step: 1.5 }); box('white', [995, 391, 1009, 596], .6, 1.5); box('screen', [1000.5, 446, 1002.5, 532], 2.8, 5.7, { ghost: 1, step: 6 });
    plant(985, 388, 5.4); art('art0', 'v', 685.7, 508, 100, 3.8, 7, 1); curtain('h', 380, 689, 722); curtain('h', 380, 975, 1007);
  }
  // ---------- dining
  { const dx = isM ? 10 : 0, dy = isM ? -10 : 0, sh = r => [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy];
  box('stone', sh([693, 736, 748, 854]), 2.35, 2.5, { round: .06 }); box('walnut', sh([712, 757, 729, 833]), 0, 2.35);
  for (const y of [746, 782, 818]) { chair(sh([675, y, 700, y + 25]), 'w'); chair(sh([741, y, 766, y + 25]), 'e'); }
  chair(sh([708, 716, 733, 740]), 'n'); chair(sh([708, 850, 733, 874]), 's');
  for (const y of [765, 795, 825]) { const [x, z] = P(720.5 + dx, y + dy); cyl('metal', 720.5 + dx, y + dy, .015, 6.4, CEIL, { ghost: 1, seg: 4 }); ball('lamp', 720.5 + dx, y + dy, 6.1, .36); lamps.push([x, 5.7, z, .7]); }
  cyl('pot', 720 + dx, 795 + dy, .22, 2.5, 3.1, { r2: .3, ghost: 1 }); for (let i = 0; i < 7; i++) ball('leaf', 720 + dx + Math.cos(i * 2.4) * 5, 795 + dy + Math.sin(i * 2.4) * 5, 3.4 + (i % 3) * .22, .2);
  }
  if (!isM) {
  // vestibule console
  box('oak', [828, 632.5, 1008, 648], .5, 2.7); box('stone', [828, 632.5, 1008, 648.5], 2.7, 2.8); box('mirror', [870, 632, 950, 633], 3.4, 7.2, { ghost: 1, step: 9 });
  cyl('brass', 850, 641, .25, 2.8, 3.7, { r2: .12, ghost: 1 }); ball('leaf', 850, 641, 4, .4); cyl('pot', 975, 641, .2, 2.8, 3.4, { ghost: 1 });
  } else { box('oak', [836, 697, 1008, 714], .5, 2.7); box('stone', [835, 696, 1008, 714.5], 2.7, 2.8); box('mirror', [880, 714, 960, 715], 3.4, 7.2, { ghost: 1, step: 9 }); cyl('brass', 855, 705, .25, 2.8, 3.7, { r2: .12, ghost: 1 }); ball('leaf', 855, 705, 4, .4); cyl('pot', 985, 705, .2, 2.8, 3.4, { ghost: 1 }); }
  // puja
  box('walnut', [856, 722, 881, 797], 0, 2.6); box('stone', [855, 722, 881, 797], 2.6, 2.75); box('brass', [879, 730, 881, 789], 2.9, 7, { ghost: 1 }); ball('brass', 868, 760, 3.2, .34, 1.35);
  for (const y of [738, 782]) { cyl('brass', 864, y, .1, 2.75, 3.1, { ghost: 1 }); ball('lamp', 864, y, 3.2, .06, 1.6); }

  // ---------- kitchen
  box('white', [729, 978, 932, 1012.5], .3, 2.75, { step: 1 }); box('white', [897, 852, 932, 978], .3, 2.75, { step: 1 });
  box('metal', [733, 983, 928, 1012], 0, .3, { ghost: 1 });
  box('stone', [728, 976, 932, 1012.5], 2.75, 2.92, { step: 1 }); box('stone', [895, 850, 932, 976], 2.75, 2.92, { step: 1 });
  box('stone', [728, 1011.4, 932, 1012.8], 2.92, 5, { ghost: 1, step: 1 });
  box('oak', [728, 992, 932, 1012.5], 5, 8.4, { step: 1.2 });
  for (let i = 1; i < 6; i++) { const x = 728 + 204 * i / 6; box('metal', [x - .2, 991.6, x + .2, 992], 5.05, 8.35, { ghost: 1, step: 9 }); box('metal', [x - .2, 977.6, x + .2, 978], .35, 2.7, { ghost: 1, step: 9 }); }
  box('steel', [680, 980, 725, 1012], .1, 6.6, { step: 1.5 }); box('metal', [702, 979.4, 702.8, 980], .2, 6.5, { ghost: 1, step: 9 }); box('oak', [680, 984, 727, 1012.5], 6.7, 8.4);
  if (!isM) {
  box('screen', [902, 893, 929, 932], 2.93, 2.98, { ghost: 1 }); for (const [x, y] of [[909, 902], [922, 902], [909, 922], [922, 922]]) cyl('metal', x, y, .2, 2.98, 3.05, { ghost: 1 });
  box('steel', [908, 895, 932, 930], 6.2, 6.7, { step: 2 }); box('steel', [919, 906, 932, 919], 6.7, CEIL, { step: 2 });
  box('steel', [800, 984, 838, 1002], 2.86, 2.95, { ghost: 1 }); cyl('steel', 819, 1007, .05, 2.9, 4, { ghost: 1, seg: 8 });
  } else {
    box('screen', [820, 982, 858, 1009], 2.93, 2.98, { ghost: 1 }); for (const [x, y] of [[829, 989], [849, 989], [829, 1002], [849, 1002]]) cyl('metal', x, y, .2, 2.98, 3.05, { ghost: 1 });
    box('steel', [822, 990, 856, 1012], 5.0, 5.5, { step: 2 }); box('steel', [903, 862, 927, 906], 2.86, 2.95, { ghost: 1 }); cyl('steel', 929, 884, .05, 2.9, 4, { ghost: 1, seg: 8 });
  }
  cyl('pot', 760, 1000, .3, 2.92, 3.5, { ghost: 1 }); ball('cushion', 875, 996, 3.05, .16); ball('cushion', 882, 1000, 3.05, .16); ball('throwA', 878, 992, 3.05, .15);
  box('white', [978, 962, 1009, 996], .1, 2.8, { round: .1 }); cyl('metal', 977, 979, .05, 1.4, 1.5, { ghost: 1 }); box('stone', [975, 885, 1009, 958], 2.4, 2.6);
  for (const h of [1.2, 3, 4.8, 6.6]) box('oak', [887, 721.5, 1009, 741], h, h + .1, { ghost: 1 });

  if (!isM) {
  // ---------- bedroom 2 (north, garden side)
  bed([906, 393, 1006, 493], 'e'); side([988, 345, 1009, 370]); side([988, 516, 1009, 536]);
  tv([743, 372, 760, 500], 'v', 742.5, 436); wardrobe([743, 538, 772, 625], 'e'); curtain('h', 327, 748, 772); curtain('h', 327, 985, 1008); art('art1', 'v', 1009, 443, 60, 5, 7.6, -1);
  } else {
    bed([444, 440, 545, 539], 's', 'teal'); side([402, 520, 421, 542]); side([568, 520, 587, 542]); armchair([638, 335, 676, 372], 'e'); armchair([638, 414, 676, 451], 'e'); cyl('oak', 655, 393, .6, 0, 1.6);
    box('rug', [425, 400, 565, 505], 0, .05, { ghost: 1, noBlock: 1 }); art('art1', 'h', 544, 494, 64, 5, 7.6, -1); curtain('h', 328, 396, 424); curtain('h', 328, 628, 654); plant(410, 345, 4.6);
    shower('v', 460, 551, 612, 426, 605); wc(489, 551, 's'); vanity([471, 634, 516, 659], 's'); wardrobe([521, 628, 622, 659], 'n'); vanity([552, 551, 600, 569], 'n');
  }
  // bedroom 3 (west)
  bed([440, 862, 541, 961], 's', 'cushion'); side([398, 942, 417, 963]); side([564, 942, 583, 963]); tv([452, 766, 548, 781], 'h', 765, 500, 64); wardrobe([588, 845, 623, 963], 'w');
  curtain('v', 397, 768, 790); curtain('v', 397, 938, 960); art('art1', 'h', 963, 490, 60, 5, 7.4, -1);
  // bedroom 4 (corner)
  bed([397, 1145, 498, 1246], 'w', 'teal'); side([394, 1098, 415, 1122]); side([394, 1269, 415, 1291]); armchair([558, 1155, 598, 1193], 'n'); armchair([558, 1236, 598, 1274], 's'); cyl('oak', 578, 1214, .75, 0, 1.6);
  tv([663, 1150, 678, 1290], 'v', 679, 1222); curtain('h', 1297, 397, 420); curtain('h', 1297, 645, 670); art('art0', 'v', 393.5, 1195, 80, 5, 7.4, 1);
  box('rug', [440, 1130, 540, 1262], 0, .05, { ghost: 1, noBlock: 1 });
  // bedroom 1 and its bathroom
  if (v === 1) {
    bed([799, 1145, 900, 1246], 'e'); side([882, 1099, 903, 1122]); side([882, 1269, 903, 1291]); armchair([777, 1024, 815, 1060], 'n'); armchair([858, 1024, 896, 1060], 'n'); cyl('oak', 836, 1043, .65, 0, 1.6);
    tv([686, 1140, 701, 1290], 'v', 685, 1205); curtain('h', 1297, 690, 712); curtain('h', 1297, 878, 900); art('art0', 'v', 904, 1195, 80, 5, 7.4, -1); box('rug', [765, 1130, 860, 1262], 0, .05, { ghost: 1, noBlock: 1 });
    wardrobe([911, 1021, 1009, 1052], 's'); wardrobe([981, 1056, 1009, 1168], 'w'); vanity([911, 1170, 938, 1236], 'w'); wc(1008, 1212, 'w'); shower('h', 1240, 911, 965, 960, 1275);
  } else {
    bed([913, 1159, 1006, 1255], 'e'); side([988, 1112, 1009, 1136]); side([988, 1278, 1009, 1298]); armchair([874, 1024, 911, 1058], 'n'); armchair([955, 1024, 992, 1058], 'n'); cyl('oak', 933, 1041, .65, 0, 1.6);
    tv([801, 1170, 816, 1292], 'v', 800, 1228); curtain('h', 1297, 803, 825); curtain('h', 1297, 990, 1008); art('art0', 'v', 1009, 1207, 80, 5, 7.4, -1); box('rug', [870, 1145, 960, 1270], 0, .05, { ghost: 1, noBlock: 1 });
    wardrobe([686, 1077, 792, 1106], 's'); vanity([765, 1170, 792, 1236], 'e'); wc(686, 1200, 'e'); shower('h', 1240, 738, 792, 735, 1275);
  }
  // other bathrooms
  if (!isM) { vanity([838, 602, 875, 626], 's'); wc(907, 625, 'n'); shower('v', 932, 543, 590, 958, 584); }
  vanity([397, 666, 439, 692], 'n'); wc(465, 667, 's'); shower('v', 490, 700, 759, 518, 712);
  vanity([551, 716, 576, 754], 'w'); wc(587, 667, 's');
  vanity([472, 1054, 516, 1080], 's'); wc(494, 971, 's'); shower('v', 460, 971, 1030, 426, 1025); wardrobe([589, 971, 623, 1079], 'w');
  // deck
  if (isM) { plant(998, 343, 3.4); } else { plant(410, 343, 3.6); plant(722, 343, 3.2); }

  return { parts, boxes, lamps, blockers, bounds: rect([380, 316, 1023, 1318]) };
}
