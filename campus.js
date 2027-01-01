// The campus around Block O: site plan, the other fifteen blocks, trees, water, and Block O's own shell.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { leafMat, clump } from './foliage.js';
import { makeAmenities } from './amenities.js';
import { toLocal, FH, BASE, CEIL, floorY } from './plan.js';
import { buildWing, boxG, TOP } from './tower.js';
import { DECKS } from './blocks.js';
import { makeAround } from './around.js';
import { makeGround } from './ground.js';

export const K = .472, site = (px, py) => [(px - 1270) * K, (py - 1284.5) * K];
export const HERO = { M: (770 - 1270) * K, O: 0 }; // blocks with furnished flats, and their centre's x in feet
export const BLOCKS = {
  A: [[[732, 318, 830, 450], [652, 494, 830, 583]], [720, 447, 828, 494]], B: [[[895, 298, 1014, 432], [1057, 281, 1176, 415]], [1014, 285, 1057, 398]],
  C: [[[1238, 262, 1358, 397], [1401, 240, 1522, 375]], [1358, 248, 1401, 362]], D: [[[1590, 203, 1730, 280], [1607, 308, 1734, 395]], [1642, 280, 1720, 308]],
  E: [[[1607, 395, 1734, 481], [1590, 510, 1734, 587]], [1642, 481, 1730, 510]], F: [[[1462, 645, 1612, 727], [1462, 757, 1612, 838], [1642, 647, 1728, 792]], [1470, 727, 1642, 757]],
  G: [[[1251, 633, 1401, 727], [1251, 757, 1401, 838]], [1258, 727, 1392, 757]], H: [[[1040, 633, 1190, 727], [1040, 757, 1190, 851]], [1048, 727, 1182, 757]],
  I: [[[830, 633, 980, 727], [830, 757, 980, 851]], [838, 727, 972, 757]], J: [[[605, 645, 768, 727], [605, 757, 768, 838]], [614, 727, 762, 757]],
  K: [[[522, 898, 675, 1008], [487, 1050, 640, 1160]], [502, 1008, 653, 1050]], L: [[[413, 1220, 507, 1351], [534, 1220, 617, 1351]], [507, 1226, 534, 1290]],
  M: [[[677, 1206, 756, 1351], [784, 1206, 863, 1351]], [756, 1224, 784, 1290]], N: [[[927, 1206, 1006, 1351], [1034, 1206, 1113, 1351]], [1006, 1224, 1034, 1290]],
  O: [[[1176, 1218, 1256, 1351], [1284, 1218, 1364, 1351]], null], P: [[[1214, 898, 1366, 1008], [1228, 1050, 1366, 1160]], [1232, 1008, 1360, 1050]],
};
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function boards() { const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d'); for (let j = 0; j < 8; j++) { g.fillStyle = `hsl(28,40%,${46 + rnd() * 10}%)`; g.fillRect(0, j * 32, n, 31); g.fillStyle = '#55361f'; g.fillRect(0, j * 32 + 30, n, 2); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(60,32,12,.13)'; g.fillRect(rnd() * n, j * 32 + rnd() * 28, 60 + rnd() * 90, 1.2); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function facade() { // recessed glazing with curtains: 2 bays x 4 floors, one bay = 12 ft
  const W = 1024, H = 1024, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), e = b.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H); const pw = W / 8, fh = H / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
    const x = i * pw, y = j * fh, lit = rnd() < .42; const l = g.createLinearGradient(0, y, 0, y + fh); l.addColorStop(0, '#39434a'); l.addColorStop(.3, '#6d7e87'); l.addColorStop(.75, '#a3b4bb'); l.addColorStop(1, '#76868d'); g.fillStyle = l; g.fillRect(x, y, pw, fh);
    g.fillStyle = 'rgba(205,222,230,.2)'; g.beginPath(); g.moveTo(x, y + fh * .8); g.lineTo(x + pw, y + fh * .35); g.lineTo(x + pw, y + fh * .55); g.lineTo(x, y + fh); g.fill();
    if (rnd() < .72) { const w = pw * (.25 + rnd() * .5), q = rnd() < .5 ? x : x + pw - w; for (let k = 0; k < w; k += 7) { g.fillStyle = `rgba(${225 + k % 3 * 8},${220 + k % 2 * 8},208,${.62 + (k % 14 ? .16 : 0)})`; g.fillRect(q + k, y + 22, 6, fh); } }
    g.fillStyle = 'rgba(18,20,22,.55)'; g.fillRect(x, y, pw, 26); g.fillStyle = '#34393c'; g.fillRect(x, y, 5, fh); g.fillRect(x, y + 50, pw, 4);
    if (lit) { const m = e.createLinearGradient(0, y, 0, y + fh); m.addColorStop(0, '#ffdca8'); m.addColorStop(1, '#94632f'); e.fillStyle = m; e.globalAlpha = .4 + rnd() * .6; e.fillRect(x + 5, y + 24, pw - 5, fh - 24); e.globalAlpha = 1; }
  }
  return [a, b].map(c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
}

export function makeCampus(tex) {
  const root = new THREE.Group(), std = (c, r = .85, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
  const solids = []; // what you can stand on or bump into when walking the grounds
  const night = []; // materials whose emissive follows the evening
  const add = (g, m, cast = true, recv = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; root.add(o); return o; };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0);

  // the site drawing is the ground; close to the eye it gives way to grass, brick and paving
  const detail = m => { m.onBeforeCompile = q => { q.vertexShader = 'varying vec3 vW;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); q.fragmentShader = 'varying vec3 vW;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n' + q.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat gr=smoothstep(.02,.12,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));float fd=1.-smoothstep(150.,520.,length(vW-cameraPosition));float nn=ns(vW.xz*1.7)*.5+ns(vW.xz*5.)*.5;diffuseColor.rgb*=mix(1.,.72+nn*.56,fd*(.35+.65*gr));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.9,.8),gr);float nr=1.-smoothstep(45.,170.,length(vW-cameraPosition));if(nr>0.){vec3 o=diffuseColor.rgb;vec2 p=vW.xz;float wob=(nn-.5)*.07,hi=max(max(o.r,o.g),o.b);float ge=1.-smoothstep(.86,.92,max(o.r,o.b)/max(o.g,.001)+wob),be=(1.-smoothstep(.56,.62,o.g/max(o.r,.001)+wob))*(1.-ge),bl=smoothstep(1.15,1.3,o.b/max(o.r,.001));vec2 px=fwidth(p);float aa=max(px.x,px.y);float b1=ns(p*vec2(9.,2.3)),b2=ns(p*vec2(2.1,8.)+7.),b3=ns(p*17.);vec3 gc=mix(vec3(.085,.17,.03),vec3(.29,.42,.1),clamp(ns(p*.35)*.45+(b1*b2*.9+b3*.35)*(1.-smoothstep(.1,.5,aa))+.18*smoothstep(.1,.5,aa),0.,1.));vec2 bp=p/vec2(.75,.375);bp.x+=.5*mod(floor(bp.y),2.);vec2 bi=floor(bp),bf=abs(fract(bp)-.5);float bj=1.-smoothstep(.5-.05-aa*1.5,.5-.02,max(bf.x-.02,bf.y-.0));vec3 bc=mix(vec3(.3,.11,.075),vec3(.5,.22,.15),h2(bi));bc=mix(mix(vec3(.3,.22,.17),bc,bj),vec3(.4,.165,.11),smoothstep(.12,.4,aa));vec2 tp=p/vec2(3.,1.5);tp.x+=.5*mod(floor(tp.y),2.);vec2 tf=abs(fract(tp)-.5);float tj=max(smoothstep(.488-aa*.4,.497,tf.x),smoothstep(.476-aa*.8,.494,tf.y));vec3 tc=mix(vec3(.47,.43,.365),vec3(.6,.56,.49),h2(floor(tp)))*(.9+.2*ns(p*6.));tc=mix(tc,tc*.55,tj*(1.-smoothstep(.15,.6,aa)));tc=mix(tc,o,bl);diffuseColor.rgb=mix(o,mix(mix(tc,bc,be),gc,ge),nr);}'); }; return m; };
  // ground
  const [gx0, gz0] = site(0, 0), [gx1, gz1] = site(1893, 1631);
  const gp = new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0); gp.rotateX(-Math.PI / 2); const gm = add(gp, detail(new THREE.MeshStandardMaterial({ map: tex.site, roughness: .95 })), false); gm.position.set((gx0 + gx1) / 2, 0, (gz0 + gz1) / 2);
  root.add(makeAround(tex, detail, night)); // the real surroundings, joined to the edge of the drawing

  // towers: every wing is built from its own bays and deck spans (blocks.js)
  const [fa, fe] = facade(), fm = new THREE.MeshStandardMaterial({ map: fa, emissiveMap: fe, emissive: 0xffffff, emissiveIntensity: 0, roughness: .3, metalness: .1 }); night.push([fm, 1.1]);
  const mW = std(0xf1efeb, .8), mT = std(0xa39383, .92), mD = std(0x3d4042, .6), mG = new THREE.MeshStandardMaterial({ color: 0xcfe6e8, roughness: .05, metalness: .1, transparent: true, opacity: .34, depthWrite: false }), mWood = std(0x8b6444, .7), mPl = new THREE.MeshStandardMaterial({ map: boards(), roughness: .75 });
  const TM = { white: mW, taupe: mT, dark: mD, metal: mD, pane: fm, wood: mWood, plank: mPl, glassrail: mG, leafy: leafMat().clone(), linen: std(0xf2ede2, .95) }; TM.leafy.onBeforeCompile = leafMat().onBeforeCompile; TM.leafy.color.set(0x86ad58);
  const strip = g => { g = g.index ? g.toNonIndexed() : g; return g; }, group = lists => { const G = new THREE.Group(); for (const k in lists) { const m = new THREE.Mesh(mergeGeometries(lists[k].map(strip)), TM[k]); m.castShadow = k !== 'glassrail'; m.receiveShadow = true; G.add(m); } return G; };
  const wings = b => { // [x0, z0, x1, z1] of each wing, out to the deck edge
    if (!HERO[b]) return BLOCKS[b][0].map(q => [...site(q[0], q[1]), ...site(q[2], q[3])]);
    const o = HERO[b], d = DECKS[b] ? DECKS[b][0][1] : 0, [a, t] = toLocal(1, 380, 286), [c, e] = toLocal(1, 1023, 1345); return [[a + o, t - d, c + o, e], [-c + o, t - d, -a + o, e]]; };
  const lifts = (b, y, emit) => { // passage, stairs and two lifts shared by the two flats of a hero block
    const J = (k, x0, y0, x1, y1, h0, h1) => { const [p, q] = toLocal(1, x0, y0), [r, u] = toLocal(1, x1, y1); emit(k, boxG(p + HERO[b], y + h0, q, r + HERO[b], y + h1, u)); };
    J('white', 1023, 588, 1245, 868, -1.06, -.2); J('taupe', 1023, 858, 1245, 868, 0, FH); J('taupe', 1023, 742, 1245, 752, 7.4, FH - 1); J('taupe', 1128, 742, 1140, 868, 0, FH - 1); J('metal', 1048, 748, 1128, 750, 0, 7.4); J('metal', 1140, 748, 1220, 750, 0, 7.4);
    J('white', 1023, 320, 1245, 436, FH / 2 - .6, FH / 2); for (let i = 0; i < 9; i++) { const g = 588 - i * 17; J('white', 1023, g - 17, 1132, g, i * FH / 18, (i + 1) * FH / 18); J('white', 1136, g - 17, 1245, g, FH - (i + 1.6) * FH / 18, FH - (i + .6) * FH / 18); } J('taupe', 1023, 318, 1245, 322, FH / 2, FH / 2 + 3.4);
  };
  const rng = b => { let q = b.charCodeAt(0) * 131 + 7; for (let i = 0; i < 3; i++) q = q * 16807 % 2147483647; return () => (q = q * 16807 % 2147483647) / 2147483647; };
  const build = (b, per) => { const F = Array.from({ length: 14 }, () => [{}, {}]), rn = rng(b), put = (f, m, g, t) => (F[f][t ? 1 : 0][m] ||= []).push(g); wings(b).forEach((q, i) => buildWing(b, i, q, put, per, rn)); if (HERO[b] !== undefined) for (let f = 1; f <= 12; f++) lifts(b, floorY(f), (k, g) => put(per ? f : 0, k, g)); return F; };
  const mergeAll = F => { const o = {}; for (const f of F) for (const t of f) for (const k in t) (o[k] ||= []).push(...t[k]); return o; };
  const paneBox = ([x0, z0, x1, z1]) => { const g = boxG(x0, BASE, z0, x1, TOP, z1), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) / 24, (p.getY(i) - BASE) / (4 * FH)); return g; };
  const rest = {}, whole = {}, floorsOf = {};
  for (const b in BLOCKS) {
    const all = mergeAll(build(b, false)); (all.dark ||= []); (all.taupe ||= []);
    for (const [x0, z0, x1, z1] of wings(b)) { { const g = boxG(x0 + 12, 0, z0 + 12, x1 - 12, BASE - 1, z1 - 12), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) / 24, p.getY(i) / (BASE - 1) / 4); (all.pane ||= []).push(g); solids.push([x0 + 12, z0 + 12, x1 - 12, z1 - 12, 0, 12, 'wall']); } for (const fx of [.02, .5, .94]) for (const fz of [.12, .5, .9]) { const px = x0 + (x1 - x0) * fx, pz = z0 + (z1 - z0) * fz; all.taupe.push(boxG(px, 0, pz, px + 1.6, BASE - 1, pz + 4)); solids.push([px, pz, px + 1.6, pz + 4, 0, 12, 'wall']); } }
    if (HERO[b] !== undefined) { const [c0, d0] = toLocal(1, 1023, 700), [c1, d1] = toLocal(1, 1245, 868); all.taupe.push(boxG(c0 + HERO[b], TOP, d0, c1 + HERO[b], TOP + 13, d1)); whole[b] = group(all); root.add(whole[b]); }
    else {
      const core = BLOCKS[b][1]; if (core) { const [x0, z0] = site(core[0], core[1]), [x1, z1] = site(core[2], core[3]), wide = x1 - x0 > z1 - z0, e = 6; solids.push(wide ? [x0 + e, z0 - 1, x1 - e, z1 + 1, 0, 12, 'wall'] : [x0 - 1, z0 + e, x1 + 1, z1 - e, 0, 12, 'wall']); all.white.push(wide ? boxG(x0 + e, 0, z0 - 1, x1 - e, TOP + 3, z1 + 1) : boxG(x0 - 1, 0, z0 + e, x1 + 1, TOP + 3, z1 - e)); const mz = wide ? (z0 + z1) / 2 : (z0 + z1) / 2, hw = Math.max(4.2, (z1 - z0) * .32); for (const q of [-1, 1]) { const a = mz + q * hw; all.pane.push(paneBox(wide ? [x0 + e - .2, a - 1.7, x1 - e + .2, a + 1.7] : [(x0 + x1) / 2 + q * Math.max(4.6, (x1 - x0) * .32) - 1.7, z0 + e - .2, (x0 + x1) / 2 + q * Math.max(4.6, (x1 - x0) * .32) + 1.7, z1 - e + .2])); } for (let f = 1; f <= 12; f++) all.white.push(wide ? boxG(x0 + e - .5, floorY(f) - 1.1, z0, x1 - e + .5, floorY(f) + .3, z1) : boxG(x0, floorY(f) - 1.1, z0 + e - .5, x1, floorY(f) + .3, z1 - e + .5)); for (let f = 1; f <= 12; f++) for (let q = 0; q < 5; q++) { const y = floorY(f) + 3.6 + q * .7; all.metal.push(wide ? boxG(x0 + e - .15, y, (z0 + z1) / 2 - 3, x1 - e + .15, y + .36, (z0 + z1) / 2 + 3) : boxG((x0 + x1) / 2 - 3, y, z0 + e - .15, (x0 + x1) / 2 + 3, y + .36, z1 - e + .15)); } }
      for (const k in all) (rest[k] ||= []).push(...all[k]);
    }
  }
  root.add(group(rest));
  // show(b, shell, trim): split hero block b into floors; without b every tower is shown whole
  const show = (b, shell, trim) => {
    for (const k in whole) whole[k].visible = k !== b; for (const k in floorsOf) floorsOf[k].forEach(g => { g[0].visible = g[1].visible = false; }); if (!b) return;
    if (!floorsOf[b]) floorsOf[b] = build(b, true).map(([p, q]) => { const g = [group(p), group(q)]; root.add(...g); return g; });
    floorsOf[b].forEach((g, f) => { if (!f) return; const top = f === 13; g[0].visible = top ? trim(12) : shell(f); g[1].visible = top ? trim(12) : trim(f); });
  };
  const deckMeshes = (b, f) => floorsOf[b] ? floorsOf[b][f][1].children : [];

  makeAmenities(root, site, { std, night, solids, detail, mats: { white: mW, taupe: mT, dark: mD } });
  // sculpture in the water garden
  { const [x, z] = site(1477, 506), l = []; for (let i = 0; i < 5; i++) { const g = new THREE.TorusGeometry(2.4 - i * .25, .7, 8, 20, 4.2); g.rotateY(i * 1.1); g.translate(x, 4 + i * 2, z); l.push(g); } add(mergeGeometries(l), std(0xb0803a, .35, { metalness: .8 })); }
  // trees
  const pts = [], line = (x0, y0, x1, y1, gap, s = 1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / gap); for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, s]); };
  for (const p of [[553, 690], [535, 742], [518, 793], [495, 865], [483, 915], [463, 958], [452, 1000], [447, 1080], [402, 1140], [385, 1192], [368, 1250], [365, 1352], [606, 520], [600, 556], [612, 480], [665, 358], [655, 395]]) pts.push([...p, 1.1]);
  line(425, 1384, 1050, 1384, 47); line(1228, 1384, 1345, 1384, 50); line(1447, 1388, 1715, 1388, 42); line(1399, 875, 1399, 1384, 48); line(1772, 880, 1772, 1305, 47); line(1769, 195, 1769, 820, 60); line(965, 250, 1415, 192, 48);
  line(535, 380, 290, 1120, 56); line(515, 1478, 1640, 1478, 56); line(789, 655, 789, 830, 33, .75); line(821, 700, 821, 830, 33, .7); line(1200, 660, 1200, 830, 34, .75); line(1412, 660, 1412, 830, 34, .75); line(1452, 660, 1452, 740, 34, .75); line(1030, 690, 1030, 830, 34, .7);
  line(1085, 460, 1262, 460, 26, .75); line(1000, 566, 1185, 566, 28, .8); line(712, 880, 712, 950, 30, .9); line(700, 1010, 700, 1170, 34, .75); line(940, 1045, 1000, 1045, 28, .8); line(935, 1075, 935, 1165, 30, .8); line(1040, 1062, 1140, 1062, 25, .55); line(1192, 1070, 1192, 1160, 32, .7);
  line(700, 1216, 860, 1216, 32, .6); line(900, 1216, 1110, 1216, 32, .6); line(1040, 850, 1040, 1000, 32, .7); line(1128, 850, 1128, 1000, 32, .6); line(1420, 430, 1540, 430, 40, .8); line(1420, 572, 1540, 572, 40, .8); line(1566, 420, 1566, 600, 38, .8); line(860, 430, 860, 590, 34, .7); line(950, 430, 950, 590, 34, .7);
  for (let i = 0; i < 26; i++) pts.push([1430 + rnd() * 310, 900 + rnd() * 450, 1 + rnd() * .5]);
  const blob = (r, y, d) => { const g = mergeVertices(new THREE.IcosahedronGeometry(r, 3).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), n = 1 + .16 * Math.sin(v.x * 1.9 + d) * Math.cos(v.z * 2.3 + d) + .09 * Math.sin(v.y * 4 + v.x * 3); p.setXYZ(i, v.x * n + Math.sin(d) * 2.2, v.y * n * .82 + y, v.z * n + Math.cos(d) * 2.2); } g.computeVertexNormals(); return g; };
  const crown = clump(46, 5.6, 4.6, 14, 4.8, [[0, 0, 0, 1], [1.8, 2.4, .8, .8], [-1.6, -.6, 1.6, .85]]), heart = mergeGeometries([blob(2.8, 13.5, 0)]), trunk = new THREE.CylinderGeometry(.35, .6, 11, 6); trunk.translate(0, 5.5, 0);
  const cm = new THREE.InstancedMesh(crown, leafMat(), pts.length), hm = new THREE.InstancedMesh(heart, std(0x4b6a31, 1), pts.length), tm = new THREE.InstancedMesh(trunk, std(0x6d5540, .95), pts.length), C = new THREE.Color();
  pts.forEach(([x, y, s], i) => { const [a, b] = site(x, y), k = s * (.85 + rnd() * .3); M.compose(V(a, 0, b), Q.setFromAxisAngle(up, rnd() * 6.3), V(k, k * (.9 + rnd() * .3), k)); cm.setMatrixAt(i, M); tm.setMatrixAt(i, M); hm.setMatrixAt(i, M); cm.setColorAt(i, C.setHSL(.215 + rnd() * .06, .48 + rnd() * .14, .27 + rnd() * .12)); });
  pts.forEach(([x, y]) => { const [a, b] = site(x, y); solids.push([a - .5, b - .5, a + .5, b + .5, 0, 9, 'trunk']); });
  for (const m of [cm, tm, hm]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); }
  // palms on the pool deck
  const pp = []; for (let i = 0; i < 6; i++) pp.push([866 + i * 25, 913]); for (const p of [[1000, 850], [1000, 880], [920, 868], [955, 868], [830, 1002], [900, 1004], [960, 1004]]) pp.push(p);
  const fr = []; for (let i = 0; i < 13; i++) { const g = new THREE.PlaneGeometry(1.7, 10, 1, 7), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const t = (p.getY(j) + 5) / 10; p.setXYZ(j, p.getX(j) * (1.1 - t * .9), 2.6 * t - 6 * t * t, t * 8.6); } g.rotateY(i * 2.4 + .3); g.translate(0, 22 + (i % 3) * .5, 0); g.computeVertexNormals(); fr.push(g); }
  const pt = new THREE.CylinderGeometry(.5, .8, 22, 8); pt.translate(0, 11, 0); const pc = new THREE.InstancedMesh(mergeGeometries(fr), std(0x5d8040, .8, { side: THREE.DoubleSide }), pp.length), pk = new THREE.InstancedMesh(pt, std(0x927a5e, .95), pp.length);
  pp.forEach(([x, y], i) => { const [a, b] = site(x, y), k = .85 + rnd() * .3; M.compose(V(a, 0, b), Q.setFromAxisAngle(up, rnd() * 6), V(k, k, k)); pc.setMatrixAt(i, M); pk.setMatrixAt(i, M); }); for (const m of [pc, pk]) { m.castShadow = true; m.frustumCulled = false; root.add(m); }

  pp.forEach(([x, y]) => { const [a, b] = site(x, y); solids.push([a - .7, b - .7, a + .7, b + .7, 0, 20, 'trunk']); });
  let gnd; const ground = () => { if (!gnd) { gnd = makeGround(solids, site); gnd.keep(...site(1206, 1100)); } return gnd; };
  return { root, night, show, deckMeshes, ground };
}
