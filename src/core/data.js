// 単位: お金は「万円」、仕事量は「人日」、1か月=30日、1年=360日。0日目 = 1年目の10月1日。
export const MONTH = 30, YEAR = 360, WAGE = 35;

/** 船。size は必要な船台の大きさ(1〜4)。tech は特別な技術 */
export const SHIPS = {
  boat:    { name: '沿岸漁船', tier: 1, size: 1, cut: 30, asm: 96, out: 30, mat: 950, price: 2600, days: 95, lab: 'boat', client: '潮見漁協', note: '湾の漁師が毎日使う、12メートルの船。' },
  shallow: { name: '潮待たず漁船', tier: 1, size: 1, cut: 36, asm: 112, out: 44, mat: 1200, price: 3500, days: 105, lab: 'boat', tech: ['light'], client: '潮見漁協', note: '満載でも、干潮の港に帰れる浅い船。' },
  islander:{ name: '島の渡し船', tier: 2, size: 2, cut: 170, asm: 540, out: 330, mat: 4700, price: 11200, days: 170, lab: 'roll', client: '渡瀬汽船', note: '島と町をむすぶ、60人乗りの客船。' },
  tug:     { name: 'タグボート', tier: 2, size: 2, cut: 200, asm: 590, out: 400, mat: 6000, price: 13800, days: 180, lab: 'roll', client: '港湾組合', note: '大きな船を押す、小さな力持ち。' },
  coaster: { name: '内航貨物船', tier: 3, size: 3, cut: 800, asm: 2700, out: 1000, mat: 34000, price: 66000, days: 260, lab: 'bend', client: '大洋商事', note: '国内の港をめぐる、長い船倉の船。' },
  ferry:   { name: 'カーフェリー', tier: 3, size: 3, cut: 850, asm: 2700, out: 2000, mat: 48000, price: 96000, days: 290, lab: 'roll', tech: ['power'], client: '渡瀬汽船', note: '車と人を、いっしょに運ぶ。背が高いので揺れに注意。' },
  bulk:    { name: 'ばら積み貨物船', tier: 4, size: 3, cut: 4600, asm: 15000, out: 4800, mat: 236000, price: 385000, days: 410, lab: 'bend', client: '大洋商事', note: '穀物や鉱石をそのまま積む、外海の働きもの。' },
  survey:  { name: '海洋調査船', tier: 4, size: 3, cut: 3600, asm: 12000, out: 9500, mat: 268000, price: 460000, days: 430, lab: 'roll', tech: ['power'], client: '海洋庁', note: '静かに進み、海の底の音を聞く。' },
  cape:    { name: '大型ばら積み船', tier: 4, size: 4, cut: 9500, asm: 33000, out: 8000, mat: 500000, price: 820000, days: 460, lab: 'bend', client: '大洋商事', note: '全長300メートル近い、鉄鉱石の運び手。大ドックでしか造れない。' },
  lng:     { name: '大型LNG運搬船', tier: 5, size: 4, cut: 19000, asm: 72000, out: 36000, mat: 1560000, price: 2600000, days: 720, lab: 'cold', tech: ['cryo', 'power'], client: '北極エナジー', note: 'マイナス162度の貨物を、冷たいまま海の向こうへ。' },
  sub:     { name: '深海調査潜水艦', tier: 5, size: 4, cut: 16000, asm: 66000, out: 46000, mat: 1880000, price: 3200000, days: 760, lab: 'dive', tech: ['pressure', 'power'], client: '海洋庁', note: '深い海の水圧に耐え、そして必ず帰ってくる船。' },
};
export const TRUST_NEED = [0, 0, 18, 33, 50, 68];
export const TRUST_CAP = [0, 34, 50, 68, 88, 100];
export const TIER_NAME = ['', '小さな船', '町の船', '国内の船', '外海の船', '夢の船'];

/** 建物。lv[i] はレベル i+1。cap=同時に働ける人数, eq=設備の速さ */
export const BUILD = {
  office: { name: '事務所', icon: 'office', what: 'フランクの机と、父の模型がある', lv: [{}] },
  stock: { name: '資材置き場', icon: 'stock', what: '鋼板を置く。加工場まで近いほど、運ぶ人が減る', lv: [{ flow: 1 }, { cost: 1300, days: 15, flow: .62, t: '磁石クレーンで、いっぺんに運ぶ' }, { cost: 16000, days: 30, flow: .4, t: '自動倉庫。使う順に鋼板が出てくる' }] },
  shop: { name: '加工場', icon: 'shop', what: '鋼板を切って、曲げる', lv: [{ cap: 2, eq: 1 }, { cost: 2300, days: 25, cap: 6, eq: 1.5, t: 'ガス切断機。2人→6人まで働ける' }, { cost: 24000, days: 50, cap: 20, eq: 2.2, t: 'NC切断と大型プレス。20人まで' }, { cost: 90000, days: 80, cap: 60, eq: 3.2, t: '自動切断ライン。60人まで' }] },
  block: { name: '組立定盤', icon: 'block', what: '船台に載せる前に、陸で船体の一部を組む', max: 4, lv: [{ cost: 580, days: 12, cap: 3, eq: 1, t: '船体の一部を陸で先に組み、船台の日数を縮める' }, { cost: 3600, days: 25, cap: 10, eq: 1.35, t: '屋根つき。大きなブロックも雨の日も組める' }, { cost: 28000, days: 50, cap: 34, eq: 1.9, t: '溶接ロボット。ブロックどうしをつなぐ総組も' }, { cost: 100000, days: 80, cap: 95, eq: 2.6, t: '巨大ブロック工場。船の輪切りをまるごと造る' }] },
  ware: { name: '艤装工場', icon: 'ware', what: '進水した船に、機械・配管・内装をつける', lv: [{ cap: 3, eq: 1, quay: 1 }, { cost: 2100, days: 25, cap: 8, eq: 1.4, quay: 2, t: '岸壁を2隻ぶんに。8人まで' }, { cost: 22000, days: 50, cap: 26, eq: 1.9, quay: 3, t: '配管ユニット工場。26人まで' }, { cost: 80000, days: 80, cap: 80, eq: 2.7, quay: 5, t: '大型艤装センター。80人まで' }] },
  design: { name: '設計室', icon: 'design', what: '図面づくりが速くなり、検査の書類も整う', lv: [{ cost: 1500, days: 18, rate: 3, paper: 8, t: '専任の設計士。図面3倍' }, { cost: 13000, days: 35, rate: 9, paper: 15, t: '立体模型で配管の衝突を見つける' }, { cost: 60000, days: 60, rate: 28, paper: 22, t: '水槽と計算機をそなえた技術研究所' }] },
  canteen: { name: '食堂と寮', icon: 'canteen', what: '疲れがとれ、腕の上がりが早くなる', lv: [{ cost: 750, days: 14, rest: 10, t: 'あたたかい昼ごはん' }, { cost: 9000, days: 30, rest: 20, t: '寮と技能道場。新人が早く育つ' }, { cost: 45000, days: 50, rest: 30, t: '大食堂と診療所、保育所も' }] },
  light: { name: '軽合金工場', icon: 'plant', tech: 'light', what: '軽い部材を自社で加工する', lv: [{ cost: 2700, days: 22, t: '軽量加工を自社で育てる' }] },
  power: { name: '推進機工場', icon: 'plant', tech: 'power', what: '静かで力のあるエンジンとプロペラを育てる', lv: [{ cost: 17000, days: 45, t: '推進技術を自社で育てる' }] },
  cryo: { name: '極低温タンク工場', icon: 'plant', tech: 'cryo', what: 'マイナス162度を閉じこめる断熱タンクを造る', lv: [{ cost: 130000, days: 100, t: '断熱技術を自社で育てる' }] },
  pressure: { name: '耐圧殻工場', icon: 'plant', tech: 'pressure', what: '厚い鋼を、まんまるに曲げて溶接する', lv: [{ cost: 130000, days: 100, t: '耐圧技術を自社で育てる' }] },
};
export const CRANE = [{ name: '木の三脚クレーン', t: 3 }, { name: 'ジブクレーン', t: 30, cost: 3300, days: 25, d: '30トン。中型のブロックを吊れる' }, { name: '大型ジブクレーン', t: 200, cost: 29000, days: 50, d: '200トン。家ほどのブロックを吊れる' }, { name: 'ゴライアスクレーン', t: 800, cost: 160000, days: 90, d: '800トン。船の輪切りをまるごと吊る、湾の新しい目印' }];
export const ROAD = [{ name: '土の道', k: 1 }, { name: '砂利とレール', k: 1.7, cost: 450, days: 8 }, { name: '舗装と一方通行', k: 2.7, cost: 8000, days: 20 }, { name: '自走台車の専用路', k: 4.2, cost: 45000, days: 35 }];
export const POLICY = [{ name: 'ていねい', sp: .86, q: 9, f: -1 }, { name: 'ふつう', sp: 1, q: 0, f: 0 }, { name: '突貫', sp: 1.28, q: -11, f: 1 }];

/** 土地。x は 3D の座標と共通 */
export const LANDS = [
  { id: 0, name: '父の造船所', x0: -12, x1: 12 },
  { id: 1, name: '東の空き地', x0: 12, x1: 40, cost: 1700, d: '中型船台が置ける、となりの空き地', ch: 1 },
  { id: 2, name: '西の塩田あと', x0: -46, x1: -12, cost: 11000, d: '大型船台が2本ならぶ、広い塩田あと', ch: 3 },
  { id: 3, name: '東の岬', x0: 40, x1: 82, cost: 55000, d: '大ドックを掘れる、固い岩の岬', ch: 4 },
  { id: 4, name: '西の岬', x0: -86, x1: -46, cost: 50000, d: '人目につかない静かな入江。屋内ドックに向く', ch: 4 },
];
const S = [];
const col = (z, x, w) => { S.push({ id: `${z}A${x}`, land: z, x, z: -18, w, row: 'A' }, { id: `${z}B${x}`, land: z, x, z: -30, w, row: 'B' }); };
[-8, 0, 8].forEach(x => col(0, x, 7)); [17, 26, 35].forEach(x => col(1, x, 8)); [-18, -29, -40].forEach(x => col(2, x, 9.5)); [47, 60, 73].forEach(x => col(3, x, 11)); [-53, -66, -79].forEach(x => col(4, x, 11));
export const SLOTS = S;
export const slotOf = id => S.find(s => s.id === id);

/** 船台。cap は一度に働ける人数 */
export const SITES = {
  a: { name: '父の船台', land: 0, x: 0, size: 1, cap: 3, len: 11, w: 5 },
  b: { name: '第二船台', land: 0, x: -8, size: 1, cap: 3, len: 11, w: 5, cost: 1300, days: 20, d: '小型船をもう1隻、並べて造れる' },
  c: { name: '中型船台', land: 1, x: 19, size: 2, cap: 9, len: 16, w: 8, cost: 4800, days: 40, d: '渡し船やタグボートが造れる', ch: 1 },
  d: { name: '大型船台', land: 2, x: -20, size: 3, cap: 26, len: 25, w: 11, cost: 30000, days: 60, d: 'フェリーや貨物船が造れる', ch: 3 },
  e: { name: '第二大型船台', land: 2, x: -38, size: 3, cap: 26, len: 25, w: 11, cost: 34000, days: 60, d: '大型船を2隻、並べて造れる', ch: 3 },
  f: { name: '大ドック', land: 3, x: 60, size: 4, cap: 75, len: 38, w: 16, cost: 230000, days: 140, d: '海水を入れて船を浮かべる、300メートルのドック', ch: 4 },
  g: { name: '屋内ドック', land: 4, x: -66, size: 4, cap: 75, len: 36, w: 15, cost: 190000, days: 120, d: '屋根つきのドック。精度のいる船に向く', ch: 4 },
};
/** 艤装岸壁の係留場所 */
export const QUAYS = [{ x: 11.6, z: 7, land: 0 }, { x: 33, z: 9, land: 1 }, { x: -29, z: 13, land: 2 }, { x: 44, z: 20, land: 3 }, { x: 77, z: 20, land: 3 }];

export const TECH = {
  light: { name: '軽量加工', own: 'light', fee: .1, partner: '瀬戸アルミ', d: '船を軽くして、浅く浮かべる', ch: 2 },
  power: { name: '推進・静音', own: 'power', fee: .07, partner: '東亜内燃機', d: '力強く、静かに進む', ch: 3 },
  cryo: { name: '極低温の断熱', own: 'cryo', fee: .055, partner: '氷室断熱', d: 'マイナス162度を守る', ch: 4 },
  pressure: { name: '耐圧殻', own: 'pressure', fee: .05, partner: '深山重工', d: '深海の水圧に耐える', ch: 4 },
};

/** 株主。mult は会社の値打ちに対する買値の気前よさ */
export const HOLDERS = {
  family: { name: 'フランク家' },
  fish: { name: '潮見の漁師たち', who: 'todo', step: 8, max: 32, mult: 1.9, ch: 1, want: '約束を守ること。配当は、ちょっとでいい', perk: '仕事のない日の修理の口が増える' },
  inomata: { name: '猪又鉄工所', who: 'ino', step: 8, max: 16, mult: 1.6, ch: 1, want: '長いつきあいと、そこそこの配当', perk: '外注の費用が3割安くなる' },
  town: { name: '町の人たち', who: 'gin', step: 8, max: 24, mult: 1.35, ch: 2, want: '町に働く場所が増えること。人を減らさないで', perk: '腕のいい人が入社してくれる' },
  taiyo: { name: '大洋商事', who: 'taka', step: 10, max: 30, mult: 1.5, ch: 3, want: '毎年の成長と、しっかりした配当', perk: '交渉の持ち点 +1' },
  daniele: { name: 'ダニエレ・マリン', who: 'daniele', step: 12, max: 36, mult: 2.1, ch: 3, want: '会社の支配。金はいくらでも出す', perk: '高く買ってくれる。それだけだ' },
  market: { name: '市場の株主', who: 'gin', step: 22, max: 22, mult: 1.8, ch: 4, want: '利益の伸びと配当。毎年、数字を見る', perk: '上場。信用 +6、融資の枠が広がる' },
};
export const SHIP_NAMES = {
  1: ['第一潮見丸', '大漁丸', '海鳴丸', '朝凪丸', '福まねき丸', '波の子丸', '若潮丸', '恵比寿丸', '磯千鳥', '浜風丸'],
  2: ['しまなみ号', 'かもめ', '力丸', 'みなと丸', 'はやせ', '夕凪', 'どっこい丸', 'あおさぎ'],
  3: ['フェリーあけぼの', '東風丸', 'さんふらっと', '瀬戸の月', '日和丸', 'あさぎり'],
  4: ['パシフィック・コーギー', 'オーシャン・ポウ', '海燕', 'グレート・テイル', 'しおじ', 'ロング・ウォーク'],
  5: ['ノーザン・フランク', '深海の灯', 'オーロラ・ポウ', 'なみのゆりかご', 'わだつみ', 'アイス・リリー'],
};
