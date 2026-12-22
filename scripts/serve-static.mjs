// Strict static server that behaves like the production Apache/LiteSpeed host for QA purposes.
//   * an exact file wins; a path ending in "/" serves that directory's index.html
//   * a bare directory path 301-redirects to the same path + "/"
//   * NOTHING else is rewritten, so a missing exact file can never be hidden by a "clean" alias
//   * unknown paths return 404 (with /404.html as the body when that file exists, like ErrorDocument)
// Optional --delay <ext>:<ms> (repeatable) delays responses for one extension, e.g. --delay woff2:400,
// to stress-test font-swap layout shift without depending on the real network.
//
// Usage: node scripts/serve-static.mjs --root <dir> [--port 4173] [--host 127.0.0.1] [--delay woff2:400]
// Programmatic: import { startServer } from './serve-static.mjs'
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp',
};

export function startServer({ root, port = 0, host = '127.0.0.1', delays = {}, headers = {} } = {}) {
  const base = resolve(root);
  const requests = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local');
    let path;
    try { path = decodeURIComponent(url.pathname); } catch { res.writeHead(400).end('bad request'); return; }
    requests.push({ method: req.method, path });
    if (path.includes('\0') || path.split('/').includes('..')) { res.writeHead(400).end('bad path'); return; }
    const target = resolve(join(base, path));
    if (target !== base && !target.startsWith(base + sep)) { res.writeHead(400).end('bad path'); return; }
    const send = async (file, status = 200) => {
      const ext = extname(file).toLowerCase();
      if (delays[ext.slice(1)]) await new Promise((r) => setTimeout(r, delays[ext.slice(1)]));
      const body = await readFile(file);
      res.writeHead(status, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache', ...headers });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    try {
      let st = await stat(target).catch(() => null);
      if (st && st.isDirectory()) {
        if (!path.endsWith('/')) { res.writeHead(301, { Location: path + '/' + url.search }).end(); return; }
        const idx = join(target, 'index.html');
        st = await stat(idx).catch(() => null);
        if (st && st.isFile()) return await send(idx);
      } else if (st && st.isFile() && !path.endsWith('/')) {
        return await send(target);
      }
      const nf = join(base, '404.html');
      if ((await stat(nf).catch(() => null))?.isFile()) return await send(nf, 404);
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 not found');
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end('server error');
    }
  });
  return new Promise((ok, fail) => {
    server.once('error', fail);
    server.listen(port, host, () => ok({ server, port: server.address().port, host, requests, url: `http://${host}:${server.address().port}`, close: () => new Promise((r) => server.close(r)) }));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const val = (f, d) => (a.includes(f) ? a[a.indexOf(f) + 1] : d);
  const delays = {};
  a.forEach((x, i) => { if (x === '--delay') { const [e, ms] = a[i + 1].split(':'); delays[e] = Number(ms); } });
  if (!a.includes('--root')) { console.error('usage: node scripts/serve-static.mjs --root <dir> [--port 4173] [--delay woff2:400]'); process.exit(2); }
  const s = await startServer({ root: val('--root'), port: Number(val('--port', 4173)), host: val('--host', '127.0.0.1'), delays });
  console.log(`serving ${resolve(val('--root'))} at ${s.url}`);
}
