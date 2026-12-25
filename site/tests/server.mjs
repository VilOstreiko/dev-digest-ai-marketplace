import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import site from '../site.config.json' with { type: 'json' };

const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};
const base = new URL(site.siteUrl).pathname;
const root = resolve(process.argv[2]);
const port = Number(process.argv[3]);

function send(response, status, file) {
  response.writeHead(status, {
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
}

createServer((request, response) => {
  const { pathname, search } = new URL(request.url, 'http://localhost');
  if (!pathname.startsWith(base)) {
    response.writeHead(404).end();
    return;
  }
  const file = join(root, decodeURIComponent(pathname.slice(base.length)));
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(400).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith('/')) {
      response.writeHead(301, { location: `${pathname}/${search}` }).end();
      return;
    }
    if (existsSync(join(file, 'index.html'))) {
      send(response, 200, join(file, 'index.html'));
      return;
    }
  } else if (existsSync(file)) {
    send(response, 200, file);
    return;
  }
  send(response, 404, join(root, '404.html'));
}).listen(port, () => console.log(`http://localhost:${port}${base}`));
