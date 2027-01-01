// The opening shot: from above the clouds down to the towers, in the live 3D model.
import * as THREE from 'three';
const ss = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, BASE = 4300, TOP = 5600;

function puffs() { // four soft cloud shapes on one sheet: r = brightness, a = density
  const N = 512, h = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, G = Array.from({ length: 65 * 65 }, r);
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, k) => G[((k % 64 + 64) % 64) * 65 + (p % 64 + 64) % 64]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); };
  const f = (x, y) => n(x, y) * .5 + n(x * 2.1, y * 2.1) * .26 + n(x * 4.3, y * 4.3) * .14 + n(x * 8.7, y * 8.7) * .07 + n(x * 17, y * 17) * .03;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (x / h | 0) * 17 + (y / h | 0) * 31, u = (x % h) / h * 2 - 1, v = (y % h) / h * 2 - 1, q = f(u * 2.4 + o + 9, v * 2.4 + o * 2 + 9), d = Math.hypot(u, v * 1.15), a = ss((1 - d) * 1.15 + (q - .5) * 1.9, .12, .95) * ss(1 - Math.max(Math.abs(u), Math.abs(v)), 0, .12), up = f(u * 2.4 + o + 9, (v - .13) * 2.4 + o * 2 + 9), k = (y * N + x) * 4;
    I.data[k] = I.data[k + 1] = I.data[k + 2] = 255 * THREE.MathUtils.clamp(.62 - v * .2 + (q - up) * 2.2, 0, 1); I.data[k + 3] = 255 * a;
  }
  g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = false; return t;
}

export function makeArrival(target, home, fogColor) {
  let s = 23; const r = () => (s = s * 16807 % 2147483647) / 2147483647, P = [];
  const clump = (x, z, R, n) => { const y = lerp(BASE, BASE + 500, r()); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, k = 1 - d / R; P.push([x + Math.cos(a) * d, y + k * r() * (TOP - BASE) * .9, z + Math.sin(a) * d * .8, lerp(.45, 1, k) * R * (.55 + r() * .4), r() * 4 | 0, r() * 1.2 - .6]); } };
  for (let i = 0; i < 130; i++) { const a = r() * 6.283, d = 1800 + Math.pow(r(), .75) * 30000; clump(target.x + Math.cos(a) * d, target.z + Math.sin(a) * d, 1100 + r() * 1500 + d * .06, 7); }
  { const o = home.clone().sub(target), a = Math.atan2(o.x, o.z) + .55; for (let i = 0; i < 9; i++) { const d = 2600 + r() * 5200, b = a + (r() - .5) * 1.1; clump(target.x + Math.sin(b) * d, target.z + Math.cos(b) * d, 1300 + r() * 900, 8); } } // some right in the way, to fall through
  const n = P.length, g = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('A', A); g.setAttribute('B', B); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: puffs() }, haze: { value: fogColor.clone().convertLinearToSRGB() }, all: { value: 1 } },
    vertexShader: 'attribute vec4 A;attribute vec2 B;varying vec2 q,w;varying float dist,hgt;void main(){vec4 c=viewMatrix*vec4(A.xyz,1.);float s=sin(B.y),k=cos(B.y);vec2 p=mat2(k,s,-s,k)*position.xy;c.xy+=p*A.w*vec2(1.,.72);q=position.xy*.5+.5;w=(q*.97+.015+vec2(mod(B.x,2.),floor(B.x/2.)))*.5;dist=-c.z;hgt=p.y;gl_Position=projectionMatrix*c;}',
    fragmentShader: 'uniform sampler2D t;uniform vec3 haze;uniform float all;varying vec2 q,w;varying float dist,hgt;void main(){vec4 c=texture2D(t,w);float l=smoothstep(.1,.95,c.r*.75+hgt*.18+.16);vec3 k=mix(vec3(.70,.77,.86),vec3(1.,.995,.98),l);k=mix(k,haze,smoothstep(12000.,46000.,dist)*.8);float a=c.a*.9*smoothstep(150.,1500.,dist)*all;if(a<.004)discard;gl_FragColor=vec4(k,a);}' });
  const clouds = new THREE.Mesh(g, m); clouds.frustumCulled = false; clouds.renderOrder = 20;
  const sort = c => { for (const p of P) p.d = (p[0] - c.x) ** 2 + (p[1] - c.y) ** 2 + (p[2] - c.z) ** 2; P.sort((a, b) => b.d - a.d); P.forEach((p, i) => { A.setXYZW(i, p[0], p[1], p[2], p[3]); B.setXY(i, p[4], p[5]); }); A.needsUpdate = B.needsUpdate = true; };
  // path: the distance shrinks evenly on a log scale, so the zoom feels steady; it ends exactly on the home view
  const off = home.clone().sub(target), R1 = off.length(), e1 = Math.asin(off.y / R1), a1 = Math.atan2(off.x, off.z), R0 = 27000;
  const pose = (k, pos) => { const e = k * k * k * (k * (k * 6 - 15) + 10) * .55 + ss(k, 0, 1) * .45, R = Math.exp(lerp(Math.log(R0), Math.log(R1), e)), el = lerp(lerp(.27, 1.0, ss(e, 0, .48)), e1, ss(e, .45, 1)), az = a1 + .9 * (1 - ss(e, 0, 1)); pos.set(target.x + R * Math.cos(el) * Math.sin(az), target.y + R * Math.sin(el), target.z + R * Math.cos(el) * Math.cos(az)); m.uniforms.all.value = 1 - ss(e, .72, .86); return e; };
  return { clouds, pose, sort, mist: y => Math.max(0, 1 - Math.abs(y - (BASE + TOP) / 2 - 150) / 850), dispose() { clouds.removeFromParent(); g.dispose(); m.uniforms.t.value.dispose(); m.dispose(); } };
}
