import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createStructuredData } from '../site/search-metadata.js';

const root = fileURLToPath(new URL('../', import.meta.url));
execFileSync('sh', ['scripts/build.sh'], { cwd: root, stdio: 'inherit' });
const assets = {};
const files = [
  ['/', 'site/index.html', 'text/html; charset=utf-8'],
  ['/styles.css', 'site/styles.css', 'text/css; charset=utf-8'],
  ['/app.js', 'site/app.js', 'text/javascript; charset=utf-8'],
  ['/demo.js', 'site/demo.js', 'text/javascript; charset=utf-8'],
  ['/icon.svg', 'assets/icon.svg', 'image/svg+xml'],
  ['/social.png', 'assets/social-card.png', 'image/png', true],
  ['/llms.txt', 'site/llms.txt', 'text/plain; charset=utf-8'],
  ['/downloads/x-streak.zip', 'dist/x-streak.zip', 'application/zip', true],
];
for (const [path, file, type, base64 = false] of files) {
  const body = await readFile(new URL(`../${file}`, import.meta.url));
  assets[path] = { type, base64, body: body.toString(base64 ? 'base64' : 'utf8') };
}
const { version } = JSON.parse(await readFile(new URL('../extension/manifest.json', import.meta.url), 'utf8'));
const structuredData = JSON.stringify(createStructuredData(version)).replaceAll('<', '\\u003c');
assets['/'].body = assets['/'].body
  .replace('<!-- structured-data -->', `<script type="application/ld+json">${structuredData}</script>`)
  .replaceAll('{{VERSION}}', version);
// Generate the Markdown alternate from the visible content, so FAQs and setup
// instructions cannot silently drift between the human and machine views.
const html = assets['/'].body;
const decode = text => text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const plain = text => decode(text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
const section = id => html.match(new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`))[0];
const intro = html.match(/<p class="hero-description">([\s\S]*?)<\/p>/)[1];
const features = [...section('how-it-works').matchAll(/<article\b[\s\S]*?<h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p>/g)];
const steps = [...section('install').matchAll(/<li><span>\d<\/span><div><strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/li>/g)];
const questions = [...section('questions').matchAll(/<details><summary>([\s\S]*?)<span aria-hidden="true">[\s\S]*?<\/summary><p>([\s\S]*?)<\/p><\/details>/g)];
assets['/index.md'] = {
  type: 'text/markdown; charset=utf-8',
  body: `# X Streak — Free X (Twitter) Blocker & Streak Counter\n\n${plain(intro)}\n\nThe website timer is an illustrative, resettable preview. Your extension streak starts at zero.\n\n## How X Streak works\n\n${features.map(([, title, description]) => `### ${plain(title)}\n\n${plain(description)}`).join('\n\n')}\n\n## Install X Streak in Chrome or Brave\n\nVersion ${version}. Free, manual installation on desktop Chrome and Brave.\n\n[Download the extension ZIP](https://xstreak.megabyte.sh/downloads/x-streak.zip).\n\n${steps.map(([, title, description], index) => `${index + 1}. **${plain(title)}.** ${plain(description.replace(/<button[\s\S]*?<\/button>/g, ''))}`).join('\n')}\n\nIn Brave, use brave://extensions instead of chrome://extensions. No store account needed.\n\n## Frequently asked questions\n\n${questions.map(([, question, answer]) => `### ${plain(question)}\n\n${plain(answer)}`).join('\n\n')}\n\n## Source, privacy, and support\n\nBuilt by [megabyte0x](https://github.com/megabyte0x). Independent project. Not affiliated with X Corp.\n\n- [Source code](https://github.com/megabyte0x/x-streak)\n- [Privacy policy](https://github.com/megabyte0x/x-streak/blob/main/store/PRIVACY.md)\n- [Help and feedback](https://github.com/megabyte0x/x-streak/issues)\n- [Canonical homepage](https://xstreak.megabyte.sh/)\n`,
};
assets['/version.json'] = { type: 'application/json', body: JSON.stringify({ version }) };
assets['/robots.txt'] = { type: 'text/plain', body: 'User-agent: *\nAllow: /\nSitemap: https://xstreak.megabyte.sh/sitemap.xml\n' };
assets['/sitemap.xml'] = { type: 'application/xml', body: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://xstreak.megabyte.sh/</loc></url></urlset>' };
// Permit exactly this JSON-LD block without weakening CSP with unsafe-inline.
const hash = createHash('sha256').update(structuredData).digest('base64');
const handler = (await readFile(new URL('../site/worker.js', import.meta.url), 'utf8'))
  .replace("script-src 'self';", `script-src 'self' 'sha256-${hash}';`);
const out = new URL('../dist/site/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('worker.mjs', out), `${handler}\nexport default createSiteWorker(${JSON.stringify(assets)});\n`);
console.log(`Built dist/site/worker.mjs with X Streak v${version}`);
