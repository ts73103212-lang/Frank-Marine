import * as THREE from 'three';
const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), N3 = new THREE.Matrix3();
export const ni = g => g.index ? g.toNonIndexed() : g;
const cache = {}; const geo = (k, f) => (cache[k] ??= ni(f()));
/** 小さな立体を集めて、色つきの1メッシュにまとめる */
export class Geo {
  constructor(ao = 1.3) { this.p = []; this.n = []; this.c = []; this.ao = ao; }
  add(g, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
    M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), S1.set(sx, sy, sz)); N3.getNormalMatrix(M); C.set(color); const a = g.attributes.position, b = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z); const k = this.ao ? .74 + .26 * Math.min(1, Math.max(0, v.y / this.ao)) : 1; this.c.push(C.r * k, C.g * k, C.b * k); v.fromBufferAttribute(b, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z); } return this;
  }
  /** x,z は中心、y は底 */
  box(w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) { return this.add(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), c, x, y + h / 2, z, w, h, d, rx, ry, rz); }
  cyl(r, h, x, y, z, c, r2 = r, seg = 12, rx = 0, rz = 0, ry = 0) { const k = r2 / (r || 1e-3); return this.add(geo(`c${k.toFixed(2)}_${seg}`, () => new THREE.CylinderGeometry(k, 1, 1, seg)), c, x, rx || rz ? y : y + h / 2, z, r || 1e-3, h, r || 1e-3, rx, ry, rz); }
  ball(r, x, y, z, c, sy = 1, sx = 1, sz = 1, seg = 14) { return this.add(geo('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.ceil(seg * .7))), c, x, y, z, r * sx, r * sy, r * sz); }
  cone(r, h, x, y, z, c, seg = 8) { return this.add(geo('k' + seg, () => new THREE.ConeGeometry(1, 1, seg)), c, x, y + h / 2, z, r, h, r); }
  /** 切妻屋根。棟は z 方向 */
  roof(w, h, d, x, y, z, c, ry = 0) { return this.add(geo('r', () => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; }), c, x, y, z, w, h, d, 0, ry, 0); }
  /** のこぎり屋根 */
  saw(w, h, d, x, y, z, c, ry = 0) { return this.add(geo('w', () => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(-.5, 1); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; }), c, x, y, z, w, h, d, 0, ry, 0); }
  arch(r, d, x, y, z, c, sy = 1) { return this.add(geo('a', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 18, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); return g; }), c, x, y, z, r, r * sy, d); }
  torus(r, t, x, y, z, c, rx = 0, ry = 0) { return this.add(ni(new THREE.TorusGeometry(r, t, 8, 24)), c, x, y, z, 1, 1, 1, rx, ry); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const mesh = (g, m = MAT, cast = true) => { const o = new THREE.Mesh(g instanceof Geo ? g.build() : g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
export const label3d = (text, { fg = '#fff', bg = '', w = 512, h = 96, font = 64 } = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = fg; x.font = `900 ${font}px "Zen Maru Gothic", "Meiryo UI", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4, w - 20); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
export function noise(x, z) { const f = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b; }
export const rand = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
