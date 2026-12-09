import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
execFileSync('sh', ['scripts/build.sh'], { cwd: root, stdio: 'inherit' });
const assets = {};
const files = [
  ['/', 'site/index.html', 'text/html; charset=utf-8'],
  ['/styles.css', 'site/styles.css', 'text/css; charset=utf-8'],
  ['/app.js', 'site/app.js', 'text/javascript; charset=utf-8'],
  ['/demo.js', 'site/demo.js', 'text/javascript; charset=utf-8'],
  ['/icon.svg', 'assets/icon.svg', 'image/svg+xml'],
  ['/social.png', 'store/screenshot-1280x800.png', 'image/png', true],
  ['/downloads/x-streak.zip', 'dist/x-streak.zip', 'application/zip', true],
];
for (const [path, file, type, base64 = false] of files) {
  const body = await readFile(new URL(`../${file}`, import.meta.url));
  assets[path] = { type, base64, body: body.toString(base64 ? 'base64' : 'utf8') };
}
const { version } = JSON.parse(await readFile(new URL('../extension/manifest.json', import.meta.url), 'utf8'));
assets['/version.json'] = { type: 'application/json', body: JSON.stringify({ version }) };
assets['/robots.txt'] = { type: 'text/plain', body: 'User-agent: *\nAllow: /\nSitemap: https://xstreak.megabyte.sh/sitemap.xml\n' };
assets['/sitemap.xml'] = { type: 'application/xml', body: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://xstreak.megabyte.sh/</loc></url></urlset>' };
const handler = await readFile(new URL('../site/worker.js', import.meta.url), 'utf8');
const out = new URL('../dist/site/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('worker.mjs', out), `${handler}\nexport default createSiteWorker(${JSON.stringify(assets)});\n`);
console.log(`Built dist/site/worker.mjs with X Streak v${version}`);
