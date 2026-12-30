// Leafy planting: small textured cards around a core, lit as one soft volume.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
let mat; let s = 23; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
export function leafMat() {
  if (mat) return mat; const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d');
  for (let i = 0; i < 150; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 58 + r() * 42; g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.fillStyle = `hsl(${78 + r() * 22},${14 + r() * 16}%,${l}%)`; g.beginPath(); g.ellipse(0, 0, 13 + r() * 8, 5 + r() * 3, 0, 0, 6.3); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: .42, side: THREE.DoubleSide, roughness: .9 });
  mat.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  return mat;
}
export function clump(n, rx, ry, cy, size, lobes = [[0, 0, 0, 1]]) {
  const out = [], N = new THREE.Vector3(), Y = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const L = lobes[i % lobes.length], a = i * 2.39996, u = 1 - 1.75 * (i + .5) / n, q = Math.sqrt(1 - u * u), k = .72 + r() * .3; N.set(Math.cos(a) * q, u, Math.sin(a) * q);
    const g = new THREE.PlaneGeometry(size, size), d = N.clone().add(new THREE.Vector3(r() - .5, r() * .7, r() - .5).multiplyScalar(1.1)).normalize(); Q.setFromUnitVectors(Y, d); g.rotateZ(r() * 6.3); g.applyQuaternion(Q); g.translate(L[0] + N.x * rx * k * L[3], cy + L[1] + N.y * ry * k * L[3], L[2] + N.z * rx * k * L[3]);
    const m = g.attributes.normal; for (let j = 0; j < 4; j++) { const v = new THREE.Vector3().copy(N); v.y = v.y * .8 + .45; v.normalize(); m.setXYZ(j, v.x, v.y, v.z); } out.push(g);
  }
  return mergeGeometries(out);
}
