import { useState } from 'preact/hooks';
import { ui, G, act, bump, fc, openPanel, toast } from './store.js'; import { Icon, Paw } from './icons.jsx'; import { Btn, Step, CashChart, Terms, Say, Face, Bar, yen, short, useEsc } from './parts.jsx'; import { CLIENT } from './cast.js'; import { sfx } from './sound.js';
const { SHIPS, TECH, TIER_NAME, TRUST_NEED, LEVERS } = G;
export function ShipIcon({ type, s = 56 }) { const k = SHIPS[type].tier, c = { boat: '#2f7fae', shallow: '#1f9a8c', islander: '#2a9d6f', tug: '#ef8f2b', coaster: '#3d6a8a', ferry: '#ef7f2b', bulk: '#8d3f35', survey: '#1f4e8c', cape: '#2d4a5e', lng: '#24508a', sub: '#33475c' }[type]; const W = 26 + k * 7, x0 = (64 - W) / 2, x1 = x0 + W;
  return <svg class="shipic" width={s} height={s * .66} viewBox="0 0 64 42" aria-hidden="true">{type === 'sub' ? <g><ellipse cx="32" cy="27" rx="29" ry="8" fill={c} /><path d="M24 20v-8h11v8zM58 21l5-4v18l-5-4z" fill="#f0b429" /></g> : <g><path d={`M${x0} 24H${x1 - 2}L${x1 - 4} 35H${x0 + 5}Z`} fill={c} />{type === 'lng' ? [0, 1, 2, 3].map(i => <circle key={i} cx={x0 + 9 + i * 10} cy="22" r="5" fill="#fdfdfb" stroke="#b8c4cc" />) : ['bulk', 'cape', 'coaster'].includes(type) ? [0, 1, 2, 3].slice(0, k).map(i => <rect key={i} x={x0 + 8 + i * 8} y="20" width="6.5" height="4" fill="#7f9a6f" />) : <rect x={x0 + 9} y="15" width={W - 20} height="9" rx="1.5" fill="#fffdf5" stroke="#cbbf9f" />}<rect x={x1 - 14} y={type === 'ferry' || type === 'islander' ? 9 : 13} width="8" height="11" rx="1" fill="#fffdf5" stroke="#cbbf9f" />{type === 'boat' || type === 'shallow' ? <path d="M30 15V6" stroke="#8a7a5a" stroke-width="1.5" /> : null}</g>}<path d="M2 37c4-3 7-3 11 0s7 3 11 0 7-3 11 0 7 3 11 0 7-3 11 0" fill="none" stroke="#7cc3cc" stroke-width="2.4" stroke-linecap="round" /></svg>; }
export const Tier = ({ t }) => <span class={'tier t' + t}>{TIER_NAME[t]}</span>;
export function Orders() {
  const s = ui.s, of = s.offers.slice().sort((a, b) => (b.story ? 1 : 0) - (a.story ? 1 : 0) || SHIPS[b.type].tier - SHIPS[a.type].tier), next = TRUST_NEED.findIndex((t, i) => i > 0 && t > s.trust);
  return <div>
    {!of.length && <Say who="mirai" mood="think">いまは引き合いがありません。月のはじめに、新しい相談が届きます。</Say>}
    {of.map(o => { const S = SHIPS[o.type], nd = G.needs(s, o.type); return <button key={o.id} class="offer" onClick={() => { sfx('open'); ui.modal = { k: 'contract', id: o.id }; bump(); }}>
      <ShipIcon type={o.type} s={76} /><span class="of-m"><span class="row"><Tier t={S.tier} />{o.story && <span class="chip st">大事な注文</span>}{o.spec ? <span class="chip">特別仕様 {o.spec}</span> : null}</span><strong>{S.name}{o.count > 1 && <em>×{o.count}隻</em>}</strong><small>{o.client}・{S.note}</small>{nd.length > 0 && <small class="nd"><Icon n="warn" s={14} />{nd.map(n => n.t).join('、')}</small>}</span>
      <span class="of-p"><b>{yen(o.price)}</b><small>1隻・{o.due ? `${G.dateText(o.due, 1)}末まで` : `約${Math.round(o.days / 30)}か月`}</small></span></button>; })}
    {next > 0 && <div class="card soft"><b>信用 {TRUST_NEED[next]} で「{TIER_NAME[next]}」の相談が届くようになる</b><Bar v={s.trust / TRUST_NEED[next]} c="var(--orange)" /><small>いま {Math.floor(s.trust)}。約束の日を守り、いい船を引き渡すほど上がる。</small></div>}
    <h3>受けている仕事</h3>
    {!s.projects.length && <p class="mut">まだありません。</p>}
    {s.projects.map(p => <Job key={p.id} p={p} />)}
  </div>;
}
function Job({ p }) { const s = ui.s, S = SHIPS[p.type], rec = G.received(p), oc = G.outCost(s, p);
  return <div class="card job"><div class="row sb"><b>{G.label(p)}</b><small>{S.client}</small></div><div class="kv"><span>代金</span><b>{yen(p.price)}</b><span>受け取り済み</span><b>{yen(rec)}</b><span>納期</span><b class={p.due < s.day ? 'dg' : ''}>{G.dateText(p.due)}</b>{p.owe ? <><span>ツケ</span><b class="dg">{yen(p.owe)}</b></> : null}</div>
    <div class="row wrap">{p.status === 'build' && !p.matPaid && <Btn k="sm" onClick={() => act(() => { p.hold = p.hold ? 0 : 1; })}>{p.hold ? '着工の順番にもどす' : '着工を待たせる'}</Btn>}{s.projects[0] !== p && <Btn k="sm" icon="up" onClick={() => act(s => { s.projects = [p, ...s.projects.filter(x => x !== p)]; }, { msg: `${G.label(p)}を優先する` })}>最優先にする</Btn>}{G.canOut(p) && <Btn k="sm" icon="hand" onClick={() => act(() => { p.outsrc = p.outsrc ? 0 : 1; })}>{p.outsrc ? '外注をやめる' : `一部を外注（${yen(oc)}）`}</Btn>}{(p.status === 'plan' || (p.status === 'build' && !p.site)) && <Btn k="sm gh" onClick={() => { ui.modal = { k: 'ask', t: '注文を返上しますか？', d: `受け取った${yen(rec)}を返し、信用が${4 + p.tier}下がります。`, yes: '返上する', do: () => act(s => { G.cancel(s, p); }) }; bump(); }}>注文を返上</Btn>}</div>
    {p.outsrc ? <small class="mut">猪又鉄工所に一部を外注：現場の仕事が約4割減る</small> : null}</div>; }

export function Contract({ id }) {
  const s = ui.s, o = s.offers.find(x => x.id === id), [L, setL] = useState({ adv: 0, days: 0, price: 0 }), [sealed, seal] = useState(0); const close = () => { ui.modal = null; bump(); }; useEsc(sealed ? null : close); if (!o) return null;
  const S = SHIPS[o.type], q = G.quote(s, o, L), nd = G.needs(s, o.type), hard = nd.filter(n => !n.soft), left = q.max - q.used, tot = q.price * o.count, tech = S.tech || [], fee = q.fee * o.count, mat = q.mat * o.count, days = o.type === 'lng' || o.type === 'sub' || o.type === 'cape' ? 720 : S.tier >= 3 ? 540 : 360;
  const base = fc('base' + days, null, days), wth = fc(`ct${o.id}_${L.adv}_${L.days}_${L.price}_${days}`, c => { G.accept(c, o.id, L); }, days); const end = wth.end.projects.filter(p => p.order === o.id).length, work = (S.cut + S.asm + S.out) * o.count, pay = Math.round(work / G.prod(s) * G.WAGE / 30 * 1.1), rest = tot - mat - fee - pay;
  const lateN = wth.end; void lateN; const steps = { adv: v => ['いつもの形', '前金ふつう', '前金たっぷり'][v] || v, days: v => (v > 0 ? `+${v * 12}%` : v < 0 ? '−12%' : 'そのまま'), price: v => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v) * 4}%` : 'そのまま') };
  const go = () => { sfx('stamp'); seal(1); setTimeout(() => { const f = s.projects.length + s.ships.length === 0; act(st => G.accept(st, o.id, L), { ok: 'coin' }); ui.modal = null; ui.panel = null; if (f) toast('はじめての契約。まずは図面から', 'good'); bump(); }, 950); };
  return <div class="veil" onClick={e => e.target === e.currentTarget && !sealed && close()}><div class="contract" role="dialog" aria-label={`${S.name}の契約書`}>
    <header><h2>建造契約書</h2><Btn k="ic" icon="close" aria-label="とじる" onClick={close} /></header>
    <div class="ct-body"><section>
      <div class="ct-h"><Face who={CLIENT[o.type]} s={62} /><div><small>{o.client} どの</small><strong>{S.name}{o.count > 1 && ` × ${o.count}隻`}</strong><p>{S.note}</p></div><ShipIcon type={o.type} s={92} /></div>
      <dl class="ct-sum"><div><dt>代金（1隻）</dt><dd>{yen(q.price)}</dd></div>{o.count > 1 && <div><dt>合計</dt><dd>{yen(tot)}</dd></div>}<div><dt>納期</dt><dd>{o.due ? G.dateText(o.due) : `約${Math.round(q.days / 30 * 10) / 10}か月`}</dd></div></dl>
      <h4>お金を受け取る時期</h4><Terms t={q.terms} />
      <div class="nego"><h4>交渉 <span class="pts" aria-label={`持ち点 残り${left}`}>{Array.from({ length: Math.max(q.max, q.used) }, (_, i) => <Paw key={i} s={18} c={i < left ? 'var(--orange)' : '#dccfb2'} />)}</span></h4><small class="mut">信用が高いほど、持ち点がふえる。値引きや短い納期を申し出ると、点がもどる。</small>
        {Object.entries(LEVERS).map(([k, v]) => { const mx = k === 'adv' ? Math.min(v.max, 3 - G.advBase(o)) : v.max; return o.due && k === 'days' ? null : <div class="lev" key={k}><span>{v.name}</span><Step v={L[k]} min={v.min} max={mx} dis={left <= 0} fmt={steps[k]} on={x => setL({ ...L, [k]: x })} /></div>; })}</div>
    </section><section>
      <h4>この仕事の見こみ</h4><table class="est"><tbody><tr><td>代金</td><td>{yen(tot)}</td></tr><tr><td>材料</td><td>−{yen(mat)}</td></tr>{fee > 0 && <tr><td>技術の提携料{tech.map(t => G.techMode(s, t) === 'partner' ? TECH[t].partner : '').filter(Boolean).length ? `（${tech.filter(t => G.techMode(s, t) === 'partner').map(t => TECH[t].partner).join('・')}）` : ''}</td><td>−{yen(fee)}</td></tr>}<tr><td>人手（約{Math.round(work).toLocaleString()}人日）</td><td>−{yen(pay)}</td></tr><tr class="tot"><td>手もとに残る見こみ</td><td class={rest < 0 ? 'dg' : ''}>{yen(rest)}</td></tr></tbody></table>
      <h4>金庫の見通し</h4><CashChart day0={s.day} days={days} series={[{ name: '受けない場合', color: '#1f6fa8', pts: base.pts }, { name: 'この契約を受けた場合', color: '#e07b1f', pts: wth.pts }]} />
      <p class={'fcn ' + (wth.min < 0 ? 'bad' : '')}><Icon n={wth.min < 0 ? 'warn' : 'check'} s={18} />{wth.min < 0 ? `このままだと、約${Math.max(1, Math.round(wth.minAt / 30))}か月後に ${yen(-wth.min)} 足りなくなる。前金の交渉か、資金集めを考えよう。` : `いちばん苦しいのは約${Math.max(0, Math.round(wth.minAt / 30))}か月後で、${yen(wth.min)}。`}{end > 0 && !nd.length ? `いまの設備だと、この期間のうちに${end}隻は終わらない見こみ。` : ''}</p>
      {nd.map(n => <p class="fcn bad" key={n.t}><Icon n="warn" s={18} />{n.t}{n.k === 'tech' && !n.soft ? <Btn k="sm" onClick={() => { ui.modal = null; openPanel('note', 'tech'); }}>技術を見る</Btn> : n.k === 'site' ? '。受けておいて、あとから建ててもいい' : ''}</p>)}
    </section></div>
    <footer><Btn k="gh" onClick={close}>考えなおす</Btn><button class={'seal' + (sealed ? ' on' : '')} disabled={hard.length > 0 || q.used > q.max || sealed} onClick={go}><span class="ring"><Paw s={40} /></span><span>{hard.length ? '技術のめどが必要' : '肉球印を押す'}</span></button></footer>
    {sealed ? <div class="sealed"><Paw s={150} c="#d2432f" /></div> : null}
  </div></div>;
}
