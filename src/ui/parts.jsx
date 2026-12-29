import { useState, useRef, useEffect } from 'preact/hooks';
import { Icon, Paw } from './icons.jsx'; import { G, ui } from './store.js'; import { sfx } from './sound.js'; import { face } from './cast.js';
export const { yen } = G;
export const Btn = ({ k = '', icon, children, onClick, ...r }) => <button class={'btn ' + k} onClick={onClick} {...r}>{icon && <Icon n={icon} s={18} />}<span>{children}</span></button>;
export const Bar = ({ v, c = 'var(--sea)', cap, h = 8, lab }) => <div class="bar" style={{ height: h + 'px' }} role="img" aria-label={lab}><i style={{ width: Math.max(0, Math.min(1, v)) * 100 + '%', background: c }} />{cap != null && <b style={{ left: cap * 100 + '%' }} />}</div>;
export const Tabs = ({ list, v, on }) => <div class="tabs" role="tablist">{list.map(([k, t, n]) => <button key={k} role="tab" aria-selected={v === k} class={v === k ? 'on' : ''} onClick={() => { sfx('tap'); on(k); }}>{t}{n ? <em>{n}</em> : null}</button>)}</div>;
export const Step = ({ v, on, min, max, fmt = x => x, dis }) => <div class="step"><button aria-label="へらす" disabled={v <= min} onClick={() => { sfx('tap'); on(v - 1); }}><Icon n="minus" s={16} /></button><b>{fmt(v)}</b><button aria-label="ふやす" disabled={v >= max || dis} onClick={() => { sfx('tap'); on(v + 1); }}><Icon n="plus" s={16} /></button></div>;
export const Face = ({ who, mood = 'normal', s = 44 }) => <span class="face" style={{ width: s + 'px', height: s + 'px' }}><img src={face(who, mood)} alt="" /></span>;
export const Say = ({ who, mood, children }) => <div class="say"><Face who={who} mood={mood} /><p>{children}</p></div>;
export const Stamp = ({ t, c = 'var(--red)', s = 64, r = -10 }) => <span class="stamp" style={{ color: c, width: s + 'px', height: s + 'px', transform: `rotate(${r}deg)`, fontSize: s * (t.length > 1 ? .34 : .56) + 'px' }}>{t}</span>;
export const short = v => { if (!v) return '0'; const a = Math.abs(v), g = v < 0 ? '−' : ''; return a >= 10000 ? `${g}${(a / 10000).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '')}億` : a >= 1000 ? `${g}${(a / 10000 * 10).toFixed(0)}千万` : `${g}${Math.round(a)}万`; };
export const Pawmark = Paw;

/** 目盛りのきりのよい刻み */
const nice = (lo, hi, n = 4) => { const r = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(r)), m = r / p, st = (m > 5 ? 10 : m > 2 ? 5 : m > 1 ? 2 : 1) * p, out = []; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-6; v += st) out.push(v); return out; };
/** 金庫の中身の見通し。series: [{name,color,pts:[[日,万円]]}] */
export function CashChart({ series, days, day0, marks = [], h = 190 }) {
  const [hv, set] = useState(null), ref = useRef(), W = 420, L = 50, R = 10, T = 12, B = 24, all = series.flatMap(s => s.pts.map(p => p[1])); let lo = Math.min(0, ...all), hi = Math.max(100, ...all); const pad = (hi - lo) * .08; hi += pad; if (lo < 0) lo -= pad;
  const x = d => L + d / days * (W - L - R), y = v => T + (hi - v) / (hi - lo) * (h - T - B), path = p => p.map((q, i) => (i ? 'L' : 'M') + x(q[0]).toFixed(1) + ' ' + y(q[1]).toFixed(1)).join('');
  const mv = e => { const b = ref.current.getBoundingClientRect(), d = ((e.clientX - b.left) / b.width * W - L) / (W - L - R) * days; set(d < 0 || d > days ? null : Math.round(d / 5) * 5); }; const at = (p, d) => p.reduce((a, q) => (Math.abs(q[0] - d) < Math.abs(a[0] - d) ? q : a), p[0]); const months = []; for (let d = 30 - (day0 % 30); d <= days; d += 30) months.push(d); const mm = Math.ceil(months.length / 6);
  return <figure class="chart">
    {series.length > 1 && <div class="legend">{series.map(s => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</div>}
    <svg ref={ref} viewBox={`0 0 ${W} ${h}`} onPointerMove={mv} onPointerDown={mv} onPointerLeave={() => set(null)} role="img" aria-label={`資金の見通し。${series.map(s => `${s.name}の最低は${yen(Math.min(...s.pts.map(p => p[1])))}`).join('、')}`}>
      {nice(lo, hi).map(v => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} class="grid" /><text x={L - 6} y={y(v) + 4} text-anchor="end">{short(v)}</text></g>)}
      {lo < 0 && <rect x={L} y={y(0)} width={W - L - R} height={h - B - y(0)} fill="#d2432f" opacity=".09" />}<line x1={L} x2={W - R} y1={y(0)} y2={y(0)} class="zero" />{lo < 0 && <text x={W - R - 4} y={h - B - 5} text-anchor="end" class="dg">ここから下は、資金切れ</text>}
      {months.filter((_, i) => i % mm === 0).map(d => <text key={d} x={x(d)} y={h - 7} text-anchor="middle">{G.dateOf(day0 + d).m}月</text>)}
      {marks.map((m, i) => <g key={i}><line x1={x(m.d)} x2={x(m.d)} y1={T} y2={h - B} class="grid" stroke-dasharray="2 3" /></g>)}
      {series.map((s, i) => <g key={s.name}>{i === series.length - 1 && <path d={`${path(s.pts)}L${x(s.pts.at(-1)[0])} ${y(Math.max(0, lo))}L${x(0)} ${y(Math.max(0, lo))}Z`} fill={s.color} opacity=".1" />}<path d={path(s.pts)} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" /></g>)}
      {series.map(s => { const m = s.pts.reduce((a, q) => (q[1] < a[1] ? q : a)); return <circle key={s.name} cx={x(m[0])} cy={y(m[1])} r="4.5" fill={s.color} stroke="#fffdf6" stroke-width="2" />; })}
      {hv != null && <g><line x1={x(hv)} x2={x(hv)} y1={T} y2={h - B} class="cross" />{series.map(s => { const q = at(s.pts, hv); return <circle key={s.name} cx={x(q[0])} cy={y(q[1])} r="4.5" fill={s.color} stroke="#fffdf6" stroke-width="2" />; })}</g>}
    </svg>
    {hv != null && <div class="tip" style={x(hv) > W * .55 ? { right: (1 - x(hv) / W) * 100 + 3 + '%' } : { left: x(hv) / W * 100 + 3 + '%' }}><b>{G.dateText(day0 + hv)}</b>{series.map(s => <span key={s.name}><i style={{ background: s.color }} />{series.length > 1 ? s.name + ' ' : ''}{yen(at(s.pts, hv)[1])}</span>)}</div>}
  </figure>;
}
/** 支払いの時期の帯 */
export const Terms = ({ t }) => <div class="terms">{['契約', '起工', '進水', '引渡し'].map((n, i) => <div key={n} style={{ flex: Math.max(.12, t[i]) }} class={t[i] ? 'f' : ''}><b>{t[i] ? Math.round(t[i] * 100) + '%' : '0'}</b><span>{n}</span></div>)}</div>;
export function useEsc(f) { const r = useRef(f); r.current = f; useEffect(() => { const h = e => { if (e.key === 'Escape') r.current?.(); }; addEventListener('keydown', h); return () => removeEventListener('keydown', h); }, []); }
