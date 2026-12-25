import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describeRoutes } from '../src/lib/meta.ts';

const dist = resolve(process.argv[2]);
const template = readFileSync(join(dist, 'index.html'), 'utf8');
const catalog = JSON.parse(readFileSync(join(dist, 'catalog.json'), 'utf8'));

const escape = (text) =>
  text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

function fill(pattern, value, html) {
  if (!pattern.test(html)) throw new Error(`index.html: ${pattern} not found`);
  return html.replace(pattern, () => value);
}

const routes = describeRoutes(catalog);
for (const { path, title, description } of routes) {
  const file = join(dist, decodeURIComponent(path), 'index.html');
  const titled = fill(/<title>.*<\/title>/, `<title>${escape(title)}</title>`, template);
  const html = fill(
    /<meta name="description" content="" \/>/,
    `<meta name="description" content="${escape(description)}" />`,
    titled,
  );
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));
console.log(`Routes are written: ${routes.length}`);
