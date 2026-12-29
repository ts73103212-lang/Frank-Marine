import { MONTH, YEAR, WAGE, SHIPS, TRUST_NEED, TRUST_CAP, BUILD, CRANE, ROAD, POLICY, LANDS, SLOTS, SITES, TECH, HOLDERS, SHIP_NAMES, slotOf } from './data.js';
import { analyze } from './layout.js';
import { LABS, SAFE } from './labs.js';

/** 場面(会話・選択)の辞書。story.js と events.js が登録する */
export const SCENES = {};
export const HOOKS = { trial: () => false, trouble() {}, monthly() {}, delivered() {}, chapter() {}, daily() {}, agmLines: () => [] };

// ---- 乱数（保存できるよう state に種を持つ）
export function rnd(s) { let t = (s.rng = (s.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const R = Math.round;

// ---- 暦
export function dateOf(day) { const d = day + 270, y = Math.floor(d / YEAR) + 1, m = Math.floor((d % YEAR) / MONTH) + 1; return { y, m, d: (d % MONTH) + 1, season: m <= 2 || m === 12 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn' }; }
export const dateText = (day, short) => { const t = dateOf(day); return short ? `${t.y}年目${t.m}月` : `${t.y}年目 ${t.m}月${t.d}日`; };
export function yen(v, sign) { const a = Math.abs(R(v)), g = v < 0 ? '−' : sign ? '+' : ''; if (a < 10000) return `${g}${a.toLocaleString()}万円`; const o = a / 10000; return `${g}${o >= 100 ? R(o).toLocaleString() : (R(o * 10) / 10).toLocaleString()}億円`; }

// ---- はじまり
export function newGame(seed = 20261229) {
  const s = {
    v: 1, seed, rng: seed | 0, day: 0, cash: 1500, trust: 10, w: 5, skill: 42, fatigue: 22, policy: 1, chapter: 1, flags: {}, goals: {},
    lands: [0], build: [{ id: 1, type: 'office', lv: 1, slot: '0A0' }, { id: 2, type: 'shop', lv: 1, slot: '0A-8' }, { id: 3, type: 'stock', lv: 1, slot: '0A8' }, { id: 4, type: 'ware', lv: 1, slot: '0B0' }],
    sites: { a: { on: 1 } }, crane: { lv: 1 }, road: { lv: 0 }, landJobs: [], nid: 10, loans: [], holders: { family: 85, fish: 15 }, sat: { fish: 62 }, tech: {}, partner: {},
    offers: [], projects: [], ships: [], designs: {}, built: {}, notes: [], queue: [], log: [], hist: [], fy: { na0: 0, rev: 0, mat: 0, wage: 0, fix: 0, fee: 0, int: 0, inv: 0, flow: 0 }, fys: [], idle: 0, jam: 2.4, place: {}, short: 0, promise: {}, stat: { late: 0, fail: 0, rework: 0, flower: 0, trouble: 0, solved: 0, maxCash: 1500, minCash: 1500 },
  };
  s.fy.na0 = netAssets(s); return s;
}
// ---- 配置の計算は、配置が変わったときだけ
let cacheKey = '', cacheVal = null;
export function lay(s) { const k = s.lands + '|' + s.road.lv + '|' + s.build.map(b => b.type + b.lv + b.slot).join() + '|' + Object.keys(s.sites).filter(k => s.sites[k].on); if (k !== cacheKey) { cacheKey = k; cacheVal = analyze(s); } return cacheVal; }

export const bld = (s, t) => s.build.find(b => b.type === t);
export const lvOf = (s, t) => { let m = 0; for (const b of s.build) if (b.type === t && b.lv > m) m = b.lv; return m; };
const spec = (s, t) => { const l = lvOf(s, t); return l ? BUILD[t].lv[l - 1] : null; };
export const has = (s, n) => s.notes.includes(n);
export const say = (s, text, icon = 'info') => { if (s.fc) return; s.toasts ??= []; s.toasts.push({ text, icon, d: s.day }); if (s.toasts.length > 30) s.toasts.shift(); };
export const logEv = (s, text, icon = 'star') => { if (!s.fc) s.log.push({ d: s.day, t: text, i: icon }); };
export const push = (s, item) => { if (!s.fc) s.queue.push(item); };
export const scene = (s, id, data = {}) => { if (!s.fc && SCENES[id]) s.queue.push({ k: 'scene', id, data }); };
export const once = (s, id, data) => { if (s.fc || s.flags['sc_' + id]) return false; s.flags['sc_' + id] = s.day + 1; scene(s, id, data); return true; };
export function discover(s, id) { if (s.fc || has(s, id)) return; s.notes.push(id); push(s, { k: 'note', id }); }
export function addTrust(s, v) { s.trust = clamp(s.trust + v, 0, 100); }
export const pay = (s, v, cat) => { s.cash -= v; s.fy[cat] = (s.fy[cat] || 0) + v; if (s.fc) return; s.stat.minCash = Math.min(s.stat.minCash, s.cash); };
export const earn = (s, v, cat = 'rev') => { s.cash += v; s.fy[cat] = (s.fy[cat] || 0) + v; if (!s.fc) s.stat.maxCash = Math.max(s.stat.maxCash, s.cash); };

// ---- 会社の値打ち
export function facValue(s) { let v = 600; for (const b of s.build) { const L = BUILD[b.type].lv; for (let i = 0; i < b.lv; i++) v += L[i].cost || 120; } for (const k in s.sites) if (s.sites[k].on) v += SITES[k].cost || 700; for (let i = 1; i < s.crane.lv; i++) v += CRANE[i].cost; for (let i = 1; i <= s.road.lv; i++) v += ROAD[i].cost; for (const l of s.lands) v += (LANDS[l].cost || 900); return v; }
export const debt = s => s.loans.reduce((a, l) => a + l.left, 0);
export function progress(p) { const S = SHIPS[p.type]; if (p.status === 'done') return 1; const t = p.cutW + p.landW + p.berthW + p.outW || 1; return clamp((p.cut + p.land + p.berth + p.out) / t, 0, 1) * (S ? 1 : 1); }
export const received = p => p.paid.reduce((a, v, i) => a + (v ? p.price * p.terms[i] : 0), 0);
export function netAssets(s) { let v = s.cash + facValue(s) * .8 - debt(s); for (const p of s.projects) v += progress(p) * p.price - received(p) - (p.owe || 0) + (p.matPaid && !p.owe ? p.mat * p.matPaid * (1 - progress(p)) : 0); return v; }
export function avgProfit(s) { const y = s.fys.slice(-2); return y.length ? y.reduce((a, f) => a + f.profit, 0) / y.length : 1200; }
export const backlog = s => s.projects.reduce((a, p) => a + p.price - received(p), 0);
export const valuation = s => R(Math.max(2600 * 1, netAssets(s) * .85 + clamp(avgProfit(s), 0, 1e9) * 2.2 + backlog(s) * .05));
export function loanLimit(s) { const base = Math.max(1600, facValue(s) * .5 + backlog(s) * .16 + Math.max(0, avgProfit(s)) * .8) * (.7 + s.trust / 125) * (s.holders.market ? 1.25 : 1); return Math.max(0, Math.floor((base - debt(s)) / 100) * 100); }
export const raiseInfo = (s, h) => { const H = HOLDERS[h], own = s.holders[h] || 0, can = own + H.step <= H.max + .01 && s.chapter >= H.ch && (s.holders.family - s.holders.family * H.step / 100) > 8 && !(h === 'market' && own) && !(s.flags['ban_' + h]) && !((s.flags['raised_' + h] || -999) > s.day - 150); return { can, pct: H.step, money: R(valuation(s) * H.mult * (H.step / 100) / (1 - H.step / 100) / 10) * 10, own, wait: (s.flags['raised_' + h] || -999) > s.day - 150 }; };

// ---- 設備と人
export const cap = {
  shop: s => spec(s, 'shop').cap, block: s => s.build.filter(b => b.type === 'block' && b.lv).reduce((a, b) => a + BUILD.block.lv[b.lv - 1].cap, 0), ware: s => spec(s, 'ware').cap, quay: s => spec(s, 'ware').quay,
};
export const upkeep = s => R(facValue(s) * .0028 + (s.w > 12 ? s.w * 2.2 : 0));
export const wages = s => R(s.w * WAGE * (1 + s.skill / 500));
export const landShare = (s, type) => { const m = Math.min(lvOf(s, 'block'), s.crane.lv), sh = [0, .3, .55, .72, .84][m] || 0; return Math.min(sh, SHIPS[type].tier === 1 ? .42 : 1); };
export const siteFor = (s, size) => Object.keys(s.sites).filter(k => s.sites[k].on && SITES[k].size >= size);
export const techReady = (s, t) => { const x = s.tech[t]; return !!x && (x.mode === 'partner' || lvOf(s, TECH[t].own) > 0); };
export const techMode = (s, t) => s.tech[t]?.mode;
export const techQ = (s, t) => { const x = s.tech[t]; if (!x) return 60; return x.mode === 'own' ? 66 + Math.min(24, (x.uses || 0) * 8) + (s.trust > 60 ? 4 : 0) : 78; };
/** 最初の「潮待たず漁船」は、まだ軽い部材のことを知らずに造る */
const techOf = (s, type) => type === 'shallow' && !s.flags.tideReal ? [] : SHIPS[type].tech || [];
export const techFee = (s, type) => techOf(s, type).reduce((a, t) => a + (techMode(s, t) === 'own' ? .004 : TECH[t].fee), 0);
export const learn = (s, type) => Math.max(.74, 1 - (has(s, 'jig') ? .1 : .07) * Math.min(4, s.built[type] || 0));
export const prod = s => (.75 + s.skill * .005) * POLICY[s.policy].sp * (s.fatigue > 70 ? .88 : 1);

// ---- 契約
export const LEVERS = { adv: { name: '前金を増やす', min: 0, max: 2 }, days: { name: '納期をのばす', min: -1, max: 2 }, price: { name: '値上げする', min: -2, max: 2 } };
const TERMS = [[0, 0, 0, 1], [.1, .1, .2, .6], [.2, .15, .25, .4], [.3, .2, .25, .25]];
export const advBase = o => (o.adv ?? (SHIPS[o.type].tier === 1 ? 0 : SHIPS[o.type].tier >= 4 ? 1 : 1));
export function points(s, o) { const S = SHIPS[o.type]; return Math.min(4, 1 + Math.floor(Math.max(0, s.trust - TRUST_NEED[S.tier]) / 9) + (s.holders.taiyo ? 1 : 0) + (has(s, 'terms') ? 1 : 0)) + (o.np || 0); }
export function quote(s, o, L = { adv: 0, days: 0, price: 0 }) {
  const S = SHIPS[o.type], used = L.adv + L.days + L.price; const terms = TERMS[clamp(advBase(o) + L.adv, 0, 3)], price = R(o.price * (1 + .04 * L.price) / 10) * 10, days = R(o.days * (1 + .12 * L.days)), fee = R(price * techFee(s, o.type));
  return { terms, price, days, used, max: points(s, o), fee, mat: S.mat * (s.designs[o.type]?.matK || 1), profit: 0 };
}
export function needs(s, type) { const S = SHIPS[type], out = []; if (!siteFor(s, S.size).length) { const coming = Object.keys(s.sites).some(k => !s.sites[k].on && SITES[k].size >= S.size); out.push({ k: 'site', soft: true, t: coming ? '船台を建設中' : ['', '小型', '中型船台', '大型船台', '大ドック'][S.size] + 'がまだない' }); } for (const t of techOf(s, type)) if (!s.tech[t]) out.push({ k: 'tech', id: t, t: `「${TECH[t].name}」の技術が必要` }); else if (!techReady(s, t)) out.push({ k: 'tech', id: t, soft: true, t: `${TECH[t].name}の工場を建設中` }); return out; }

export function makeProject(s, o, q, i) {
  const S = SHIPS[o.type]; return { id: s.nid++, type: o.type, client: o.client || S.client, tier: S.tier, no: i + 1, of: o.count, order: o.id, price: q.price, terms: q.terms, due: o.due != null ? o.due : s.day + R(q.days * (1 + i * .7)), paid: [0, 0, 0, 0], status: 'plan', plan: 0, planW: 0, cut: 0, land: 0, berth: 0, out: 0, cutW: S.cut, landW: 0, berthW: S.asm, outW: S.out, qa: 0, qaw: 0, qo: 0, qow: 0, fix: {}, matPaid: 0, mat: S.mat, fee: q.price * techFee(s, o.type), tp: 0, spec: o.spec || 0, start: s.day, story: o.story };
}
/** いま受けている中で、いちばんきびしい特別仕様 */
export const specOf = (s, type) => Math.max(0, ...s.projects.filter(p => p.type === type).map(p => p.spec || 0));
export function accept(s, oid, L) {
  const o = s.offers.find(x => x.id === oid); if (!o) return no('その話は流れてしまった'); const q = quote(s, o, L); if (q.used > q.max) return no('交渉の持ち点が足りない');
  if (needs(s, o.type).some(n => !n.soft)) return no('先に技術のめどを立てよう');
  const first = s.projects.length + s.ships.length === 0;
  for (let i = 0; i < o.count; i++) { const p = makeProject(s, o, q, i); if (o.dueStep) p.due = o.due; s.projects.push(p); milestone(s, p, 0); }
  s.offers = s.offers.filter(x => x !== o); if (q.terms[0] > 0 && !s.fc) discoverLater(s, 'terms');
  logEv(s, `${o.client || SHIPS[o.type].client}から「${SHIPS[o.type].name}」${o.count > 1 ? o.count + '隻' : ''}を受注（${yen(q.price * o.count)}）`, 'sign'); if (!s.designs[o.type] || (o.spec || 0) > (s.designs[o.type].spec || 0)) push(s, { k: 'lab', type: o.type }); void first; return yes();
}
const discoverLater = (s, id) => { if (!has(s, id)) (s.later ??= []).push([s.day + 3, id]); };
const yes = m => ({ ok: true, msg: m }), no = m => ({ ok: false, msg: m });
const MS = ['契約金', '起工金', '進水金', '引渡し金'];
function milestone(s, p, i) { if (p.paid[i]) return; p.paid[i] = 1; const v = p.price * p.terms[i]; if (v > 0) { earn(s, v); say(s, `${label(p)}の${MS[i]} ${yen(v, 1)}`, 'coin'); } }
export const label = p => p.name || `${SHIPS[p.type].name}${p.of > 1 ? ` ${p.no}番船` : ''}`;

// ---- 建てる
export function buildCost(s, what, id) {
  if (what === 'new') return BUILD[id].lv[0]; if (what === 'up') { const b = s.build.find(x => x.id === id); return b && BUILD[b.type].lv[b.lv]; }
  if (what === 'site') return SITES[id]; if (what === 'crane') return CRANE[s.crane.lv]; if (what === 'road') return ROAD[s.road.lv + 1]; if (what === 'land') return { ...LANDS[id], days: 0 };
}
export const freeSlots = s => SLOTS.filter(x => s.lands.includes(x.land) && !s.build.some(b => b.slot === x.id));
/** 源さんの見立て: いちばん流れの良い空き地 */
export const flowScore = L => { const si = Object.values(L.T.site); return L.T.cut * .8 + L.T.land + (si.reduce((a, b) => a + b, 0) / (si.length || 1)) * 1.6 + L.T.out * .5; };
export function bestSlot(s, type) { let b = null, m = -1; for (const x of freeSlots(s)) { const v = flowScore(analyze({ ...s, build: [...s.build, { id: -1, type, lv: 1, slot: x.id }] })) - (['design', 'canteen', 'office'].includes(type) ? -Math.abs(x.x) * .01 : 0); if (v > m) { m = v; b = x.id; } } return b; }
export const siteOpen = (s, k) => s.lands.includes(SITES[k].land);
export const moveCost = (s, b) => R(Math.max(40, (BUILD[b.type].lv[b.lv - 1]?.cost || 0) * .04));
export function construct(s, what, id, slot) {
  const c = buildCost(s, what, id); if (!c) return no('これ以上は大きくできない'); if (s.cash < c.cost) return no(`資金が足りない（${yen(c.cost)}）`);
  const g = (c.days || 0);
  if (what === 'new') { const same = s.build.filter(b => b.type === id); if (same.length >= (BUILD[id].max || 1)) return no('もう建っている'); const sl = slot || bestSlot(s, id); if (!sl || s.build.some(b => b.slot === sl)) return no('空いている土地がない。土地を広げるか、並べ替えよう'); s.build.push({ id: s.nid++, type: id, lv: 0, slot: sl, to: 1, left: g, total: g }); if (BUILD[id].tech) s.tech[BUILD[id].tech] = { uses: 0, ...(s.tech[BUILD[id].tech] || {}), mode: 'own' }; }
  if (what === 'up') { const b = s.build.find(x => x.id === id); if (b.left) return no('工事中'); b.to = b.lv + 1; b.left = b.total = g; }
  if (what === 'site') { if (s.sites[id]) return no('もうある'); if (!siteOpen(s, id)) return no('先に土地が必要'); s.sites[id] = { on: 0, left: g, total: g }; }
  if (what === 'crane') { if (s.crane.left) return no('工事中'); s.crane.left = s.crane.total = g; } if (what === 'road') { if (s.road.left) return no('工事中'); s.road.left = s.road.total = g; }
  if (what === 'land') { if (s.lands.includes(id)) return no('もう持っている'); s.lands.push(id); logEv(s, `${LANDS[id].name}を手に入れた`, 'land'); }
  pay(s, c.cost, 'inv'); return yes();
}
export function move(s, bid, slot) { const b = s.build.find(x => x.id === bid), o = s.build.find(x => x.slot === slot); if (!b || b.slot === slot) return no(''); if (!s.lands.includes(slotOf(slot).land)) return no('まだうちの土地じゃない'); if (b.left || o?.left) return no('工事中は動かせない'); const c = moveCost(s, b) + (o ? moveCost(s, o) : 0); if (s.cash < c) return no('資金が足りない'); const j0 = lay(s).jam; pay(s, c, 'inv'); if (o) { o.slot = b.slot; o.busy = 5; } b.slot = slot; b.busy = 5; const j1 = lay(s).jam; s.flags.moved = 1; if (j0 > 1.6 && j1 < j0 * .82) discoverLater(s, 'flow'); return yes(`${BUILD[b.type].name}を動かした`); }

// ---- お金の調達
export function borrow(s, amt, emergency) { if (!emergency && amt > loanLimit(s)) return no('枠を超えている'); s.loans.push({ amt, left: amt, rate: emergency ? .1 : clamp(.034 - s.trust * .00018, .012, .04), n: 60, grace: 6, d: s.day, em: !!emergency }); s.cash += amt; if (!s.fc) { s.flags.borrowed = 1; logEv(s, `潮見信用金庫から${yen(amt)}を借りた`, 'bank'); } return yes(); }
export function repay(s, i) { const l = s.loans[i]; if (!l || s.cash < l.left) return no('資金が足りない'); s.cash -= l.left; s.loans.splice(i, 1); return yes('完済した'); }
export function raise(s, h) { const i = raiseInfo(s, h); if (!i.can) return no('いまは頼めない'); const k = 1 - i.pct / 100; for (const x in s.holders) s.holders[x] *= k; s.holders[h] = (s.holders[h] || 0) + i.pct; s.sat[h] = Math.max(s.sat[h] || 0, 64); s.cash += i.money; s.fy.flow += i.money; s.flags['raised_' + h] = s.day; if (h === 'market') addTrust(s, 6); logEv(s, `${HOLDERS[h].name}が株主に（${yen(i.money)}・${i.pct}%）`, 'stock'); return yes(); }
export function buyback(s, h, pct = 5) { const own = s.holders[h] || 0; const x = Math.min(pct, own), c = R(valuation(s) * x / 100 * 1.25); if (s.cash < c) return no(`資金が足りない（${yen(c)}）`); s.cash -= c; s.fy.flow -= c; s.holders[h] -= x; s.holders.family += x; if (s.holders[h] < .5) { s.holders.family += s.holders[h]; delete s.holders[h]; delete s.sat[h]; } return yes(); }
export function hire(s, n) { if (n < 0) { n = Math.min(-n, s.w - 3); if (n <= 0) return no('これ以上は減らせない'); s.w -= n; if (s.sat.town) s.sat.town -= Math.min(20, n * 2); s.fatigue = clamp(s.fatigue + 4, 0, 100); return yes(); } const c = n * 12; if (s.cash < c) return no('資金が足りない'); if ((s.hired || 0) + n > hireMax(s)) return no('今月は、これ以上集まらない'); pay(s, c, 'wage'); const hs = 30 + Math.min(18, s.trust * .3) + (s.holders.town ? 8 : 0); s.skill = (s.skill * s.w + hs * n) / (s.w + n); s.w += n; s.hired = (s.hired || 0) + n; return yes(); }
export const hireMax = s => Math.max(2, R(s.w * .3));
export function setTech(s, t, mode) { if (mode === 'partner') { s.tech[t] = { uses: 0, ...(s.tech[t] || {}), mode: 'partner' }; logEv(s, `${TECH[t].partner}と提携（${TECH[t].name}）`, 'hand'); return yes(); } if (lvOf(s, TECH[t].own)) { s.tech[t].mode = 'own'; return yes(); } return no('先に工場を建てよう'); }

// ---- 1日
const LATE = s => HOOKS.daily(s);
export function tick(s) {
  if (s.queue.length && !s.fc) return false;
  s.day++; const d = s.day, L = lay(s), P = s.projects;
  // 工事
  for (const b of s.build) { if (b.busy) b.busy--; if (b.left > 0 && --b.left <= 0) { b.lv = b.to; b.left = 0; say(s, `${BUILD[b.type].name}が完成`, 'build'); logEv(s, `${BUILD[b.type].name}${b.lv > 1 ? `（${b.lv}段目）` : ''}が完成`, 'build'); s.done = (s.done || 0) + 1; } }
  for (const k in s.sites) { const x = s.sites[k]; if (x.left > 0 && --x.left <= 0) { x.on = 1; say(s, `${SITES[k].name}が完成`, 'build'); logEv(s, `${SITES[k].name}が完成`, 'build'); } }
  for (const [o, T] of [[s.crane, CRANE], [s.road, ROAD]]) if (o.left > 0 && --o.left <= 0) { o.lv++; const n = T === CRANE ? CRANE[o.lv - 1].name : ROAD[o.lv].name; say(s, `${n}が完成`, 'build'); logEv(s, `${n}が完成`, 'build'); }
  // 人の割り当て: 船台 → 艤装 → 先組み → 加工 の順に、入れるだけ入る
  let free = s.w; const room = { shop: cap.shop(s), block: cap.block(s), ware: cap.ware(s) }, use = { shop: 0, block: 0, ware: 0, berth: {}, plan: 0 }, pr = prod(s), M = dateOf(d).m, pol = POLICY[s.policy];
  const jamPen = clamp((L.jam - 1.3) * 5, 0, 12), baseQ = 50 + s.skill * .46 - Math.max(0, s.fatigue - 25) * .32 + pol.q - jamPen;
  const busy = t => (s.build.some(b => b.type === t && b.busy > 0) ? .5 : 1), DQ = [0, 0, 5, 11, 17, 23];
  const rate = s.planRate = 1.1 + (spec(s, 'design')?.rate || 0);
  for (const p of P) if (p.stop > 0) p.stop--;
  const order = P.filter(p => p.status !== 'done' && !p.hold && !(p.stop > 0));
  // 図面
  const pl = order.find(p => p.status === 'plan'); if (pl && !(s.queue.length && s.fc)) { pl.planW ||= [0, 7, 30, 90, 230, 480][pl.tier] * (s.built[pl.type] || pl.no > 1 ? .22 : 1); pl.plan += rate; use.plan = 1; if (pl.plan >= pl.planW && (s.fc || s.cash >= (pl.feePaid ? 0 : pl.fee))) startBuild(s, pl); }
  // 次の船は、前の船の材料が切り終わるまで切り始めない
  const active = order.filter(p => p.status === 'build'), cutting = active.filter(p => p.matPaid); const wip = 1 + s.build.filter(b => b.type === 'block' && b.lv).length;
  if (cutting.filter(p => !p.site).length < wip) { const n = active.find(p => !p.matPaid); const c = n && n.mat * .6; if (n) { if (s.fc || n.credit || s.cash >= c) { setupWork(s, n); if (n.outsrc) pay(s, outCost(s, n), 'fee'); matBuy(s, n, c); n.matPaid = .6; n.started = d; n.wmat = 0; } else { n.wmat = (n.wmat || 0) + 1; if (n.wmat === 1) say(s, `材料代 ${yen(c)}が足りず、${label(n)}に着工できない`, 'warn'); } } }
  const seg = (p, key, W, workers, eq, T, q, lim = 1) => { const amt = Math.min(workers * pr * eq * T / learn(s, p.type), Math.max(0, W * lim - p[key])); p[key] += amt; if (key === 'out') { p.qo = (p.qo * p.qow + q * amt) / (p.qow + amt || 1); p.qow += amt; } else { p.qa = (p.qa * p.qaw + q * amt) / (p.qaw + amt || 1); p.qaw += amt; } };
  const take = (n) => { n = Math.max(0, Math.min(n, free)); free -= n; return n; };
  for (const p of order) {
    const S = SHIPS[p.type], bl = lvOf(s, 'block'), q0 = baseQ - DQ[p.tier] + Math.min(8, (s.built[p.type] || 0) * 2.5);
    if (p.status === 'build' && p.matPaid) {
      const cf = p.cut / p.cutW, lf = p.landW ? p.land / p.landW : 1;
      if (!p.site && cf >= .3 && lf >= (p.landW ? .4 : 0)) { const k = siteFor(s, S.size).filter(k => !P.some(o => o.site === k)).sort((a, b) => (p.type === 'sub' && a === 'g' ? -9 : 0) - (p.type === 'sub' && b === 'g' ? -9 : 0) || SITES[a].size - SITES[b].size)[0]; const c = p.mat * .4 - (p.paid[1] ? 0 : p.price * p.terms[1]); if (k && !s.fc && !p.credit && s.cash < c) { p.wmat = (p.wmat || 0) + 1; if (p.wmat === 1) say(s, `${label(p)}の材料代 ${yen(p.mat * .4)}が足りず、起工できない`, 'warn'); } else if (k) { p.site = k; p.keel = d; milestone(s, p, 1); matBuy(s, p, p.mat * .4); p.matPaid = 1; p.wmat = 0; if (!s.fc) say(s, `${label(p)}が${SITES[k].name}で起工`, 'keel'); } }
      if (p.site) { const lim = Math.min(1, cf + .03, lf + .12), need = p.berth < p.berthW * lim, st = SITES[p.site]; const n = need ? take(st.cap) : 0; use.berth[p.site] = n; const wx = p.site === 'g' ? 1.06 : M === 6 ? .8 : M === 12 || M <= 2 ? .94 : 1; seg(p, 'berth', p.berthW, n, (1 + .16 * (s.crane.lv - 1) + .16 * Math.max(0, bl - 1)) * (has(s, 'pre') ? 1.06 : 1), (L.T.site[p.site] ?? 1) * wx, q0 + (s.crane.lv - 1) * 3 + (p.site === 'g' ? 6 : 0), lim);
        if (has(s, 'early') && p.berth > p.berthW * .35 && p.out < p.outW * .35) { const m = take(Math.min(room.ware, Math.ceil(cap.ware(s) * .5))); room.ware -= m; use.ware += m; seg(p, 'out', p.outW, m, spec(s, 'ware').eq * busy('ware'), L.T.out, q0 + 4, .35); }
        if (p.berth >= p.berthW - 1e-6) { p.status = 'launch'; push(s, { k: 'launch', pid: p.id }); if (s.fc) launch(s, p, ''); } }
    } else if (p.status === 'outfit') { const n = take(room.ware); room.ware -= n; use.ware += n; seg(p, 'out', p.outW, n, spec(s, 'ware').eq * busy('ware'), L.T.out, q0 + (lvOf(s, 'ware') - 1) * 3); if (p.out >= p.outW - 1e-6) toInspect(s, p); }
    else if (p.status === 'afloat') { if (P.filter(o => ['outfit', 'rework'].includes(o.status)).length < cap.quay(s)) p.status = 'outfit'; }
    else if (p.status === 'rework') { const n = take(Math.min(room.ware, 3 * p.tier)); room.ware -= n; use.ware += n; if (n > 0 && --p.wait <= 0) toInspect(s, p, true); }
  }
  for (const p of order) if (p.status === 'build' && p.matPaid) {
    const bl = Math.max(1, lvOf(s, 'block')), q0 = baseQ - DQ[p.tier] + Math.min(8, (s.built[p.type] || 0) * 2.5), cf = p.cut / p.cutW;
    if (p.landW && p.land < p.landW * Math.min(1, cf + .05)) { const n = take(room.block); room.block -= n; use.block += n; seg(p, 'land', p.landW, n, BUILD.block.lv[bl - 1].eq * busy('block'), L.T.land, q0 + bl * 3, Math.min(1, cf + .05)); }
    if (p.cut < p.cutW) { const n = take(room.shop); room.shop -= n; use.shop += n; seg(p, 'cut', p.cutW, n, spec(s, 'shop').eq * busy('shop') * busy('stock'), L.T.cut, q0 + (lvOf(s, 'shop') - 1) * 3); }
  }
  s.idle = free; s.place = use; s.jam = L.jam;
  // 手の空いた人は、漁船の修理で日銭をかせぐ
  const rep = Math.min(free, 4 + s.trust * .12 + (s.holders.fish > 20 ? 3 : 0)); if (rep > 0) earn(s, rep * .85);
  // 疲れと腕前
  const can = spec(s, 'canteen')?.rest || 0, load = 1 - free / Math.max(1, s.w), target = clamp([6, 26, 88][s.policy] * (.35 + .65 * load) + L.jam * 4 - can * (s.policy === 2 ? .8 : 1), 0, 100); s.fatigue += (target - s.fatigue) * (target > s.fatigue ? .016 : .04);
  s.skill = clamp(s.skill + (.011 + can * .0006) * load * (1 - s.skill / 100) * (s.fatigue > 70 ? .4 : 1) * 1.6, 0, 96);
  if (s.later?.length) { const go = s.later.filter(x => x[0] <= d); if (go.length) { s.later = s.later.filter(x => x[0] > d); for (const x of go) discover(s, x[1]); } }
  if (d % MONTH === 0) month(s);
  if (!s.fc) { daily(s); LATE(s); }
  return true;
}
/** 材料を買う。ツケなら、引き渡しのときに6%増しで払う */
function matBuy(s, p, c) { if (p.credit) p.owe = (p.owe || 0) + c * 1.06; else pay(s, c, 'mat'); }
export function cancel(s, p) { const back = received(p); pay(s, back, 'fee'); s.projects = s.projects.filter(x => x !== p); addTrust(s, -4 - p.tier); logEv(s, `${SHIPS[p.type].name}の注文を返上した`, 'warn'); if (p.story && ['cape', 'lng', 'sub', 'taka', 'wata', 'tide', 'first'].includes(p.story)) addOffer(s, p.type, { count: 1, story: p.story, until: 99999, np: 1 }); }
function startBuild(s, p) { const S = SHIPS[p.type], k = s.designs[p.type]?.matK || 1; p.status = 'build'; if (!p.cheap) p.mat = S.mat * k; if (p.fee && !p.feePaid) { p.feePaid = 1; pay(s, p.fee, 'fee'); } for (const t of techOf(s, p.type)) if (s.tech[t]) s.tech[t].uses = (s.tech[t].uses || 0) + 1; setupWork(s, p); }
/** 仕事の分け方は、材料を切り始めるときの設備で決まる */
function setupWork(s, p) { const S = SHIPS[p.type], sh = landShare(s, p.type), o = p.outsrc ? .62 : 1; p.share = sh; p.cutW = S.cut * (p.outsrc ? .6 : 1); p.landW = S.asm * sh * o; p.berthW = S.asm * (1 - sh) * o + S.asm * .03; }
export const outCost = (s, p) => R(SHIPS[p.type].price * .115 * (s.holders.inomata ? .7 : 1));
export const canOut = p => (p.status === 'plan' || (p.status === 'build' && !p.matPaid)) && p.tier <= 3;
export function launch(s, p, name) { p.name = name || p.name || label(p); p.status = 'afloat'; p.launched = s.day; const site = p.site; p.site = null; p.from = site; milestone(s, p, 2); if (s.fc) return; logEv(s, `「${p.name}」（${SHIPS[p.type].name}）が進水`, 'launch'); if (p.share > 0) discoverLater(s, p.tier >= 2 && p.share >= .5 ? 'block' : 'pre'); if (p.share >= .7) discoverLater(s, 'grand'); if (p.tier >= 2) discoverLater(s, 'early'); if (s.projects.filter(o => o.site).length >= 2) discoverLater(s, 'para'); }

// ---- 検査
export const ITEMS = { leak: '水もれと溶接', stab: '船の安定', finish: '仕上がり', fit: '寸法の正しさ', paper: '図面と書類', strength: '船体の強さ', vib: '音と揺れ', special: '特別試験' };
export const TIER_ITEMS = [[], ['leak', 'stab'], ['leak', 'stab', 'finish'], ['leak', 'stab', 'finish', 'fit', 'paper'], ['leak', 'stab', 'finish', 'fit', 'paper', 'strength', 'vib'], ['leak', 'stab', 'finish', 'fit', 'paper', 'strength', 'vib', 'special']];
export const PASS = [0, 60, 66, 71, 74, 77];
export function scoreItems(s, p) {
  const ds = s.designs[p.type]?.score ?? 60, act = s.projects.filter(o => o.status !== 'done').length, bl = lvOf(s, 'block'), tq = (SHIPS[p.type].tech || []).map(t => techQ(s, t)), tavg = tq.length ? tq.reduce((a, b) => a + b, 0) / tq.length : 68;
  const v = { leak: p.qa + 4, stab: ds, finish: p.qo + 2, fit: p.qa + bl * 2.5 + (has(s, 'fit') ? 6 : 0), paper: 52 + (spec(s, 'design')?.paper || 0) + s.skill * .12 - Math.max(0, act - 3) * 2.5 + (has(s, 'fail') ? 5 : 0), strength: (ds + p.qa) / 2 + 3, vib: (tavg + p.qo) / 2 + 3, special: ds * .5 + tavg * .5 };
  const o = {}; for (const i of TIER_ITEMS[p.tier]) o[i] = v[i] + (p.fix[i] || 0) + (p.fixAll || 0); return o;
}
export function toInspect(s, p, re) { if (!s.fc && HOOKS.trial(s, p)) return; p.status = 'inspect'; const sc = scoreItems(s, p), need = PASS[p.tier] + (p.spec || 0) * 1.5; const res = Object.entries(sc).map(([k, v]) => { const x = v + (rnd(s) * 6 - 3); return { k, v: R(x), need, ok: s.fc || x >= need }; }); const it = { k: 'inspect', pid: p.id, res, re: !!re }; if (s.fc) { deliver(s, p, res); return; } push(s, it); }
export function inspectDone(s, it) {
  const p = s.projects.find(x => x.id === it.pid), bad = it.res.filter(r => !r.ok); if (!bad.length) return deliver(s, p, it.res);
  p.tries = (p.tries || 0) + 1; s.stat.fail += bad.length; s.stat.rework++; for (const b of bad) p.fix[b.k] = (p.fix[b.k] || 0) + 13; const c = R(p.mat * .012 * bad.length); pay(s, c, 'mat'); p.status = 'rework'; p.wait = R([0, 4, 7, 10, 14, 18][p.tier] * (.6 + .4 * bad.length)); if (p.tier > 1) addTrust(s, -.5 * bad.length); if (s.stat.fail >= 3) discoverLater(s, 'fail');
}
function deliver(s, p, res) {
  p.status = 'done'; p.end = s.day; milestone(s, p, 3); if (p.owe) { pay(s, p.owe, 'mat'); p.owe = 0; } const late = Math.max(0, s.day - p.due); if (late > 0) { const f = R(p.price * Math.min(.12, late * .0008)); pay(s, f, 'fee'); }
  s.built[p.type] = (s.built[p.type] || 0) + 1; s.projects = s.projects.filter(x => x !== p); if (s.fc) return;
  const m = res.reduce((a, r) => a + r.v - r.need, 0) / res.length, g = m >= 18 ? 'S' : m >= 11 ? 'A' : m >= 5 ? 'B' : 'C'; const cl = clamp((TRUST_CAP[p.tier] - s.trust) / 14, .08, 1), tg = [0, 4, 6, 7.5, 9, 11][p.tier] * { S: 1.5, A: 1.2, B: 1, C: .75 }[g] * cl * (late > 30 ? .3 : late > 0 ? .7 : 1.1);
  addTrust(s, tg); if (late > 0) s.stat.late++; if (g === 'S') s.stat.flower++; const rec = { id: p.id, name: p.name, type: p.type, d: s.day, g, late, q: R(m), price: p.price, client: p.client, days: s.day - p.start, berth: p.launched - p.keel, share: p.share, design: s.designs[p.type]?.look, site: p.from, spec: p.spec }; s.ships.push(rec); logEv(s, `「${p.name}」を${p.client}に引き渡し（評価${g}）`, 'ship'); push(s, { k: 'deliver', rec, trust: tg }); if (s.built[p.type] === 3) discoverLater(s, 'jig'); HOOKS.delivered(s, p, rec);
}

// ---- 1か月・1年
function month(s) {
  const w = wages(s), u = upkeep(s); pay(s, w, 'wage'); pay(s, u, 'fix'); s.hired = 0; let it = 0;
  for (const l of s.loans) { const i = l.left * l.rate / 12; it += i; if (l.grace > 0) l.grace--; else { const pr = Math.min(l.left, l.amt / l.n); l.left -= pr; s.cash -= pr; } } if (it) pay(s, it, 'int'); s.loans = s.loans.filter(l => l.left > 1);
  if (s.cash < 0 && !s.fc) { pay(s, -s.cash * .012, 'int'); }
  if (s.fc) return;
  s.hist.push([s.day, R(s.cash), R(s.trust * 10) / 10, s.w, s.ships.length, R(valuation(s))]);
  if (s.day % YEAR === 180) closeYear(s);
  offers(s); HOOKS.monthly(s);
}
function closeYear(s) { const na = netAssets(s), f = s.fy, profit = R(na - f.na0 - f.flow); const y = { ...f, d: s.day, profit, cash: R(s.cash), w: s.w, trust: R(s.trust) }; s.fys.push(y); push(s, { k: 'agm', i: s.fys.length - 1 }); s.fy = { na0: na, rev: 0, mat: 0, wage: 0, fix: 0, fee: 0, int: 0, inv: 0, flow: 0 }; }
export const DIV = [{ name: '見送る', k: 0 }, { name: 'ひかえめ', k: .1 }, { name: 'ふつう', k: .25 }, { name: '奮発する', k: .45 }];
const WANT = { fish: [-1, 5, 8, 10], inomata: [-5, 3, 8, 11], town: [-1, 4, 7, 9], taiyo: [-12, -3, 7, 14], daniele: [-14, -8, 2, 9], market: [-14, -3, 7, 14] };
/** 株主総会。配当の選択で満足度が変わる */
export function agmPreview(s, i, k) { const y = s.fys[i], prev = s.fys[i - 1], grow = prev ? (y.profit - prev.profit) / Math.max(800, Math.abs(prev.profit)) : .2, cost = R(Math.max(0, y.profit) * DIV[k].k), ch = {}; for (const h in s.sat) { let v = WANT[h][k]; if (y.profit <= 0) v -= 3; if (['taiyo', 'market', 'daniele'].includes(h)) v += clamp(grow * 12, -10, 10); if (h === 'town') v += clamp((y.w - (prev?.w || 5)) * .8, -12, 8); if (h === 'fish' && s.flags.tideKept) v += 3; ch[h] = R(v); } return { cost, ch, grow }; }
export function agmDone(s, i, k) { const a = agmPreview(s, i, k); if (a.cost > 0) { s.cash -= a.cost; s.fy.flow -= a.cost; s.flags.div = (s.flags.div || 0) + a.cost; } for (const h in a.ch) s.sat[h] = clamp(s.sat[h] + a.ch[h], 0, 100); s.fys[i].div = a.cost; const out = Object.keys(s.sat).reduce((t, h) => t + s.holders[h], 0), av = Object.keys(s.sat).reduce((t, h) => t + s.sat[h] * s.holders[h], 0) / (out || 1); s.flags.satAvg = av; if (s.holders.family < 50 && av < 36) scene(s, 'motion', { av: R(av) }); else if (av < 40 && Object.keys(s.sat).length) scene(s, 'grumble', {}); }

// ---- 引き合い
export function offers(s) {
  s.offers = s.offers.filter(o => o.story || o.until > s.day); const free = s.offers.filter(o => !o.story).length; if (s.chapter === 1 && !s.flags.ch1done) return; const max = s.chapter >= 4 ? 4 : 3; if (free >= max) return;
  const ok = Object.keys(SHIPS).filter(t => { const S = SHIPS[t]; if (S.tier > s.chapter || TRUST_NEED[S.tier] > s.trust || s.offers.some(o => o.type === t)) return false; if (t === 'shallow' && !s.flags.tideKept) return false; if (S.tier < s.chapter - 2 && S.tier < 4) return false; if ((t === 'lng' || t === 'sub') && !s.built[t] && !s.flags.ended) return false; if (t === 'cape' && !s.lands.includes(3)) return false; return true; }); if (!ok.length) return;
  const n = free === 0 ? 2 : rnd(s) < .75 ? 1 : 0;
  for (let i = 0; i < n; i++) { const c = ok.filter(t => !s.offers.some(o => o.type === t)); if (!c.length) return; const w = c.map(t => (SHIPS[t].tier === s.chapter ? 3 : SHIPS[t].tier === s.chapter - 1 ? 2 : .7)); let r = rnd(s) * w.reduce((a, b) => a + b, 0), t = c[0]; for (let j = 0; j < c.length; j++) if ((r -= w[j]) <= 0) { t = c[j]; break; } addOffer(s, t); }
}
export function addOffer(s, type, x = {}) { const S = SHIPS[type], k = .95 + rnd(s) * .12, n = x.count || (S.tier === 1 ? 1 + Math.floor(rnd(s) * 3) : S.tier <= 3 && rnd(s) < .35 ? 2 : 1), sp = x.spec ?? (s.flags.ended && S.tier === 5 ? Math.min(6, 1 + (s.built[type] || 0)) : 0); const o = { id: s.nid++, type, count: n, price: R(S.price * k * (1 + sp * .06) / 10) * 10, days: R(S.days * (.98 + rnd(s) * .14)), until: s.day + 75, spec: sp, client: S.client, ...x }; s.offers.push(o); return o; }

// ---- 毎日の見張り
function daily(s) {
  for (const p of s.projects) { const bf = p.berth / p.berthW, of = p.out / p.outW; if (p.status === 'build' && p.site && p.tp < 1 && bf > .45) { p.tp = 1; HOOKS.trouble(s, p, 0); } else if (p.status === 'outfit' && p.tp < 2 && of > .5) { p.tp = 2; HOOKS.trouble(s, p, 1); } }
  if (s.cash < 0) { s.short++; if (s.short === 1 || s.short % 30 === 0) { if (s.short >= 120) push(s, { k: 'gameover' }); else scene(s, 'short', { n: s.short }); } } else s.short = 0;
  HOOKS.chapter(s);
}
// ---- 先の見通し（本物の複製を、出来事なしで進めてみる）
export function clone(s) { const c = JSON.parse(JSON.stringify({ ...s, log: 0, hist: 0, toasts: 0, queue: [] })); c.log = []; c.hist = []; c.fc = 1; return c; }
export function forecast(s, days = 360, prep) { const c = clone(s); c.offers = JSON.parse(JSON.stringify(s.offers)); if (prep) prep(c); const pts = [[0, c.cash]], ev = []; for (let i = 1; i <= days; i++) { const n0 = c.projects.map(p => p.id); tick(c); for (const id of n0) if (!c.projects.some(p => p.id === id)) ev.push({ d: i, id }); if (i % 5 === 0) pts.push([i, c.cash]); } return { pts, min: Math.min(...pts.map(p => p[1])), minAt: pts.reduce((a, p) => p[1] < a[1] ? p : a)[0], ev, end: c }; }
export const suggestName = (s, type) => { const t = SHIPS[type].tier, used = new Set(s.ships.map(x => x.name).concat(s.projects.map(p => p.name))), l = SHIP_NAMES[t].filter(n => !used.has(n)); return l.length ? pick(s, l) : `${SHIP_NAMES[t][0]} ${s.ships.length + 1}`; };

/** 待ち行列の先頭を片づける。res は種類ごとの答え */
export function resolve(s, res) {
  const it = s.queue.shift(); if (!it) return;
  if (it.k === 'scene') { const sc = SCENES[it.id], v = typeof sc === 'function' ? sc(s, it.data) : sc; const c = v?.choices?.[res ?? 0]; if (c?.do) c.do(s, it.data); if (v?.end) v.end(s, it.data); }
  if (it.k === 'lab') s.designs[it.type] = { ...res, spec: specOf(s, it.type) };
  if (it.k === 'launch') { const p = s.projects.find(x => x.id === it.pid); if (p) launch(s, p, res); }
  if (it.k === 'inspect') inspectDone(s, it);
  if (it.k === 'agm') agmDone(s, it.i, res ?? 0);
  if (it.k === 'ending') { s.flags.ended = s.day; }
  return it;
}

/** 源さんのおまかせ設計。ひかえめな案で足りなければ、合格する案をさがす */
export function safeDesign(s, type) {
  const lab = SHIPS[type].lab, L = LABS[lab], c = { type, real: s.flags.tideReal, spec: specOf(s, type) }, p0 = type === 'shallow' && !c.real ? SAFE.shallow0 : SAFE[type] || SAFE[lab], r0 = L.test(p0, c); if (r0.ok) return { ...r0, p: p0 };
  let n = 7, best = null; const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40000 && !(best && i > 600); i++) { const p = {}; for (const a of L.params) p[a.k] = a.type === 'pick' ? Math.floor(rand() * a.opts.length) : a.type === 'flag' ? (a.need && !s.tech[a.need] ? 0 : Math.round(rand())) : a.type === 'holds' ? Array.from({ length: a.n }, () => Math.floor(rand() * (a.max + 1))) : a.min + Math.round(rand() * (a.max - a.min) / a.step) * a.step; const t = L.test(p, c); if (t.ok && (!best || t.score < best.score)) best = { ...t, p }; }
  return best || { ...r0, p: p0 };
}
