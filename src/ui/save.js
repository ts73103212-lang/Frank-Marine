// 保存。localStorage が使えない場所では、そのページを開いている間だけ覚えておく
const mem = {}; let ok = true; try { localStorage.setItem('fm_t', '1'); localStorage.removeItem('fm_t'); } catch { ok = false; }
export const persistent = () => ok;
const get = k => { try { const v = ok ? localStorage.getItem(k) : mem[k]; return v ? JSON.parse(v) : null; } catch { return null; } };
const put = (k, v) => { const t = JSON.stringify(v); try { if (ok) localStorage.setItem(k, t); else mem[k] = t; return true; } catch { mem[k] = t; return false; } };
const pack = s => ({ ...s, toasts: [] });
const box = s => ({ at: Date.now(), day: s.day, ch: s.chapter, ships: s.ships.length, cash: s.cash, s: pack(s) });
let last = 0, ck = -1;
export function auto(s, force) { const n = Date.now(); if (!force && n - last < 1500) return; last = n; put('fm_auto', box(s)); }
/** 四半期ごとの控え。会社が人手に渡ったとき、ここから戻れる */
export function check(s) { const q = Math.floor(s.day / 90); if (q === ck || s.cash < 0) return; const l = get('fm_ck') || []; if (l.some(x => x.day === s.day)) return; ck = q; put('fm_ck', [...l.filter(x => x.day < s.day), box(s)].slice(-4)); }
export const checks = () => get('fm_ck') || [];
export const resetChecks = () => { ck = -1; put('fm_ck', []); };
export const loadAuto = () => get('fm_auto');
export const slot = i => get('fm_slot' + i); export const saveSlot = (i, s) => put('fm_slot' + i, box(s));
export const settings = () => ({ bgm: .5, se: .7, q: 1, text: 1, ...(get('fm_set') || {}) }); export const saveSettings = v => put('fm_set', v);
const valid = s => s && s.v === 1 && Number.isFinite(s.day) && Array.isArray(s.projects) && Array.isArray(s.build) && Array.isArray(s.queue) && s.holders && s.sites;
const b64 = u => { let r = ''; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(r); };
const stream = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export async function toCode(s) { const u = new TextEncoder().encode(JSON.stringify(pack(s))); if (typeof CompressionStream !== 'undefined') return 'FM1z' + b64(await stream(u, new CompressionStream('deflate-raw'))); return 'FM1r' + b64(u); }
export async function fromCode(t) { t = t.replace(/\s+/g, ''); const h = t.slice(0, 4); if (h !== 'FM1z' && h !== 'FM1r') return null; try { let u = Uint8Array.from(atob(t.slice(4)), c => c.charCodeAt(0)); if (h === 'FM1z') u = await stream(u, new DecompressionStream('deflate-raw')); const s = JSON.parse(new TextDecoder().decode(u)); return valid(s) ? s : null; } catch { return null; } }
