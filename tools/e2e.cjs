// ブラウザで最初から結末まで通す。会話・試験・命名・検査・総会・結末は、すべて画面のボタンを押して進める。
// 経営の判断（受注・増築・資金集め）は tools/bot.mjs の方針を使い、時間は画面と同じ計算で早送りする。
// 使い方: node tools/e2e.cjs [own|partner|…] [幅 高さ] [途中で読み直す日,…]
const { chromium } = require('playwright'), path = require('path'), esbuild = require('esbuild'), root = path.resolve(__dirname, '..');
(async () => {
  const style = process.argv[2] || 'own', W = +(process.argv[3] || 1280), H = +(process.argv[4] || 760), reloads = (process.argv[5] || '200,900,2000').split(',').map(Number), t0 = Date.now();
  const bot = (await esbuild.build({ stdin: { contents: `import { STYLES, manage } from './tools/bot.mjs'; window.botManage = (s, k) => manage(s, STYLES[k]);`, resolveDir: root }, bundle: true, format: 'iife', write: false })).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }), p = await c.newPage(); const errs = [], seen = {}; p.on('pageerror', e => errs.push(e.stack.split('\n').slice(0, 3).join(' | '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const url = 'file://' + path.join(root, 'dist/index.html') + '?lite'; const open = async () => { await p.goto(url); await p.waitForFunction(() => window.frank); await p.addScriptTag({ content: bot }); await p.evaluate(() => { frank.ui.set.text = 0; }); };
  await open(); await p.click('text=はじめから');
  const info = () => p.evaluate(() => { const { ui } = frank, s = ui.s; return { day: s?.day, k: ui.party ? 'party' : s?.over ? 'over' : s?.queue[0]?.k, id: s?.queue[0]?.id, ended: s?.flags.ended, ch: s?.chapter, n: s?.ships.length, cash: Math.round(s?.cash || 0), scr: ui.scr, d: s && frank.G.dateText(s.day, 1) }; });
  const press = async sel => p.evaluate(sel => { const e = [...document.querySelectorAll(sel)].filter(x => !x.disabled); if (!e.length) return 0; const el = e[0], r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (r.width && top && !el.contains(top) && !top.contains(el) && r.bottom <= innerHeight) return -1; el.click(); return 1; }, sel);
  let stuck = 0, last = '', ch = 0, prev = null;
  for (let i = 0; i < 60000; i++) {
    const s = await info(), key = JSON.stringify([s.day, s.k, s.id, s.ended]); if (s.ch !== ch) { ch = s.ch; console.log(`第${ch}章`, s.d, s.n + '隻', s.cash + '万円', Math.round((Date.now() - t0) / 1000) + 's'); }
    if (s.ended && !s.k) break; if (s.k === 'over') throw new Error('倒産 ' + s.d);
    stuck = key === last ? stuck + 1 : 0; last = key; if (stuck > 90) { await p.screenshot({ path: path.join(root, '.cache/shots/stuck.png') }); throw new Error('進まない: ' + key); }
    if (!s.k) {
      if (reloads.length && s.day >= reloads[0]) { reloads.shift(); const a = await p.evaluate(() => { frank.save.auto(frank.ui.s, 1); return JSON.stringify(frank.ui.s); }); await open(); await p.click('text=つづきから'); await p.waitForFunction(() => frank.ui.scr === 'game'); const z = await p.evaluate(() => { frank.ui.speed = 0; return JSON.stringify(frank.ui.s); }); const A = JSON.parse(a), Z = JSON.parse(z); console.log('読み直し', s.d, Z.day - A.day <= 2 && A.ships.length === Z.ships.length && A.build.length === Z.build.length ? '一致' : '★ちがう', A.day, Z.day); if (Z.day - A.day > 2) throw new Error('保存と一致しない'); }
      await p.evaluate(style => { const { ui, G, act, bump } = frank, s = ui.s; ui.speed = 0; for (let i = 0; i < 400 && !s.queue.length && !s.over; i++) { if (s.day % 3 === 0) window.botManage(s, style); G.tick(s); if (s.queue[0]?.k === 'gameover') break; if (s.day % 45 === 0) { ui.world.sync(s); break; } } s.toasts?.splice(0); ui.line = 0; ui.ver++; bump(); }, style); await p.waitForTimeout(12); continue;
    }
    seen[s.k + (s.k === 'scene' ? ':' + s.id : '')] = 1; let r = 0;
    if (s.k === 'scene') { r = await press('.choice'); if (!r) r = await press('.dlg'); } else if (s.k === 'chapter') r = await press('.chap'); else if (s.k === 'lab') { r = await press('.labbox footer .btn.gh'); } else if (s.k === 'launch') r = await press('.launch .btn.big'); else if (s.k === 'party') r = await press('.party'); else if (s.k === 'inspect') { r = await press('.insp footer .btn'); } else if (s.k === 'deliver') r = await press('.dlv .btn.big'); else if (s.k === 'note') r = await press('.nt .btn'); else if (s.k === 'agm') r = await press('.agm > .btn.big'); else if (s.k === 'ending') { r = await press('.par') || await press('.endp > .btn.big') || await press('.finb .btn'); }
    if (r < 0) throw new Error('ボタンが隠れている: ' + key); await p.waitForTimeout(8);
  }
  const s = await info(); await p.waitForTimeout(300); await p.screenshot({ path: path.join(root, '.cache/shots/e2e-end.png') }); console.log('結末', s.d, s.n + '隻', '場面', Object.keys(seen).length, '種', 'エラー', errs.length, Math.round((Date.now() - t0) / 1000) + 's'); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
  // 結末のあとも続けられるか
  const after = await p.evaluate(() => { const { ui, G } = frank, s = ui.s; const d = s.day; for (let i = 0; i < 60 && !s.queue.length; i++) G.tick(s); return s.day - d; }); console.log('続き遊び', after + '日すすんだ'); await b.close(); process.exit(errs.length ? 1 : 0);
})().catch(e => { console.error('失敗', e.message); process.exit(1); });
