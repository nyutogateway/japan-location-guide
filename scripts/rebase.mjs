/**
 * GitHub Pages（サブパス配信）用の後処理。
 * dist/ 内の HTML の「/ から始まる内部パス」に BASE_PATH を付ける。
 *   例) BASE_PATH=/japan-location-guide  →  href="/news/" → href="/japan-location-guide/news/"
 * 本番（ドメイン直下）では実行しない。
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
if (!base) {
  console.log('[rebase] BASE_PATH 未設定のためスキップ');
  process.exit(0);
}

const DIST = new URL('../dist/', import.meta.url).pathname;
const ATTR = /\b(href|src|action|srcset|poster|data-src)="(\/(?!\/)[^"]*)"/g;

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (e.name.endsWith('.html')) yield p;
  }
}

const prefix = (url) => (url.startsWith(base + '/') ? url : base + url);

let files = 0;
for await (const file of walk(DIST)) {
  const html = await readFile(file, 'utf8');
  const out = html.replace(ATTR, (_, attr, value) => {
    if (attr === 'srcset') {
      return `${attr}="${value.split(',').map((s) => s.trim().replace(/^\/(?!\/)\S*/, prefix)).join(', ')}"`;
    }
    return `${attr}="${prefix(value)}"`;
  });
  if (out !== html) {
    await writeFile(file, out);
    files++;
  }
}
console.log(`[rebase] ${files} ファイルのパスに ${base} を付けました`);
