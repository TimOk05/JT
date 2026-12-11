import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';

const root = path.resolve(process.argv.includes('--source') ? '.' : 'dist');
const prefix = '/JT/';
const port = Number(process.env.JT_PORT || 43818);
const mediaTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

http.createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://127.0.0.1');
    if (pathname === '/') {
      response.writeHead(302, { Location: prefix }).end();
      return;
    }
    const asset = decodeURIComponent(pathname.slice(prefix.length)) || 'index.html';
    const target = path.resolve(root, asset);
    const publicFile = ['index.html', 'styles.css', 'app.js', 'robots.txt'].includes(asset) || asset.startsWith('assets/');
    if (!pathname.startsWith(prefix) || !publicFile || !target.startsWith(root + path.sep)) {
      response.writeHead(404).end('Not found');
      return;
    }
    const content = await readFile(target);
    response.writeHead(200, {
      'Content-Type': mediaTypes[path.extname(target)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Robots-Tag': 'noindex, nofollow'
    }).end(content);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`JT the Barber: http://127.0.0.1:${port}${prefix}`));
