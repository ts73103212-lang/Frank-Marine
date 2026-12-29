import * as THREE from 'three';
import { Geo, mesh, ss, noise, rand, lerp, MAT } from './geo.js';
export const W = 150, Z0 = -96, Z1 = 92;
const DOCKS = [[60, 16.5, 27], [-66, 15.5, 25]];
export function coast(x) { const a = Math.abs(x); return 1.2 + 66 * ss(87, 116, a) + (noise(x * .11, 3) - .5) * 9 * ss(88, 100, a); }
export function height(x, z) {
  const c = coast(x), a = Math.abs(x), d = c - z; for (const [dx, w, e] of DOCKS) if (Math.abs(x - dx) < w / 2 && z > -11 && z < e) return -3;
  if (d < 0) return Math.max(-4, -.5 + d * .28 - noise(x * .1, z * .1));
  const beach = .6 * ss(0, 3.5, d); let h = beach; const n = noise(x * .06 + 9, z * .06) * .65 + noise(x * .15, z * .15 + 5) * .35;
  h += ss(-50, -92, z) * (5 + 17 * n); h += ss(90, 128, a) * ss(3, 26, d) * (3 + 15 * n); if (a < 90 && z > -40) return .6 * ss(0, 1, d);
  h += ss(-38, -52, z) * 1.2; return h;
}
export function makeTerrain() {
  const g = new THREE.PlaneGeometry(W * 2, Z1 - Z0, 150, 94); g.rotateX(-Math.PI / 2); g.translate(0, 0, (Z0 + Z1) / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const f = g.toNonIndexed(); f.computeVertexNormals(); const q = f.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color(), n = f.attributes.normal;
  for (let i = 0; i < q.count; i += 3) { const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, r = noise(x * .5, z * .5); if (y < -.6) c.set('#c9bd8c'); else if (y < .5) c.set('#ecdcae'); else if (n.getY(i) < .72) c.set('#a59a7d'); else if (y < 3) c.set(r > .5 ? '#9cbf63' : '#92b65b'); else c.set(r > .5 ? '#7ba550' : '#6f9a4a'); const k = .94 + r * .1; for (let j = 0; j < 3; j++) { col[(i + j) * 3] = c.r * k; col[(i + j) * 3 + 1] = c.g * k; col[(i + j) * 3 + 2] = c.b * k; } }
  f.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = mesh(f, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); m.castShadow = false; return m;
}
/** 模型の台: 切り口と、木の机 */
export function makeDesk() {
  const G = new THREE.Group(), g = new Geo(0), w = W * 2 + 8, d = Z1 - Z0 + 8, cz = (Z0 + Z1) / 2; g.box(w, 6, 4, 0, -7, Z0 - 2, '#5b3a22').box(w, 6, 4, 0, -7, Z1 + 2, '#6b4529').box(4, 6, d, -W - 2, -7, cz, '#5b3a22').box(4, 6, d, W + 2, -7, cz, '#5b3a22'); g.box(60, 1.2, 1, 0, -4.4, Z1 + 4.2, '#d9a441');
  const top = document.createElement('canvas'); top.width = top.height = 512; const x = top.getContext('2d'); x.fillStyle = '#8a5a34'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${40 + Math.random() * 40},${20 + Math.random() * 20},8,${.05 + Math.random() * .12})`; x.lineWidth = 1 + Math.random() * 3; const y = Math.random() * 512; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y + Math.random() * 16 - 8, 340, y + Math.random() * 16 - 8, 512, y); x.stroke(); }
  const t = new THREE.CanvasTexture(top); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; const desk = new THREE.Mesh(new THREE.PlaneGeometry(1100, 800), new THREE.MeshLambertMaterial({ map: t })); desk.rotation.x = -Math.PI / 2; desk.position.set(0, -7, 60); desk.receiveShadow = true;
  // 机の上の小物: 三角定規・鉛筆・湯のみ
  g.cyl(1.6, 90, 40, -5, 130, '#e8b23d', 1.6, 6, 0, Math.PI / 2 - .02, .35).cyl(1.6, 7, 85.5, -5, 113.5, '#f3d9b0', .3, 6, 0, -Math.PI / 2, .35); g.cyl(15, 26, -128, -7, 122, '#3f6f8f', 16, 24).cyl(14, 1, -128, 18.4, 122, '#7c9a4a', 14, 24); g.box(120, 1.2, 80, 175, -7, 30, '#f2ead2', .3).box(120, 1.2, 80, 178, -6, 34, '#e9f0f4', .12);
  G.add(mesh(g), desk); return G;
}
export function makeWater() {
  const N = 256, data = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -W + (i + .5) / N * W * 2, z = Z0 + (j + .5) / N * (Z1 - Z0), h = height(x, z); data[(j * N + i) * 4] = 255 * Math.max(0, Math.min(1, -h / 4)); data[(j * N + i) * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(data, N, N); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const u = { uT: { value: 0 }, uD: { value: tex }, uDeep: { value: new THREE.Color('#1c7f96') }, uMid: { value: new THREE.Color('#38a7ae') }, uShal: { value: new THREE.Color('#8fdcc8') }, uF: { value: 1 }, uR: { value: [new THREE.Vector4(), new THREE.Vector4()] } };
  const mat = new THREE.MeshLambertMaterial({ color: '#fff', transparent: true, opacity: .95 }); mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT;uniform sampler2D uD;uniform vec3 uDeep,uMid,uShal;uniform float uF;uniform vec4 uR[2];float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`).replace('vec4 diffuseColor = vec4( diffuse, opacity );', `for(int i=0;i<2;i++){vec4 r=uR[i];if(vW.x>r.x&&vW.x<r.y&&vW.z>r.z&&vW.z<r.w)discard;}vec2 uvw=vec2((vW.x+${W}.)/${W * 2}.,(vW.z-(${Z0}.))/${Z1 - Z0}.);float d=(uvw.x<0.||uvw.x>1.||uvw.y>1.)?1.:texture2D(uD,uvw).r;float n=ns(vW.xz*.35+vec2(uT*.25,uT*.18)),n2=ns(vW.xz*.9-vec2(uT*.3,-uT*.22));vec3 c=mix(uShal,uMid,smoothstep(.03,.3,d));c=mix(c,uDeep,smoothstep(.3,1.,d));c+=(n*.6+n2*.4-.5)*.07;float rl=abs(ns(vW.xz*vec2(.34,1.05)+vec2(uT*.22,uT*.07))-.5);float rp=smoothstep(.035,.0,rl)*smoothstep(.45,.8,ns(vW.xz*.13+vec2(uT*.05,-uT*.03)));c=mix(c,vec3(1.),rp*.38*uF);float sh=sin(d*70.-uT*1.6+n*4.);float fo=smoothstep(.16,.03,d)*smoothstep(.2,.9,sh)*.75;c=mix(c,vec3(1.),fo);vec4 diffuseColor=vec4(c,mix(.72,1.,smoothstep(0.,.25,d)));`); };
  const near = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, Z1 - Z0), mat); near.rotation.x = -Math.PI / 2; near.position.set(0, 0, (Z0 + Z1) / 2); near.receiveShadow = true;
  const far = new THREE.Group(), fm = mat; for (const [w, h, x, z] of [[1600, 900, 0, Z1 + 450], [700, Z1 - Z0 + 700, -W - 350, -150], [700, Z1 - Z0 + 700, W + 350, -150]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fm); m.rotation.x = -Math.PI / 2; m.position.set(x, -.02, z); far.add(m); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1600, 500), new THREE.MeshLambertMaterial({ color: '#7ba550' })); back.rotation.x = -Math.PI / 2; back.position.set(0, 3, Z0 - 250); far.add(back);
  return { near, far, u };
}
const TREE = () => { const a = new Geo(0); a.cyl(.16, .8, 0, 0, 0, '#7a5638', .12, 5); const l = new Geo(0); l.ball(1, 0, 1.75, 0, '#ffffff', 1.05, 1, 1, 7).ball(.7, .55, 1.35, .3, '#e8e8e8', 1, 1, 1, 6); return [a.build(), l.build()]; };
const PINE = () => { const a = new Geo(0); a.cyl(.15, .9, 0, 0, 0, '#6d4d33', .12, 5); const l = new Geo(0); l.cone(1, 1.5, 0, .7, 0, '#e0e0e0', 7).cone(.78, 1.3, 0, 1.5, 0, '#f0f0f0', 7).cone(.5, 1.1, 0, 2.3, 0, '#fff', 7); return [a.build(), l.build()]; };
/** 木と家。家の数は町の元気さで増える */
export function makeTown() {
  const G = new THREE.Group(), R = rand(77), spots = { t: [], p: [], h: [] }, inYard = (x, z) => Math.abs(x) < 90 && z > -38;
  for (let i = 0; i < 2600; i++) { const x = (R() * 2 - 1) * (W - 3), z = Z0 + 3 + R() * (Z1 - Z0 - 6), h = height(x, z); if (h < .55 || inYard(x, z)) continue; const town = z > -66 && Math.abs(x) < 78; if (town && R() < .87) continue; (h > 7 || R() < .3 ? spots.p : spots.t).push([x, h, z, .8 + R() * .8]); if (spots.p.length + spots.t.length > 1050) break; }
  for (let z = -43; z > -66; z -= 4.6) for (let x = -76; x < 77; x += 4.4) { if (R() < .22 || (Math.abs(x) < 3 && z > -58)) continue; const X = x + R() * 1.4 - .7, ZZ = z + R() * 1.2 - .6; spots.h.push([X, height(X, ZZ), ZZ, .85 + R() * .5, R()]); } spots.h.sort((a, b) => Math.hypot(a[0] + 6, (a[2] + 48) * 2) - Math.hypot(b[0] + 6, (b[2] + 48) * 2));
  const o = new THREE.Object3D(), inst = (geo, list, fn, cast = true) => { const m = new THREE.InstancedMesh(geo, MAT.clone(), list.length); list.forEach((s, i) => { o.position.set(s[0], s[1] - .1, s[2]); o.rotation.set(0, 0, 0); o.scale.setScalar(s[3]); fn?.(o, s, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = cast; m.receiveShadow = true; G.add(m); return m; };
  const c = new THREE.Color(), [ta, tl] = TREE(), [pa, pl] = PINE(); inst(ta, spots.t, null, false); const leaf = inst(tl, spots.t, (o, s, i, m) => m.setColorAt(i, c.setHSL(0, 0, .85 + R() * .3))); inst(pa, spots.p, null, false); const pine = inst(pl, spots.p, (o, s, i, m) => m.setColorAt(i, c.set('#4d7d48').multiplyScalar(.85 + R() * .35)));
  const wall = new Geo(.6), roof = new Geo(0); wall.box(2.6, 1.7, 2.2, 0, 0, 0, '#fff').box(.6, .9, .1, .5, 0, 1.12, '#8a6a4c').box(.6, .5, .08, -.6, .8, 1.12, '#5b7f92').box(.08, .5, .7, 1.32, .8, 0, '#5b7f92'); roof.roof(3.1, 1.15, 2.7, 0, 1.65, 0, '#fff');
  const wc = ['#fbf3e2', '#f3e2c5', '#e9efe9', '#f7e6d6'], rc = ['#c65f43', '#d58a4a', '#4e6f93', '#b4503f', '#7a8a5a', '#d9a94b']; const walls = inst(wall.build(), spots.h, (o, s, i, m) => { o.rotation.y = s[4] > .5 ? Math.PI / 2 : 0; m.setColorAt(i, c.set(wc[i % 4])); }), roofs = inst(roof.build(), spots.h, (o, s, i, m) => { o.rotation.y = s[4] > .5 ? Math.PI / 2 : 0; m.setColorAt(i, c.set(rc[(i * 7) % 6])); });
  // 名所: 神社・学校・灯台・小島の鳥居・漁港
  const g = new Geo(1); const y1 = height(-30, -70); g.box(5, 2.2, 4, -30, y1, -70, '#b8412f').roof(7, 2.4, 6, -30, y1 + 2, -70, '#3f4a52').box(.4, 3, .4, -32, y1 - 1, -64, '#d2432f').box(.4, 3, .4, -28, y1 - 1, -64, '#d2432f').box(5.6, .4, .5, -30, y1 + 2, -64, '#d2432f').box(4.6, .3, .4, -30, y1 + 1.2, -64, '#d2432f');
  g.box(16, 4, 4, 34, height(34, -62), -62, '#f7f1e3').box(16.4, .5, 4.4, 34, height(34, -62) + 4, -62, '#7a9bb0').box(1.6, 2, 1.6, 34, height(34, -62) + 4.4, -62, '#f7f1e3').cone(1.5, 1.2, 34, height(34, -62) + 6.4, -62, '#c65f43', 4); for (let i = 0; i < 6; i++) g.box(1.4, 1, .1, 28 + i * 2.4, height(34, -62) + 2.2, -59.95, '#5b8aa3');
  const lx = 112, lz = 58, ly = height(lx, lz); g.cyl(1.9, 11, lx, ly, lz, '#fdfbf4', 1.3, 16).cyl(1.62, 2, lx, ly + 4, lz, '#d2432f', 1.5, 16).cyl(1.9, .4, lx, ly + 11, lz, '#d2432f', 1.9, 16).cyl(1, 1.6, lx, ly + 11.4, lz, '#fff3b0', 1, 12).cone(1.5, 1.2, lx, ly + 13, lz, '#d2432f', 12);
  g.ball(8, -58, -2.8, 62, '#8a8168', .5, 1.2, 1, 10).ball(6, -57, -.6, 61, '#7ba550', .42, 1.1, 1, 10).box(.5, 4, .5, -51, .6, 65, '#d2432f').box(.5, 4, .5, -47, .3, 65, '#d2432f').box(6.4, .5, .6, -49, 4.4, 65, '#d2432f').box(5, .35, .4, -49, 3.3, 65, '#d2432f');
  // 漁協と漁港（西の浜）
  g.box(8, 3, 4, -99, .6, 6, '#eef0e6').roof(4.8, 1.6, 8.6, -99, 3.6, 6, '#3f7f8f', Math.PI / 2).box(26, .7, 1.6, -96, .2, 24, '#b9b2a0', .5).box(1.6, .7, 20, -88, .2, 34, '#b9b2a0', -.2); for (let i = 0; i < 5; i++) { const bx = -93 + i * 2.6, bz = 30 + i * 2.2; g.box(1.3, .7, 3.4, bx, -.1, bz, i % 2 ? '#fff' : '#dfeef2', .4).box(.8, .7, 1, bx, .6, bz - .4, '#4b88a2', .4); }
  G.add(mesh(g)); const grow = f => { const n = Math.floor(spots.h.length * f); walls.count = roofs.count = n; }; grow(.3);
  const LC = { spring: '#f3b6c4', summer: '#79ad4c', autumn: '#d9893b', winter: '#b7ad97' }; return { G, grow, season: s => { leaf.material.color.set(LC[s]); leaf.material.vertexColors = true; }, houses: spots.h, leaf, pine };
}
