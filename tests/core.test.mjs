import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../src/core/index.js'; import { run, STYLES, answer, manage } from '../tools/bot.mjs';
const fresh = (seed = 1) => { const s = G.newGame(seed); G.begin(s); s.queue = []; return s; };
const val = L => { const v = Object.values(L.T.site); return v.reduce((a, b) => a + b, 0) / v.length; };

test('最初の並びは渋滞していて、置き場を一度動かすだけで、流れが目に見えて良くなる', () => {
  const s = fresh(), a = G.analyze(s), b = s.build.find(x => x.type === 'stock'); assert.ok(a.jam > 1.8, '最初はひどい渋滞'); const best = Math.max(...G.SLOTS.filter(q => s.lands.includes(q.land) && q.id !== b.slot).map(q => { const c = structuredClone(s), m = c.build.find(x => x.id === b.id), o = c.build.find(x => x.slot === q.id); if (o) o.slot = m.slot; m.slot = q.id; return a.jam - G.analyze(c).jam; })); assert.ok(best > .5, `渋滞の下がり幅 ${best}`);
});
test('契約：前金を増やすと、受け取る時期が早まり、合計は変わらない', () => {
  const s = fresh(), o = s.offers[0]; assert.ok(o, '漁協の注文がある'); const q0 = G.quote(s, o, { adv: 0, days: 0, price: 0 }), q1 = G.quote(s, o, { adv: 1, days: 0, price: 0 }); const sum = t => t.reduce((a, b) => a + b, 0); assert.ok(Math.abs(sum(q0.terms) - 1) < 1e-9 && Math.abs(sum(q1.terms) - 1) < 1e-9); assert.ok(q1.terms[0] + q1.terms[1] + q1.terms[2] > q0.terms[0] + q0.terms[1] + q0.terms[2]); assert.equal(q0.price, q1.price);
});
test('契約の持ち点より多くは交渉できない', () => { const s = fresh(), o = s.offers[0], n = s.offers.length; const r = G.accept(s, o.id, { adv: 3, days: 3, price: 3 }); assert.equal(r.ok, false); assert.equal(s.offers.length, n); });
test('予測は、本物の会社の状態を変えない', () => { const s = fresh(), a = JSON.stringify(s); G.forecast(s, 360); assert.equal(JSON.stringify(s), a); });
test('借りると金庫がふえ、返すと借金がへる', () => { const s = fresh(), c = s.cash, L = G.loanLimit(s); assert.ok(L > 0); G.borrow(s, 500); assert.ok(s.cash >= c + 450 && G.debt(s) >= 500); const n = s.loans.length; assert.ok(G.repay(s, n - 1).ok); assert.equal(s.loans.length, n - 1); assert.equal(G.borrow(s, 1e9).ok, false); });
test('どの試験にも、合格する設計がある（きびしい注文でも）', () => {
  for (const type of Object.keys(G.SHIPS)) { const lab = G.SHIPS[type].lab; if (!lab) continue; const L = G.LABS[lab]; for (const spec of [0, 3, 6]) { const ctx = { type, real: 1, spec }; let n = 7, ok = 0; const R = () => (n = (n * 16807) % 2147483647) / 2147483647; const cand = [G.SAFE[type], G.SAFE[lab], L.def].filter(Boolean); for (let i = 0; i < 6000 && !ok; i++) { const p = cand[i] || Object.fromEntries(L.params.map(a => [a.k, a.type === 'pick' ? Math.floor(R() * a.opts.length) : a.type === 'flag' ? Math.round(R()) : a.type === 'holds' ? Array.from({ length: a.n }, () => Math.floor(R() * (a.max + 1))) : a.min + Math.round(R() * (a.max - a.min) / a.step) * a.step])); if (L.test(p, ctx).ok) ok = 1; } assert.ok(ok, `${type} spec${spec}`); } }
});
test('試験は、理屈どおりに動く', () => {
  const dive = G.LABS.dive, c = { type: 'sub', real: 1, spec: 0 }, thin = dive.test({ sec: 2, th: 40, rib: 4, tank: 12 }, c), thick = dive.test({ sec: 2, th: 80, rib: 4, tank: 12 }, c), box = dive.test({ sec: 0, th: 65, rib: 6, tank: 12 }, c), round = dive.test({ sec: 2, th: 65, rib: 6, tank: 12 }, c); assert.ok(thick.d.crush > thin.d.crush, '厚いほど深くもつ'); assert.ok(round.d.crush > box.d.crush * 1.5, '丸い断面は強い');
  const cold = G.LABS.cold, k = { type: 'lng', real: 1, spec: 0 }; assert.equal(cold.test({ mat: 0, ins: 40, shape: 0, reuse: 1 }, k).ok, false, '普通の鋼は、極低温で割れる'); assert.ok(cold.test({ mat: 2, ins: 45, shape: 0, reuse: 1 }, k).d.bor < cold.test({ mat: 2, ins: 20, shape: 0, reuse: 1 }, k).d.bor, '断熱が厚いほど、気化がへる');
});
test('途中で保存して読み直しても、その先がまったく同じになる', () => {
  const st = STYLES.steady; let r = 5; const R = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }; const go = (s, days) => { const end = s.day + days; while (s.day < end && !s.over) { let g = 0; while (s.queue.length && g++ < 100) answer(s, st, R); if (s.day % 3 === 0) manage(s, st); G.tick(s); } return s; };
  const a = go(run('steady', 3, { until: s => s.day >= 400 && !s.queue.length }).s, 0), b = JSON.parse(JSON.stringify(a)); const r0 = r; go(a, 500); r = r0; go(b, 500); assert.equal(JSON.stringify(b), JSON.stringify(a));
});
for (const [style, seed] of [['steady', 11], ['own', 12], ['partner', 13], ['bold', 14], ['noloan', 15], ['random', 16], ['naive', 17]]) test(`一周：方針「${style}」で、結末まで行ける`, () => { const { s } = run(style, seed); assert.ok(!s.over, '倒産 ' + s.over); assert.ok(s.flags.ended, '結末に着く'); assert.ok(s.ships.some(x => x.type === 'lng') && s.ships.some(x => x.type === 'sub'), 'LNG船と潜水艦を引き渡した'); assert.ok(s.day / 360 < 14); });
test('お金を使いきると、会社は人手にわたる（負けがある）', () => { const s = fresh(); s.cash = -9e5; let n = 0; while (n++ < 400 && !s.over) { if (s.queue[0]?.k === 'gameover') { s.over = 1; break; } if (s.queue.length) { const it = s.queue[0]; G.resolve(s, it.k === 'scene' ? Math.max(0, ((typeof G.SCENES[it.id] === 'function' ? G.SCENES[it.id](s, it.data) : G.SCENES[it.id]).choices || []).length - 1) : undefined); continue; } G.tick(s); s.cash = Math.min(s.cash, -9e5); } assert.ok(s.over); });
test('結末のあとも10年つづけられ、特別仕様の設計はすべて源さんでも作れる', () => {
  const { s } = run('partner', 21), st = STYLES.partner; let r = 9; const R = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }; while (s.queue.length) G.resolve(s); const d0 = s.day, n0 = s.ships.length;
  while (s.day < d0 + 3600 && !s.over) { let g = 0; while (s.queue.length && g++ < 200) answer(s, st, R); if (s.day % 3 === 0) manage(s, st); G.tick(s); } assert.ok(!s.over); assert.ok(s.ships.length > n0 + 10);
  for (const type of ['lng', 'sub']) for (let spec = 0; spec <= 6; spec++) assert.ok(G.safeDesign({ ...s, projects: [{ type, spec }] }, type).ok, type + spec);
});
