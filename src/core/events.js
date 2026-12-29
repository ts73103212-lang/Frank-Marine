import { SCENES, HOOKS, scene, rnd, pick, clamp, pay, earn, addTrust, say, yen, lvOf, lay, hire, has, dateOf, techMode, logEv, label } from './engine.js';
import { SHIPS, TECH, HOLDERS } from './data.js';

const reg = (id, f) => { SCENES[id] = f; };
const P = (s, d) => s.projects.find(p => p.id === d.pid) || { name: 'その船', mat: 1000, price: 1000, tier: 1, fix: {} };
const qa = (p, v) => { p.qa = Math.max(20, (p.qa || 60) + v); }, qo = (p, v) => { p.fix.finish = (p.fix.finish || 0) + v; };
const m = (p, k) => Math.max(20, Math.round(p.mat * k / 10) * 10);
const stop = (p, d) => { p.stop = (p.stop || 0) + d; };

/** 現場ノート: やってみて気づいたこと。小さな効き目がずっと続く */
export const NOTES = {
  flow:  { t: '置き場と加工場は、となりどうし', who: 'mirai', say: 'お金をかけなくても、動かすだけで速くなるんですね……！', fx: '人と物の通り道が、目に見えるようになった', up: null },
  terms: { t: '船ができる前に、お金の流れを造る', who: 'gin', say: '前金は、お客さまが「信用」で払ってくださるお金でございます。', fx: '交渉の持ち点 +1', up: null },
  pre:   { t: '船台は、組む場所じゃなくて、つなぐ場所', who: 'gen', say: '舳先だけでも陸で組めば、船台が早く空く。道理だな。', fx: '船台での作業 6%速く', up: null },
  jig:   { t: '型紙と治具は、宝物', who: 'gen', say: '同じ船を三隻。手が道を覚えた。型は捨てるなよ。', fx: '同じ船を造るほど、さらに速くなる', up: 'pre' },
  early: { t: '配管は、せまい船の中より、明るい陸で', who: 'daisuke', say: '先につけちゃえば、腰も痛くないっしょ！', fx: '進水の前に、艤装の35%までを先に進める', up: 'pre' },
  block: { t: 'ブロック建造', who: 'mirai', say: '漁船の舳先でやったことを、船まるごとでやったら……こうなりました！', fx: '輪切りを並べて、同時に造る', up: 'pre' },
  fit:   { t: '縮むぶんだけ、大きく切っておく', who: 'gen', say: '溶接すると鉄は縮む。怒ってもしかたない。はじめから数えておくんだ。', fx: '「寸法の正しさ」 +6', up: 'jig' },
  fail:  { t: '失敗帳', who: 'kuro', say: '指摘を書き残す会社は、二度目に強いんだよ。', fx: '「図面と書類」 +5', up: null },
  grand: { t: '総組 ── ブロックを、もっと大きなブロックに', who: 'mirai', say: '船台に載せる回数が減ると、つなぎ目も、危ない高い所の仕事も減ります。', fx: '巨大クレーンの使い道が見えた', up: 'block' },
  para:  { t: '一隻を待たずに、次の一隻', who: 'frank', say: '船台がひとつだったころは、いつも何かを待っていたね。', fx: '並行建造が当たり前になった', up: 'block' },
};

// ================= 小さなトラブル（答えが見えている）
reg('t_rain', (s, d) => { const p = P(s, d); return { cam: 'ship', pid: p.id, lines: [['gen', 'normal', `雨が三日やまん。濡れたまま溶接すると、${label(p)}の継ぎ目に「す」が入るぞ。`]], choices: [
  { t: '乾くまで待つ', d: '5日止まる', do: () => stop(p, 5) }, { t: '帆布の屋根を張る', d: `${yen(m(p, .04))}。遅れない`, do: s => pay(s, m(p, .04), 'mat') }, { t: '合羽を着て続ける', d: '遅れない。溶接の質が落ち、疲れがたまる', do: s => { qa(p, -7); s.fatigue += 8; } }] }; });
reg('t_cut', (s, d) => { const p = P(s, d); return { cam: 'ship', pid: p.id, lines: [['daisuke', 'panic', '社長、やっちまいました……。船底の板、三センチ短く切ってたっす！'], ['gen', 'normal', '継ぎ足せば、見た目はごまかせる。……見た目はな。']], choices: [
  { t: '切り直す', d: `${yen(m(p, .05))}、3日`, do: s => { pay(s, m(p, .05), 'mat'); stop(p, 3); } }, { t: '継ぎ足して、検査で正直に話す', d: '4日。溶接の質が少し落ちるが、信用 +1', do: s => { stop(p, 4); qa(p, -3); addTrust(s, 1); } }, { t: '継ぎ足して、だまっておく', d: '遅れない。クロさんの虫めがねが、こわい', do: () => { qa(p, -13); } }] }; });
reg('t_back', (s, d) => { const p = P(s, d); return { cam: 'frank', pid: p.id, lines: [['gen', 'normal', '……いたた。社長、すまん。腰をやった。'], ['frank', 'wonder', '源さん、すわって！ ぼくがやるよ。何をすればいい？'], ['gen', 'normal', 'その背丈で、この梁をか。']], choices: [
  { t: 'フランクが、下のほうを全部やる', d: '4日おくれる。みんなが笑って、疲れ −12', do: s => { stop(p, 4); s.fatigue = clamp(s.fatigue - 12, 0, 100); } }, { t: '近くの大工さんに頼む', d: yen(Math.max(60, s.w * 9)), do: s => pay(s, Math.max(60, s.w * 9), 'wage') }, { t: '湿布を貼って、続けてもらう', d: '遅れない。疲れ +15', do: s => { s.fatigue = clamp(s.fatigue + 15, 0, 100); } }] }; });
reg('t_add', (s, d) => { const p = P(s, d), up = Math.round(p.price * .06 / 10) * 10, who = { 1: 'todo', 2: 'wata', 3: 'wata', 4: 'taka', 5: 'kuma' }[p.tier]; return { cam: 'ship', pid: p.id, lines: [[who, 'normal', p.tier === 1 ? 'なあ、魚群探知機もつけてくれんか。いまさらだが。' : 'あのね、いまさらなんだけど……設備をひとつ、足してもらえないかしら。']], choices: [
  { t: '引き受ける', d: `代金 ${yen(up, 1)}。艤装の仕事が15%ふえる。納期はそのまま`, do: s => { p.price += up; p.outW *= 1.15; } }, { t: '納期を延ばせるなら、と答える', d: `代金 ${yen(up / 2, 1)}、仕事+15%、納期 +15日`, do: () => { p.price += Math.round(up / 2); p.outW *= 1.15; p.due += 15; } }, { t: 'こんどの船で、と断る', d: '何も変わらない', do: () => {} }] }; });
reg('t_noise', (s, d) => { const p = P(s, d); return { cam: 'town', pid: p.id, lines: [['', '', '夕方、近所のおばあさんが、門の前に立っている。'], ['gin', 'normal', '「カンカンいう音で、孫が昼寝できない」と。町の方のお声でございます。']], choices: [
  { t: '防音の囲いをつける', d: yen(m(p, .03)), do: s => { pay(s, m(p, .03), 'fix'); addTrust(s, 1); } }, { t: '昼の一時間、音を止める', d: '6日おくれる。町の人の満足度と信用が少し上がる', do: s => { stop(p, 6); addTrust(s, 1.5); if (s.sat.town) s.sat.town = clamp(s.sat.town + 8, 0, 100); } }, { t: 'お孫さんを、進水式に招く', d: 'うまくいけば、造船所のファンがふえる', do: s => { addTrust(s, .8); say(s, '「大きくなったら、ここで働く」と言われた', 'good'); } }] }; });
reg('t_paint', (s, d) => { const p = P(s, d); return { cam: 'ship', pid: p.id, lines: [['daisuke', 'sorry', '塗ったとこ、ぷつぷつしてるっす……。潮風で、湿ってたみたいで。'], ['mirai', 'think', '湿度計を見て、塗る日を決めませんか？ 昔の記録もあります。']], choices: [
  { t: '塗り直す', d: `${yen(m(p, .025))}、4日`, do: s => { pay(s, m(p, .025), 'mat'); stop(p, 4); qo(p, 4); } }, { t: 'ミライに、塗る日の決まりを作ってもらう', d: '7日おくれる。仕上がり +8、腕前 +1', do: s => { stop(p, 7); qo(p, 8); s.skill += 1; } }, { t: '上から、もう一回塗る', d: '遅れない。仕上がりが落ちる', do: () => qo(p, -9) }] }; });
reg('t_sup', (s, d) => { const p = P(s, d), who = { 3: 'wata', 4: 'taka', 5: p.type === 'sub' ? 'fuka' : 'kuma' }[p.tier] || 'taka'; return { cam: 'ship', pid: p.id, lines: [[who, 'normal', 'うちの監督を一人、現場に置かせてもらいます。毎日、記録を見せてください。'], ['daisuke', 'panic', '毎日!? ……オレの字、読めるっスかね。'], ['mirai', 'think', '見せて困るものは、ないはずです。ただ、書類の手間はふえます。']], choices: [
  { t: '全部見せる。現場にも入ってもらう', d: '8日おくれる。書類 +8、信用 +1.5', do: s => { stop(p, 8); p.fix.paper = (p.fix.paper || 0) + 8; addTrust(s, 1.5); } }, { t: '担当をつけて、まとめて報告する', d: `${yen(m(p, .008))}。書類 +4`, do: s => { pay(s, m(p, .008), 'wage'); p.fix.paper = (p.fix.paper || 0) + 4; } }, { t: '「造るのに専念させてほしい」と断る', d: '遅れない。信用 −2', do: s => addTrust(s, -2) }] }; });

// ================= 原因をさがすトラブル。証言は現場の本当の状態から作る。ダイスケの勘は、だいたい外れる
const CASE = {
  gap: { title: 'ブロックが合わない', tier: 3, at: 0, open: (p) => [['mirai', 'worry', `${label(p)}のブロックをつないだら、すき間が三センチ。図面では、ぴったりなのに。`], ['kuro', 'doubt', '力ずくで寄せるのは、おすすめしないかな。中に力が残るからね。']], cause: [
    { id: 'heat', w: s => s.policy === 2 ? 5 : 2 + Math.max(0, s.fatigue - 40) / 12, clue: ['gen', '溶接したての板を触ってみろ。まだ熱い。片側ばかり、続けて溶接しとる。'], fix: '溶接の順番を、左右交互に変える', note: 'fit' },
    { id: 'floor', w: s => (s.jam - 1) * 2 + (lvOf(s, 'block') < 2 ? 2 : .5), clue: ['mirai', '定盤に水を流したら、すみっこに溜まりました。床が、かたむいてるみたいです。'], fix: '定盤の水平を、測り直す' },
    { id: 'draw', w: s => Math.max(.5, s.projects.length - 1) + (lvOf(s, 'design') ? 0 : 3), clue: ['mirai', '右のブロックの図面は「第三版」、左は「第二版」って書いてあります。'], fix: '図面の版を、そろえ直す' }], red: ['daisuke', '気合いで引っぱれば、入るっしょ！ ……ほら、クレーンが非力なだけっス！'] },
  pipe: { title: '配管がぶつかる', tier: 3, at: 1, open: (p) => [['daisuke', 'panic', '機関室で、配管と電線がおんなじ場所を通ってるっす！ これ、つかないっしょ！']], cause: [
    { id: 'draw', w: s => lvOf(s, 'design') >= 2 ? .6 : 4, clue: ['gen', '配管屋と電気屋の図面を重ねてみろ。はじめから、同じ所に線が引いてある。'], fix: '立体の模型を作り、図面から直す', note: 'fail' },
    { id: 'change', w: s => 2 + s.projects.length, clue: ['mirai', '先週、お客さんの要望で動かした部屋、配管の班には伝わってなかったそうです。'], fix: '変更を、朝礼で全員に伝える決まりを作る' },
    { id: 'maker', w: s => (techMode(s, 'power') === 'partner' ? 3 : .5), clue: ['mirai', '届いたエンジン、カタログより台座が八センチ大きいです。測りました。'], fix: 'メーカーに連絡し、台座を作り直してもらう' }], red: ['daisuke', '配管、ちょっと曲げちゃえばいけるっしょ。オレ、曲げるの得意っス！'] },
  vib: { title: '船がふるえる', tier: 4, at: 1, open: (p) => [['mirai', 'worry', `${label(p)}の試し運転で、ある速さになると、船じゅうの食器がカタカタ鳴るんです。`], ['kuro', 'loupe', '音はうそをつかないよ。どこから来る音か、聞き分けられるかな。']], cause: [
    { id: 'prop', w: s => 3 - (techMode(s, 'power') === 'own' ? 1 : 0), clue: ['gen', '船尾がいちばん揺れる。羽根の回る数と、ふるえの数が、ぴったり同じだ。'], fix: 'プロペラの羽根の形を変える' },
    { id: 'bed', w: s => 1.5 + Math.max(0, s.fatigue - 30) / 15, clue: ['mirai', 'エンジンを止めずに台座のボルトを触ったら、一本だけ、熱くてゆるんでました。'], fix: 'エンジンの据付けを、やり直す' },
    { id: 'reson', w: () => 2, clue: ['kuro', 'その速さをすぎると、ぴたりとやむね。船体そのものが、鐘みたいに鳴っているのかな。'], fix: '船体の中に、補強の柱を足す' }], red: ['daisuke', 'お客さんには「そういう仕様」って言えば、いけるっしょ！'] },
  frost: { title: 'タンクの外に、霜', tier: 5, at: 1, only: 'lng', open: () => [['mirai', 'worry', 'LNGタンクの冷却試験で、外の壁に、手のひらほどの霜がつきました。'], ['kuma', 'normal', '霜は、冷たさの足あとです。……出航までに、消えていますね？']], cause: [
    { id: 'gap', w: s => 2 + (techMode(s, 'cryo') === 'own' ? 2 : 0), clue: ['gen', '霜の形が、断熱材の継ぎ目とそっくり同じ、まっすぐな線だ。'], fix: '断熱材の継ぎ目を、二重に組み直す' },
    { id: 'hole', w: s => 2 + (s.policy === 2 ? 3 : 0), clue: ['mirai', '霜は点々と丸くて、ガス検知器も、そこだけ鳴るんです。'], fix: '内側の膜の針穴をさがし、溶接し直す' },
    { id: 'meter', w: () => 1.6, clue: ['daniele', '……温度計と霜の場所が、食いちがっているな。うちが三年つまずいたのは、それだ。冷えたのは壁ではなく、支えの金具だ。'], fix: 'タンクを支える金具に、断熱をはさむ' }], red: ['daisuke', '冬だからっしょ！ 今日、寒いっスもん！'] },
  round: { title: '円が、まるくない', tier: 5, at: 0, only: 'sub', open: () => [['mirai', 'worry', '耐圧殻の輪を測ったら、まん丸より九ミリ、つぶれています。'], ['fuka', 'normal', '九ミリ。……地上では、だれも気づかない差です。でも、海の底は見のがしてくれません。'], ['daisuke', 'normal', '九ミリって、オレの爪より小さいっスよ……？']], cause: [
    { id: 'weight', w: () => 3, clue: ['gen', '横に寝かせると縦につぶれ、立てると直る。……自分の重さで、たわんどるんだ。'], fix: '輪の内側に、仮の支えを入れて組む' },
    { id: 'weld', w: s => 2 + (s.policy === 2 ? 3 : 0) + Math.max(0, s.fatigue - 35) / 12, clue: ['mirai', '溶接の前は、まん丸でした。溶接した側だけ、内に引っぱられてます。'], fix: '反対側から同時に、二人で溶接する' },
    { id: 'plate', w: s => (techMode(s, 'pressure') === 'partner' ? 3 : 1), clue: ['ino', 'おう、頼まれて板の厚みを測ったぜ。端と端で、二ミリちがう。材料の時点で、くるってらあ。'], fix: '鋼板を選び直し、厚みをそろえる' }], red: ['daisuke', '水圧で押されたら、そのうち丸くなるっしょ！'] },
};
for (const id in CASE) {
  const C = CASE[id];
  const gen = (s, d) => {
    const p = P(s, d), c = C.cause.find(x => x.id === d.cause), again = d.n > 1, cost = m(p, .012 * (again ? 1.8 : 1)), days = [0, 2, 3, 5, 8, 10][p.tier];
    const order = d.order.map(i => C.cause[i]), hard = p.tier >= 4 && !d.look;
    const lines = [...(again ? [['mirai', 'worry', `……直したはずの所が、また同じです。原因は、べつにあったみたいです。`]] : C.open(p)), C.red.length > 2 ? C.red : [C.red[0], 'rush', C.red[1]]];
    if (!hard || d.look) lines.push([c.clue[0], c.clue[0] === 'mirai' ? 'think' : 'normal', c.clue[1]]); else lines.push(['mirai', 'think', 'みんなの言うことが、ばらばらです。もう少し調べれば、手がかりが出るかもしれません。']);
    const fixes = order.map(x => ({ t: x.fix, d: `${yen(cost)}、${days}日。原因が当たっていれば、これで直る`, do: s => { pay(s, cost, 'mat'); stop(p, days); if (x.id === d.cause) { s.stat.solved++; qa(p, 5); p.fix.fit = (p.fix.fit || 0) + 4; addTrust(s, 1); say(s, `${C.title} ── 原因は、これだった。みごと解決`, 'good'); if (x.note && !has(s, x.note)) (s.later ??= []).push([s.day + 2, x.note]); } else if (d.n < 2) { say(s, '直ったように見える……', 'info'); (s.recur ??= []).push([s.day + days + 9, 'c_' + id, { ...d, n: 2, look: 1 }]); } else { qa(p, -8); say(s, `${C.title} ── 応急処置のまま、進めることになった`, 'warn'); } } }));
    return { cam: 'ship', pid: p.id, title: C.title, lines, choices: [...fixes, hard ? { t: '工程を止めて、徹底的に調べる', d: `${days + 4}日とまるが、確かな証言が手に入る`, do: s => { stop(p, days + 4); s.queue.unshift({ k: 'scene', id: 'c_' + id, data: { ...d, look: 1 } }); } } : { t: 'このまま進める', d: '遅れない。検査の点が大きく下がる', do: () => { qa(p, -10); p.fix.strength = (p.fix.strength || 0) - 5; } }] };
  };
  reg('c_' + id, gen);
}
// 「調べる」は、いま表示中の場面が片づいた直後に差しこむ
const SMALL = [['t_rain', 1, 3, 0], ['t_cut', 1, 3, 0], ['t_back', 1, 2, 0], ['t_add', 1, 4, 1], ['t_noise', 1, 4, 0], ['t_paint', 2, 4, 1], ['t_sup', 3, 5, 0]];
HOOKS.trouble = (s, p, at) => {
  const rate = [0, .42, .6, .85, .95, 1][p.tier] - (s.policy === 0 ? .15 : 0) + (s.policy === 2 ? .15 : 0) + (s.fatigue > 55 ? .12 : 0); if (rnd(s) > rate) return; s.stat.trouble++;
  const cs = Object.keys(CASE).filter(k => CASE[k].tier <= p.tier && CASE[k].at === at && (!CASE[k].only || CASE[k].only === p.type) && s.flags.lastCase !== k);
  const must = Object.keys(CASE).find(k => CASE[k].only === p.type && CASE[k].at === at);
  if (cs.length && (must || rnd(s) < .75)) { const k = must || cs[Math.floor(rnd(s) * cs.length)], C = CASE[k], w = C.cause.map(c => Math.max(.2, c.w(s))); let r = rnd(s) * w.reduce((a, b) => a + b, 0), i = 0; for (; i < w.length - 1; i++) if ((r -= w[i]) <= 0) break; const order = [0, 1, 2]; for (let j = 2; j > 0; j--) { const q = Math.floor(rnd(s) * (j + 1)); [order[j], order[q]] = [order[q], order[j]]; } s.flags.lastCase = k; scene(s, 'c_' + k, { pid: p.id, cause: C.cause[i].id, order, n: 1 }); return; }
  const l = SMALL.filter(x => x[1] <= p.tier && x[2] >= p.tier && x[3] === at && s.flags.lastSmall !== x[0]); if (l.length) { const x = pick(s, l); s.flags.lastSmall = x[0]; scene(s, x[0], { pid: p.id }); }
};
HOOKS.daily = s => { if (s.recur?.length) { const go = s.recur.filter(x => x[0] <= s.day); if (go.length) { s.recur = s.recur.filter(x => x[0] > s.day); for (const x of go) if (s.projects.some(p => p.id === x[2].pid)) scene(s, x[1], x[2]); } } };

// ================= 会社と町の出来事（毎月、ときどき）
const big = (s, k) => Math.max(40, Math.round(s.w * 35 * k / 10) * 10);
reg('e_typhoon', s => ({ cam: 'sea', lines: [['mirai', 'worry', '大きな台風が、まっすぐ湾に向かっています。'], ['gen', 'normal', 'クレーンを寝かせて、船をつなげ。海をなめたら、いかん。']], choices: [
  { t: '全員で、しっかり備える', d: `5日、全部の仕事を止める`, do: s => { for (const p of s.projects) stop(p, 5); say(s, '台風は、何も壊さずに去った', 'good'); } }, { t: '大事なところだけ備える', d: `2日止める。${yen(big(s, .4))}ほどの被害が出そう`, do: s => { for (const p of s.projects) stop(p, 2); pay(s, big(s, .4), 'fix'); } }, { t: '予報が外れるのを祈る', d: '半分の確率で、何も起きない。外れたら、大きな被害', do: s => { if (rnd(s) < .5) say(s, '台風は、沖へそれた', 'good'); else { pay(s, big(s, 1.4), 'fix'); for (const p of s.projects) { stop(p, 6); qa(p, -4); } say(s, '台風が直撃。片づけに追われた', 'warn'); } } }] }));
reg('e_school', s => ({ cam: 'frank', lines: [['', '', '小学生が、社会科見学にやってきた。'], ['frank', 'laugh', 'ようこそ！ 船はね、鉄なのに浮くんだよ。どうしてだと思う？']], choices: [
  { t: '一日かけて、全部見せる', d: '2日止まる。信用 +2、疲れ −6', do: s => { for (const p of s.projects) stop(p, 2); addTrust(s, 2); s.fatigue = clamp(s.fatigue - 6, 0, 100); } }, { t: '進水のときに、また来てもらう', d: '信用 +0.5', do: s => addTrust(s, .5) }] }));
reg('e_steel', s => ({ cam: 'yard', lines: [['mirai', 'worry', '鉄の値段が上がるそうです。いまのうちに買っておくか、様子を見るか……。']], choices: [
  { t: 'いま、まとめて買う', d: `${yen(big(s, 1))}。これから造る船の材料代が、8%安くなる`, off: s.cash < big(s, 1) * 1.2, do: s => { pay(s, big(s, 1), 'mat'); for (const p of s.projects) if (!p.matPaid) p.mat *= .92; for (const p of s.projects) if (p.status === 'plan') p.cheap = 1; } }, { t: '必要なときに、必要なだけ', d: 'まだ着工していない船の材料代が、5%高くなる', do: s => { for (const p of s.projects) if (!p.matPaid) p.mat *= 1.05; } }] }));
reg('e_grad', s => ({ cam: 'yard', lines: [['gin', 'smile', '潮見高校の卒業生が、造船所で働きたいと。まだ何もできませんが、目がいい子たちです。']], choices: [
  { t: '迎え入れる', d: `${Math.max(1, Math.round(s.w * .15))}人ふえる。腕前の平均は少し下がるが、信用 +1`, do: s => { const n = Math.max(1, Math.round(s.w * .15)); s.skill = (s.skill * s.w + 26 * n) / (s.w + n); s.w += n; addTrust(s, 1); if (s.sat.town) s.sat.town = clamp(s.sat.town + 6, 0, 100); } }, { t: 'いまは、育てる余裕がない', d: '何も変わらない', do: () => {} }] }));
reg('e_fest', s => ({ cam: 'town', lines: [['todo', 'laugh', '港まつりだ！ 造船所の広場を貸してくれんか。屋台も出すぞ。'], ['daisuke', 'hype', '焼きイカ！ 焼きイカっしょ！']], choices: [
  { t: '広場を貸し、みんなで休む', d: '3日休み。疲れ −20、信用 +1。漁師と町の満足度 +6', do: s => { for (const p of s.projects) stop(p, 3); s.fatigue = clamp(s.fatigue - 20, 0, 100); addTrust(s, 1); for (const h of ['fish', 'town']) if (s.sat[h]) s.sat[h] = clamp(s.sat[h] + 6, 0, 100); } }, { t: '寄付だけして、仕事を続ける', d: yen(big(s, .15)), do: s => { pay(s, big(s, .15), 'fix'); addTrust(s, .5); } }] }));
reg('e_poach', s => { const n = Math.max(1, Math.round(s.w * .1)); return { cam: 'office', lines: [['daniele', 'sneer', '腕のいい職人を、少し分けてもらおうか。給料は、うちが上だ。'], ['gen', 'normal', '若いのが何人か、ぐらついとる。疲れがたまると、ああいう話が甘く聞こえるもんだ。']], choices: [
  { t: '手当を出して、引き止める', d: yen(big(s, .5)), do: s => pay(s, big(s, .5), 'wage') }, { t: '仕事の段取りを、みんなで見直す', d: s.fatigue < 35 ? '疲れが少ない職場だ。きっと残ってくれる' : `疲れがたまっている。${n}人くらい、抜けるかもしれない`, do: s => { if (s.fatigue < 35) say(s, '「ここのほうが、昼めしがうまい」。だれも辞めなかった', 'good'); else { s.w -= n; say(s, `${n}人が、ダニエレ・マリンへ移った`, 'warn'); } } }] }; });
reg('e_letter', s => { const b = s.ships[Math.floor(s.ships.length / 2)]; return { cam: 'sea', lines: [['', '', `「${b.name}」の船長から、葉書が届いた。`], ['', '', `『あの船で、もう何年も海に出ています。しけの夜も、よく帰ってきてくれます。造ってくれて、ありがとう』`], ['frank', 'smile', '……壁に貼っておこう。']], end: s => { s.fatigue = clamp(s.fatigue - 8, 0, 100); addTrust(s, .5); } }; });
reg('e_claim', s => { const b = s.ships.filter(x => x.g === 'C').at(-1) || s.ships.at(-1), c = Math.max(60, Math.round(b.price * .03 / 10) * 10); return { cam: 'office', lines: [['mirai', 'worry', `「${b.name}」から連絡です。渡した船の、ポンプのまわりが水っぽいって。`], ['gen', 'normal', '検査に受かることと、長くもつことは、べつの話だからな。']], choices: [
  { t: 'すぐに直しに行く', d: `${yen(c)}。信用 +1`, do: s => { pay(s, c, 'fix'); addTrust(s, 1); b.fixed = 1; } }, { t: '次の点検のときに見る', d: '信用 −2.5', do: s => { addTrust(s, -2.5); b.fixed = 1; } }] }; });
HOOKS.monthly = s => {
  if (s.chapter === 1 && !s.flags.ch1done) return; const M = dateOf(s.day).m, busy = s.projects.length > 0; if (s.queue.length > 1) return;
  const f = (id, gap) => { if (s.day - (s.flags['ev_' + id] ?? -9999) < gap) return false; s.flags['ev_' + id] = s.day; scene(s, id); return true; };
  if (M === 9 && busy && rnd(s) < .5 && f('e_typhoon', 700)) return; if (M === 3 && rnd(s) < .5 && f('e_grad', 700)) return; if (M === 8 && rnd(s) < .5 && f('e_fest', 1000)) return;
  if (s.ships.some(x => x.g === 'C' && !x.fixed && s.day - x.d > 60 && s.day - x.d < 500) && rnd(s) < .35 && f('e_claim', 200)) return;
  if (rnd(s) < .16) { const l = [['e_school', 1200, true], ['e_steel', 700, s.projects.some(p => !p.matPaid)], ['e_poach', 900, s.chapter >= 3 && s.w > 15], ['e_letter', 1500, s.ships.length >= 5]].filter(x => x[2]); if (l.length) f(pick(s, l)[0], 900); }
};
