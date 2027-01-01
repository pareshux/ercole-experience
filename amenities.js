import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leafMat, clump } from './foliage.js';
import { SHRUBS } from './shrubs.js';

// id, name, line, look at [x, y, height], seen from, brochure picture, where you stand when walking
export const SPOTS = [
  ['pool', 'Swimming pool', 'With a kids pool, jacuzzi, timber pool deck and gazebo beside it.', [925, 940, 0], [905, 1150, 78], 'pool', [986, 922]],
  ['amphitheatre', 'Amphitheatre', 'Stepped seating around a central lawn, next to the pool.', [812, 1078, 0], [975, 1180, 74], 'garden', [815, 1138]],
  ['screen', 'Play lawn and screen wall', 'An open lawn with a screen wall for film evenings.', [1078, 1050, 8], [1072, 1192, 40], 'evening', [1085, 1128]],
  ['clubhouse', 'Clubhouse', 'Card, music and dance rooms, indoor and video games, yoga, salon and toddler play.', [1165, 602, 6], [1224, 452, 44], 'courtyard', [1192, 508]],
  ['gym', 'Gymnasium', 'A glass-fronted gym beside the pool.', [1080, 925, 6], [1005, 1040, 48], null, [1027, 1002]],
  ['kids', 'Kids play area', 'Slides, swings and a soft play surface next to the gym.', [1162, 925, 2], [1165, 1072, 62], null, [1180, 1012]],
  ['garden', 'Flower garden', 'A hedged garden with a tree at its centre.', [1335, 505, 0], [1232, 580, 66], 'lawn', [1262, 505]],
  ['water', 'Water garden', 'A still pool with a sculpture, ringed by seating decks.', [1477, 506, 4], [1385, 590, 52], 'sculpture', [1477, 562]],
  ['badminton', 'Badminton court', 'Between Blocks B and C.', [1217, 345, 2], [1222, 462, 50], null, [1217, 412]],
  ['footsal', 'Footsal court', 'Right outside Block O.', [1292, 1190, 2], [1172, 1192, 52], null, [1292, 1158]],
  ['basketball', 'Half basketball court', 'Between Blocks M and N.', [895, 1290, 4], [893, 1160, 56], null, [882, 1228]],
  ['cricket', 'Cricket pitch', 'A netted pitch between Blocks L and M.', [644, 1264, 4], [662, 1168, 46], null, [644, 1186]],
  ['temple', 'Hindu temple', 'By the west gate. A Jain derasar stands near Block L.', [587, 866, 15], [702, 867, 27], null, [662, 868]],
  ['event', 'Event lawn', 'Lawn beside the banquet hall and outdoor cafe.', [905, 500, 0], [908, 612, 56], 'walk', [905, 590]],
];

export function makeAmenities(root, site, { std, mats, night, solids, detail }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = V(0, 1, 0); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const B = {}, put = (k, g) => { if (g.index) g = g.toNonIndexed(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); (B[k] ||= []).push(g); };
  const box = (k, x0, y0, x1, y1, h0, h1) => { const [a, b] = site(x0, y0), [c, d] = site(x1, y1), g = new THREE.BoxGeometry(Math.abs(c - a), h1 - h0, Math.abs(d - b)); g.translate((a + c) / 2, (h0 + h1) / 2, (b + d) / 2); put(k, g); solids.push([Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d), h0, h1, k]); };
  const cyl = (k, x, y, r, h0, h1, r2 = r, n = 12) => { const [a, b] = site(x, y), g = new THREE.CylinderGeometry(r2, r, h1 - h0, n); g.translate(a, (h0 + h1) / 2, b); put(k, g); solids.push([a - r, b - r, a + r, b + r, h0, h1, k]); };
  const rot = (k, x, y, w, h, d, cy, ry = 0, rx = 0, rz = 0) => { const [a, b] = site(x, y), g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(a, cy, b); put(k, g); g.computeBoundingBox(); const q = g.boundingBox; solids.push([q.min.x, q.min.z, q.max.x, q.max.z, q.min.y, q.max.y, 'prop']); };
  const frame = (k, x0, y0, x1, y1, t, h0, h1, gap) => { // rectangle outline, optional gap at the middle of each side
    const s = (a, b, c, d) => { if (!gap) return box(k, a, b, c, d, h0, h1); if (c - a > d - b) { const m = (a + c) / 2; box(k, a, b, m - gap / 2, d, h0, h1); box(k, m + gap / 2, b, c, d, h0, h1); } else { const m = (b + d) / 2; box(k, a, b, c, m - gap / 2, h0, h1); box(k, a, m + gap / 2, c, d, h0, h1); } };
    s(x0, y0, x1, y0 + t); s(x0, y1 - t, x1, y1); s(x0, y0 + t, x0 + t, y1 - t); s(x1 - t, y0 + t, x1, y1 - t);
  };
  const shr = [], bush = (x, y, s = 1, h = 0, c = 0) => shr.push([x, y, s, h, c]);
  for (let i = 0; i < SHRUBS.length; i += 2) bush(SHRUBS[i], SHRUBS[i + 1], .8 + rnd() * .5, 0, rnd() < .07 ? 1 + Math.floor(rnd() * 3) : 0);

  // ---- pool, deck, gazebo
  const pools = [[844, 931, 1017, 997], [845, 850, 880, 888], [762, 911, 812, 937], [812, 1008, 990, 1030], [990, 832, 1018, 931], [812, 940, 832, 1010]];
  for (const r of pools) { box('water', ...r, 0, .6); frame('stone', r[0] - 2, r[1] - 2, r[2] + 2, r[3] + 2, 2.4, 0, .85); }
  box('water', 1463, 477, 1491, 535, 0, 1.4); frame('stone', 1459, 473, 1495, 539, 4, 0, 1.9);
  box('deck', 750, 886, 844, 911, 0, .8); box('deck', 812, 911, 988, 929, 0, .8); box('deck', 882, 852, 988, 911, 0, .8);
  const lounger = (x, y, a) => { rot('linen', x, y, 2.2, .35, 4.4, 1.7, a); const [p, q] = [x + Math.sin(a) * 5.8, y + Math.cos(a) * 5.8]; rot('linen', p, q, 2.2, .35, 2.4, 2.35, a, -.65); rot('oak', x, y, 2, .5, 5.4, 1.2, a); };
  for (let i = 0; i < 9; i++) lounger(854 + i * 14.5, 922, Math.PI); for (let i = 0; i < 4; i++) lounger(766 + i * 13, 899, Math.PI);
  for (const [x, y] of [[884, 895], [932, 895]]) { frame('oak', x, y - 36, x + 40, y, 1.2, 9.2, 9.9); for (let i = 0; i < 12; i++) box('oak', x + 1 + i * 3.3, y - 36, x + 1.9 + i * 3.3, y, 9.9, 10.4); for (const [a, b] of [[x, y - 36], [x + 38.6, y - 36], [x, y - 1.4], [x + 38.6, y - 1.4]]) box('oak', a, b, a + 1.4, b + 1.4, .8, 9.3); box('linen', x + 8, y - 30, x + 32, y - 24, .8, 2.4); box('stone', x + 15, y - 18, x + 25, y - 12, .8, 2.1); }
  for (let i = 0; i < 26; i++) box('dark', 846 + i * 3.4, 1003, 846.8 + i * 3.4, 1004, .6, 6.2); for (const x of [838, 936, 984]) { box('stone', x, 1000, x + 9, 1007, 0, 5); bush(x + 4, 1003, 1.5, 5, 0); }

  // ---- clubhouse, gym, cafe: glass front, planted roof
  const hall = (x0, y0, x1, y1, h = 13, side = false) => { // side: the long glass runs along x0 and x1
    box('glassD', x0 + 4, y0 + 4, x1 - 4, y1 - 4, .5, h - 1.4); if (side) { box('taupe', x0, y0, x1, y0 + 6, 0, h); box('taupe', x0, y1 - 6, x1, y1, 0, h); } else { box('taupe', x0, y0, x0 + 6, y1, 0, h); box('taupe', x1 - 6, y0, x1, y1, 0, h); } box('white', x0 - 3, y0 - 3, x1 + 3, y1 + 3, h - 1.6, h); frame('taupe', x0 - 3, y0 - 3, x1 + 3, y1 + 3, 2.2, h, h + 1.6); box('leafy', x0 - .8, y0 - .8, x1 + .8, y1 + .8, h, h + .9);
    const n = Math.round((x1 - x0) / 15), m = Math.round((y1 - y0) / 15); if (side) for (let i = 1; i < m; i++) for (const x of [x0 + 3, x1 - 4]) box('dark', x, y0 + (y1 - y0) * i / m - .4, x + 1, y0 + (y1 - y0) * i / m + .4, .5, h - 1.6); else for (let i = 1; i < n; i++) for (const y of [y0 + 3, y1 - 4]) box('dark', x0 + (x1 - x0) * i / n - .4, y, x0 + (x1 - x0) * i / n + .4, y + 1, .5, h - 1.6);
    for (let i = 0; i < n * 2.2; i++) for (const y of [y0 - 1, y1 + 1]) bush(x0 + (x1 - x0) * i / (n * 2.2) + rnd() * 3, y, .7 + rnd() * .5, h + .5 - rnd() * 1.4, rnd() < .12 ? 2 : 0); for (let i = 0; i < m * 2; i++) for (const x of [x0 - 1, x1 + 1]) bush(x, y0 + (y1 - y0) * i / (m * 2), .7 + rnd() * .5, h + .5 - rnd() * 1.4, 0);
  };
  hall(1043, 575, 1190, 630); hall(1255, 575, 1401, 630); hall(1045, 853, 1118, 1000, 13, true); hall(886, 640, 978, 718, 12);
  for (const [x, y] of [[912, 790], [936, 790], [960, 790], [912, 815], [936, 815], [960, 815]]) { cyl('stone', x, y, 1.5, 2.2, 2.4); cyl('dark', x, y, .15, 0, 2.2); cyl('linen', x, y, 4.4, 8, 9.6, .3, 8); cyl('dark', x, y, .12, 2.4, 9.6); }

  // ---- screen wall, on the play-lawn side of the gym
  box('taupe', 1034, 1008, 1128, 1015, 0, 19); box('dark', 1060, 1015, 1102, 1016, 4.5, 15.5); for (let i = 0; i < 34; i++) bush(1036 + i * 2.7, 1012, .8 + rnd() * .5, 18 + rnd(), rnd() < .1 ? 2 : 0); for (let i = 0; i < 26; i++) bush(1036 + i * 3.6, 1022, .9, 0, i % 3 ? 0 : 1);
  { const [a, b] = site(1081, 1016.4), g = new THREE.PlaneGeometry(18.4, 10); const c = document.createElement('canvas'); c.width = 256; c.height = 144; const x = c.getContext('2d'), l = x.createLinearGradient(0, 0, 0, 144); l.addColorStop(0, '#2a4fc4'); l.addColorStop(.55, '#e9b7c4'); l.addColorStop(1, '#3a6f9a'); x.fillStyle = l; x.fillRect(0, 0, 256, 144); x.fillStyle = '#26456e'; x.beginPath(); x.moveTo(0, 96); x.lineTo(60, 62); x.lineTo(110, 90); x.lineTo(168, 50); x.lineTo(256, 98); x.lineTo(256, 112); x.lineTo(0, 112); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); m.position.set(a, 10, b); root.add(m); }
  for (const [x, y] of [[1050, 1072], [1075, 1080], [1102, 1070], [1124, 1082]]) { box('linen', x, y, x + 9, y + 7, .1, 1); box('linen', x, y + 5, x + 9, y + 8, .8, 2.1); }
  for (let i = 0; i < 3; i++) box('stone', 1036, 1150 + i * 9, 1148, 1158 + i * 9, 0, 1.3 * (i + 1));

  // ---- amphitheatre: seating steps around the lawn
  for (let i = 0; i < 4; i++) { const o = i * 11, h = 1.3 * (i + 1), st = (x0, y0, x1, y1, gx, gy) => { box('stone', x0, y0, x1, y1, 0, h); box('grass', gx[0], gy[0], gx[1], gy[1], 0, h - .3); };
    const L = 744 - o, R0 = 886 + o, D = 1150 + o * .75, U = 1004 - o * .5; // left, right, near and far flights, broken by the paths
    for (const [a, b] of [[U, 1062], [1094, D]]) st(L - 3, a, L, b, [L - 11, L - 3], [a, b]); for (const [a, b] of [[1040, 1062], [1094, D]]) st(R0, a, R0 + 3, b, [R0 + 3, R0 + 11], [a, b]);
    for (const [a, b] of [[L, 798], [832, R0]]) st(a, D, b, D + 2.5, [a, b], [D + 2.5, D + 8]); st(L, U - 2.5, 806, U, [L, 806], [U - 5.5, U - 2.5]); }
  box('grass', 766, 1032, 866, 1126, 0, .35);

  // ---- flower garden: hedge maze
  for (const [r, g] of [[54, 14], [38, 12], [22, 10]]) frame('hedge', 1335 - r, 505 - r * .86, 1335 + r, 505 + r * .86, 5.5, 0, 3, g); for (let i = 0; i < 90; i++) { const a = rnd() * 6.3, r = [46, 30][i % 2]; bush(1335 + Math.sign(Math.cos(a)) * r * Math.min(1, Math.abs(Math.cos(a)) * 1.4), 505 + Math.sign(Math.sin(a)) * r * .86 * Math.min(1, Math.abs(Math.sin(a)) * 1.4), .5, 0, 1 + i % 3); }
  frame('hedge', 1428, 440, 1526, 568, 5, 0, 2.6, 22); frame('stone', 1440, 454, 1514, 556, 2.5, 0, 1.6, 20); for (const [x, y] of [[1412, 412], [1443, 412], [1505, 412], [1543, 412], [1440, 598], [1505, 598], [1540, 598]]) { box('deck', x - 11, y - 6, x + 11, y + 6, 0, .7); box('linen', x - 8, y - 4, x + 8, y - 1, .7, 2); box('sofaY', x - 8, y - 5, x + 8, y - 3.5, 1.8, 3.2); }

  // ---- kids play
  box('sand', 1134, 853, 1191, 1000, 0, .3); for (const [x, y, r, k] of [[1150, 880, 14, 'red'], [1174, 930, 17, 'yellow'], [1152, 975, 12, 'blue']]) cyl(k, x, y, r * .47, .3, .42, r * .47, 28);
  const tower = (x, y, a, b) => { for (const [i, j] of [[0, 0], [10, 0], [0, 10], [10, 10]]) box(b, x + i, y + j, x + i + 1, y + j + 1, 0, 11); box(a, x, y, x + 11, y + 11, 4.6, 5); const [p, q] = site(x + 5.5, y + 5.5), g = new THREE.ConeGeometry(4.6, 3.6, 4); g.rotateY(Math.PI / 4); g.translate(p, 12.6, q); put(a, g); };
  tower(1147, 905, 'red', 'blue'); tower(1167, 905, 'yellow', 'red'); box('blue', 1158, 908, 1167, 913, 4.6, 4.9); rot('yellow', 1142, 911, 7, .3, 2, 2.4, 0, 0, .72); rot('blue', 1172, 925, 2, .3, 8.4, 2.3, 0, .62);
  for (const y of [945, 972]) { box('red', 1144, y, 1145, y + 1, 0, 8); box('red', 1174, y, 1175, y + 1, 0, 8); box('red', 1144, y, 1175, y + 1, 7.8, 8.2); for (const x of [1152, 1164]) { box('dark', x, y, x + .3, y + .3, 1.8, 8); box('dark', x + 3, y, x + 3.3, y + .3, 1.8, 8); box('yellow', x - .3, y - 1.4, x + 3.6, y + 1.6, 1.6, 1.85); } }

  // ---- courts
  const mesh = (x0, y0, x1, y1, h, gap) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 14); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; box('dark', x - .35, y - .35, x + .35, y + .35, 0, h); } box('net', Math.min(x0, x1) - .1, Math.min(y0, y1) - .1, Math.max(x0, x1) + .1, Math.max(y0, y1) + .1, .2, h); };
  const cage = (x0, y0, x1, y1, h) => { const m = (x0 + x1) / 2; mesh(x0, y0, m - 6, y0, h); mesh(m + 6, y0, x1, y0, h); /* gate */ mesh(x0, y1, x1, y1, h); mesh(x0, y0, x0, y1, h); mesh(x1, y0, x1, y1, h); };
  box('courtB', 1190, 292, 1244, 398, 0, .2); box('courtG', 1197, 302, 1237, 390, .2, .3); for (const [a, b, c, d] of [[1197, 302, 1237, 303], [1197, 389, 1237, 390], [1197, 302, 1198, 390], [1236, 302, 1237, 390], [1200, 302, 1200.7, 390], [1233.3, 302, 1234, 390], [1197, 332, 1237, 332.8], [1197, 360, 1237, 360.8], [1216.6, 302, 1217.4, 332], [1216.6, 360, 1217.4, 390]]) box('line', a, b, c, d, .3, .36); box('net', 1195, 345.8, 1239, 346.2, 2.5, 5); box('dark', 1194, 345, 1195, 347, 0, 5.1); box('dark', 1239, 345, 1240, 347, 0, 5.1);
  box('courtG', 1236, 1166, 1349, 1213, 0, .3); cage(1234, 1164, 1351, 1215, 12); for (const x of [1238, 1346]) { box('line', x, 1182, x + 1, 1183, .3, 6.6); box('line', x, 1196, x + 1, 1197, .3, 6.6); box('line', x, 1182, x + 1, 1197, 6.3, 6.6); } for (const [a, b, c, d] of [[1237, 1167, 1348, 1167.8], [1237, 1211.4, 1348, 1212.2], [1292, 1167, 1292.8, 1212]]) box('line', a, b, c, d, .3, .36); { const [a, b] = site(1292.4, 1189.6), g = new THREE.RingGeometry(3.6, 4, 40); g.rotateX(-Math.PI / 2); g.translate(a, .38, b); put('line', g); }
  box('courtO', 866, 1224, 926, 1338, 0, .3); { const [a, b] = site(896, 1322), l = []; for (const [r, s] of [[20, 20.4], [6, 6.35]]) { const g = new THREE.RingGeometry(r, s, 48, 1, 0, Math.PI); g.rotateX(-Math.PI / 2); g.translate(a, .36, r > 10 ? b : b - 17); put('line', g); } } box('line', 883, 1290, 884, 1336, .3, .36); box('line', 908, 1290, 909, 1336, .3, .36); box('line', 883, 1289, 909, 1290, .3, .36); box('dark', 895, 1336, 897, 1338, 0, 12); box('white', 890, 1330, 902, 1331, 9.4, 13); box('dark', 895.5, 1330, 896.5, 1337, 11, 11.5); { const [a, b] = site(896, 1327.6), g = new THREE.TorusGeometry(.75, .07, 6, 20); g.rotateX(Math.PI / 2); g.translate(a, 10, b); put('red', g); }
  box('grass', 616, 1186, 674, 1342, 0, .25); box('sand', 634, 1212, 654, 1318, .25, .4); cage(626, 1200, 663, 1328, 11); box('net', 626, 1200, 663, 1328, 11, 11.05); for (const y of [1220, 1310]) for (const x of [643, 644.2, 645.4]) cyl('oak', x, y, .06, .4, 2.8, .06, 6);

  // ---- temples: plinth, pillared hall and tiered spire
  for (const [x, y, s] of [[587, 866, 1], [475, 1195, .85]]) {
    const b = (k, r, h0, h1) => box(k, x - r * s / .472, y - r * s / .472, x + r * s / .472, y + r * s / .472, h0 * s, h1 * s); b('stone', 12, 0, 1.1); b('stone', 10.6, 1.1, 2.2); b('white', 5.4, 2.2, 12); b('white', 9.4, 11.6, 12.8); for (const i of [-1, 1]) for (const j of [-1, 0, 1]) { cyl('white', x + i * 18 * s, y + j * 18 * s, .55 * s, 2.2 * s, 11.7 * s); cyl('white', x + j * 18 * s, y + i * 18 * s, .55 * s, 2.2 * s, 11.7 * s); }
    for (let i = 0; i < 9; i++) b('white', 6.4 * Math.cos(i / 9 * 1.45), 12.8 + i * 1.7, 14.7 + i * 1.7); cyl('gold', x, y, 1.2 * s, 28 * s, 29.4 * s, .7 * s); cyl('gold', x, y, .5 * s, 29.4 * s, 32 * s, .05);
  }

  // ---- boundary wall, gates, lamp posts, barbeque pavilion
  const wall = [[570, 640], [505, 780], [440, 1010], [385, 1150], [358, 1290], [362, 1350], [410, 1388], [1080, 1388]]; for (let i = 0; i < wall.length - 1; i++) { const [a, b] = site(...wall[i]), [c, d] = site(...wall[i + 1]), L = Math.hypot(c - a, d - b), g = new THREE.BoxGeometry(L, 5.5, .8); g.rotateY(-Math.atan2(d - b, c - a)); g.translate((a + c) / 2, 2.75, (b + d) / 2); put('taupe', g); for (let t = 0; t <= L; t += 2) solids.push([a + (c - a) * t / L - 1, b + (d - b) * t / L - 1, a + (c - a) * t / L + 1, b + (d - b) * t / L + 1, 0, 5.5, 'wall']); }
  box('taupe', 1215, 1387, 1395, 1389, 0, 5.5); box('taupe', 1774, 180, 1776, 840, 0, 5.5); box('white', 1086, 1378, 1210, 1392, 15, 16.4); for (const x of [1090, 1146, 1202]) box('taupe', x, 1382, x + 6, 1389, 0, 15);
  const lamp = (x, y) => { cyl('dark', x, y, .14, 0, 10, .1, 6); const [a, b] = site(x, y), g = new THREE.SphereGeometry(.55, 10, 8); g.translate(a, 10.4, b); put('glow', g); };
  for (let x = 740; x < 1190; x += 60) lamp(x, 1201); for (let y = 700; y < 1180; y += 60) lamp(1206, y); for (let x = 1000; x < 1260; x += 60) lamp(x, 437); for (let y = 680; y < 860; y += 55) lamp(804, y); for (let y = 900; y < 1180; y += 60) lamp(690, y); for (let y = 440; y < 600; y += 50) lamp(968, y);

  // ---- materials and output
  const tileTex = (() => { const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d'); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const l = 52 + rnd() * 26; g.fillStyle = `hsl(${193 + rnd() * 14},${62 + rnd() * 20}%,${l}%)`; g.fillRect(i * 8, j * 8, 7.4, 7.4); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const planks = (() => { const c = document.createElement('canvas'), n = c.width = c.height = 128, g = c.getContext('2d'); for (let j = 0; j < 8; j++) { const l = 44 + rnd() * 12; g.fillStyle = `hsl(28,38%,${l}%)`; g.fillRect(0, j * 16, n, 15); g.fillStyle = '#4a2f1b'; g.fillRect(0, j * 16 + 15, n, 1); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const water = new THREE.MeshStandardMaterial({ map: tileTex, roughness: .05, metalness: .05, emissive: 0x1a86d8, emissiveIntensity: 0 }), glow = new THREE.MeshStandardMaterial({ color: 0xfff4de, emissive: 0xffd08a, emissiveIntensity: 0 }), gd = new THREE.MeshStandardMaterial({ color: 0x5f7379, roughness: .08, metalness: .5, emissive: 0xffc987, emissiveIntensity: 0 }); night.push([water, .42], [glow, 3.4], [gd, .75]);
  const T = { ...mats, water, glow, glassD: gd, stone: std(0xddd3c2, .85), deck: new THREE.MeshStandardMaterial({ map: planks, roughness: .75 }), oak: std(0x8a6241, .75), linen: std(0xf2ede2, .95), sofaY: std(0xe0a83a, .95), leafy: std(0x5f7f3a, 1), hedge: std(0x648c42, 1), grass: detail(std(0x8fae5c, 1)), sand: std(0xdcc391, 1), red: std(0xc8463a, .6), yellow: std(0xe9b23c, .6), blue: std(0x3a78b0, .6), courtB: std(0x4d7f92, .9), courtG: std(0x5f8f55, .9), courtO: std(0xc98f4a, .85), line: std(0xffffff, .8), gold: std(0xc99a3f, .35, { metalness: .8 }), net: new THREE.MeshStandardMaterial({ color: 0x2b2f31, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }) };
  for (const k in B) { const g = mergeGeometries(B[k]); if (k === 'water' || k === 'deck') { const p = g.attributes.position, u = g.attributes.uv, s = k === 'water' ? 9 : 5; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / s, p.getZ(i) / s); } const m = new THREE.Mesh(g, T[k]); m.castShadow = !['net', 'line', 'water', 'glow'].includes(k); m.receiveShadow = true; root.add(m); }
  for (const [x, y, s, h] of shr) if (h < 1) { const [a, b] = site(x, y); solids.push([a - s * .8, b - s * .8, a + s * .8, b + s * .8, 0, 2, 'bush']); }
  // planting: low clumps, some in flower
  const g = clump(9, 1.35, 1, .9, 2.5);
  const im = new THREE.InstancedMesh(g, leafMat(), shr.length), C = new THREE.Color(); shr.forEach(([x, y, s, h, c], i) => { const [a, b] = site(x, y); M.compose(V(a, h, b), Q.setFromAxisAngle(up, rnd() * 6.3), V(s, s * (.8 + rnd() * .6), s)); im.setMatrixAt(i, M); im.setColorAt(i, c === 1 ? C.setHSL(.01 + rnd() * .03, .8, .5) : c === 2 ? C.setHSL(.87 + rnd() * .03, .7, .55) : c === 3 ? C.setHSL(.12, .85, .6) : C.setHSL(.22 + rnd() * .07, .5 + rnd() * .15, .27 + rnd() * .14)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; root.add(im);
}
