// 自動プレイ。人が遊ぶときの判断を、方針ごとに単純化して最後まで回す
import * as G from '../src/core/index.js';
export const STYLES = {
  steady: { reserve: 2.5, own: ['light', 'power'], raise: ['fish', 'inomata', 'town'], borrow: .8, lab: 'safe', policy: 1 },
  own: { reserve: 1.5, own: ['light', 'power', 'cryo', 'pressure'], raise: ['fish', 'town', 'taiyo', 'market'], borrow: 1, lab: 'good', policy: 0 },
  partner: { reserve: 1.5, own: [], raise: ['fish', 'inomata', 'market'], borrow: 1, lab: 'good', policy: 1 },
  bold: { reserve: .5, own: ['cryo'], raise: ['daniele', 'taiyo', 'market'], borrow: 1, lab: 'good', policy: 2 },
  noloan: { reserve: 2, own: ['light'], raise: ['fish', 'town', 'taiyo', 'market'], borrow: 0, lab: 'safe', policy: 1 },
  random: { reserve: 1, own: ['light', 'cryo'], raise: ['fish', 'town', 'market'], borrow: 1, lab: 'safe', policy: 1, rand: 1 },
  naive: { reserve: 1, own: [], raise: ['fish', 'market'], borrow: 1, lab: 'safe', policy: 1, first: 1, nomove: 1 },
};
const GOOD = { boat: { beam: 3.4, plate: 5.5, light: 0 }, shallow: { beam: 4.2, plate: 6, light: 1 }, roll: { beam: 5, top: 4, bal: 1 }, bend: { h: [3, 3, 3, 3, 3], edge: 4, side: 3 }, cold: { mat: 2, ins: 40, shape: 0, reuse: 1 }, dive: { sec: 2, th: 65, rib: 6, tank: 12 } };
export function labPick(s, type, good) { const S = G.SHIPS[type], lab = S.lab, ctx = { type, real: s.flags.tideReal, spec: G.specOf(s, type) }; const c = [good && (GOOD[type] || GOOD[lab]), type === 'shallow' && !s.flags.tideReal ? G.SAFE.shallow0 : G.SAFE[type] || G.SAFE[lab]].filter(Boolean); for (const p of c) { const r = G.LABS[lab].test(p, ctx); if (r.ok) return { params: p, score: r.score, matK: r.matK, look: r.look }; } const r = G.safeDesign(s, type); if (r.ok) return r; throw new Error('lab unsolved ' + type + JSON.stringify(ctx)); }
export function answer(s, st, R) {
  const it = s.queue[0];
  if (it.k === 'scene') { const sc = G.SCENES[it.id], v = typeof sc === 'function' ? sc(s, it.data) : sc; let i = 0; if (v.choices) { const ok = v.choices.map((c, i) => i).filter(i => !v.choices[i].off); if (!ok.length) throw new Error('no choice ' + it.id); if (st.rand) i = ok[Math.floor(R() * ok.length)]; else if (it.id.startsWith('c_') && !st.first) { const need = v.choices.findIndex(c => c.t.includes('徹底的')); if (need >= 0) i = need; else i = ok[Math.floor(R() * 3)]; } else if (it.id === 'howto') i = st.own.length > 2 ? 1 : st.own.length ? 2 : ok[0]; else if (it.id === 'tide') i = st.own.includes('light') ? 0 : 1; else i = ok[0]; } G.resolve(s, i); }
  else if (it.k === 'lab') G.resolve(s, labPick(s, it.type, st.lab === 'good')); else if (it.k === 'launch') { const p = s.projects.find(x => x.id === it.pid); G.resolve(s, G.suggestName(s, p.type)); } else if (it.k === 'agm') G.resolve(s, s.cash > 1500 ? 1 + (st.raise.includes('market') ? 1 : 0) : 0); else if (it.k === 'gameover') { s.over = it.why || 'cash'; s.queue.shift(); } else G.resolve(s);
}
const fund = (s, st, need) => { if (s.cash >= need) return true; const lack = need - s.cash; for (const h of st.raise) { const r = G.raiseInfo(s, h); if (r.can && r.money > lack * .35) { G.raise(s, h); if (s.cash >= need) return true; } } if (st.borrow) { const l = G.loanLimit(s), a = Math.ceil((need - s.cash) / 100) * 100; if (l * st.borrow >= a) { G.borrow(s, a); return true; } } return s.cash >= need; };
export function manage(s, st) {
  const W = G.wages(s) + G.upkeep(s), res = W * st.reserve; s.policy = s.fatigue > 60 ? 0 : st.policy;
  if (!st.nomove && s.jam > 1.8 && s.day > 16 && s.cash > 300 && s.day % 20 === 0) bestMove(s);
  const act = s.projects.filter(p => p.status !== 'done'), sitesOn = Object.keys(s.sites).filter(k => s.sites[k].on).length;
  for (const o of s.offers.slice().sort((a, b) => G.SHIPS[b.type].tier - G.SHIPS[a.type].tier)) {
    const S = G.SHIPS[o.type]; for (const n of G.needs(s, o.type)) if (n.k === 'tech' && !n.soft) { const T = G.TECH[n.id]; if (st.own.includes(n.id)) { if (fund(s, st, G.BUILD[T.own].lv[0].cost + res)) G.construct(s, 'new', T.own); } else G.setTech(s, n.id, 'partner'); }
    const soft = G.needs(s, o.type); if (soft.some(n => !n.soft)) continue; if (soft.some(n => n.k === 'site') && !(s.sites && Object.keys(s.sites).some(k => !s.sites[k].on && G.SITES[k].size >= S.size))) continue;
    if (!o.story && act.filter(p => p.tier >= 1).length >= sitesOn + 1) continue; if (S.tier === 5 && G.lvOf(s, 'design') < 2) continue;
    const mx = G.points(s, o), L = { adv: 0, days: 0, price: 0 }; let k = mx; L.adv = Math.min(2, k, 3 - G.advBase(o)); k -= L.adv; L.price = Math.min(2, k); k -= L.price; G.accept(s, o.id, L); act.push(...s.projects.slice(-o.count));
  }
  const want = []; const c = s.chapter, lv = t => G.lvOf(s, t), up = t => { const b = s.build.find(x => x.type === t); return ['up', b?.id, b]; };
  const need = (t, l) => { const b = s.build.find(x => x.type === t); if (!b) want.push(['new', t]); else if (b.lv < l && !b.left) want.push(['up', b.id]); };
  if (c >= 1 && s.flags.sc_howto) need('block', 1);
  if (c >= 2 && s.built.shallow) { need('shop', 2); if (!s.lands.includes(1)) want.push(['land', 1]); else if (!s.sites.c) want.push(['site', 'c']); need('ware', 2); if (s.crane.lv < 2) want.push(['crane']); need('block', 2); need('design', 1); need('canteen', 1); if (s.road.lv < 1) want.push(['road']); }
  if (c >= 3) { if (!s.lands.includes(2)) want.unshift(['land', 2]); else if (!s.sites.d) want.unshift(['site', 'd']); need('shop', 3); need('ware', 3); if (s.crane.lv < 3) want.push(['crane']); need('block', 3); need('design', 2); if (s.road.lv < 2) want.push(['road']); need('canteen', 2); need('stock', 2); }
  if (c >= 4 && s.ships.some(x => G.SHIPS[x.type].tier === 4)) { if (!s.lands.includes(3)) want.unshift(['land', 3]); else if (!s.sites.f) want.unshift(['site', 'f']); if (s.crane.lv < 4) want.push(['crane']); need('block', 4); need('shop', 4); need('ware', 4); need('design', 3); if (s.road.lv < 3) want.push(['road']); }
  for (const w of want) { if (w[0] === 'crane' && s.crane.left || w[0] === 'road' && s.road.left) continue; const cost = G.buildCost(s, w[0], w[1])?.cost; if (!cost) continue; if (w[0] === 'new' && !G.freeSlots(s).length) continue; if (s.build.filter(b => b.left).length + (s.crane.left ? 1 : 0) >= 2 && w[0] !== 'site' && w[0] !== 'land') break; if (fund(s, st, cost + res)) { const r = G.construct(s, w[0], w[1]); if (r.ok && w[0] === 'new') bestMove(s); } else break; }
  // 人: 満員でない場所があり、全員が働いているなら増やす
  const capNow = act.length ? Object.values(G.SITES).length && Object.keys(s.sites).filter(k => s.sites[k].on && s.projects.some(p => p.site === k)).reduce((a, k) => a + G.SITES[k].cap, 0) + G.cap.block(s) * .7 + G.cap.shop(s) * .6 + G.cap.ware(s) * .6 : 0;
  if (s.idle < 1 && s.w < capNow && s.cash > (W + 200) * 2.2) G.hire(s, Math.min(G.hireMax(s) - (s.hired || 0), Math.ceil(capNow - s.w)));
  if (s.idle > s.w * .45 && s.w > 8 && s.day % 90 === 0) G.hire(s, -Math.floor(s.idle * .3));
}
export function bestMove(s) { const val = () => { const L = G.lay(s); const si = Object.values(L.T.site); return L.T.cut * .8 + L.T.land * (s.build.some(b => b.type === 'block') ? 1 : 0) + si.reduce((a, b) => a + b, 0) / si.length * 1.5 + L.T.out * .6; }; let base = val(), best = null; const sl = G.SLOTS.filter(x => s.lands.includes(x.land)).map(x => x.id); for (const b of s.build) { if (b.left) continue; for (const id of sl) { const o = s.build.find(x => x.slot === id); if (o === b || o?.left) continue; const a = b.slot; b.slot = id; if (o) o.slot = a; const v = val(); if (v > base + .12) { base = v; best = [b.id, id]; } b.slot = a; if (o) o.slot = id; } } if (best && s.cash > 400) return G.move(s, ...best); }
export function run(style, seed, { max = 360 * 40, trace, until } = {}) {
  const st = STYLES[style], s = G.newGame(seed); G.begin(s); let r = seed; const R = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }; const mark = {}; let n = 0;
  while (s.day < max && !s.over && !s.flags.ended) { let g = 0; while (s.queue.length) { if (until?.(s)) return { s, mark }; answer(s, st, R); if (++g > 200) throw new Error('queue loop'); if (s.flags.ended || s.over) break; } if (until?.(s)) break; if (s.day % 3 === 0) manage(s, st); G.tick(s); if (!Number.isFinite(s.cash)) throw new Error('NaN day ' + s.day); for (let c = 1; c <= 5; c++) if (s.chapter >= c && mark[c] == null) mark[c] = s.day; if (trace && s.day % trace === 0) console.log(G.dateText(s.day, 1), 'ch' + s.chapter, G.yen(s.cash), 'T' + s.trust.toFixed(0), 'w' + s.w, 'idle' + s.idle, 'sk' + s.skill.toFixed(0), 'f' + s.fatigue.toFixed(0), 'jam' + (s.jam||0).toFixed(1), 'debt' + G.yen(G.debt(s)), s.projects.map(p => p.type + ':' + p.status + Math.round(G.progress(p) * 100)).join(' '), 'off:' + s.offers.map(o => o.type), 'crane' + s.crane.lv, 'V' + G.yen(G.valuation(s))); }
  return { s, mark };
}
