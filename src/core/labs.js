// 試験水槽。どれも「少し動かして、結果を見る」ための小さな物理。UI は params を並べ、test() の結果を絵にする
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), R = (x, n = 0) => { const k = 10 ** n; return Math.round(x * k) / k; };
/** ちょうど良い範囲 [a,b] で 1、外れるほど 0 */
const band = (x, a, b, soft) => (x < a ? cl(1 - (a - x) / soft) : x > b ? cl(1 - (x - b) / soft) : 1);
const done = (m, parts, extra) => { const ok = m.every(x => x.ok !== false), raw = parts.reduce((a, [v, w]) => a + v * w, 0) / parts.reduce((a, p) => a + p[1], 0); return { m, ok, score: R(38 + 60 * raw), ...extra }; };

export const LABS = {
  boat: {
    title: '浅瀬水槽', ask: '満載の漁船を、波と潮にあててみる。',
    params: [{ k: 'beam', name: '船の幅', min: 2.8, max: 4.6, step: .1, unit: 'm' }, { k: 'plate', name: '船底の厚み', min: 3.5, max: 9, step: .5, unit: 'mm' }, { k: 'light', name: '軽い部材', type: 'flag', need: 'light', off: '普通の鋼', on: '軽合金' }],
    def: { beam: 3, plate: 8, light: 0 },
    test(p, c = {}) {
      const real = c.real ? 1.7 : 0, hull = p.plate * .55 * (1 + (p.beam - 3) * .38) * (p.light ? .56 : 1), W = hull + 3 + 6 + real, draft = .35 + 1.9 * W / (12 * p.beam * .564), speed = 15.4 - 2.3 * (p.beam - 3) - 2.2 * draft, strong = p.plate * (p.light ? .92 : 1) / (1.22 * p.beam), stab = cl((p.beam - 2.6) / 1.1 - (draft - 1.3) * .2, 0, 1.4), gap = 1.36 - draft, want = c.type === 'shallow';
      return done([
        { name: '船底と海底のすき間', v: `${gap >= 0 ? '' : '−'}${Math.abs(R(gap * 100))}cm`, ok: want ? gap >= .03 : undefined, bar: cl(gap / .3 + .2), need: want ? '干潮・満載で 3cm以上' : '参考' },
        { name: '波への強さ', v: strong >= 1.25 ? '余裕' : strong >= 1 ? '大丈夫' : '板がへこむ', ok: strong >= 1, bar: cl(strong / 1.6) },
        { name: '安定', v: stab > .75 ? 'どっしり' : stab > .42 ? 'まずまず' : 'ふらつく', ok: stab > .3, bar: cl(stab) },
        { name: '速さ', v: `${R(speed, 1)}ノット`, bar: cl((speed - 7) / 6) },
      ], [[cl(stab / .8), 1], [band(strong, 1.05, 1.45, .7), 1], [cl((speed - 7.5) / 4), 1.1], [want ? cl((gap + .02) / .14) : cl((gap + .3) / .4), want ? 1.6 : .5]], {
        matK: R(.72 + p.plate * .035 + (p.beam - 3) * .06 + (p.light ? .1 : 0), 3), look: { beam: p.beam / 3.4 }, d: { draft, gap, strong, stab, speed, W },
        hint: strong < 1 ? '薄すぎて、波をたたくと船底がへこむ。' : want && gap < .03 ? (p.light ? 'あと少し。幅を広げると、同じ重さでも浅く浮くよ。' : '重い船は、深く沈む。軽くするか、幅を広げて水に支えてもらうか。') : p.beam > 4.2 ? '幅が広いと浅く浮く。でも水を押しのけるぶん、遅くなる。' : p.plate > 7.5 ? 'じょうぶだけど、その重さのぶん深く沈んでいる。' : 'いい釣り合いだ。軽いほど、浅く、速い。' });
    },
    learn: ['軽い船は、浅く浮く。幅を広げても、浅く浮く。', 'そのかわり、広い船は水を多く押しのけるので遅くなる。'],
  },
  roll: {
    title: 'ゆれ水槽', ask: '横から大波をあてて、戻り方を見る。',
    params: [{ k: 'beam', name: '船の幅', min: 0, max: 10, step: 1, unit: '' , lo: '細い', hi: '広い' }, { k: 'top', name: '重いものの場所', min: 0, max: 10, step: 1, lo: '船の底', hi: '上の階' }, { k: 'bal', name: 'バラスト水（底の重り）', min: 0, max: 10, step: 1, lo: '空', hi: '満水' }],
    def: { beam: 4, top: 7, bal: 2 },
    test(p, c = {}) {
      const tall = { ferry: 1.25, islander: 1, tug: .8, survey: 1.1 }[c.type] || 1, B = 9 + p.beam * .55, KG = 3.3 + p.top * .26 * tall - p.bal * .11, KM = 2.1 + B * B / 46, GM = KM - KG, period = GM > .02 ? .8 * B / Math.sqrt(GM) : 99, speed = 20 - p.beam * .32 - p.bal * .28, use = 1 - Math.max(0, 4 - p.top) * .07 - p.bal * .02, quiet = c.type === 'survey' ? 1.5 : 0;
      const safe = GM >= .35, calm = period >= 9 + quiet * .5;
      return done([
        { name: '大波からの起き上がり', v: GM < .05 ? '転覆' : safe ? (GM > 1.6 ? 'とても強い' : 'もどる') : 'もどりが弱い', ok: safe, bar: cl(GM / 2) },
        { name: 'ゆれ心地', v: period > 40 ? '−' : period < 7.5 ? 'カクカク。みんな船酔い' : calm ? 'ゆったり' : '少し急', ok: period >= 6.5, bar: cl((period - 4) / 9) },
        { name: '積める量', v: `${R(use * 100)}%`, bar: cl((use - .5) * 2) }, { name: '速さ', v: `${R(speed, 1)}ノット`, bar: cl((speed - 13) / 7) },
      ], [[band(GM, .5, 1.15, .6), 1.6], [cl((period - 6) / 4), 1.2], [cl((use - .62) / .33), 1], [cl((speed - 14.5) / 4.5), .9]], {
        matK: R(.95 + p.beam * .012, 3), look: { beam: .86 + p.beam * .028, top: p.top }, d: { GM, period, speed, use, B, KG },
        hint: GM < .05 ? '頭でっかちで、ひっくり返った。重いものは下へ。' : !safe ? '戻る力が弱い。幅を広げるか、底に重りを。' : period < 7.5 ? '重りが効きすぎ。すぐ起き上がるけど、ゆれが急でみんな酔ってしまう。' : p.bal > 6 ? '重りの水も、運ぶ荷物のうち。燃料がもったいないかな。' : use < .85 ? '底に詰めこみすぎて、荷物の出し入れがむずかしい。' : 'ゆっくり傾いて、ゆっくり戻る。乗る人にやさしい船だ。' });
    },
    learn: ['重いものを下に置くと、傾いても起き上がる。', '安定させすぎると、ゆれが急になって船酔いする。ほどほどがいい。'],
  },
  bend: {
    title: '荷重試験', ask: '船倉に荷を積んで、長い船のしなりを見る。',
    params: [{ k: 'h', name: '船倉の荷', type: 'holds', n: 5, min: 0, max: 4 }, { k: 'edge', name: '甲板と船底の厚み', min: 1, max: 10, step: 1, lo: '薄い', hi: '厚い' }, { k: 'side', name: '横っ腹の厚み', min: 1, max: 10, step: 1, lo: '薄い', hi: '厚い' }],
    def: { h: [1, 2, 4, 2, 1], edge: 4, side: 5 },
    test(p, c = {}) {
      const want = c.type === 'cape' ? 13 : c.type === 'bulk' ? 12 : 11, tot = p.h.reduce((a, b) => a + b, 0), own = [1.6, .9, .9, .9, 1.7], w = p.h.map((x, i) => x + own[i]), W = w.reduce((a, b) => a + b, 0), xs = [-2, -1, 0, 1, 2], trim = w.reduce((a, v, i) => a + v * xs[i], 0) / W, buoy = xs.map(x => W / 5 * (1 + trim * x * .5)); let V = 0, M = 0, peak = 0; const curve = [0]; for (let i = 0; i < 5; i++) { const q = buoy[i] - w[i]; M += V + q / 2; V += q; curve.push(R(M, 3)); if (Math.abs(M) > Math.abs(peak)) peak = M; }
      const Z = p.edge * 1 + p.side * .17, stress = Math.abs(peak) * 3.6 / Z, steel = p.edge * .62 + p.side * .55, buckle = p.side >= 2.5;
      const sag = peak < 0;
      return done([
        { name: 'しなり', v: stress > 1 ? (sag ? '真ん中が沈んで、船底に亀裂' : '両端が垂れて、甲板に亀裂') : stress > .7 ? '大きくしなる' : 'おだやか', ok: stress <= 1, bar: cl(1 - stress / 1.6) },
        { name: '積んだ荷', v: `${tot} / ${want}`, ok: tot >= want, bar: cl(tot / 16) }, { name: '前後の傾き', v: Math.abs(trim) < .07 ? 'まっすぐ' : trim > 0 ? '船首が沈む' : '船尾が沈む', ok: Math.abs(trim) < .28, bar: cl(1 - Math.abs(trim) * 2.5) },
        { name: '横っ腹', v: buckle ? '大丈夫' : 'しわが寄る', ok: buckle, bar: cl(p.side / 6) }, { name: '鋼材の重さ', v: `${R(steel * 10)}`, bar: cl(1 - (steel - 1.5) / 7) },
      ], [[cl(1.5 - stress * 1.1), 1.4], [cl((8.6 - steel) / 5.2), 1.5], [cl((tot - want + 2) / 5), 1], [cl(1 - Math.abs(trim) * 3), .6]], {
        matK: R(.8 + steel * .042, 3), look: {}, d: { curve, peak, stress, trim, steel, w, buoy },
        hint: tot < want ? `荷が足りない。あと${want - tot}は積みたい。` : stress > 1 ? (Math.abs(peak) > 2.2 ? '船は水に平らに支えられている。荷がかたよると、そこから折れる。' : '荷のならしはいい。あとは厚みだ。どこを厚くすると、いちばん効くかな。') : p.side > 6 && p.edge < 6 ? '横っ腹を厚くしても、しなりにはあまり効かない。上下の端が効くんだ。' : steel > 7 ? '安心だけど、鋼が重い。船が自分の重さを運んでいるよ。' : '力を受ける上下の端だけ厚く。軽くて強い、いい船だ。' });
    },
    learn: ['長い船は、荷がかたよると自分の重さで折れる。ならして積む。', 'しなりに効くのは、甲板と船底。横っ腹は薄くていい。'],
  },
  cold: {
    title: '極低温試験', ask: 'マイナス162度の液を入れて、30日待つ。',
    params: [{ k: 'mat', name: 'タンクの内側', type: 'pick', opts: ['普通の鋼', 'ニッケル鋼', 'しわ入りステンレスの膜'] }, { k: 'ins', name: '断熱材の厚み', min: 5, max: 60, step: 5, unit: 'cm' }, { k: 'shape', name: 'タンクの形', type: 'pick', opts: ['箱', '球'] }, { k: 'reuse', name: '気化したガス', type: 'flag', off: '捨てる', on: '燃料に使う' }],
    def: { mat: 0, ins: 15, shape: 0, reuse: 0 },
    test(p, c = {}) {
      const lim = .16 - (c.spec || 0) * .012, crack = p.mat === 0, area = p.shape ? .8 : 1, vol = (p.shape ? 86 : 100) - p.ins * (p.shape ? .22 : .34) - (p.mat === 1 && !p.shape ? 3 : 0), bor = (.021 + 2.9 * area / (p.ins + 4)) * (p.mat === 2 && p.shape ? 1.25 : 1) * .98, slosh = p.shape ? 0 : p.mat === 2 ? .35 : .55, waste = Math.max(0, p.reuse ? bor - .1 : bor), outer = -162 + 172 * cl(p.ins / 26, 0, 1);
      return done([
        { name: 'タンクの内側', v: crack ? 'もろくなって割れた' : '冷えても粘る', ok: !crack, bar: crack ? 0 : 1 },
        { name: '外の船体の温度', v: `${R(outer)}度`, ok: outer > -20, bar: cl((outer + 162) / 172) },
        { name: '1日に気化する量', v: `${R(bor, 3)}%`, ok: bor <= lim, bar: cl(1 - bor / .32), need: `${R(lim, 3)}% 以下` },
        { name: '運べる量', v: `${R(vol)}`, bar: cl((vol - 60) / 36) }, { name: 'むだになるガス', v: waste < .005 ? 'なし' : `${R(waste, 3)}%`, bar: cl(1 - waste / .2) },
      ], [[cl((vol - 68) / 22), 1.5], [cl((lim - bor) / .05 + .45), 1], [cl(1 - waste / .12), 1.1], [1 - slosh * .7, .5]], {
        matK: R(.94 + p.ins * .0014 + (p.mat === 1 ? .03 : 0) + (p.shape ? .025 : 0), 3), look: { tank: p.shape ? 'sphere' : 'box' }, d: { bor, vol, outer, crack, waste, lim, slosh },
        hint: crack ? '普通の鋼は、冷えるとガラスのようにもろくなる。材料から変えよう。' : outer < -20 ? '冷たさが外の船体までしみ出している。断熱を厚く。' : bor > lim ? '外の熱で、少しずつ沸いて減っていく。もう少し断熱がほしい。' : !p.reuse ? '守れている。でも、どうしても少しは気化する。捨てるのはもったいないな。' : p.ins > 45 ? '厚くするほど気化は減る。でもタンクが痩せて、運べる量も減っていく。' : p.shape ? '球は表面が小さくて冷えを逃がしにくい。船の形には、すき間ができるけどね。' : 'ゼロにするんじゃなくて、減ったぶんを燃料に。むだのない船だ。' });
    },
    learn: ['普通の鋼は、極低温でもろくなる。材料を変えて、断熱で外の船体を守る。', '気化はゼロにできない。出てきたガスは、船の燃料になる。'],
  },
  dive: {
    title: '水圧試験', ask: '目標の深さまで潜って、ちゃんと帰ってくるか。',
    params: [{ k: 'sec', name: '胴の切り口', type: 'pick', opts: ['四角', 'だ円', '円'] }, { k: 'th', name: '耐圧殻の厚み', min: 20, max: 90, step: 5, unit: 'mm' }, { k: 'rib', name: '内側の輪（肋骨）', min: 0, max: 12, step: 1, unit: '本' }, { k: 'tank', name: 'バラストタンク', min: 4, max: 30, step: 2, unit: '%' }],
    def: { sec: 1, th: 75, rib: 2, tank: 10 },
    test(p, c = {}) {
      const goal = 600 + (c.spec || 0) * 30, shp = [.34, .62, 1][p.sec], crush = shp * 9.4 * p.th ** 1.02 * (1 + .062 * p.rib - .0017 * p.rib * p.rib), safe = crush / goal, weight = 45 + p.th * .62 + p.rib * .95, buoy = [106, 102, 98][p.sec], reserve = buoy - weight, dive = p.tank >= reserve, float = reserve >= 3, room = 100 - p.tank * 1.1 - p.rib * 1.6 - (p.sec === 2 ? 4 : 0);
      return done([
        { name: '耐えられる深さ', v: `${R(crush / 10) * 10}m`, ok: safe >= 1.25, bar: cl(crush / (goal * 1.8)), need: `目標${goal}m に2割5分の余裕` },
        { name: '浮き上がる力', v: float ? `+${R(reserve)}` : reserve > 0 ? `+${R(reserve, 1)}（足りない）` : `${R(reserve)}`, ok: float, bar: cl(reserve / 30) },
        { name: '潜る力', v: dive ? '潜れる' : 'タンクを満たしても浮いたまま', ok: dive, bar: dive ? 1 : cl(p.tank / Math.max(1, reserve)) }, { name: '中の広さ', v: `${R(room)}`, bar: cl((room - 40) / 55) },
      ], [[band(safe, 1.35, 1.75, .8), 1.3], [cl((reserve - 2) / 14), 1.2], [cl((room - 52) / 28), 1.2], [dive ? 1 : 0, .4]], {
        matK: R(.9 + p.th * .0016 + p.rib * .004, 3), look: { sec: p.sec }, d: { crush, safe, weight, buoy, reserve, dive, float, room, goal },
        hint: safe < 1.25 && p.sec < 2 ? '水圧はあらゆる方向から押してくる。角や平らな所から、つぶれていく。' : !float ? '厚い鋼は強い。でも重くて、もう浮かび上がれない。' : safe < 1.25 ? '厚くするだけが手じゃない。内側の輪が、少しの重さで胴を支えるよ。' : !dive ? '軽すぎて潜れない。水を入れるタンクを大きくしよう。' : room < 58 ? '潜れて、帰れる。でも中がせまくて、乗る人が大変だ。' : '円い胴、細い輪、ちょうどのタンク。強くて、帰ってこられる船だ。' });
    },
    learn: ['円い胴は、水圧をまんべんなく受け流す。', '厚くすると強いが、重くて浮けない。強さと浮力の綱引きを、輪とタンクで解く。'],
  },
};
/** 源さんのおまかせ: 安全だが、ひかえめな案 */
export const SAFE = { boat: { beam: 3.6, plate: 6.5, light: 0 }, shallow: { beam: 3.9, plate: 6.5, light: 1 }, shallow0: { beam: 4, plate: 6, light: 0 }, roll: { beam: 6, top: 4, bal: 4 }, bend: { h: [2, 3, 3, 3, 2], edge: 7, side: 7 }, cold: { mat: 1, ins: 45, shape: 1, reuse: 0 }, dive: { sec: 2, th: 70, rib: 4, tank: 14 } };
