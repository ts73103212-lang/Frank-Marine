import { useReducer, useEffect } from 'preact/hooks';
import * as G from '../core/index.js';
import * as save from './save.js';
import { sfx } from './sound.js';
/** 画面の状態。s=ゲーム本体（JSONにできる）、それ以外は見た目だけ */
export const ui = { s: null, scr: 'title', speed: 1, panel: null, tab: {}, modal: null, party: null, ver: 0, set: save.settings(), world: null, toasts: [], line: 0, hold: 0, busy: 0 };
const subs = new Set(); let queued = 0;
export const bump = () => { if (queued) return; queued = 1; Promise.resolve().then(() => { queued = 0; subs.forEach(f => f()); }); };
export function useUI() { const [, f] = useReducer(x => x + 1, 0); useEffect(() => { subs.add(f); return () => subs.delete(f); }, []); }
/** 経営の操作。結果の ok/msg を音と短い知らせにする */
export function act(fn, { ok = 'tap', msg } = {}) { const r = fn(ui.s); ui.ver++; if (r && r.ok === false) { sfx('no'); if (r.msg) toast(r.msg, 'warn'); } else { sfx(ok); if (msg) toast(msg, 'good'); } ui.world?.sync(ui.s); save.auto(ui.s); bump(); return r; }
let tid = 1; export function toast(text, icon = 'info') { ui.toasts.push({ id: tid++, text, icon, t: Date.now() }); if (ui.toasts.length > 4) ui.toasts.shift(); bump(); }
/** 最初の契約を結ぶまでは、日を進めない */
export const waiting = () => ui.s && !ui.s.projects.length && !ui.s.ships.length;
export const canRun = () => ui.scr === 'game' && ui.s && !ui.s.queue.length && !ui.modal && !ui.party && !ui.s.over;
const memo = {}; /** 資金繰り予測は重いので、10日ごと・操作のたびにだけ計算する */
export function fc(key, prep, days = 360) { const s = ui.s, k = `${Math.floor(s.day / 10)}|${ui.ver}|${s.projects.length}|${s.queue.length}`; const m = memo[key]; if (m?.k === k) return m.v; const v = G.forecast(s, days, prep); memo[key] = { k, v }; return v; }
export function openPanel(p, tab) { ui.panel = ui.panel === p && !tab ? null : p; if (tab) ui.tab[p] = tab; sfx('open'); bump(); }
export function start(s, fresh) { ui.s = s; ui.scr = 'game'; ui.panel = null; ui.modal = null; ui.party = null; ui.ver++; ui.line = 0; ui.speed = fresh ? 1 : 0; ui.world?.reset(s); if (!fresh) toast('時計は止まっています。準備ができたら ▶ を', 'info'); bump(); }
export { G };
