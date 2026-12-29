// 経営の操作・保存・倒産からの再開を、実際のクリックで確かめる。使い方: node tools/ops.cjs [幅 高さ]
const { chromium } = require('playwright'), path = require('path'), { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..'), url = 'file://' + path.join(root, 'dist/index.html') + '?lite';
let bad = 0;
const ck = (n, v) => { console.log(v ? '○' : '× だめ', n); if (!v) bad++; };
/** 自動プレイで、条件に合うところまで進めた会社を作る */
const make = cond => JSON.parse(execFileSync('node', ['--input-type=module', '-e', `import { run } from './tools/bot.mjs'; process.stdout.write(JSON.stringify(run('own', 1, { until: s => ${cond} }).s));`], { cwd: root, maxBuffer: 1e8 }));

async function main() {
  const W = +(process.argv[2] || 1280), H = +(process.argv[3] || 760);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [], fresh = async () => { const c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message)); return p; };
  let p = await fresh();
  const open = async () => { await p.goto(url); await p.waitForFunction(() => window.frank); };
  const load = s => p.evaluate(s => { const { ui, W, bump } = frank; ui.set.text = 0; ui.s = s; ui.scr = 'game'; ui.speed = 0; ui.line = 0; ui.modal = ui.panel = null; ui.party = null; ui.toasts = []; W.reset(s); bump(); }, s);
  const S = f => p.evaluate(`(() => { const s = frank.ui.s; return ${f}; })()`);
  const panel = async k => { if (!(await p.$(`.panel.p-${k}`))) await p.click(`.dock button:nth-child(${{ order: 1, yard: 2, company: 3, note: 4 }[k]})`); };
  const tab = n => p.click(`.panel .tabs button:nth-child(${n})`), first = async (sel, i = 0) => { const e = await p.$$(sel); if (!e.length) return false; await e.at(i).click(); return true; };
  const confirm = async () => { if (await p.$('.ask')) await p.click('.ask .pri'); };
  let a;
  await open();
  const mid = make('s.chapter>=3&&s.day>900&&!s.queue.length'); mid.cash = 60000; await load(mid);

  await panel('company'); a = await S('s.loans.length'); await first('.panel button:has-text("借りる")'); ck('信用金庫から借りる', await S('s.loans.length') === a + 1);
  a = await S('s.loans.length'); const r = await first('.panel button:has-text("返"):not([disabled])', -1); await confirm(); ck('返す', r && await S('s.loans.length') === a - 1);
  await tab(2); a = await S('s.w'); await first('.panel button:has-text("迎える")'); ck('人をむかえる', await S('s.w') > a);
  a = await S('s.policy'); await p.click(`.panel .seg button:nth-child(${a === 2 ? 1 : 3})`); ck('働き方をかえる', await S('s.policy') !== a);
  await tab(3); console.log('  株主の欄のボタン:', await p.$$eval('.panel .btn', e => e.map(x => x.textContent + (x.disabled ? '（不可）' : '')).join(' / ')));
  a = await S('JSON.stringify(s.holders)'); if (await first('.panel .pb .btn:not([disabled])')) { await confirm(); ck('株主とのやりとり', await S('JSON.stringify(s.holders)') !== a); }

  await panel('yard'); await tab(2); a = await S('s.build.length'); await first('.panel .buy .btn:not([disabled])'); await p.waitForTimeout(100); await p.click('.act .pri'); ck('建物をたてる', await S('s.build.length') === a + 1);
  await tab(2); a = await S('s.build.filter(b=>b.left).length'); await first('.panel .upg .btn:not([disabled])'); ck('建物を大きくする', await S('s.build.filter(b=>b.left).length') > a);
  await tab(3); a = await S('Object.keys(s.sites).length'); await first('.panel .buy .btn:not([disabled])'); ck('船台をふやす', await S('Object.keys(s.sites).length') > a);
  await tab(1); a = await S('s.build.map(b=>b.slot).join()'); const nm = await S('frank.G.BUILD[s.build.find(b=>!b.left&&b.type!=="office").type].name'); await p.click(`.bld[aria-label="${nm}"]`); await p.waitForTimeout(80); const sl = await p.$$('.slot.can:not(:has(.bld))'); await sl[Math.floor(sl.length / 2)].click(); await p.waitForTimeout(80); await p.click('.act .pri'); ck('建物を動かす', await S('s.build.map(b=>b.slot).join()') !== a);

  await panel('note'); await tab(2); a = await S('JSON.stringify(s.tech)'); if (await first('.duo button:not(.on):not([disabled])')) { await confirm(); ck('技術：自社と提携を切りかえる', await S('JSON.stringify(s.tech)') !== a); } else console.log('－ 技術の切りかえ: いまは選べない');
  await tab(3); await first('.panel button:has-text("試しなおす")'); await p.waitForTimeout(100); await p.click('.labbox .sea'); await p.waitForTimeout(3200); ck('試験をやりなおす', !!(await p.$('.res:not(.wait)'))); await p.click('.labbox footer .gh');

  await panel('order'); a = await S('[s.offers.length,s.projects.length]');
  if (a[0]) { await p.click('.offer'); await p.waitForTimeout(150); await first('.lev .step button:last-child:not([disabled])'); await p.click('.seal'); await p.waitForTimeout(1600); const z = await S('[s.offers.length,s.projects.length]'); ck('交渉して契約する', z[0] === a[0] - 1 && z[1] > a[1]); }

  // 保存と再開
  await load(make('s.day>=300&&!s.queue.length')); await p.click('[aria-label="設定と保存"]'); await first('.set button:has-text("残す")', 1);
  const d0 = await S('s.day'), j0 = await S('JSON.stringify(s)'); await p.click('text=いまの会社をコードにする'); await p.waitForSelector('.set textarea[readonly]');
  const code = await p.$eval('.set textarea[readonly]', e => e.value); console.log('  引きつぎコード', Math.round(code.length / 1024) + 'KB'); await p.click('.set header .ic');
  await p.evaluate(() => { for (let i = 0; i < 9; i++) frank.G.tick(frank.ui.s); frank.save.auto(frank.ui.s, 1); });
  await open(); await p.click('text=設定と保存'); await p.click('.set button:has-text("読みこむ"):not([disabled])'); await p.waitForFunction(() => frank.ui.scr === 'game'); ck('セーブ枠から再開', await S('JSON.stringify(s)') === j0 && await S('s.day') === d0);

  p = await fresh(); await open(); // 別の端末のつもりで、まっさらなブラウザを使う
  await p.click('text=設定と保存'); await p.fill('.set textarea:not([readonly])', 'FM1zこわれた'); await p.click('.set textarea:not([readonly]) + button'); await p.waitForSelector('.msg'); ck('こわれたコードは断る', await p.evaluate(() => frank.ui.scr) === 'title');
  await p.fill('.set textarea:not([readonly])', code); await p.click('.set textarea:not([readonly]) + button'); await p.waitForFunction(() => frank.ui.scr === 'game'); ck('引きつぎコードから再開', await S('JSON.stringify(s)') === j0);

  // 倒産 → 四半期の控えから
  await p.evaluate(() => {
    const { ui, G, save } = frank, s = ui.s; const pass = () => { const it = s.queue[0]; if (it.k === 'lab') return G.resolve(s, G.safeDesign(s, it.type)); const sc = it.k === 'scene' && G.SCENES[it.id], v = typeof sc === 'function' ? sc(s, it.data) : sc; G.resolve(s, it.k === 'launch' ? 'ためし丸' : v && v.choices ? Math.max(0, v.choices.findIndex(c => !c.off)) : 0); };
    for (let i = 0; i < 200; i++) { while (s.queue.length) pass(); G.tick(s); save.check(s); } while (s.queue.length) pass(); s.queue = [{ k: 'gameover', why: 'cash' }]; frank.bump();
  });
  await p.waitForSelector('text=からやり直す'); const od = await S('s.day'); await p.click('text=からやり直す'); await p.waitForTimeout(200); ck('倒産しても、控えからやり直せる', await S('!s.over') && await S('s.day') < od);

  await p.evaluate(() => { frank.ui.s.queue = []; frank.bump(); }); const d1 = await S('s.day'); await p.keyboard.press('3'); await p.waitForTimeout(1500); await p.keyboard.press(' '); ck('キーで速さを変える・止める', await S('s.day') > d1 && (await p.evaluate(() => frank.ui.speed) === 0 || await S('s.queue.length') > 0));
  if (errs.length) console.log('エラー', errs); await b.close(); console.log(bad || errs.length ? `だめ ${bad}件` : 'すべて通った'); process.exit(bad || errs.length ? 1 : 0);
}
main().catch(e => { console.error('失敗', e.message.slice(0, 700)); process.exit(1); });
