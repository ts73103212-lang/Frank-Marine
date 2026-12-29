import { SCENES, HOOKS, scene, once, push, addOffer, addTrust, pay, earn, borrow, raise, raiseInfo, construct, say, logEv, yen, setTech, clamp, lvOf, forecast, discover, cancel, freeSlots, dateOf, buildCost } from './engine.js';
import { SHIPS, HOLDERS } from './data.js';

export const CHAPTERS = [null,
  { t: '船台ひとつから', sub: '春までに、同じ漁船を三隻。', paw: '前足ひとつで、隠れる湾' },
  { t: '潮を待たずに帰れる船', sub: '株主の漁師たちとの、約束。', paw: '前足ひとつでは、少しはみ出す' },
  { t: '背伸びの季節', sub: '車も、人も、積み荷も。船は大きくなる。', paw: '前足ふたつ分の湾' },
  { t: '外の海へ', sub: '大ドックを、だれに任せる。', paw: '前足ふたつと、鼻先もいる' },
  { t: '冷たい海、深い海', sub: 'マイナス162度と、600メートルの底。', paw: 'もう、隠しきれないかもしれない' },
];
const T = (s, t) => s.ships.filter(x => SHIPS[x.type].tier === t).length, B = (s, k) => s.built[k] || 0;
export const GOALS = [null,
  [{ t: '漁協の注文を受ける', hint: '「受注」をひらき、漁船三隻の契約に肉球印を押そう', ok: s => B(s, 'boat') > 0 || s.projects.length > 0 }, { t: '現場の渋滞をほどく', hint: '「造船所」の構内図で、赤い道を見つけて建物を動かそう', ok: s => s.jam < 1.7 && s.day > 5, opt: 1 }, { t: '漁船を三隻、引き渡す', hint: '3月の終わりまで。先組み・第二船台・外注・人手、どれで縮める？', n: s => [B(s, 'boat'), 3] }],
  [{ t: '潮待たず漁船を引き渡す', hint: '「受注」に漁協の約束の船が届いている', n: s => [B(s, 'shallow'), 1] }, { t: '中型船台をつくる', hint: '「造船所」で東の空き地を手に入れ、中型船台を建てる', ok: s => !!s.sites.c?.on }, { t: '町の船を二隻、引き渡す', hint: '渡し船かタグボート。信用18から声がかかる', n: s => [T(s, 2), 2] }],
  [{ t: '大型船台をつくる', hint: '西の塩田あとの土地に建つ。借入か、新しい株主が力になる', ok: s => !!s.sites.d?.on }, { t: 'カーフェリーを引き渡す', hint: '「推進・静音」の技術を、自社で育てるか、組むか', n: s => [B(s, 'ferry'), 1] }, { t: '内航貨物船を引き渡す', hint: '長い船は、荷の積み方で折れる', n: s => [B(s, 'coaster'), 1] }],
  [{ t: '外海の船を二隻、引き渡す', hint: '信用50から。ばら積み貨物船か、海洋調査船', n: s => [T(s, 4), 2] }, { t: '大ドックを完成させる', hint: '東の岬の土地に。上場や大きな前金が助けになる', ok: s => !!s.sites.f?.on }, { t: '大型ばら積み船を送り出す', hint: '大ドックで造る、最初の船', n: s => [B(s, 'cape'), 1] }],
  [{ t: '大型LNG運搬船を引き渡す', hint: '「極低温の断熱」を、育てるか、組むか', n: s => [B(s, 'lng'), 1] }, { t: '深海調査潜水艦を引き渡す', hint: '「耐圧殻」を、育てるか、組むか。屋内ドックだと精度が上がる', n: s => [B(s, 'sub'), 1] }],
];
export const goalDone = (s, g) => g.ok ? !!g.ok(s) : g.n(s)[0] >= g.n(s)[1];

const L = (...a) => a, reg = (id, f) => { SCENES[id] = f; };
const loanFor = (s, need) => { const lack = Math.ceil((need - s.cash + 200) / 100) * 100; if (lack > 0) borrow(s, lack, true), s.loans.at(-1).rate = .03, s.loans.at(-1).em = false; };
const boats = s => s.projects.filter(p => p.type === 'boat');

// ---------------- はじまり
reg('intro1', { cam: 'model', paw: 1, bare: 1, lines: L(['', '', '十月。潮見町のはずれ、ちいさな造船所の事務所。父の机には、湾全体の精巧な模型が置いてある。'], ['frank', 'wonder', '父さん、どこまでがうちの造船所？'], ['papa', 'smile', 'いま、おまえの前足で隠れたところだけさ。'], ['frank', 'worry', '……これだけ？'], ['papa', 'laugh', 'これだけだ。四十年かけて、前足ひとつ分。漁船を造って、直して、また造ってな。'], ['papa', 'teach', '今日から、おまえが社長だ。この帽子も、机も、模型もやろう。']) });
reg('intro2', { cam: 'yard', lines: L(['frank', 'smile', '帽子、ぶかぶかだよ。'], ['papa', 'smile', 'かぶっているうちに、頭のほうが育つ。……ほら、さっそくお客さんだ。'], ['todo', 'normal', 'おう、新社長！ 漁協から注文だ。同じ漁船を三隻。春の漁に出たいから、三月の終わりまでに頼む。'], ['gen', 'normal', '船台はひとつ。いまの段取りだと、一隻に八十日はかかる。三隻なら、夏だな。'], ['daisuke', 'hype', 'いけるっしょ！ 気合いで！'], ['mirai', 'worry', 'あの、見習いのミライです。計算してみたんですけど……気合いだと、六十日足りません。'], ['frank', 'teach', 'うん。だから、やり方のほうを考えよう。まずは契約だ。「受注」を見てみて。']) });
reg('start1', { cam: 'frank', lines: L(['gen', 'normal', '図面ができたら現場に届けてくれ。社長の足が、うちの図面運びだ。'], ['frank', 'laugh', '短い足だけど、まかせて。'], ['mirai', 'normal', '時計は画面の上で、止めたり速めたりできます。困ったら止めて、ゆっくり考えましょう。']) });
reg('jam', { cam: 'yard', flow: 1, lines: L(['mirai', 'think', '社長。さっきから、みんな同じところで立ち止まってます。'], ['daisuke', 'rush', '人が足りないんスよ！ でっかいクレーンも買いましょう！ 三千三百万っしょ！'], ['gen', 'normal', '金庫には、その半分もないぞ。'], ['frank', 'wonder', '……待って。鋼板が、船台の前を端から端まで横切ってる。'], ['mirai', 'surprise', '「造船所」の構内図に、人の通り道が出るようにしました。赤いところが、詰まってる道です。']) });
reg('howto', s => { const land = freeSlots(s).length > 0; return { cam: 'berth', lines: L(['gen', 'normal', '一番船が船台に載った。だが、このままじゃ三隻目は夏になる。'], ['mirai', 'think', '縮める方法を、みんなに聞いてきました。どれも一長一短で……。'], ['ino', 'normal', 'となりの猪又鉄工所だ。うちで船体の一部を造ってやろうか。もちろん、お代はもらうがな。'], ['frank', 'teach', 'どれから始めようか。ほかの手も、あとで「造船所」から選べるはずだ。']), choices: [
  { t: '船台を増やす', d: `第二船台 1,300万円（20日）。足りない分は信用金庫から借りる。二隻を並べて造れるが、人手も材料代も二隻分いる`, do: s => { loanFor(s, 1300); construct(s, 'site', 'b'); } },
  { t: '陸で、先に組む', d: `組立定盤 580万円（12日）。船体の一部を陸で組んでから載せるので、船台の日数が縮む${land ? '' : '（空き地が必要）'}`, off: !land, do: s => { loanFor(s, 580); construct(s, 'new', 'block'); } },
  { t: '猪又鉄工所と組む', d: '二番船と三番船の一部を外注。設備はいらないが、1隻ごとに約300万円、もうけが減る', do: s => { for (const p of boats(s)) if (!p.matPaid) p.outsrc = 1; s.flags.ino = 1; } },
  { t: 'まずは、いまの段取りを見直す', d: '構内図で道を整え、人手を足して様子を見る。お金はほとんどかからない', do: () => {} }] }; });
reg('crunch', s => { const p = boats(s).filter(p => !p.paid[2] && p.terms[0] < .15), adv = Math.round(p.reduce((a, x) => a + x.price * .22, 0)), f = raiseInfo(s, 'fish'); return { cam: 'office', lines: L(['mirai', 'worry', '社長、受注額は過去最高なのに……金庫が、もうすぐ空になります。'], ['frank', 'worry', '船が売れるのは引き渡しのとき。でも、材料代と給料は、その前に出ていくんだ。'], ['gin', 'normal', '潮見信用金庫の銀次です。黒字なのにお金が足りない。造船では、よくあることでございます。'], ['gin', 'smile', '借りるか、前金をもらうか、株主になっていただくか。どれも「先のお金」ですが、返し方がちがいます。']), choices: [
  { t: '信用金庫から1,200万円を借りる', d: '5年で返す。利息は年3%ほど。会社はまるごと、うちのもの', do: s => { borrow(s, 1200, true); s.loans.at(-1).rate = .03; s.loans.at(-1).em = false; } },
  { t: `漁協に前金をお願いする（${yen(adv)}）`, d: '残りの船の代金の一部を、いま受け取る。利息はないが、信用を少し使う', off: adv < 200, do: s => { for (const x of p) { x.terms = [x.terms[0] + .22, x.terms[1], x.terms[2], x.terms[3] - .22]; } earn(s, adv); addTrust(s, -1.5); s.later = [...(s.later || []), [s.day + 6, 'terms']]; } },
  { t: `漁師たちに株主になってもらう（${yen(f.money)}）`, d: `返さなくていいお金。かわりに${f.pct}%の持ち主がふえ、約束と配当が待っている`, off: !f.can, do: s => raise(s, 'fish') },
  { t: '次の船の着工をずらして、しのぐ', d: '何も差し出さない。引き渡しが遅れるかもしれない', do: () => {} }] }; });
reg('kuro1', { cam: 'quay', lines: L(['kuro', 'loupe', '検査員のクロだよ。小さな船でも、海は手かげんしてくれないからね。'], ['kuro', 'normal', '見るのは二つ。水がもれないか。傾いても、起き上がるか。……正直に造ってあれば、こわくないよ。']) });
reg('ch1end', s => { const late = s.ships.filter(x => x.type === 'boat' && x.late > 0).length; return { cam: 'sea', lines: late ? L(['todo', 'normal', '三隻、たしかに受け取った。春の漁には、ちっと遅れたがな。'], ['frank', 'worry', 'ごめん、組合長。次は、もっとうまくやるよ。'], ['todo', 'laugh', 'がはは、船はいい出来だ。それがいちばんだ。']) : L(['todo', 'laugh', '春の海に、三隻そろって出られるとはな！ 先代でも、二隻がやっとだったぞ。'], ['gen', 'normal', '同じ船を続けると、型も手つきも覚える。三隻目は、するする組めたな。'], ['frank', 'laugh', 'みんなが、道と段取りを変えてくれたからだよ。']), end: s => { s.flags.ch1done = 1; if (!late) addTrust(s, 3); nextChapter(s); } }; });

// ---------------- 2章
reg('ch2', { cam: 'sea', lines: L(['todo', 'normal', 'フランク。今日は客じゃなく、株主として来た。漁師たちの頼みだ。'], ['todo', 'normal', '大漁の日にかぎって、船が重くて港に入れん。沖で潮が満ちるのを、何時間も待つんだ。魚は傷むし、家では晩めしが冷める。'], ['frank', 'serious', '……わかった。大漁の日も、潮を待たずに帰れる船を造る。約束するよ。'], ['mirai', 'happy', 'いまの約束、議事録に書いておきますね！'], ['daisuke', 'panic', '書いちゃったら、もう逃げられないっしょ！']) });
reg('tide', s => { const p = s.projects.find(x => x.type === 'shallow'), name = p?.name || '一番船'; return { cam: 'quay', anim: 'tide', lines: L(['', '', `「${name}」の試運転。魚と氷を満載にして、干潮の港に入ってみる。`], ['mirai', 'worry', '社長、船底が……！ 海底に、こすりかねません。すき間が、ほとんどない。'], ['gen', 'normal', '水槽では足りていたんだがな。氷と網と、現場で足した金具。本物の船は、図面より重くなる。'], ['todo', 'normal', '……まあ、潮を待てば使える船だ。いままで通りにな。'], ['frank', 'serious', 'ううん。約束は「潮を待たずに」だ。軽くする方法を探そう。']), choices: [
  { t: '軽い部材を加工する設備を買う', d: '軽合金工場 2,700万円。今年の配当は出せそうにない。直すのに30日。技術が会社に残り、次からも自分で造れる', do: s => { loanFor(s, 2700); const r = construct(s, 'new', 'light'); if (!r.ok) { s.cash -= 0; setTech(s, 'light', 'partner'); say(s, '空き地がなく、外注に切り替えた', 'warn'); } tideFix(s, p, 32, 0, 1); } },
  { t: '瀬戸アルミに外注する', d: '1隻につき約350万円。14日で直る。利益は減るが、確かな腕。設備はいらない', do: s => { setTech(s, 'light', 'partner'); tideFix(s, p, 14, 350, 1); } },
  { t: '船底の両脇に「浮き」をつける', d: '120万円、7日。浅く浮くが、船は遅くなる。漁師たちは、なんと言うだろう', do: s => { tideFix(s, p, 7, 120, 0); } }] }; });
function tideFix(s, p, days, cost, full) { s.flags.tideReal = 1; s.flags.tideKept = full ? 1 : 0; s.flags.tideHalf = full ? 0 : 1; if (cost) pay(s, cost, 'fee'); if (p) { p.tideDone = 1; p.status = 'rework'; p.wait = days; p.fix.stab = (p.fix.stab || 0) + 8; } s.sat.fish = clamp((s.sat.fish || 60) + (full ? 16 : -10), 0, 100); if (full) { delete s.designs.shallow; push(s, { k: 'lab', type: 'shallow' }); } logEv(s, full ? '軽い部材で、約束の船を造り直した' : '船底に浮きをつけて、間に合わせた', 'tide'); }
reg('tideok', s => ({ cam: 'sea', lines: s.flags.tideHalf ? L(['todo', 'normal', '浅い所は通れるようになった。……ただ、ちょっと遅い。市場の一番ぜりには間に合わんかもな。'], ['frank', 'worry', '約束の半分、だね。残りの半分は、宿題にさせて。']) : L(['', '', '大漁旗。干潮の港に、満載の船がすべりこむ。待っていた家族が、桟橋で手をふっている。'], ['todo', 'laugh', '見ろ、晩めしに間に合ったぞ！ フランク、約束どおりだ！'], ['frank', 'laugh', '船って、海の上だけのものじゃないんだね。']), end: s => { if (!s.flags.tideHalf) { addTrust(s, 4); s.sat.fish = 90; } } }));
reg('wata1', { cam: 'yard', lines: L(['wata', 'normal', '渡瀬汽船の渡瀬です。浅い船の話、島でも評判ですよ。うちの渡し船も、お願いできるかしら。'], ['gen', 'normal', '60人乗りか。いまの船台には、おさまらんぞ。'], ['frank', 'wonder', '東の空き地に、ひとまわり大きい船台がいるね。お金は……うん、考えどころだ。']) });
reg('invest2', { cam: 'office', lines: L(['gin', 'normal', '設備は、使う前にお金が出て、使ってから少しずつ戻ります。「会社」の画面で、一年先までの金庫の中身がのぞけますよ。'], ['mirai', 'think', '大きいものを買う前に、いま、どこで手が止まってるかを見たいです。工程の表に「満員」って出てるところが、詰まりどころですね。']) });

// ---------------- 3章
reg('ch3', { cam: 'sea', lines: L(['daniele', 'sneer', 'まだこんな所で、船の子どもを造っているのか。フランク。'], ['frank', 'wonder', '兄さん！'], ['daniele', 'normal', '私の造船所は、この湾の三倍だ。父の模型に、おさまらん大きさでな。……前足ひとつ分は、もう卒業したか？'], ['frank', 'smile', 'いま、前足ひとつじゃ少しはみ出すくらいだよ。'], ['daniele', 'laugh', 'はっ。次はフェリーだと聞いた。背の高い船は、欲ばるとひっくり返る。会社と同じだ。見ものだな。']) });
reg('kuro3', { cam: 'office', lines: L(['kuro', 'smile', '船級協会に移ったよ。国の海をまたぐ船を見る仕事だね。'], ['kuro', 'loupe', '見る所は五つに増える。寸法と、図面と、書類もだ。「造れた」だけじゃ、もう足りないかな。'], ['daisuke', 'sorry', '書類……オレ、昨日のやつコーヒーこぼしたっす……。']) });
reg('block3', { cam: 'yard', lines: L(['gen', 'normal', '漁船のとき、舳先だけ陸で組んだろう。あれを、船まるごとでやるんだ。'], ['mirai', 'think', '船を輪切りにして、いくつも同時に造る。船台では、つなぐだけ……。'], ['frank', 'teach', '船台は「組む場所」じゃなくて「つなぐ場所」。漁船で覚えたことが、大きくなって帰ってきたね。'], ['gen', 'normal', 'ただし、大きな輪切りは、大きなクレーンがないと吊れん。定盤とクレーン、低いほうに合わせることになる。']) });
reg('taka1', { cam: 'yard', lines: L(['taka', 'normal', '大洋商事の鷹取です。単刀直入に。国内航路の貨物船を探しています。御社の船は、遅れないと聞いた。'], ['taka', 'normal', '長い船倉の船です。先に言っておきますが、荷の積み方ひとつで折れる船を、私は二隻見ました。']) });
reg('bid', s => { const o = s.offers.find(x => x.type === 'coaster' && x.story); return { cam: 'office', lines: L(['taka', 'normal', '困ったことになりました。ダニエレ・マリンが、同じ貨物船を二割引きで、と。'], ['daniele', 'smile', '商売とは、そういうものだ。弟よ。'], ['frank', 'worry', '……二割も下げたら、うちは材料代も出ないよ。']), choices: [
  { t: '一割だけ下げて、食い下がる', d: '価格 −10%。まずは実績をつくる', do: () => { if (o) o.price = Math.round(o.price * .9 / 10) * 10; } },
  { t: '値段は変えず、造った船を見てもらう', d: s.stat.flower || s.ships.filter(x => x.g === 'A').length >= 2 ? 'いい評価の船が何隻もある。きっと伝わる' : 'まだ胸を張れる評価の船が少ない。伝わるかどうか……', do: s => { if (s.stat.flower || s.ships.filter(x => x.g === 'A').length >= 2) { addTrust(s, 2); say(s, '鷹取「検査の花丸を見ました。定価でけっこうです」', 'good'); } else if (o) { o.price = Math.round(o.price * .86 / 10) * 10; say(s, '鷹取「実績が足りません。14%下げてください」', 'warn'); } } },
  { t: '納期の早さで勝負する', d: '価格はそのまま。納期は15%短くなる', do: () => { if (o) o.days = Math.round(o.days * .85); } }] }; });

// ---------------- 4章
reg('ch4', { cam: 'sea', lines: L(['taka', 'normal', '国内では、もう御社の名を知らない船主はいません。次は、外海です。地球を半分まわる船を。'], ['gin', 'smile', '上場、という手もございます。株を、だれでも買えるようにする。大きなお金が集まり、大ぜいの目が注がれます。'], ['papa', 'teach', '持ち主が増えるとな、「うちの会社」の「うち」が広がるんだ。いいことも、重たいこともある。'], ['frank', 'serious', '外海は、いままでの船台じゃ足りなくなる。……大ドックを、考えるときかもしれない。']) });
reg('kuro4', { cam: 'office', lines: L(['kuro', 'normal', '外海担当の主任になったよ。嵐のまん中に、修理屋はいないからね。'], ['kuro', 'loupe', '船体の強さと、音と揺れ。七つ見せてもらう。……期待してるんだよ、これでも。']) });
reg('scout', { cam: 'office', lines: L(['mirai', 'worry', '社長。……ダニエレさんから、手紙をいただきました。「うちに来れば、大ドックを任せる」って。'], ['daniele', 'normal', 'あの娘は、おまえの所には惜しい。才能には、大きさにふさわしい場所がいる。'], ['frank', 'worry', '…………。'], ['mirai', 'think', 'わたし、ここが好きです。でも、大きな船を、自分の手で送り出してみたい気持ちも、ほんとうで。']), choices: [
  { t: '「大ドックを造る。その長を、ミライに任せたい」', d: '約束する。ミライと現場がふるい立つ（腕前 +3、疲れ −15）', do: s => { s.flags.miraiPromise = s.day; s.skill = clamp(s.skill + 3, 0, 96); s.fatigue = clamp(s.fatigue - 15, 0, 100); } },
  { t: '「決めるのはミライだよ。どちらでも応援する」', d: '引き止めない。考える時間をわたす（信用 +2）', do: s => { s.flags.miraiFree = 1; addTrust(s, 2); } },
  { t: '「みんなの給料を上げる。残ってほしい」', d: '全員に特別手当（給料1か月分）。疲れ −25', do: s => { pay(s, s.w * 35, 'wage'); s.fatigue = clamp(s.fatigue - 25, 0, 100); } }] });
reg('scoutin', { cam: 'office', lines: L(['mirai', 'happy', '社長。ダニエレさんに、お断りの手紙を出しました。'], ['mirai', 'normal', '「わたしの大ドックは、まだ図面の中です。でも、それを描くところから、やりたいんです」って。'], ['frank', 'laugh', '……じゃあ、図面から始めよう。大ドックの長は、ミライだ。']) });
reg('dock', { cam: 'dock', lines: L(['', '', '大ドックに、はじめて海水が入る。朝の光が、300メートルの水面をすべっていく。'], ['mirai', 'surprise', '……大きい。端っこの人が、豆つぶみたい。'], ['gen', 'normal', '見習いのころ、おまえは漁船の横で、釘の数をかぞえておったな。'], ['frank', 'teach', 'ミライ。今日からきみが、大ドック長だ。'], ['mirai', 'happy', 'はい！ ……最初の仕事は、道をふさいでる資材をどかすこと、ですね。']) });
reg('early4', { cam: 'quay', lines: L(['daisuke', 'rush', '社長！ 進水してから配管をつけるの、せまくて地獄っす！ 陸にあるうちに、つけちゃえばよくないっスか!?'], ['gen', 'normal', '……ダイスケ。おまえ、たまにいいことを言うな。'], ['daisuke', 'cool', 'たまに、は余計っしょ！']) });

// ---------------- 5章
reg('ch5', { cam: 'dock', lines: L(['kuma', 'normal', '北極エナジーの白熊です。マイナス162度の液体を、冷たいまま運ぶ船がほしい。一隻で、町ひとつの冬をあたためます。'], ['fuka', 'normal', '海洋庁の深見です。わたしがお願いしたいのは、600メートルの底まで行って、必ず帰ってくる船。'], ['daisuke', 'panic', '冷たいのと、深いの、いっぺんに来たっしょ!!'], ['frank', 'serious', 'どちらも、うちだけでは知らないことばかりだ。……どの技術を自分たちで育てて、どこをだれと組むか。湾の形が、そこで決まるね。']) });
reg('kuro5', { cam: 'office', lines: L(['kuro', 'normal', '……首席検査官だって。肩書きが長くて、名札が重いかな。'], ['kuro', 'loupe', '八つ見るよ。最後のひとつは、冷たさか、深さか。はじめて漁船を見た日と、同じ気持ちでね。']) });
reg('dan5', { cam: 'sea', lines: L(['daniele', 'aside', '……フランク。断熱タンクで、うちは三年つまずいた。温度計を信じすぎた。冷たさは、いちばん弱いすき間を探して出てくる。'], ['frank', 'wonder', '兄さん、教えてくれるの？'], ['daniele', 'normal', '勘ちがいするな。湾の名に傷がつくのが、気に入らんだけだ。']) });
reg('final', { cam: 'model2', paw: 2, dusk: 1, lines: L(['mirai', 'normal', '社長、ちょっとだけ来てください。大クレーンの上です。見せたいものがあって。'], ['', '', '夕暮れ。あの日の模型と、同じ角度から見る、本物の湾。'], ['papa', 'smile', 'フランク。どこまでが、うちの造船所だ？'], ['frank', 'wonder', '…………。'], ['', '', 'フランクは、そっと前足をのばした。ひとつ。……それから、もうひとつ。'], ['frank', 'worry', '……だめだ。両方そろえても、はみ出しちゃう。'], ['papa', 'laugh', 'なら、もう隠さなくていい。胸を張って、見せてやれ。'], ['daniele', 'aside', '……ふん。私の前足でも、足りんだろうな。'], ['frank', 'laugh', '父さん。ここまでが、うちの造船所だよ。']) });

// ---------------- お金と株主
reg('short', s => { const need = Math.ceil((-s.cash + Math.max(600, s.w * 110)) / 100) * 100, d = raiseInfo(s, 'daniele'), p = s.projects.filter(p => p.status !== 'done' && !p.paid[2]).sort((a, b) => b.price - a.price)[0], hurry = p && Math.round(p.price * Math.min(.18, p.terms[3] * .7)); return { cam: 'office', lines: L(['mirai', 'worry', `社長、金庫が空です。支払いが${yen(-s.cash)}、足りません。`], ['gin', 'normal', '待てば待つほど、選べる道は細くなります。いま、どういたしましょう。']), choices: [
  { t: `緊急融資を受ける（${yen(need)}）`, d: '年10%の高い利息。信用 −2', do: s => { borrow(s, need, true); addTrust(s, -2); } },
  { t: p ? `お客さんに代金の前倒しを頼む（${yen(hurry)}）` : 'お客さんに前倒しを頼む', d: '残りの代金の一部を先にもらう。かわりに総額を3%まける。信用 −2', off: !p || hurry < 50, do: s => { const k = hurry / p.price; p.terms = p.terms.slice(); p.terms[3] -= k + .03; p.terms[0] += k; earn(s, hurry); addTrust(s, -2); } },
  { t: `兄に株を買ってもらう（${yen(d.money)}）`, d: `ダニエレ・マリンが${d.pct}%の株主に。金額は大きい。口も大きい`, off: !d.can || s.chapter < 3, do: s => raise(s, 'daniele') },
  { t: '入金まで、なんとか待ってもらう', d: `120日つづくと、会社は人手にわたる（いま${s.short}日目）`, do: s => addTrust(s, -1) }] }; });
reg('tsuke', (s, d) => { const p = s.projects.find(x => x.id === d.pid) || s.projects[0]; if (!p) return { lines: L(['frank', 'smile', 'なんとか、材料は間に合ったみたいだ。']) }; return { cam: 'yard', lines: L(['gen', 'normal', '鋼板が来んと、手が動かせん。もう半月、みんな手持ちぶさただ。'], ['ino', 'normal', '鋼材屋に口をきいてやろうか。ツケで入れてもらえるようにな。そのぶん、ちいと高くつくが。']), choices: [
  { t: '鋼材をツケで買う', d: `材料代は、引き渡しのときに6%増しで払う。${SHIPS[p.type].name}の工事が、すぐ動き出す`, do: () => { p.credit = 1; } },
  { t: '注文を返上する', d: `受け取ったお金を返し、信用 −${4 + p.tier}。身軽になって立て直す`, off: s.projects.length < 2, do: s => cancel(s, p) },
  { t: '入金を待つ', d: '次の入金まで、工事は止まったまま', do: () => {} }] }; });
reg('motion', (s, d) => { const h = Object.keys(s.sat).sort((a, b) => s.holders[b] - s.holders[a])[0]; return { cam: 'office', lines: L([HOLDERS[h].who, h === 'daniele' ? 'normal' : 'normal', 'フランク社長の解任を、提案します。約束と数字が、守られていない。'], ['frank', 'worry', '…………。'], ['papa', 'teach', '株を渡すというのは、こういう日が来るかもしれん、ということだ。どう答える。']), choices: [
  { t: '特別配当を出し、来年の計画を約束する', d: `${yen(Math.max(300, s.cash * .2))}を配る。満足度 +22`, off: s.cash < 400, do: s => { s.cash -= Math.max(300, s.cash * .2); s.fy.flow -= Math.max(300, s.cash * .2); for (const k in s.sat) s.sat[k] = clamp(s.sat[k] + 22, 0, 100); } },
  { t: '現場を案内して、造っている船を見てもらう', d: s.trust > 45 ? '信用がある。言葉より伝わるかもしれない（満足度 +15、信用 −3）' : '信用が足りず、伝わりきらないかもしれない（満足度 +6、信用 −3）', do: s => { for (const k in s.sat) s.sat[k] = clamp(s.sat[k] + (s.trust > 45 ? 15 : 6), 0, 100); addTrust(s, -3); } },
  { t: '父と兄が、票を入れてくれるのを信じる', d: s.flags.papaVote ? '父の手は、もう借りられない。……社長の座が危ない' : '一度だけの切り札。父が古い仲間を説得する', do: s => { if (s.flags.papaVote) push(s, { k: 'gameover', why: 'motion' }); else { s.flags.papaVote = 1; for (const k in s.sat) s.sat[k] = clamp(s.sat[k] + 18, 0, 100); } } }] }; });
reg('grumble', s => { const h = Object.keys(s.sat).sort((a, b) => s.sat[a] - s.sat[b])[0]; return { cam: 'office', lines: L([HOLDERS[h].who, 'normal', { fish: '株主としてひとこと言わせてくれ。最近、港のことを忘れてないか。', inomata: 'つきあいは大事だがよ、紙切れ一枚じゃ工員に飯は食わせられん。', town: '町の人たちから、すこし不安の声が届いております。', taiyo: '成長の見えない会社に、資金は置いておけません。', daniele: '私の金を寝かせるな、弟よ。', market: '市場は正直です。株価が、答えになっております。' }[h]], ['frank', 'worry', '……うん。次の一年で、返事をするよ。']) }; });
reg('danboss', { cam: 'office', lines: L(['daniele', 'sneer', '大株主として来た。おまえの会社は、安い仕事を受けすぎる。来月から、私が受注を選ぶ。'], ['frank', 'serious', '株は渡した。でも、船を選ぶ前足までは渡してないよ、兄さん。']), choices: [{ t: '意見として聞き、決めるのは自分だと伝える', d: 'ダニエレの満足度 −12。現場は安心する（疲れ −8）', do: s => { s.sat.daniele = clamp(s.sat.daniele - 12, 0, 100); s.fatigue = clamp(s.fatigue - 8, 0, 100); } }, { t: '一年だけ、値づけの助言を受ける', d: 'ダニエレの満足度 +15。腕前 +2。漁師たちの満足度 −8', do: s => { s.sat.daniele = clamp(s.sat.daniele + 15, 0, 100); s.skill = clamp(s.skill + 2, 0, 96); if (s.sat.fish) s.sat.fish = clamp(s.sat.fish - 8, 0, 100); } }] });

// ---------------- 章の進みを見張る
export function begin(s) { push(s, { k: 'scene', id: 'intro1', data: {} }); push(s, { k: 'chapter', n: 1 }); push(s, { k: 'scene', id: 'intro2', data: {} }); addOffer(s, 'boat', { count: 3, price: 2600, due: 180, dueStep: 1, days: 180, story: 'first', until: 99999, np: 1 }); }
export function nextChapter(s) { s.chapter++; s.flags['ch' + s.chapter] = s.day; push(s, { k: 'chapter', n: s.chapter }); scene(s, 'ch' + s.chapter); logEv(s, `第${s.chapter}章「${CHAPTERS[s.chapter].t}」`, 'chapter'); if (s.chapter === 2) addOffer(s, 'shallow', { count: 2, price: 3500, story: 'tide', until: 99999, np: 1, days: 130 }); }
HOOKS.trial = (s, p) => { if (p.type === 'shallow' && p.story === 'tide' && !p.tideDone && !s.flags.tideReal) { p.status = 'trial'; scene(s, 'tide'); return true; } const k = { 1: 'kuro1', 3: 'kuro3', 4: 'kuro4', 5: 'kuro5' }[p.tier]; if (k) once(s, k); return false; };
HOOKS.delivered = (s, p) => { if (p.type === 'boat' && s.built.boat === 3 && s.chapter === 1) scene(s, 'ch1end'); if (p.type === 'shallow') once(s, 'tideok'); };
HOOKS.chapter = s => {
  for (const p of s.projects) if (p.wmat && (p.wmat === 14 || p.wmat % 45 === 0)) { scene(s, 'tsuke', { pid: p.id }); p.wmat++; break; }
  const d = s.day, c = s.chapter, since = d - (s.flags['ch' + c] || 0);
  if (c === 1) { if (s.projects.length && s.designs.boat) once(s, 'start1'); if (d >= 14 && s.jam > 2 && !s.flags.moved && s.projects.some(p => p.cut > 0)) once(s, 'jam'); if (s.projects.some(p => p.site && p.berth > p.berthW * .12) && d > 24) once(s, 'howto'); if (s.flags.sc_howto && d > s.flags.sc_howto + 8 && (s.cash < 420 || (d % 10 === 0 && forecast(s, 40).min < 60))) once(s, 'crunch'); if (!s.projects.length && !s.offers.length && (s.built.boat || 0) < 3) addOffer(s, 'boat', { count: 3 - (s.built.boat || 0), price: 2600, story: 'first', until: 99999 }); }
  if (c === 2) { if (s.built.shallow && s.trust >= 18 && once(s, 'wata1')) { addOffer(s, 'islander', { count: 1, story: 'wata', until: 99999, np: 1 }); once(s, 'invest2'); } if (s.flags.sc_wata1 && !s.flags.sc_block3 && s.projects.some(p => p.tier === 2 && p.site)) once(s, 'block3'); if (!s.built.shallow && !s.projects.some(p => p.type === 'shallow') && !s.offers.some(o => o.type === 'shallow')) addOffer(s, 'shallow', { count: 1, price: 3500, story: 'tide', until: 99999, np: 1, days: 130 }); }
  if (c === 3) { if (s.trust >= 33) { if (once(s, 'taka1')) addOffer(s, 'coaster', { count: 1, story: 'taka', until: 99999 }); if (!s.flags.ferryOffer && since > 25) { s.flags.ferryOffer = 1; addOffer(s, 'ferry', { count: 1, story: 'wata', until: 99999, np: 1 }); say(s, '渡瀬汽船から、カーフェリーの相談が届いた', 'mail'); } } if (s.flags.sc_taka1 && d > s.flags.sc_taka1 + 20 && s.offers.some(o => o.type === 'coaster' && o.story)) once(s, 'bid'); }
  if (c === 4) { if (since > 60 && once(s, 'scout')) { } if (s.flags.sc_scout && d > s.flags.sc_scout + 25) once(s, 'scoutin'); if (s.sites.f?.on && s.trust >= 50 && !s.built.cape && !s.offers.some(o => o.type === 'cape') && !s.projects.some(p => p.type === 'cape')) addOffer(s, 'cape', { count: 1, story: 'cape', until: 99999, np: 1 }); }
  if (s.sites.f?.on) once(s, 'dock'); if (s.notes.includes('early')) once(s, 'early4');
  if (c === 5) { if (s.trust >= 60 && !s.flags.lngOffer && since > 12) { s.flags.lngOffer = 1; addOffer(s, 'lng', { story: 'lng', until: 99999, np: 1, count: 1 }); addOffer(s, 'sub', { story: 'sub', until: 99999, np: 1, count: 1 }); say(s, 'LNG運搬船と潜水艦の、正式な引き合いが届いた', 'mail'); } if (s.projects.some(p => p.type === 'lng')) once(s, 'dan5'); }
  if ((s.holders.daniele || 0) >= 22) once(s, 'danboss');
  if (c > 1 && c < 5 && !s.queue.length && GOALS[c].every(g => g.opt || goalDone(s, g))) nextChapter(s);
  if (c === 5 && !s.flags.finale && s.built.lng && s.built.sub && !s.queue.length) { s.flags.finale = d; scene(s, 'final'); push(s, { k: 'ending' }); logEv(s, 'あの日と同じ角度から、湾を見渡した', 'paw'); }
};
/** 株主総会で一言 */
export const AGM_LINE = { fish: ['todo', { hi: '港の船は、うちの誇りだ。来年も頼むぞ。', mid: 'まあ、ぼちぼちだな。', lo: '最近、海のほうを向いてないんじゃないか。' }], inomata: ['ino', { hi: '持ちつ持たれつ、いい年だった。', mid: '仕事があるうちは、文句はねえよ。', lo: 'うちの若いのに、なんて言やいいんだ。' }], town: ['gin', { hi: '町に子どもの声が増えました。造船所のおかげです。', mid: '商店街は、まずまずの一年でした。', lo: '働く場所が減るのでは、と心配の声が。' }], taiyo: ['taka', { hi: '見事な数字です。続けてください。', mid: '悪くない。ですが、次の一手を伺いたい。', lo: 'この成長率では、説明がつきません。' }], daniele: ['daniele', { hi: '……悪くない。認めたわけではないがな。', mid: '物足りん。もっと欲を出せ。', lo: '私に任せれば、三倍にしてやるものを。' }], market: ['gin', { hi: '株価は、上場以来の高値でございます。', mid: '市場は、様子見といったところです。', lo: '売りが増えております。来期の見通しを、と。' }] };
