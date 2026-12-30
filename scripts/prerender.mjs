import { createServer } from 'vite';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const distDir = join(root, 'dist');

const sitemapXml = readFileSync(join(distDir, 'sitemap.xml'), 'utf-8');
const routes = [...sitemapXml.matchAll(/<loc>https:\/\/samahair\.co\.uk([^<]*)<\/loc>/g)]
  .map(m => m[1] || '/');

const vite = await createServer({
  root,
  server: { middlewareMode: true },
  appType: 'custom',
});

const { render } = await vite.ssrLoadModule('/src/entry-server.jsx');
const template = readFileSync(join(distDir, 'index.html'), 'utf-8');

const headTagPattern = /^(?:<title>[^<]*<\/title>|<meta\b[^>]*\/>|<link\b[^>]*\/>)+/;

for (const url of routes) {
  const rendered = render(url);
  const match = rendered.match(headTagPattern);
  const headTags = match ? match[0] : '';
  const bodyHtml = match ? rendered.slice(match[0].length) : rendered;

  const page = template
    .replace(/<title>[^<]*<\/title>\s*<!--app-head-->/, headTags)
    .replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);

  const outPath = url === '/'
    ? join(distDir, 'index.html')
    : join(distDir, url.replace(/^\//, ''), 'index.html');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, page);
}

await vite.close();
console.log(`Prerendered ${routes.length} routes.`);
