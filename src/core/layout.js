import { SLOTS, SITES, LANDS, QUAYS, ROAD, BUILD, slotOf } from './data.js';
// 構内の道。海側の道(R0)・中通り(R1)と、それをつなぐ縦の道。人と物はいちばん短い道を通るので、同じ区間に集まると渋滞する
export const R0 = -12, R1 = -24;
const VX = { 0: [-12, -4, 4, 12], 1: [12, 21.5, 30.5, 40], 2: [-12, -23.5, -34.5, -46], 3: [40, 53.5, 66.5, 82], 4: [-46, -59.5, -72.5, -86] };

function graph(lands) {
  const xs = new Set(), v = new Set();
  for (const l of lands) { for (const x of VX[l]) { xs.add(x); v.add(x); } for (const s of SLOTS) if (s.land === l) xs.add(s.x); for (const k in SITES) if (SITES[k].land === l) xs.add(SITES[k].x); for (const q of QUAYS) if (q.land === l) xs.add(q.x); }
  const X = [...xs].sort((a, b) => a - b), N = {}, E = {};
  const add = (a, b, len) => { const id = a < b ? a + '|' + b : b + '|' + a; E[id] = { id, a, b, len, load: 0, jam: 1 }; (N[a] ??= []).push([b, id, len]); (N[b] ??= []).push([a, id, len]); };
  for (let i = 1; i < X.length; i++) for (const r of [0, 1]) add(`${r}:${X[i - 1]}`, `${r}:${X[i]}`, (X[i] - X[i - 1]) * (r ? 1.04 : 1));
  for (const x of v) add(`0:${x}`, `1:${x}`, 12);
  return { N, E };
}
export const nodePos = n => { const [r, x] = n.split(':'); return { x: +x, z: r === '0' ? R0 : R1 }; };
function dijkstra(N, src, dst) {
  const D = {}, P = {}, open = new Map(); for (const [n, d] of src) { D[n] = d; open.set(n, d); }
  while (open.size) { let u = null, b = 1e9; for (const [n, d] of open) if (d < b) { b = d; u = n; } open.delete(u); for (const [v, id, len] of N[u] || []) { const d = b + len; if (d < (D[v] ?? 1e9) - 1e-6) { D[v] = d; P[v] = [u, id]; open.set(v, d); } } }
  let best = null, bd = 1e9; for (const [n, d] of dst) if ((D[n] ?? 1e9) + d < bd) { bd = D[n] + d; best = n; }
  if (!best) return null; const nodes = [best], edges = []; let u = best; while (P[u]) { edges.unshift(P[u][1]); u = P[u][0]; nodes.unshift(u); }
  return { nodes, edges, stub: 6 };
}
/** 建物・船台の出入口（道の上の点と、そこまでの距離） */
const doorS = s => s.row === 'A' ? [[`0:${s.x}`, 3], [`1:${s.x}`, 3]] : [[`1:${s.x}`, 3]];
const doorX = x => [[`0:${x}`, 3]];

/** 配置から、動線・渋滞・運ぶ速さ(T)を計算する。純粋な関数 */
export function analyze(s) {
  const { N, E } = graph(s.lands), flows = [], on = b => b && b.lv > 0;
  const B = t => s.build.filter(b => b.type === t && on(b)); const one = t => B(t)[0];
  const go = (kind, from, to, w, meta) => { const p = dijkstra(N, from, to); if (!p) return; const f = { kind, w, ...p, ...meta }; flows.push(f); for (const e of p.edges) E[e].load += w; return f; };
  const D = b => doorS(slotOf(b.slot)), sites = Object.keys(s.sites).filter(k => s.sites[k].on), shop = one('shop'), stock = one('stock'), ware = one('ware'), office = one('office'), blocks = B('block');
  const near = (list, x) => list.slice().sort((a, b) => Math.abs(slotOf(a.slot).x - x) - Math.abs(slotOf(b.slot).x - x))[0];
  const k = 1 / Math.max(1, sites.length * .55);
  go('cut', D(stock), D(shop), 3.2 * BUILD.stock.lv[stock.lv - 1].flow, { from: stock.id, to: shop.id });
  for (const b of blocks) go('land', D(shop), D(b), 1.9 / blocks.length, { from: shop.id, to: b.id });
  for (const id of sites) { const b = near(blocks, SITES[id].x); if (b) go('berth', D(b), doorX(SITES[id].x), 1.5 * k * 1.3, { site: id, from: b.id, block: true }); go('berth', D(shop), doorX(SITES[id].x), (b ? .7 : 3) * k * 1.3, { site: id, from: shop.id }); }
  const nq = QUAYS.filter((q, i) => i < BUILD.ware.lv[ware.lv - 1].quay && s.lands.includes(q.land)); for (const q of nq) go('out', D(ware), doorX(q.x), 2 / nq.length, { from: ware.id });
  go('plan', D(office), D(shop), .5, {}); for (const id of sites) go('plan', D(office), doorX(SITES[id].x), .8 * k, { site: id });
  for (const t of ['light', 'power', 'cryo', 'pressure']) { const b = one(t); if (b) { const id = sites.slice().sort((p, q) => SITES[q].size - SITES[p].size)[0]; go('out', D(b), doorX(SITES[id].x), .8, { from: b.id, plant: t }); } }
  const cap = 3.1 * ROAD[s.road.lv].k; let jam = 1;
  for (const id in E) { E[id].jam = Math.max(1, E[id].load / cap); if (E[id].load > 0) jam = Math.max(jam, E[id].jam); }
  const time = f => f.stub + f.edges.reduce((a, e) => a + E[e].len * E[e].jam ** 1.4, 0), T = f => 1.2 / (1 + .034 * time(f));
  for (const f of flows) { f.time = time(f); f.T = Math.min(1, T(f)); }
  const avg = fs => fs.length ? fs.reduce((a, f) => a + f.T * f.w, 0) / fs.reduce((a, f) => a + f.w, 0) : 1;
  const site = {}; for (const id of sites) site[id] = avg(flows.filter(f => f.kind === 'berth' && f.site === id));
  return { flows, edges: Object.values(E), jam, T: { cut: avg(flows.filter(f => f.kind === 'cut')), land: avg(flows.filter(f => f.kind === 'land')), out: avg(flows.filter(f => f.kind === 'out' && !f.plant)), site } };
}
