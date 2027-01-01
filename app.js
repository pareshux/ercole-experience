import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildFlat, MATS, roomsOf, rectsOf, deckSpan, otherSpaces, toLocal, floorY, FH, BASE, CEIL } from './plan.js';
import { vastuOf } from './vastu.js';
import { makeCampus, BLOCKS, HERO, site } from './campus.js';
import { SPOTS } from './amenities.js';
import { MARKS } from './around.js';
import { makeArrival } from './arrive.js';
import { floorInfo, typesOf, penthouse } from './blocks.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sstep = THREE.MathUtils.smoothstep;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SAMPLE = new URLSearchParams(location.search).has('sample'), NAME = SAMPLE ? 'Your Project' : 'Avadh Ercole', NICK = SAMPLE ? 'Your project' : 'Ercole'; // ?sample hides the project's name and brochure pictures
if (SAMPLE) { document.title = 'Your project, before it is built'; document.querySelector('#load h1').textContent = NAME; }
const no = (f, v) => f * 100 + v, booked = (f, v) => (f * 7 + v * 3 + S.blk.charCodeAt(0)) % 5 < 2; // sample availability
const bar = p => { $('#bar').style.width = p + '%'; };
const fail = t => { $('#load').hidden = false; $('#load').style.opacity = 1; $('#loadP').textContent = t; };

let R;
try { R = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail('This browser could not start 3D graphics. Try Chrome or Safari on another device.'); throw e; }
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 1, 60000), orb = new OrbitControls(cam, R.domElement);
orb.enableDamping = true; orb.dampingFactor = .08; orb.maxPolarAngle = 1.5; orb.enablePan = false; scene.fog = new THREE.Fog(0xffffff, 3500, 26000);
let dirty = 3; const poke = (n = 2) => { dirty = Math.max(dirty, n); }; orb.addEventListener('change', () => poke());

// ---------- light and sky
const sun = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x8c8a72, 1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; scene.add(sun, sun.target, hemi);
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: V(0, 1, 0) }, sc: { value: new THREE.Color() } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d;uniform vec3 top,hor,sd,sc;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,h),.62));float s=max(dot(n,sd),0.);c+=sc*(pow(s,900.)*4.+pow(s,24.)*.28+pow(s,5.)*.1);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
{ // reflections: a plain bright sky over warm ground
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(R); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=n.y>0.?mix(vec3(1.05,1.05,1.02),vec3(.35,.55,.9),pow(n.y,.6)):mix(vec3(.6,.58,.5),vec3(.3,.29,.25),-n.y);gl_FragColor=vec4(c,1.);}' })));
  scene.environment = pm.fromScene(s, .02).texture;
}
const bakeU = { uSky: { value: new THREE.Color() }, uLamp: { value: 1 } }, L = { min: 770, summer: false, dir: V(0, 1, 0), day: 1 };
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
function haze() { // fog is mixed in after tone mapping, so give it the colour the sky ends up with
  const c = skyU.hor.value, k = R.toneMappingExposure / .6, m = (a, v) => a.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
  let v = m([[.59719, .35458, .04823], [.076, .90834, .01566], [.0284, .13383, .83777]], [c.r * k, c.g * k, c.b * k]); v = v.map(x => (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081));
  v = m([[1.60475, -.53108, -.07367], [-.10208, 1.10813, -.00605], [-.00327, -.07276, 1.07602]], v).map(x => clamp(x, 0, 1)); scene.fog.color.r = v[0]; scene.fog.color.g = v[1]; scene.fog.color.b = v[2];
  const w = S.view === 'around' && !MARKS[S.mark]; const q = w ? fit(1) : 1; scene.fog.near = (w ? 9000 : 3500) * q; scene.fog.far = (w ? 34000 : 26000) * q;
}
function light() {
  const h = (L.min - 39) / 60, H = (h - 12) * 15 * Math.PI / 180, la = 21.15 * Math.PI / 180, de = (L.summer ? 23.4 : -23.4) * Math.PI / 180; // solar time in Surat runs 39 min behind IST
  const y = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), e = -Math.cos(de) * Math.sin(H), n = Math.cos(la) * Math.sin(de) - Math.sin(la) * Math.cos(de) * Math.cos(H);
  const alt = Math.asin(y) * 180 / Math.PI, day = sstep(alt, -7, 9), low = 1 - sstep(alt, 3, 30); L.day = day; L.alt = alt; L.dir.set(e, Math.max(y, .03), -n).normalize();
  sun.color.copy(mix(0xfff3e0, 0xff9a4d, low)); sun.intensity = 3.3 * sstep(alt, -.5, 14); if (alt < -.5) { sun.intensity = .5; sun.color.set(0x9db8ff); L.dir.set(-.45, .75, .4).normalize(); }
  hemi.color.copy(mix(0x31425f, mix(0xcfe0f5, 0xe8c8b4, low * .7), day)); hemi.groundColor.copy(mix(0x15161a, 0x9b9880, day)); hemi.intensity = lerp(1.5, 1.25, day); scene.environmentIntensity = lerp(.06, .5, day);
  skyU.top.value.copy(mix(0x040a1c, mix(0x4f8fd0, 0x4a6ea6, low), day)); skyU.hor.value.copy(mix(0x18243c, mix(0xdfeaf0, 0xf4c69a, low), day)); if (alt > -7 && alt < 2) skyU.hor.value.lerp(new THREE.Color(0xe88a58), .45);
  skyU.sd.value.copy(L.dir); skyU.sc.value.copy(sun.color).multiplyScalar(alt > -.5 ? .9 : .05); haze();
  bakeU.uSky.value.copy(mix(0x24314d, mix(0xffffff, 0xffd9b8, low), day)).multiplyScalar(lerp(.5, 3.6, day)); bakeU.uLamp.value = lerp(3.5, 2.1, day); R.toneMappingExposure = lerp(1.05, .92, day);
  camp?.night.forEach(([m, k]) => { m.emissiveIntensity = k * (1 - sstep(alt, -3, 6)); }); for (const k in IM) if (k === 'lamp') IM[k].color.setScalar(lerp(2.4, 1.5, day));
  const hh = Math.floor(L.min / 60), mm = String(L.min % 60).padStart(2, '0'); $('#tLab').textContent = `${(hh + 11) % 12 + 1}:${mm} ${hh < 12 ? 'am' : 'pm'}`;
  const az = (Math.atan2(e, n) * 180 / Math.PI + 360) % 360, dn = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(az / 45) % 8]; $('#tSun').textContent = alt > 0 ? `Sun in the ${dn}` : 'After dark';
  document.querySelectorAll('.when button').forEach(b => { b.className = +b.dataset.m === L.min ? 'on' : ''; }); haze(); aimSun();
}
function aimSun() {
  if (L.alt !== undefined) haze();
  const [bx, bz] = centre(S.blk), w = S.view === 'around' ? 'site' : ground() ? 'spot' : S.view === 'amen' ? (S.spot ? 'spot' : 'site') : S.view === 'plan' ? 'block' : S.view, r = w === 'spot' ? 170 : w === 'site' ? 470 : w === 'block' ? 150 : inside() ? 50 : 125, c = ground() ? cam.position.clone().setY(0) : w === 'spot' ? V(site(...spot()[3])[0], 0, site(...spot()[3])[1]) : w === 'site' ? V(-60, 0, -190) : w === 'block' ? V(bx, 60, bz) : V(bx, floorY(S.floor) + 4, bz), s = sun.shadow.camera;
  sun.target.position.copy(c); sun.position.copy(c).addScaledVector(L.dir, 1100); s.left = s.bottom = -r; s.right = s.top = r; s.near = 100; s.far = 1900; s.updateProjectionMatrix(); sun.shadow.normalBias = w === 'site' ? 1 : w === 'block' || w === 'spot' ? .3 : inside() ? .06 : .12; sun.shadow.radius = w === 'site' ? 1.5 : 2.5; R.shadowMap.needsUpdate = true; poke(3);
}

// ---------- interior materials
function canvasTex(kind) {
  const c = document.createElement('canvas'), n = c.width = c.height = 512, g = c.getContext('2d'); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
  const grain = (x, y, w, h, k) => { for (let i = 0; i < k; i++) { g.strokeStyle = `rgba(70,40,15,${.03 + r() * .08})`; g.lineWidth = .5 + r() * 1.4; const q = y + r() * h; g.beginPath(); g.moveTo(x, q); g.bezierCurveTo(x + w * .3, q + r() * 6 - 3, x + w * .7, q + r() * 6 - 3, x + w, q); g.stroke(); } };
  if (kind === 'plank') for (let j = 0; j < 8; j++) { const o = r() * n; for (let i = -1; i < 2; i++) { const x = o + i * n * .72 - n * .3, l = 205 + r() * 50; g.save(); g.beginPath(); g.rect(x, j * 64, n * .72, 64); g.clip(); g.fillStyle = `rgb(${l},${l - 7},${l - 16})`; g.fillRect(x, j * 64, n * .72, 64); grain(x, j * 64, n * .72, 64, 26); g.restore(); g.fillStyle = 'rgba(40,25,10,.45)'; g.fillRect(x, j * 64, 1.5, 64); } g.fillStyle = 'rgba(40,25,10,.4)'; g.fillRect(0, j * 64, n, 1.5); }
  if (kind === 'grain') { g.fillStyle = '#eee4d8'; g.fillRect(0, 0, n, n); g.save(); g.translate(n, 0); g.rotate(Math.PI / 2); grain(0, 0, n, n, 170); g.restore(); }
  if (kind === 'tile' || kind === 'marble') { for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(120,108,95,${.03 + r() * .1})`; g.lineWidth = 1 + r() * 7; g.beginPath(); let x = r() * n, y = r() * n; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.quadraticCurveTo(x + r() * 70, y + r() * 70 - 20, x += 50 + r() * 60, y += r() * 90 - 25); g.stroke(); } if (kind === 'tile') { g.fillStyle = 'rgba(110,98,84,.5)'; g.fillRect(0, 0, n, 2); g.fillRect(0, 0, 2, n); } }
  if (kind === 'small') for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const l = 226 + r() * 24; g.fillStyle = `rgb(${l},${l},${l})`; g.fillRect(i * 256 + 2, j * 256 + 2, 252, 252); }
  if (kind === 'cloth') for (let i = 0; i < 128; i++) { g.fillStyle = `rgba(60,50,40,${r() * .09})`; g.fillRect(0, i * 4, n, 2); g.fillStyle = `rgba(60,50,40,${r() * .09})`; g.fillRect(i * 4, 0, 2, n); }
  if (kind === 'art0') { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, n, n); for (const [q, x, y, w] of [['#c98f3c', 170, 220, 120], ['#7a1f22', 330, 300, 90], ['#3f5d5a', 250, 400, 140], ['#2d2a28', 390, 150, 46]]) { g.fillStyle = q; g.globalAlpha = .9; g.beginPath(); g.ellipse(x, y, w, w * .8, .5, 0, 7); g.fill(); } }
  if (kind === 'art1') { g.fillStyle = '#e6ddcb'; g.fillRect(0, 0, n, n);['#b7c0b0', '#8ea08b', '#5f7a68', '#3c574c'].forEach((q, i) => { g.fillStyle = q; g.beginPath(); g.moveTo(0, n); for (let x = 0; x <= n; x += 16) g.lineTo(x, 190 + i * 75 + Math.sin(x / 70 + i * 2) * 36); g.lineTo(n, n); g.fill(); }); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const TX = {}, IM = {};
function imat(k) {
  if (IM[k]) return IM[k]; const d = MATS[k];
  if (k === 'lamp') return IM[k] = new THREE.MeshBasicMaterial({ color: 0xffffff }); if (k === 'cap') return IM[k] = new THREE.MeshBasicMaterial({ color: d.c });
  const m = new THREE.MeshStandardMaterial({ color: d.c, roughness: d.r, metalness: d.m || 0, map: d.tex ? (TX[d.tex] ||= canvasTex(d.tex)) : null, side: ['leaf', 'curtain', 'linen'].includes(k) ? THREE.DoubleSide : THREE.FrontSide });
  if (k === 'glass') { m.transparent = true; m.opacity = .1; m.depthWrite = false; }
  if (d.bake === 0) return IM[k] = m;
  m.onBeforeCompile = s => { // baked sky and lamp light replaces the ambient term; the sun stays live
    Object.assign(s.uniforms, bakeU); s.vertexShader = 'attribute vec3 bs,bl;varying vec3 vS,vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=bs*bs*2.;vP=bl*bl*2.;');
    s.fragmentShader = 'uniform vec3 uSky;uniform float uLamp;varying vec3 vS,vP;\n' + s.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nvec3 bk=vS*uSky+vP*uLamp;irradiance=bk*PI;iblIrradiance=vec3(0.);radiance*=clamp(dot(bk,vec3(.4))*1.6,0.,1.);');
  };
  return IM[k] = m;
}
const flats = {}; const OX = () => HERO[S.blk] || 0, F = v => flats[S.blk + v], at = (v, x, y) => { const p = toLocal(v, x, y); return [p[0] + OX(), p[1]]; };
async function getFlat(b, v) {
  if (flats[b + v]) return flats[b + v]; const lightData = await (b === 'M' ? import('./light-M.js') : import('./light-O.js'));
  const f = buildFlat(v, b), g = new THREE.Group(), raw = Uint8Array.from(atob(lightData['flat' + v]), c => c.charCodeAt(0)); let o = 0; f.lids = [];
  for (const k in f.parts) {
    const p = f.parts[k], n = p.id.length, b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(p.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(p.u, 2)); b.setIndex(p.i);
    if (MATS[k].bake !== 0) { const s = new Uint8Array(n * 3), l = new Uint8Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { s[i * 3 + c] = raw[o + i * 6 + c]; l[i * 3 + c] = raw[o + i * 6 + 3 + c]; } o += n * 6; b.setAttribute('bs', new THREE.BufferAttribute(s, 3, true)); b.setAttribute('bl', new THREE.BufferAttribute(l, 3, true)); }
    const m = new THREE.Mesh(b, imat(k)); m.castShadow = !['glass', 'lamp', 'cap', 'mirror'].includes(k); m.receiveShadow = !['lamp', 'cap', 'glass'].includes(k); if (k === 'glass') m.renderOrder = 2; if (['ceil', 'soffit', 'lamp'].includes(k)) f.lids.push(m); g.add(m);
  }
  { // solid lid that only casts shadow
    const [x0, z0, x1, z1] = f.bounds, m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, .8, z1 - z0), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.position.set((x0 + x1) / 2, CEIL + .5, (z0 + z1) / 2); m.castShadow = true; g.add(m); f.lid = m;
  }
  f.group = g; g.position.x = HERO[b]; f.nav = {}; f.setFloor = n => { f.rooms = roomsOf(v, b, n); const k = b === 'M' ? (n % 2 ? n : 2) : 0; Object.assign(f, f.nav[k] ||= navGrid(f, v, b, n)); }; f.setFloor(2); scene.add(g); g.visible = false; return flats[b + v] = f;
}

// ---------- walking: a small grid of free floor, and A* over it
function navGrid(f, v, b, floor) {
  const R4 = (p, q, r, s) => { const [a, c] = toLocal(v, p, q), [d, e] = toLocal(v, r, s); return [Math.min(a, d) + HERO[b], c, Math.max(a, d) + HERO[b], e]; }, block = f.blockers.map(q => [q[0] + HERO[b], q[1], q[2] + HERO[b], q[3]]);
  if (b === 'M') { const s = deckSpan(v, floor); if (s) block.push(R4(370, 170, s[0] + 7, 316), R4(s[1] - 7, 170, 1030, 316), R4(370, 170, 1030, 192)); else block.push(R4(370, 170, 1030, 304)); }
  const C = .4, [x0, z0, x1, z1] = b === 'M' ? R4(380, 180, 1023, 1318) : R4(380, 316, 1023, 1318), W = Math.ceil((x1 - x0) / C), H = Math.ceil((z1 - z0) / C), a = new Uint8Array(W * H), pad = .62;
  for (const [p, q, r, s] of block) for (let j = Math.max(0, Math.floor((q - pad - z0) / C)); j <= Math.min(H - 1, (s + pad - z0) / C); j++) for (let i = Math.max(0, Math.floor((p - pad - x0) / C)); i <= Math.min(W - 1, (r + pad - x0) / C); i++) a[j * W + i] = 1;
  const cell = (x, z) => { let bi = -1, bd = 1e9; const ci = (x - x0) / C, cj = (z - z0) / C; for (let j = Math.max(0, cj - 12 | 0); j < Math.min(H, cj + 12); j++) for (let i = Math.max(0, ci - 12 | 0); i < Math.min(W, ci + 12); i++) if (!a[j * W + i]) { const d = (i + .5 - ci) ** 2 + (j + .5 - cj) ** 2; if (d < bd) { bd = d; bi = j * W + i; } } return bi; };
  const pos = k => [x0 + (k % W + .5) * C, z0 + ((k / W | 0) + .5) * C];
  const clear = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .2); for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (a[((z - z0) / C | 0) * W + ((x - x0) / C | 0)]) return false; } return true; };
  const o = {}; o.free = (x, z) => { const i = (x - x0) / C | 0, j = (z - z0) / C | 0; return i >= 0 && j >= 0 && i < W && j < H && !a[j * W + i]; }; o.snap = (x, z) => { const k = cell(x, z); return k < 0 ? null : pos(k); };
  o.path = (A, B) => {
    const s = cell(...A), e = cell(...B); if (s < 0 || e < 0) return null; const G = new Float32Array(W * H).fill(1e9), F = new Int32Array(W * H).fill(-1), open = [[0, s]], h = k => Math.hypot(k % W - e % W, (k / W | 0) - (e / W | 0)); G[s] = 0;
    while (open.length) { let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i; const k = open.splice(b, 1)[0][1]; if (k === e) break; const i = k % W, j = k / W | 0; for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { const x = i + di, y = j + dj, q = y * W + x; if ((!di && !dj) || x < 0 || y < 0 || x >= W || y >= H || a[q] || (di && dj && (a[j * W + x] || a[y * W + i]))) continue; const c = G[k] + Math.hypot(di, dj); if (c < G[q] - 1e-4) { G[q] = c; F[q] = k; open.push([c + h(q), q]); } } }
    if (e !== s && F[e] < 0) return null; const P = []; for (let k = e; k >= 0; k = F[k]) P.unshift(pos(k)); const out = [P[0]]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !clear(P[i], P[j])) j--; out.push(P[j]); i = j; } return out;
  };
  return o;
}

// ---------- state
const S = { view: 'site', blk: 'M', metric: false, top: false, floor: 7, flat: 1, room: null, spot: null }; let camp = null, seen = new Set(), token = 0;
const TOUR = { on: null }, TR = { on: false }, walk = { path: null, yaw: 0, pitch: 0, look: null }, inside = () => S.view === 'walk' || S.view === 'deck', ground = () => S.view === 'ground', eye = () => inside() || ground();
const centre = b => { if (HERO[b] !== undefined) return [HERO[b], 0]; const q = BLOCKS[b][0], x0 = Math.min(...q.map(t => t[0])), y0 = Math.min(...q.map(t => t[1])), x1 = Math.max(...q.map(t => t[2])), y1 = Math.max(...q.map(t => t[3])); return site((x0 + x1) / 2, (y0 + y1) / 2); };
const furnished = (b, f) => b === 'O' || (b === 'M' && f <= 10);
// where to look at each tower from: x, height, z
const FROM = { A: [-250, 95, 60], B: [60, 215, 205], C: [-60, 215, 205], D: [-190, 215, 60], E: [-190, 215, 60], F: [250, 110, 90], G: [-50, 215, -200], H: [40, 215, -200], I: [50, 110, 235], J: [-250, 100, 40], K: [250, 100, 50], L: [-90, 80, 270], M: [84, 26, -176], N: [-70, 40, -180], O: [-175, 62, 262], P: [-220, 120, 40] };
const OUT = v => v === 'site' || v === 'block' || v === 'amen' || v === 'plan' || v === 'around' || v === 'ground', phone = () => innerWidth <= 760;
function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; frame(); if (AR && AR.w !== w) { const [p, q] = poses(); landed(); cam.position.copy(p); orb.target.copy(q); } }
function frame() { // keep the subject clear of the panel
  const w = innerWidth, h = innerHeight; cam.fov = eye() ? (w < h ? 78 : 64) : NEAR() ? (w < h ? 68 : 50) : 38; cam.near = eye() ? .32 : 2;
  if (eye()) cam.clearViewOffset(); else if (phone()) cam.setViewOffset(w, h, 0, h * (S.view === 'flat' && S.vastu ? .235 : .15), w, h); else cam.setViewOffset(w, h, Math.min(180, w * .14), 0, w, h); cam.updateProjectionMatrix(); poke(3);
}
function fly(pos, tgt, ms = 1500) { orb.enabled = false; if (calm) ms = 1; Object.assign(TR, { on: true, t0: performance.now(), ms, p0: cam.position.clone(), q0: orb.target.clone(), p1: pos, q1: tgt }); poke(); }
const fit = d => { const a = innerWidth / innerHeight; return d * (a < 1 ? Math.min(2.1, 1.02 / a) : a < 1.3 ? 1.15 : 1); };
const NEAR = () => S.view === 'block' && 'MN'.includes(S.blk); // the garden side is tight, so stand closer with a wider lens
const spot = () => SPOTS.find(s => s[0] === S.spot);
function poses() {
  const y = floorY(S.floor);
  if (S.view === 'amen') { if (!S.spot) { const t = V(-60, 0, -240); return [t.clone().add(V(-40, 560, 420).multiplyScalar(fit(1.05))), t, 300, 2200]; } const s = spot(), [a, b] = site(...s[3]), [c, d] = site(...s[4]), t = V(a, s[3][2], b), p = V(c, s[4][2], d); return [innerWidth < innerHeight ? t.clone().add(p.clone().sub(t).multiplyScalar(1.12)) : p, t, 25, 260]; }
  if (S.view === 'around') { const c = V(-150, 0, -200), m = MARKS[S.mark]; if (!m) return [V(900, 3000, 4200).multiplyScalar(fit(1)).add(c), c, 500, 15000]; const d = V(m[2] - c.x, 0, m[3] - c.z), l = d.length(); d.normalize(); const t = c.clone().addScaledVector(d, Math.min(700, l * .45)); if (phone() && l > 3000) { t.copy(c).addScaledVector(d, 700).setY(250); return [c.clone().addScaledVector(d, -2000).setY(560), t, 300, 15000]; } return [c.clone().addScaledVector(d, -fit(950)).add(V(0, fit(l < 2000 ? 620 : 520), 0)), t, 300, 15000]; }
  if (S.view === 'site') { const t = V(-150, 0, -170); return [t.clone().add(V(150, 330, 560).multiplyScalar(fit(1.05))), t, 300, 2200]; }
  const [cx, cz] = centre(S.blk);
  if (NEAR()) { const t = V(cx, phone() ? 66 : 74, cz); return [t.clone().add(V(...FROM[S.blk])), t, 90, 205]; }
  if (S.view === 'block') { const t = V(cx, 74, cz); return [t.clone().add(V(...FROM[S.blk]).multiplyScalar(fit(.95))), t, 90, 800]; }
  if (S.view === 'plan') { const t = V(cx, y, cz), d = FROM[S.blk]; return [t.clone().add(V(d[0], d[1] > 200 ? d[1] : Math.max(40, d[1] * .5), d[2]).multiplyScalar(d[1] > 200 ? fit(.78) : phone() ? .9 : fit(.62))), t, 60, 700]; }
  if (S.view === 'floor') { const t = V(cx, y, S.top ? -2 : 0); return [t.clone().add(S.top ? V(0, 138, .4).multiplyScalar(fit(1)) : V(0, 108, 74).multiplyScalar(fit(1))), t, 45, 330]; }
  const x = cx + (S.flat === 1 ? -25 : 25), t = V(x, y, S.top ? -2 : 0); return [t.clone().add(S.top ? V(0, 112, .4).multiplyScalar(phone() ? (S.vastu ? 2.95 : 2.05) : fit(1)) : V(S.flat === 1 ? -18 : 18, 82, 58).multiplyScalar(fit(.9))), t, 28, 260];
}
const blink = async fn => { if (calm) return fn(); $('#fade').style.opacity = 1; await new Promise(r => setTimeout(r, 290)); await fn(); requestAnimationFrame(() => requestAnimationFrame(() => { $('#fade').style.opacity = 0; })); };

async function go(view, o = {}) {
  landed(); unreal();
  const f1 = o.floor ?? S.floor, b1 = o.blk ?? S.blk; if (['floor', 'flat', 'walk', 'deck'].includes(view) && !furnished(b1, f1)) view = 'plan';
  if (!['flat', 'walk', 'deck'].includes(view)) o = { ...o, vastu: false };
  unhint(); const my = ++token, was = S.view, wasIn = eye(); Object.assign(S, o, { view }); if (inside()) seen.add(S.blk + '-' + no(S.floor, S.flat));
  if (!OUT(view) && !(F(1) && F(2))) { toast('Opening the flat'); await new Promise(r => setTimeout(r, 30)); await getFlat(S.blk, 1); await getFlat(S.blk, 2); light(); if (my !== token) return; $('#toast').classList.remove('on'); }
  const nowIn = inside(); if (!OUT(view)) for (const v of [1, 2]) F(v).setFloor(S.floor);
  const set = () => {
    OUT(view) ? camp.show(null) : camp.show(S.blk, f => nowIn ? f !== S.floor : f < S.floor, f => nowIn ? true : f <= S.floor);
    for (const k in flats) { const f = flats[k], v = +k[1]; f.group.visible = k[0] === S.blk && !OUT(view) && (view === 'floor' || v === S.flat || nowIn); f.group.position.y = floorY(S.floor); f.lids.forEach(m => { m.visible = nowIn; }); }
    core.visible = !OUT(view); core.position.set(OX(), floorY(S.floor), 0); mark.visible = false; hover.visible = view === 'plan'; if (view === 'plan') sizeHover(S.floor); ui(); pins(); dims(); aimSun(); hash();
  };
  if (nowIn) {
    const f = F(S.flat), id = view === 'deck' ? 'deck' : (o.room || S.room || 'living'), rm = f.rooms.find(r => r[0] === id) || f.rooms[0]; S.room = rm[0]; const st = at(S.flat, ...rm[4]), lk = at(S.flat, ...rm[5]), P = f.snap(...st);
    if (wasIn && was && o.keep) { const p = f.path([cam.position.x, cam.position.z], P); if (p && !calm) { set(); walk.path = p; walk.i = 1; walk.look = lk; walk.end = view; $('#pins').classList.add('mv'); frame(); return; } }
    walk.path = null; const put = () => { set(); orb.enabled = false; TR.on = false; frame(); cam.position.set(P[0], floorY(S.floor) + 5.2, P[1]); aim(lk[0] - P[0], lk[1] - P[1], view === 'deck' ? -.3 : -.12); pins(); poke(3); };
    if (o.lift) return put(); await blink(put); setTimeout(hints, 500); return;
  }
  if (view === 'ground') {
    if (!S.spot) S.spot = 'pool'; const N = camp.ground(), s = spot(), P = N.snap(...site(...s[6])), lk = site(s[3][0], s[3][1]);
    if (was === 'ground' && o.keep && !calm) { const p = N.path([cam.position.x, cam.position.z], P); let l = 0; for (let i = 1; p && i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (p && l < 330) { walk.free = false; set(); walk.path = p; walk.i = 1; walk.look = lk; $('#pins').classList.add('mv'); frame(); return; } } // too far on foot: step across
    await blink(() => { walk.path = null; orb.enabled = false; TR.on = false; cam.position.set(P[0], N.height(...P) + 5.4, P[1]); set(); frame(); aim(lk[0] - P[0], lk[1] - P[1], -.05); pins(); poke(3); }); setTimeout(hints, 500); return;
  }
  walk.path = null; const [p, t, mn, mx] = poses(), move = () => { set(); frame(); orb.minDistance = mn; orb.maxDistance = mx; orb.maxPolarAngle = view === 'floor' || view === 'flat' ? 1.15 : 1.5; orb.minAzimuthAngle = S.top && !OUT(view) ? 0 : -Infinity; orb.maxAzimuthAngle = S.top && !OUT(view) ? 0 : Infinity; };
  if (wasIn) await blink(() => { move(); cam.up.set(0, 1, 0); cam.position.copy(p); orb.target.copy(t); orb.enabled = true; TR.on = false; orb.update(); });
  else { move(); fly(p, t, o.fast ? 700 : 1500); }
}
function aim(dx, dz, pitch) { walk.yaw = Math.atan2(-dx, -dz); walk.pitch = pitch; }
const k2 = h => (h || '').match(/^#[a-p]-\d{3,4}-/)?.[0]; // moving between rooms of one flat is not a new step back
function hash() { const n = no(S.floor, S.flat), k = '#' + S.blk.toLowerCase(), h = { site: '', amen: S.spot ? '#amenity-' + S.spot : '#amenities', ground: '#walk-' + S.spot, around: '#around', block: k, plan: k + '-' + S.floor, floor: k + '-' + S.floor, flat: k + '-' + n + (S.vastu ? '-vastu' : ''), walk: `${k}-${n}-${S.real ? 'real' : S.room}`, deck: `${k}-${n}-deck` }[S.view]; if ((h || '') === location.hash) return; const same = (k2(h) && k2(h) === k2(location.hash)) || (/^#walk-/.test(h) && /^#walk-/.test(location.hash)); try { history[same || TOUR.on ? 'replaceState' : 'pushState'](null, '', h || location.pathname + location.search); } catch { } }
function fromHash() { const am = location.hash.match(/^#amenit(?:ies|y-(\w+))$/); const gw = location.hash.match(/^#walk-(\w+)$/); if (gw && SPOTS.some(s => s[0] === gw[1])) return go('ground', { spot: gw[1] }); if (location.hash === '#around') return go('around', { mark: null }); if (am) return go('amen', { spot: SPOTS.some(s => s[0] === am[1]) ? am[1] : null }); const m = location.hash.match(/^#([a-p])(?:-(\d+))?(?:-(\w+))?$/); if (!m) return false; const blk = m[1].toUpperCase(), n = +m[2] || 0; if (!n) return go('block', { blk }); if (n <= 12) return go('floor', { blk, floor: n }); const floor = Math.floor(n / 100), flat = n % 100; if (floor < 1 || floor > 12 || flat < 1 || flat > 2) return false; if (m[3] === 'real') return go('walk', { blk, floor, flat, room: 'living' }).then(() => real(true)); if (m[3] === 'vastu') return go('flat', { blk, floor, flat, vastu: true, top: true }); return go(m[3] === 'deck' ? 'deck' : m[3] ? 'walk' : 'flat', { blk, floor, flat, room: m[3] || null, ...(m[3] ? {} : { vastu: false }) }); }

// ---------- sizes: feet and inches as printed, or metres worked out from them
const FT = /(\d+)'-(\d+)"|(\d+)'(?!-)/g, feet = (a, b, c) => c ? +c : +a + b / 12;
const size2 = t => S.metric ? t.replace(FT, (m, a, b, c) => (feet(a, b, c) * .3048).toFixed(2) + ' m') : t;
const sqft = n => S.metric ? (n * .092903).toFixed(1) + ' sq m' : n.toLocaleString('en-IN') + ' sq ft';
const areaOf = t => { const m = [...t.matchAll(FT)].map(q => feet(q[1], q[2], q[3])); return m.length === 2 ? 'about ' + sqft(Math.round(m[0] * m[1])) : ''; };
const dimG = new THREE.Group(), glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe2a93b, transparent: true, opacity: .42, depthTest: false })), dimM = new THREE.MeshBasicMaterial({ color: 0x7a1f22, depthTest: false, transparent: true }); glow.renderOrder = 9; scene.add(dimG);
const dirIn = id => vastuOf(S.flat, S.blk).find(r => r.id === id);
const WINDS = [['North', 0, -1], ['East', 1, 0], ['South', 0, 1], ['West', -1, 0]];
function dims() { // measuring lines on the floor of the cutaway
  dimG.clear(); poke(3); if (S.view !== 'flat' || S.vastu) return; const y = floorY(S.floor) + .2, R4 = rectsOf(S.flat, S.blk), bar = (a, b, c, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(c - a) || .14, .02, Math.abs(d - b) || .14), dimM); m.position.set((a + c) / 2, y, (b + d) / 2); m.renderOrder = 10; dimG.add(m); };
  for (const id in R4) { if (id === 'dining') continue; const q = R4[id], [a, b] = at(S.flat, q[0], q[1]), [c, d] = at(S.flat, q[2], q[3]), x0 = Math.min(a, c), x1 = Math.max(a, c), z = d - 1, x = S.flat === 1 ? x0 + 1 : x1 - 1; bar(x0, z, x1, z); bar(x0 + .07, z - .5, x0 + .07, z + .5); bar(x1 - .07, z - .5, x1 - .07, z + .5); bar(x, b, x, d); bar(x - .5, b + .07, x + .5, b + .07); bar(x - .5, d - .07, x + .5, d - .07); if (id === S.pick) { glow.scale.set(x1 - x0, 1, d - b); glow.position.set((x0 + x1) / 2, y - .05, (b + d) / 2); dimG.add(glow); } }
  poke(3);
}

// ---------- panels
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content; }, on = (r, s, f) => r.querySelectorAll(s).forEach(b => b.addEventListener('click', () => f(b.dataset)));
function amenUI(P) {
  const s = spot(); if (!s) { P.innerHTML = `<h1>Amenities</h1><p>Walk around at eye level, or tap a place to see it from above.</p><button class="go" data-w="pool">Walk through the amenities</button><div class="rooms">${SPOTS.map(q => `<button data-s="${q[0]}">${q[1]}</button>`).join('')}</div>${SAMPLE ? '' : '<button class="go alt">All amenities and photos</button>'}`; if (!SAMPLE) P.querySelector('.go.alt').onclick = gallery; on(P, '[data-w]', d => go('ground', { spot: d.w })); return on(P, '[data-s]', d => go('amen', { spot: d.s })); }
  const i = SPOTS.indexOf(s), n = SPOTS.length; P.innerHTML = `<h1>${s[1]}</h1>${s[5] && !SAMPLE ? `<img class="shot" src="img/${s[5]}.jpg" alt="${s[1]}, artist’s impression">` : ''}<p>${s[2]}</p><button class="go" data-w="${s[0]}">Walk around here</button><div class="two" style="margin-top:6px"><button class="go alt" data-s="${SPOTS[(i + n - 1) % n][0]}">Previous</button><button class="go alt" data-s="${SPOTS[(i + 1) % n][0]}">Next</button></div><p class="fine">${s[5] && !SAMPLE ? 'Image is an artist’s impression. ' : ''}Position is from the ground plan. Equipment is illustrative.</p>`; on(P, '[data-w]', d => go('ground', { spot: d.w })); on(P, '[data-s]', d => go('amen', { spot: d.s }));
}
const stat = (f, v) => booked(f, v) ? '<span class="st no">Booked</span>' : '<span class="st">Available</span>';
const stepper = t => `<div class="step"><button data-d="-1" aria-label="One floor down" ${S.floor === 1 ? 'disabled' : ''}>−</button><div>${t}</div><button data-d="1" aria-label="One floor up" ${S.floor === 12 ? 'disabled' : ''}>+</button></div>`;
const seg = (id, a, b, onB) => `<div class="seg" data-g="${id}"><button class="${onB ? '' : 'on'}" data-i="0">${a}</button><button class="${onB ? 'on' : ''}" data-i="1">${b}</button></div>`;
const segs = P => P.querySelectorAll('.seg').forEach(g => on(g, 'button', d => { const v = d.i === '1'; if (g.dataset.g === 'top') go(S.view, { top: v, fast: 1 }); else { S.metric = v; const y = P.scrollTop; ui(); pins(); P.scrollTop = y; poke(); } }));
const floorBtns = () => `<div class="floors">${Array.from({ length: 12 }, (_, i) => `<button data-f="${i + 1}" ${i + 1 === S.floor ? 'class="on"' : ''} aria-label="Floor ${i + 1}">${i + 1}</button>`).join('')}</div>`;
const flatLabel = (b, i) => b === 'F' ? ['south', 'north', 'east'][i] : 'MNO'.includes(b) ? ['west', 'east'][i] : b === 'L' || b === 'B' || b === 'C' ? ['east', 'west'][i] : ['south', 'north'][i];
const planImg = i => `<button class="planimg" aria-label="Open the floor plan"><img src="plans/${i.file}.webp" alt="Floor plan, Block ${S.blk}, floor ${S.floor}"><span>Tap to enlarge</span></button>`;
function ui() {
  const n = no(S.floor, S.flat), P = $('#panel'), T = $('#strip'), fl = S.view === 'plan' ? 'floor' : S.view, lv = ['site', 'block', 'floor', 'flat', 'in'].indexOf(inside() ? 'in' : fl), I = floorInfo(S.blk, S.floor);
  place();
  P.hidden = eye(); T.style.display = eye() ? 'block' : 'none'; $('#pad').style.display = eye() ? 'grid' : 'none'; $('#pad').className = S.view === 'deck' ? 'deck' : ''; P.scrollTop = 0;
  if (S.view === 'site') { P.innerHTML = `<h1>${NAME}</h1><p>See your home before it is built.</p><button class="go" data-go="walk">Walk inside a flat</button><div class="two"><button class="go alt" data-go="pick">Choose a flat</button><button class="go alt" data-go="tour">Guided tour</button></div><p class="fine">${SAMPLE ? 'A sample by Mindbox Tech.' : 'A concept by Mindbox Tech. Not affiliated with Avadh Group.'}</p>`; on(P, '[data-go]', d => d.go === 'tour' ? tour() : tab(d.go)); }
  if (S.view === 'around') { const m = MARKS[S.mark]; P.innerHTML = `<h1>${m ? m[0] : 'What is nearby'}</h1><p>${m ? `${kmOf(m)} ${dirOf(m[2] + 150, m[3] + 200)} of the project, in a straight line.` : 'The real area around the plot. Tap a place to look towards it.'}</p><div class="rooms sizes">${MARKS.map((q, i) => [q, i]).sort((a, b) => far(a[0]) - far(b[0])).map(([q, i]) => `<button data-m="${i}" class="${i === S.mark ? 'on' : ''}"><i>${q[0]}</i><span>${kmOf(q)}<small>${dirOf(q[2] + 150, q[3] + 200)}</small></span></button>`).join('')}</div><p class="fine">${NOTE}</p>`; on(P, '[data-m]', d => go('around', { mark: +d.m })); }
  if (S.view === 'amen') amenUI(P);
  if (ground()) { const s = spot(); T.innerHTML = `<div class="top"><div><h2>${s[1]}</h2><p>${s[2]}</p></div><button class="x up">From above</button></div><div class="chips">${SPOTS.map(q => `<button data-s="${q[0]}" class="${q === s ? 'on' : ''}">${q[1]}</button>`).join('')}</div>`; on(T, '.x', () => go('amen', { spot: S.spot })); on(T, '[data-s]', d => go('ground', { spot: d.s, keep: 1 })); const c = T.querySelector('.chips'), b = T.querySelector('.chips .on'); c.scrollLeft = b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2; }
  if (S.view === 'block') {
    const h = HERO[S.blk] !== undefined, t = typesOf(S.blk).sort(), list = t.length > 1 ? t.slice(0, -1).join(', ') + ' and ' + t.at(-1) : t[0], chip = b => `<button data-b="${b}" class="${b === S.blk ? 'on' : ''}">Block ${b}</button>`;
    P.innerHTML = `${steps(1)}<h2>Which floor?</h2><p>${h ? 'Pick a number, or tap the building.' : 'Pick a number to see its plan and sizes.'} Block ${S.blk} has ${list} flats.</p>${floorBtns()}${S.blk === 'M' ? '<p class="fine">Floors 11 and 12 open as plans.</p>' : ''}<p class="lab">Blocks you can walk through</p><div class="chips">${['M', 'O'].map(chip).join('')}</div><p class="lab">Blocks with floor plans only</p><div class="chips">${Object.keys(BLOCKS).filter(b => HERO[b] === undefined).sort().map(chip).join('')}</div>`; on(P, '.floors button', d => go('floor', { floor: +d.f })); on(P, '[data-b]', d => go('block', { blk: d.b })); stepsOn(P); P.querySelectorAll('.chips .on').forEach(b => { b.parentNode.scrollLeft = b.offsetLeft - 60; });
  }
  if (S.view === 'plan') { P.innerHTML = `${steps(2)}<h2>Floor ${S.floor} plan</h2>${planImg(I)}${I.area.map((a, i) => `<div class="flat"><b>${no(S.floor, i + 1)}</b><span>${sqft(a)} carpet</span><span>${I.type[i]}, ${flatLabel(S.blk, i)} side</span></div>`).join('')}${stepper('Change floor')}<p class="fine">${S.floor === 12 && penthouse(S.blk) ? 'The upper level belongs to the penthouse that starts on floor 11. ' : ''}Enlarge the plan to read every room size.</p>`; P.querySelector('.planimg').onclick = () => bigPlan(I.file); on(P, '.step button', d => go('floor', { floor: S.floor + +d.d, fast: 1 })); stepsOn(P); }
  if (S.view === 'floor') { P.innerHTML = `${steps(2)}<h2>Which flat?</h2>${[1, 2].map(v => `<button class="flat" data-v="${v}"><b>${no(S.floor, v)}</b>${stat(S.floor, v)}<span>${I.type[v - 1]}, ${v === 1 ? 'west' : 'east'} side</span><span>${sqft(I.area[v - 1])} carpet</span></button>`).join('')}${stepper('Change floor')}<div style="margin-top:10px">${seg('top', '3D view', 'Floor plan', S.top)}</div><button class="go alt" data-big>Open the full floor plan</button><p class="fine">Availability shown is an example.</p>`; on(P, '.flat', d => go('flat', { flat: +d.v, pick: null })); P.querySelector('[data-big]').onclick = () => bigPlan(I.file); on(P, '.step button', d => go('floor', { floor: S.floor + +d.d, fast: 1 })); segs(P); stepsOn(P); }
  if (S.view === 'flat' && S.vastu) {
    const walkable = roomsOf(S.flat, S.blk, S.floor).map(r => r[0]);
    P.innerHTML = `<h2>Vastu direction</h2><p>Flat ${n}. Tap a room to step inside.</p><div class="rooms sizes">${vastuOf(S.flat, S.blk).map(r => `<button data-v="${r.id}" ${walkable.includes(r.id) ? '' : 'disabled'}><i>${r.name}</i><span>${r.faces ? 'Faces ' : ''}${r.dir}</span></button>`).join('')}</div><button class="go alt" data-back>Room sizes</button><p class="fine">Each direction is read from the centre of the flat, with north taken from the site plan.</p>`;
    on(P, '[data-v]:not([disabled])', d => go(d.v === 'deck' ? 'deck' : 'walk', { room: d.v })); P.querySelector('[data-back]').onclick = () => go('flat', { vastu: false, top: false, fast: 1 });
  }
  else if (S.view === 'flat') {
    const rs = roomsOf(S.flat, S.blk, S.floor);
    P.innerHTML = `${steps(3)}<h2>Flat ${n}</h2><p>${I.type[S.flat - 1]}, ${sqft(I.area[S.flat - 1])} carpet, ${S.flat === 1 ? 'west' : 'east'} side of Block ${S.blk}</p><button class="go" data-a="walk">Walk inside</button><button class="go alt" data-vz style="margin-top:8px">Vastu direction</button><div class="two"><button class="go alt" data-a="deck">Balcony view</button><button class="go alt" data-a="ask">Enquire</button></div><div class="two" style="margin-top:14px">${seg('top', '3D', 'Plan', S.top)}${seg('unit', 'Feet', 'Metres', S.metric)}</div>
    <div class="rooms sizes">${rs.map(r => `<button data-r="${r[0]}" class="${S.pick === r[0] ? 'on' : ''}"><i>${r[0] === 'deck' ? 'Deck' : r1(r)}</i><span>${size2(r[2])}<small>${areaOf(r[2])}</small></span></button>`).join('')}</div><button class="go alt" data-big>Open the full floor plan</button><p class="fine">Also: ${otherSpaces.map(size2).join('; ')}.</p><p class="fine">Areas by room are width times length. Furniture, finishes and ceiling height are illustrative.</p>`;
    P.querySelector('[data-vz]').onclick = () => go('flat', { vastu: true, top: true, pick: null, fast: 1 });
    on(P, '[data-a]', d => d.a === 'ask' ? ask() : go(d.a, { room: d.a === 'walk' ? 'living' : 'deck' })); on(P, '[data-r]', d => { if (S.pick === d.r) return go(d.r === 'deck' ? 'deck' : 'walk', { room: d.r }); S.pick = d.r; const y = P.scrollTop; ui(); P.scrollTop = y; pins(); dims(); toast('Tap again to walk into this room'); }); P.querySelector('[data-big]').onclick = () => bigPlan(I.file); segs(P); stepsOn(P);
  }
  const rk = realKey(); $('#real').hidden = !rk; $('#real').textContent = S.real ? 'Walk freely' : 'Realistic view'; document.body.classList.toggle('real', !!S.real);
  if (inside()) {
    const rs = F(S.flat).rooms, r = rs.find(r => r[0] === S.room), dk = S.view === 'deck', top = S.blk === 'M' ? 10 : 12;
    T.innerHTML = `<div class="top"><div><h2>${dk ? `Deck, floor ${S.floor}` : r1(r)}</h2><p>${dk ? seenFrom() : S.vastu && dirIn(r[0]) ? `${dirIn(r[0]).dir} of the flat. ${size2(r[2])}.` : `${size2(r[2])}, ${areaOf(r[2])}.${S.real ? ' Furniture is an example.' : ''}`}</p></div><button class="x">Enquire</button></div>${dk ? stepper(`Floor ${S.floor}`) : ''}<div class="chips" ${dk ? 'style="margin-top:10px"' : ''}>${dk ? '' : `<button data-vz class="${S.vastu ? 'on' : ''}" aria-pressed="${!!S.vastu}">Vastu</button>`}${rs.map(q => `<button data-r="${q[0]}" class="${q[0] === S.room ? 'on' : ''}">${short(q)}</button>`).join('')}</div>${dk ? '<p class="osm">Map © OpenStreetMap contributors. Heights estimated, and some buildings are missing.</p>' : ''}`;
    on(T, '.x', ask); T.querySelector('[data-vz]')?.addEventListener('click', () => { S.vastu = !S.vastu; ui(); pins(); dims(); poke(3); }); on(T, '[data-r]', d => go(d.r === 'deck' ? 'deck' : 'walk', { room: d.r, keep: 1 })); on(T, '.step button', d => go('deck', { floor: S.floor + +d.d, lift: 1 })); if (dk && S.floor >= top) T.querySelector('[data-d="1"]').disabled = true; const c = T.querySelector('.chips'), b = T.querySelector('.chips [data-r].on'); if (b) c.scrollLeft = b.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2;
  }
}
// ---------- what is around, and what a deck can really see past the other towers
const NOTE = 'Roads, land and building outlines: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>. Building heights are estimates and village houses are illustrative. The map is missing some buildings, especially in Vesu to the north, and new ones may come up. Check the view on site before you decide.';
const far = m => Math.hypot(m[2] + 150, m[3] + 200), kmOf = m => (far(m) * .0003048).toFixed(1) + ' km', dirOf = (e, s) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round((Math.atan2(e, -s) * 180 / Math.PI + 360) % 360 / 45) % 8];
function clearTo(x, y, z, m) { // straight line from the eye to a landmark, tested against all sixteen blocks
  const dx = m[2] - x, dz = m[3] - z, dy = m[4] - y;
  for (const b in BLOCKS) for (const q of BLOCKS[b][0]) {
    const [x0, z0] = site(q[0], q[1]), [x1, z1] = site(q[2], q[3]), g = b === S.blk ? 9 : 0; let a = 0, c = 1;
    for (const [p, d, l, h] of [[x, dx, x0 + g, x1 - g], [z, dz, z0 + g, z1 - g]]) { if (Math.abs(d) < 1e-6) { if (p < l || p > h) { a = 2; } continue; } const u = (l - p) / d, v = (h - p) / d; a = Math.max(a, Math.min(u, v)); c = Math.min(c, Math.max(u, v)); }
    if (a < c && y + dy * a < BASE + 12 * FH + 3) return false;
  }
  return true;
}
function deckMarks() { const r = F(S.flat).rooms.find(q => q[0] === 'deck'), [x, z] = at(S.flat, ...r[4]), [lx, lz] = at(S.flat, ...r[5]), y = floorY(S.floor) + 5.2, a = lx - x, b = lz - z, l = Math.hypot(a, b); return { dir: dirOf(a, b), list: MARKS.filter(m => { const e = m[2] - x, s = m[3] - z; return (e * a + s * b) / l / Math.hypot(e, s) > .1 && clearTo(x, y, z, m); }) }; }
function seenFrom() { const d = deckMarks(); return `Faces ${d.dir}. ${d.list.length ? 'Past the towers you look towards ' + d.list.sort((a, b) => far(a) - far(b)).slice(0, 3).map(m => `${m[0]} (${kmOf(m)})`).join(', ') + '.' : 'The other towers fill the long view from here.'}`; }
function bigPlan(f) { const d = $('#big'), i = $('#bigimg'); $('#bigT').textContent = `Block ${S.blk}, floor ${S.floor}`; i.src = `plans/${f}.webp`; i.className = ''; d.showModal(); }
$('#bigimg').onclick = e => { const i = e.target, w = $('#bigwrap'), r = i.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; i.classList.toggle('zoom'); w.scrollLeft = x * i.scrollWidth - w.clientWidth / 2; w.scrollLeft = x * i.getBoundingClientRect().width - w.clientWidth / 2; w.scrollTop = y * i.getBoundingClientRect().height - w.clientHeight / 2; };
const r1 = r => r[0] === 'bed3' && S.flat === 2 ? 'Bedroom, east side' : r[1], short = r => ({ bed1: 'Main bedroom', bed2: 'North bedroom', bed3: S.flat === 1 ? 'West bedroom' : 'East bedroom', bed4: 'Corner bedroom', bath1: 'Bathroom', deck: 'Deck', living: 'Living' }[r[0]] || r[1]);
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); }
function ask() {
  const n = no(S.floor, S.flat), I = floorInfo(S.blk, S.floor), s = [...seen].filter(x => x !== S.blk + '-' + n), t = `Hello, I am interested in flat ${n}, Block ${S.blk}, ${NAME}.\n\n${I.type[S.flat - 1]}, ${I.area[S.flat - 1]} sq ft carpet, floor ${S.floor}.${s.length ? `\nI also toured: ${s.join(', ')}.` : ''}\n\nPlease share the price and a time for a site visit.`;
  $('#askT').textContent = 'Enquire about ' + n; $('#msg').value = t; wa(); $('#ask').showModal();
}
const wa = () => { $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent($('#msg').value); }; $('#msg').addEventListener('input', wa);
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText($('#msg').value); $('#copy').textContent = 'Copied'; } catch { $('#msg').select(); $('#copy').textContent = 'Press copy on your keyboard'; } setTimeout(() => { $('#copy').textContent = 'Copy message'; }, 2000); };
document.querySelectorAll('[data-x]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
const SHOTS = [['pool', 'Swimming pool'], ['nightpool', 'Pool deck after dark'], ['deck', 'Pool deck and gazebo'], ['sculpture', 'Water garden with sculpture'], ['courtyard', 'Multipurpose lawn'], ['lawn', 'Central landscape'], ['garden', 'Pool and amphitheatre'], ['seating', 'Covered seating decks'], ['walk', 'Garden walk'], ['evening', 'Open-air screenings'], ['balcony', 'Balcony over the pool']];
const LIST = [['Water', 'Swimming pool, kids pool, jacuzzi, shallow waterbody, lotus pond'], ['Sport', 'Badminton court, footsal court, half basketball court, cricket pitch, gymnasium, yoga room, 3.6 m jogging track'], ['Clubhouse', 'Carom and chess, card room, music room, dance room, indoor games, video games, library, salon'], ['Children', 'Kids play area, toddler play area, tree house'], ['Outdoors', 'Event lawn, multipurpose lawn, play lawn, flower garden, amphitheatre, barbeque area, hammocks'], ['Community', 'Banquet and banquet lawn, cafe, outdoor cafe, Hindu temple, Jain derasar'], ['Daily needs', 'Super store, vegetable store, medical store, dispensary, laundry, ATM']];
const gallery = () => { if (!$('#shots').childElementCount) { $('#shots').innerHTML = SHOTS.map(([f, t]) => `<figure><img src="img/${f}.jpg" alt="${t}, artist’s impression" loading="lazy"><figcaption>${t}</figcaption></figure>`).join(''); $('#alist').innerHTML = LIST.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join(''); } $('#am').showModal(); };
$('#bSun').onclick = () => { const s = $('#sun'), v = s.style.display !== 'block'; s.style.display = v ? 'block' : 'none'; $('#bSun').setAttribute('aria-expanded', v); };
$('#time').oninput = e => { L.min = +e.target.value; light(); }; on(document, '.when button', d => { L.min = +d.m; $('#time').value = d.m; light(); }); const sea = b => { L.summer = b; $('#sS').className = b ? 'on' : ''; $('#sW').className = b ? '' : 'on'; light(); }; $('#sS').onclick = () => sea(true); $('#sW').onclick = () => sea(false);

// ---------- labels pinned to the scene
const seeR = new THREE.Raycaster();
function nextRooms() { // rooms you could walk to in a straight line from here
  const f = F(S.flat), y = floorY(S.floor), eye = cam.position.clone().setY(y + 5.2), out = [], solid = f.group.children.filter(m => m.material.depthWrite !== false && m.material.colorWrite !== false);
  f.group.updateMatrixWorld(true);
  for (const r of f.rooms) { if (r[0] === S.room) continue; const [x, z] = at(S.flat, ...r[4]), p = V(x, y + 3.6, z), d = p.clone().sub(eye), l = d.length(); if (l < 4) continue; seeR.set(eye, d.normalize()); seeR.far = l - .3; if (!seeR.intersectObjects(solid, false).length) out.push({ id: r[0], t: short(r), p }); }
  if (!out.length) { // no doorway in sight: point to the way out
    const here = [cam.position.x, cam.position.z]; let best = 1e9;
    for (const r of f.rooms) { if (r[0] === S.room) continue; const P = f.snap(...at(S.flat, ...r[4])), q = P && f.path(here, P); if (!q || q.length < 2) continue; let l = 0; for (let i = 1; i < q.length; i++) l += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); if (l < best) { best = l; const e = Math.hypot(q[1][0] - here[0], q[1][1] - here[1]) < 3 && q[2] ? q[2] : q[1]; out[0] = { id: r[0], t: short(r), p: V(e[0], y + 3.6, e[1]) }; } }
  }
  return out;
}
let PIN = []; const pin = (p, cls, t, f, sub) => { const b = document.createElement(f ? 'button' : 'div'); b.className = 'pin ' + cls; b.textContent = t; if (sub) { const q = document.createElement('small'); q.textContent = sub; b.append(q); } if (f) b.onclick = f; $('#pins').append(b); PIN.push([b, p]); return b; };
function pins() {
  $('#pins').replaceChildren(); PIN = [];
  if (S.view === 'site') {
    for (const k in BLOCKS) { const [x, z] = centre(k), h = k === 'M'; pin(V(x, 165, z), h ? 'bl on' : 'bl', h ? 'Block M' : k, () => go('block', { blk: k })); }
  }
  if (S.view === 'around') { MARKS.forEach((m, i) => pin(V(m[2], m[4], m[3]), 'lm' + (i === S.mark ? ' on' : ''), m[0], () => go('around', { mark: i }), kmOf(m))); pin(V(-150, 175, -200), 'bl on', NICK, () => go('site')); }
  if (S.view === 'deck') for (const m of deckMarks().list) pin(V(m[2], m[4], m[3]), 'lm', m[0], null, kmOf(m));
  if (inside() && !walk.path && !S.real) for (const r of nextRooms()) pin(r.p, 'hop', r.t, () => go(r.id === 'deck' ? 'deck' : 'walk', { room: r.id, keep: 1 }));
  if (ground() && !walk.path) for (const [s, d] of SPOTS.filter(s => s[0] !== S.spot).map(s => { const [x, z] = site(...s[3]); return [s, Math.hypot(x - cam.position.x, z - cam.position.z)]; }).sort((a, b) => a[1] - b[1]).slice(0, 5)) { const [x, z] = site(...s[3]); if (d < 330) pin(V(x, 8, z), 'hop', s[1], () => go('ground', { spot: s[0], keep: 1 }), S.metric ? Math.round(d * .3048) + ' m' : Math.round(d / 10) * 10 + ' ft'); }
  $('#pins').classList.toggle('mv', eye() && !!walk.path);
  if (S.view === 'amen') for (const s of SPOTS) if (s[0] !== S.spot) { const [x, z] = site(...s[3]); pin(V(x, 14, z), 'am', s[1], () => go('amen', { spot: s[0] })); }
  if (S.view === 'floor') for (const v of [1, 2]) { const [x, z] = at(v, 700, 700); pin(V(x, floorY(S.floor) + 10, z), 'bl on', no(S.floor, v), () => go('flat', { flat: v, pick: null })); }
  if (S.view === 'flat' && S.vastu) { const walkable = F(S.flat).rooms.map(r => r[0]); for (const r of vastuOf(S.flat, S.blk)) { if (phone() && /^b\d/.test(r.id)) continue; const [x, z] = at(S.flat, ...r.p); pin(V(x, floorY(S.floor) + 1, z), 'rm' + (r.id === 'door' ? ' on' : ''), phone() ? r.short : r.name, walkable.includes(r.id) ? () => go(r.id === 'deck' ? 'deck' : 'walk', { room: r.id }) : null, (r.faces ? 'Faces ' : '') + r.dir); } for (const [t, x, y] of [['N', 701, 235], ['E', 1062, 815], ['S', 701, 1352], ['W', 340, 815]]) { const [a, b] = at(S.flat, S.flat === 2 && x !== 701 ? 1402 - x : x, y); pin(V(a, floorY(S.floor) + 1, b), 'wind', t); } }
  else if (S.view === 'flat') for (const r of F(S.flat).rooms) { if (r[0] === 'bath1' && phone() && S.pick !== 'bath1') continue; const [x, z] = at(S.flat, ...r[3]); pin(V(x, floorY(S.floor) + 1, z), 'rm' + (S.pick === r[0] ? ' on' : ''), phone() ? short(r).replace('bedroom', 'bed') : short(r), () => go(r[0] === 'deck' ? 'deck' : 'walk', { room: r[0] }), r[0] === 'deck' && r[2].length > 14 ? size2(r[2].split(/,| and/)[0]) : size2(r[2])); }
  if (S.vastu && (S.view === 'walk' || S.view === 'deck')) for (const [t, x, z] of WINDS) pin(V(cam.position.x + x * 30, cam.position.y, cam.position.z + z * 30), 'wind', t).dir = [x, z];
}
const tv = V(0, 0, 0); function placePins() {
  const L = [];
  for (const [b, p] of PIN) {
    if (b.dir) p.set(cam.position.x + b.dir[0] * 30, cam.position.y + 1.5, cam.position.z + b.dir[1] * 30); // a compass on the horizon
    tv.copy(p).project(cam); const o = { b, x: (tv.x + 1) / 2 * innerWidth, y: (1 - tv.y) / 2 * innerHeight };
    b.style.visibility = tv.z < 1 && !(o.y < 78 && b.classList.contains('lm')) && !(S.spot && S.view === 'amen' && p.distanceTo(cam.position) > 330) ? 'visible' : 'hidden';
    if (b.style.visibility === 'visible' && (/\b(rm|lm|am|hop)\b/.test(b.className))) { o.w = b._w ||= b.offsetWidth; o.h = b._h ||= b.offsetHeight; }
    L.push(o);
  }
  // room labels never cover each other: nudge pairs apart along the shorter way
  const R = L.filter(o => o.w);
  for (let k = 0; k < 6; k++) for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
    const a = R[i], c = R[j], dx = (a.w + c.w) / 2 + 3 - Math.abs(a.x - c.x), dy = (a.h + c.h) / 2 + 3 - Math.abs(a.y - c.y);
    if (dx <= 0 || dy <= 0) continue;
    if (dx < dy) { const m = Math.sign(a.x - c.x || 1) * dx / 2; a.x += m; c.x -= m; } else { const m = Math.sign(a.y - c.y || 1) * dy / 2; a.y += m; c.y -= m; }
  }
  for (const o of L) o.b.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-50%)`;
}

// ---------- pointer
const ray = new THREE.Raycaster(), core = new THREE.Group(), mark = new THREE.Mesh(new THREE.RingGeometry(.42, .55, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7a1f22, transparent: true, opacity: .8 })), hover = new THREE.Mesh(new THREE.BoxGeometry(92, FH, 66), new THREE.MeshBasicMaterial({ color: 0xd9a441, transparent: true, opacity: .38, depthWrite: false }));
{ // passage floor for the cutaway
  const [a, b] = toLocal(1, 1023, 320), [c, d] = toLocal(1, 1245, 868), m = new THREE.Mesh(new THREE.BoxGeometry(c - a, .1, 280 / 16.87), new THREE.MeshStandardMaterial({ color: 0xd9d0bf, roughness: .7 })), g = (x0, y0, x1, y1, h, col) => { const [p, q] = toLocal(1, x0, y0), [r, s] = toLocal(1, x1, y1), o = new THREE.Mesh(new THREE.BoxGeometry(r - p, h, s - q), new THREE.MeshStandardMaterial({ color: col, roughness: .9 })); o.position.set((p + r) / 2, h / 2, (q + s) / 2); o.castShadow = o.receiveShadow = true; core.add(o); };
  m.position.set(0, -.06, toLocal(1, 0, 728)[1]); m.receiveShadow = true; core.add(m); g(1023, 858, 1245, 868, CEIL, 0xb0a497); g(1128, 752, 1140, 858, CEIL, 0xb0a497); g(1023, 742, 1048, 752, CEIL, 0xb0a497); g(1098, 742, 1168, 752, CEIL, 0xb0a497); g(1220, 742, 1245, 752, CEIL, 0xb0a497); for (let i = 0; i < 9; i++) g(1023, 571 - i * 17, 1132, 588 - i * 17, (i + 1) * FH / 18, 0xddd6c9); g(1023, 320, 1245, 435, FH / 2, 0xddd6c9);
}
core.visible = mark.visible = hover.visible = false; scene.add(core, mark, hover);
const boxOf = b => { const [x, z] = centre(b), h = HERO[b] !== undefined ? [46, 36] : [Math.max(...BLOCKS[b][0].map(q => q[2])) - Math.min(...BLOCKS[b][0].map(q => q[0])), Math.max(...BLOCKS[b][0].map(q => q[3])) - Math.min(...BLOCKS[b][0].map(q => q[1]))].map(q => q * .472 / 2 + 1); return [x, z, ...h]; }, sizeHover = f => { const [x, z, w, d] = boxOf(S.blk); hover.scale.set(w * 2 / 92, 1, d * 2 / 66); hover.position.set(x, floorY(f || 1) + FH / 2 - 1, z); }, ndc = new THREE.Vector2(), hitV = V(0, 0, 0);
const cast = e => { const r = R.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, cam); };
const floorAt = e => { cast(e); const [x, z, w, d] = boxOf(S.blk); return ray.ray.intersectBox(new THREE.Box3(V(x - w, BASE, z - d), V(x + w, BASE + 12 * FH, z + d)), hitV) ? clamp(Math.floor((hitV.y - BASE) / FH) + 1, 1, 12) : 0; };
let dn = null; const cv = R.domElement;
cv.addEventListener('pointerdown', e => { if (dn) return; dn = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, m: 0, id: e.pointerId }; if (eye()) { cv.setPointerCapture(e.pointerId); walk.look = null; } });
cv.addEventListener('pointermove', e => {
  if (dn && e.pointerId === dn.id) { dn.m = Math.max(dn.m, Math.hypot(e.clientX - dn.x, e.clientY - dn.y)); if (eye()) { const k = cam.fov / innerHeight * Math.PI / 180 * 1.15; walk.yaw += (e.clientX - dn.lx) * k; walk.pitch = clamp(walk.pitch + (e.clientY - dn.ly) * k, -1.2, 1.1); poke(); } dn.lx = e.clientX; dn.ly = e.clientY; }
  else if ((S.view === 'block') && e.pointerType === 'mouse') { const f = floorAt(e); if (hover.visible !== !!f || hover.f !== f) { hover.visible = !!f; hover.f = f; sizeHover(f); cv.style.cursor = f ? 'pointer' : ''; poke(); } }
});
const end = e => {
  if (!dn || e.pointerId !== dn.id) return; const tap = dn.m < 7; dn = null; if (!tap || e.type === 'pointercancel') return;
  if (S.view === 'site') { cast(e); let hit = null, bd = 1e9; for (const k in BLOCKS) { const [x, z, w, d] = boxOf(k); if (ray.ray.intersectBox(new THREE.Box3(V(x - w, 0, z - d), V(x + w, BASE + 12 * FH + 8, z + d)), hitV)) { const q = hitV.distanceTo(cam.position); if (q < bd) { bd = q; hit = k; } } } if (hit) go('block', { blk: hit }); return; } if (S.view === 'block') { const f = floorAt(e); if (f) { hover.visible = false; cv.style.cursor = ''; go('floor', { floor: f }); } return; }
  if (ground()) { cast(e); const N = camp.ground(), h = N.hit(ray.ray.origin, ray.ray.direction), p = h && N.path([cam.position.x, cam.position.z], h); if (p) { const q = p[p.length - 1]; mark.position.set(q[0], N.height(...q) + .12, q[1]); mark.visible = true; walk.path = p; walk.i = 1; walk.look = null; walk.free = true; $('#pins').classList.add('mv'); poke(); } return; }
  if (S.real) return; if (inside()) { cast(e); const h = ray.intersectObjects([F(S.flat).group, ...camp.deckMeshes(S.blk, S.floor)], true).find(q => q.object.material.depthWrite !== false); if (!h || h.face.normal.y < .7 || h.point.y - floorY(S.floor) > .3) return; const f = F(S.flat), p = f.path([cam.position.x, cam.position.z], [h.point.x, h.point.z]); if (p) { mark.position.set(p[p.length - 1][0], floorY(S.floor) + .08, p[p.length - 1][1]); mark.visible = true; walk.path = p; walk.i = 1; walk.look = null; walk.free = true; $('#pins').classList.add('mv'); poke(); } }
};
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
const keys = {}; addEventListener('keydown', e => { if (e.target.closest?.('textarea,input,dialog,#pad')) return; keys[e.key.toLowerCase()] = 1; if (eye() && /^arrow/i.test(e.key)) e.preventDefault(); poke(); }); addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; if (eye()) pins(); }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

// ---------- finding your way: title, back, main menu, walk buttons, hints, tour
const UP = () => ground() ? ['amen'] : inside() ? ['flat'] : S.view === 'flat' ? ['floor'] : S.view === 'floor' || S.view === 'plan' ? ['block'] : S.view === 'amen' && S.spot ? ['amen', { spot: null }] : S.view === 'around' && MARKS[S.mark] ? ['around', { mark: null }] : S.view === 'site' ? null : ['site', { spot: null }];
function place() {
  const n = no(S.floor, S.flat), v = S.view, t = v === 'site' ? [NICK] : v === 'block' ? ['Block ' + S.blk] : v === 'floor' || v === 'plan' ? ['Floor ' + S.floor, 'Block ' + S.blk] : v === 'flat' ? ['Flat ' + n, 'Block ' + S.blk] : inside() ? ['Inside flat ' + n, `Floor ${S.floor}, Block ${S.blk}`] : v === 'ground' ? ['Walking outside', spot()[1]] : v === 'amen' ? ['Amenities', spot()?.[1]] : ['Nearby', MARKS[S.mark]?.[0]];
  $('#here').textContent = t[0]; $('#sub').textContent = t[1] || ''; $('#back').hidden = !UP();
  const k = inside() ? 'walk' : v === 'ground' ? 'amen' : v === 'site' || v === 'amen' || v === 'around' ? v : 'pick'; document.querySelectorAll('#tabs button').forEach(b => { const o = b.dataset.t === k; b.className = o ? 'on' : ''; o ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
}
$('#back').onclick = () => { const u = UP(); if (u) go(...u); };
function tab(k) {
  if (k === 'pick') return go('block', { blk: HERO[S.blk] !== undefined ? S.blk : 'M' });
  if (k === 'walk') return inside() ? null : go('walk', { ...(furnished(S.blk, S.floor) ? {} : { blk: 'M', floor: 7, flat: 1 }), room: 'living' });
  return go(k, { spot: null, mark: null });
}
on(document, '#tabs button', d => tab(d.t));
const STEP = [['block', 'Block'], ['floor', 'Floor'], ['flat', 'Flat']];
const steps = n => `<div class="steps">${STEP.map(([k, t], i) => `<button data-k="${k}" class="${i + 1 < n || (n === 3 && i === 2) ? 'done' : ''} ${(n === 1 ? 1 : n === 2 ? 2 : 9) === i ? 'on' : ''}" ${i >= n ? 'disabled' : ''}><small>${t}</small>${i === 0 ? S.blk : i === 1 ? (n > 1 ? S.floor : 'Choose') : n > 2 ? no(S.floor, S.flat) : 'Choose'}</button>`).join('')}</div>`, stepsOn = P => on(P, '.steps button', d => d.k !== S.view && go(d.k));
document.querySelectorAll('#pad button').forEach(b => { // hold to move
  const k = b.dataset.key, off = () => { if (!keys[k]) return; delete keys[k]; b.classList.remove('hold'); if (eye()) pins(); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); walk.look = null; walk.path = null; keys[k] = 1; b.classList.add('hold'); poke(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, off); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); keys[k] = 1; poke(); } }); b.addEventListener('keyup', off); b.addEventListener('blur', off);
});
const TAP = matchMedia('(pointer:coarse)').matches, told = new Set(); let ht;
function hint(k, t) { if (told.has(k) || TOUR.on) return; told.add(k); clearTimeout(ht); $('#hint span').textContent = t; $('#hint').classList.add('on'); ht = setTimeout(unhint, 6000); }
const unhint = () => { clearTimeout(ht); $('#hint').classList.remove('on'); }; addEventListener('pointerdown', unhint); addEventListener('keydown', unhint);
const hints = () => { if (S.real) return; const t = TAP ? 'Swipe' : 'Drag'; if (eye()) hint(S.view === 'ground' ? 'out2' : 'in', `${t} to look around. Tap the ${ground() ? 'ground' : 'floor'} to walk.`); else if (S.view === 'site') hint('out', `${t} to turn the project. Tap a block to open it.`); };
const ic = { drag: '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>', walk: '<path d="M12 20V5M6 11l6-6 6 6"/>', dot: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9"/>', zoom: '<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5M11 8v6M8 11h6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>' };
function help() {
  const t = TAP ? 'Swipe' : 'Drag', L = eye() ? [['drag', `${t} to look around`, 'Your view turns, as if you moved your head.'], ['walk', ground() ? 'Tap the ground to walk' : 'Tap the floor to walk', `Or hold the arrow buttons${TAP ? '' : ', or use the arrow keys'}.`], ['dot', ground() ? 'Tap a place name to go there' : 'Tap a room name to go there', 'The names also sit at the bottom of the screen.']] : [['drag', `${t} to turn the project`, 'Look at it from any side.'], ['zoom', TAP ? 'Pinch to zoom' : 'Scroll to zoom', 'Go closer to a building.'], ['menu', 'Use the menu at the bottom', 'It takes you to the flats, amenities and nearby places.']];
  $('#helpT').textContent = ground() ? 'Walking outside' : inside() ? 'Moving around the flat' : 'How to look around'; $('#helpL').innerHTML = L.map(([i, b, s]) => `<li><span><svg viewBox="0 0 24 24" aria-hidden="true">${ic[i]}</svg></span><div><b>${b}</b><small>${s}</small></div></li>`).join(''); unhint(); $('#help').showModal();
}
$('#bHelp').onclick = help; $('#helpTour').onclick = () => { $('#help').close(); tour(); };
const TRIP = [['site', {}, 'This is the whole project.', 5], ['block', { blk: 'M' }, 'Pick any floor of a building.', 4.5], ['flat', { blk: 'M', floor: 7, flat: 1, pick: null, top: false }, 'See the full layout of a flat.', 5], ['walk', { room: 'living' }, 'Then walk inside. This is the living room.', 5], ['walk', { room: 'kitchen', keep: 1 }, 'Walk through to the kitchen.', 6], ['walk', { room: 'bed1', keep: 1 }, 'The main bedroom.', 7], ['deck', { room: 'deck' }, 'Step out and check the view.', 5.5], ['amen', { spot: 'pool' }, 'Visit the pool and other amenities.', 4.5], ['ground', { spot: 'pool' }, 'Walk around them too. This is the pool deck.', 5], ['ground', { spot: 'screen', keep: 1 }, 'The play lawn, with a screen for film evenings.', 6], ['around', { mark: null }, 'And see what is nearby.', 5]];
async function tour() {
  const my = TOUR.on = {}; unhint(); $('#sun').style.display = 'none'; $('#bSun').setAttribute('aria-expanded', false); document.body.classList.add('touring'); $('#tour').hidden = false;
  for (const [i, [v, o, t, s]] of TRIP.entries()) {
    if (TOUR.on !== my) return; $('#tourN').textContent = `${i + 1} of ${TRIP.length}`; $('#tourT').textContent = t; $('#tourB').style.cssText = `width:${(i + 1) / TRIP.length * 100}%;transition:width ${s}s linear`; await go(v, o); await new Promise(r => setTimeout(r, s * 1000));
  }
  if (TOUR.on === my) endTour(true);
}
function endTour(home) { TOUR.on = null; document.body.classList.remove('touring'); $('#tour').hidden = true; if (home) { go('site', { spot: null }); toast('Now try it yourself'); } else { ui(); pins(); } }
$('#tourX').onclick = () => endTour(false);

// ---------- a room as a realistic 360° picture, rendered from the same plan; its centre looks north
const REAL = { 'M-701-living': 'real-701-living' }, realKey = () => S.view === 'walk' ? REAL[`${S.blk}-${no(S.floor, S.flat)}-${S.room}`] : null;
const realS = new THREE.Scene(), realM = new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, depthTest: false }), ball = new THREE.Mesh(new THREE.SphereGeometry(100, 96, 64).rotateY(Math.PI / 2).scale(-1, 1, 1), realM); realS.add(ball);
async function real(onit) {
  const k = realKey(); if (!k || onit === !!S.real) return; const my = ++token; unhint();
  if (onit) {
    toast('Opening the realistic view'); walk.path = null; mark.visible = false; let t; try { t = await new THREE.TextureLoader().loadAsync(`img/${k}${phone() || R.capabilities.maxTextureSize < 6144 ? '-s' : ''}.jpg`); } catch { return toast('The realistic view did not load. Please try again.'); }
    if (my !== token) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; R.initTexture(t); $('#toast').classList.remove('on');
    await blink(() => { if (my !== token) return t.dispose(); realM.map = t; realM.needsUpdate = true; S.real = true; unhint(); walk.look = null; walk.pitch = -.1; ui(); pins(); hash(); poke(3); });
  } else await blink(() => { unreal(); ui(); pins(); hash(); poke(3); });
}
function unreal() { if (!S.real) return; S.real = false; realM.map?.dispose(); realM.map = null; realM.needsUpdate = true; }
$('#real').onclick = () => real(!S.real);

// ---------- arriving from above the clouds, on the first visit only
let AR = null; const FLY = new URLSearchParams(location.search).has('fly'); // ?fly plays it every time
function arrive(p, q, ms = 6800) {
  const a = makeArrival(q, p, scene.fog.color); AR = { ...a, hor: skyU.hor.value.clone(), blue: skyU.hor.value.clone().lerp(new THREE.Color(0x8fbfe8), .75 * L.day), t0: 0, ms, p, q, n: 0, w: innerWidth }; scene.add(a.clouds); orb.enabled = false; document.body.classList.add('flying'); $('#skip').hidden = false; a.pose(0, cam.position); cam.lookAt(q); a.sort(cam.position); R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); poke();
  return new Promise(ok => { AR.ok = ok; });
}
function landed() {
  if (!AR) return; const a = AR; AR = null; a.dispose(); skyU.hor.value.copy(a.hor); R.setPixelRatio(Math.min(devicePixelRatio, 2)); $('#mist').style.opacity = 0; $('#skip').hidden = true; document.body.classList.remove('flying'); cam.position.copy(a.p); orb.target.copy(a.q); orb.enabled = !eye(); haze(); orb.update(); pins(); poke(4); try { localStorage.setItem('arrived', 1); } catch { } a.ok();
}
$('#skip').onclick = landed;
const firstVisit = () => { try { return FLY || !localStorage.getItem('arrived'); } catch { return true; } };

// ---------- loop
let last = performance.now();
function roomHere() { // name the room you are standing in
  const f = F(S.flat); let b = null, bd = 1e9; for (const r of f.rooms) for (const q of [r[3], r[4]]) { const [x, z] = at(S.flat, ...q), d = Math.hypot(x - cam.position.x, z - cam.position.z); if (d < bd) { bd = d; b = r[0]; } } if (b !== S.room && bd < 7) { S.room = b; S.view = b === 'deck' ? 'deck' : 'walk'; ui(); pins(); hash(); }
}
function spotHere() { let b = null, bd = 75; for (const s of SPOTS) for (const q of [s[3], s[6]]) { const [x, z] = site(...q), d = Math.hypot(x - cam.position.x, z - cam.position.z); if (d < bd) { bd = d; b = s[0]; } } if (b && b !== S.spot) { S.spot = b; ui(); pins(); hash(); } } // name the amenity you are standing at
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (AR) { AR.t0 ||= now + 500; const k = clamp((now - AR.t0) / AR.ms, 0, 1), e = AR.pose(k, cam.position); cam.lookAt(AR.q); if (!(AR.n++ % 6)) AR.sort(cam.position); const w = 1 - sstep(e, .55, .95); skyU.hor.value.copy(AR.hor).lerp(AR.blue, w); scene.fog.near = lerp(3500, 9000, w); scene.fog.far = lerp(26000, 46000, w); $('#mist').style.opacity = (AR.mist(cam.position.y) * .92).toFixed(3); poke(); if (k === 1) landed(); }
  else if (TR.on) { const k = Math.min(1, (now - TR.t0) / TR.ms), e = k < .5 ? 4 * k ** 3 : 1 - ((-2 * k + 2) ** 3) / 2; cam.position.lerpVectors(TR.p0, TR.p1, e); orb.target.lerpVectors(TR.q0, TR.q1, e); cam.lookAt(orb.target); if (k === 1) { TR.on = false; orb.enabled = !eye(); } poke(); }
  else if (eye()) {
    const out = ground(), f = out ? camp.ground() : F(S.flat), pace = out ? 10 : 6.5, fw = S.real ? 0 : (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), sd = S.real ? 0 : (keys.d ? 1 : 0) - (keys.a ? 1 : 0), tn = (keys.arrowleft ? 1 : 0) - (keys.arrowright ? 1 : 0);
    if (tn) { walk.yaw += tn * dt * 1.7; poke(); }
    if (fw || sd) { walk.path = null; mark.visible = false; const s = Math.sin(walk.yaw), c = Math.cos(walk.yaw), x = cam.position.x + (-s * fw + c * sd) * dt * pace, z = cam.position.z + (-c * fw - s * sd) * dt * pace; if (f.free(x, cam.position.z, cam.position.x, cam.position.z)) cam.position.x = x; if (f.free(cam.position.x, z, cam.position.x, cam.position.z)) cam.position.z = z; out ? spotHere() : roomHere(); poke(); }
    if (walk.path) {
      const q = walk.path[walk.i]; if (!q) { walk.path = null; mark.visible = false; if (walk.free) { walk.free = false; out ? spotHere() : roomHere(); } pins(); }
      else {
        const dx = q[0] - cam.position.x, dz = q[1] - cam.position.z, d = Math.hypot(dx, dz), sp = dt * (out ? (walk.free ? 15 : 26) : 9); if (d <= sp) { cam.position.x = q[0]; cam.position.z = q[1]; walk.i++; } else { cam.position.x += dx / d * sp; cam.position.z += dz / d * sp; }
        if (!dn && !walk.free && d > .3) turn(Math.atan2(-dx, -dz), dt * 4.5);
      } poke();
    } else if (walk.look && !dn) { const a = Math.atan2(-(walk.look[0] - cam.position.x), -(walk.look[1] - cam.position.z)); if (Math.abs(turn(a, dt * 4)) < .01) walk.look = null; walk.pitch += ((S.view === 'deck' ? -.3 : out ? -.05 : -.12) - walk.pitch) * dt * 3; poke(); }
    if (out) { const y = f.height(cam.position.x, cam.position.z) + 5.4, d = y - cam.position.y; if (Math.abs(d) > .005) { cam.position.y += d * Math.min(1, dt * 9); poke(); } if (Math.hypot(cam.position.x - sun.target.position.x, cam.position.z - sun.target.position.z) > 70) aimSun(); }
    cam.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
  } else orb.update();
  if (dirty > 0) { dirty--; dome.position.copy(cam.position); ball.position.copy(cam.position); R.render(S.real ? realS : scene, cam); placePins(); const d = cam.getWorldDirection(tv); $('#needle').setAttribute('transform', `rotate(${(-Math.atan2(d.x, -d.z) * 180 / Math.PI).toFixed(1)})`); }
}
function turn(a, k) { let d = (a - walk.yaw) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; walk.yaw += d * Math.min(1, k); return d; }

// ---------- start
bar(20);
const pic = u => new Promise((ok, no) => new THREE.TextureLoader().load(`img/${u}.jpg`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); ok(t); }, undefined, no));
Promise.all(['site', 'map-in', 'map-near', 'map-far'].map(pic)).then(async ([a, inn, near, wide]) => {
  bar(60); await new Promise(r => setTimeout(r, 30));
  camp = makeCampus({ site: a, inn, near, far: wide }); scene.add(camp.root); size(); light(); const [p, q, mn, mx] = poses(); cam.position.copy(p); orb.target.copy(q); orb.minDistance = mn; orb.maxDistance = mx; ui(); pins(); bar(90);
  const fl = !location.hash && !calm && firstVisit(); let up = Promise.resolve();
  if (fl) up = arrive(p.clone(), q.clone(), 6800); requestAnimationFrame(tick); await fromHash(); if (S.view === 'site' && !calm && !fl) { cam.position.copy(p).multiplyScalar(1.35); fly(p, q, 2400); }
  setTimeout(() => { bar(100); $('#load').style.opacity = 0; setTimeout(() => { $('#load').hidden = true; up.then(hints); }, 600); }, 200); window.__ready = 1; await up; setTimeout(async () => { if (!flats.M1) { await getFlat('M', 1); await getFlat('M', 2); light(); } }, 2500); // have the first flat ready
}).catch(e => { console.error(e); fail('The site plan did not load. Check the connection and reload the page.'); });
addEventListener('resize', size); addEventListener('hashchange', () => { if (!location.hash) go('site', { spot: null }); else fromHash(); });
if (location.hostname === '127.0.0.1') window.__d = { S, go, cam, walk, flats, L, light, R, poke, orb, camp: () => camp, ar: () => AR };
