// src/ui/main.jsx → dist/index.html（すべて埋めこんだ1ファイル）
import * as esbuild from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { execFileSync } from 'node:child_process';
const root = path.resolve(import.meta.dirname, '..'), serve = process.argv.includes('--serve'), dev = process.argv.includes('--lab');
export async function build(entry = 'src/ui/main.jsx', out = 'dist/index.html') {
  const r = await esbuild.build({ entryPoints: [path.join(root, entry)], bundle: true, write: false, minify: !dev, format: 'iife', target: 'es2021', jsx: 'automatic', jsxImportSource: 'preact', outdir: path.join(root, 'dist'), loader: { '.webp': 'dataurl', '.svg': 'text', '.woff2': 'dataurl', '.png': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none' });
  const js = r.outputFiles.find(f => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script'), css = r.outputFiles.find(f => f.path.endsWith('.css'))?.text || '';
  const html = fs.readFileSync(path.join(root, 'src/ui/index.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js); fs.mkdirSync(path.join(root, path.dirname(out)), { recursive: true }); fs.writeFileSync(path.join(root, out), html); return html.length;
}
if (process.argv[1] === import.meta.filename) { const go = async () => { const n = await build(); console.log(`dist/index.html ${(n / 1e6).toFixed(2)} MB`); }; await go(); if (serve) { http.createServer(async (q, s) => { try { await go(); s.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); s.end(fs.readFileSync(path.join(root, 'dist/index.html'))); } catch (e) { s.writeHead(500); s.end(String(e)); } }).listen(5173, () => console.log('http://localhost:5173')); } }
