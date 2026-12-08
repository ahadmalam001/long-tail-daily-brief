// Long Tail Daily Brief — server proxy.
// Node 20+, no dependencies. Serves static dashboard from site/ and
// proxies CoinGecko Pro API under /api/cg/*.
//
// SECURITY: the CoinGecko API key lives ONLY in process.env (from .env,
// loaded below). It is never sent to the browser, never logged, and never
// committed (.env is gitignored). The browser calls /api/cg/<path> and the
// server attaches the key as a header server-side.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..');
const SITE = join(ROOT, 'site');
const PORT = Number(process.env.PORT || 3000);
const CG_BASE = 'https://pro-api.coingecko.com/api/v3';

// Minimal .env loader (no dependency): KEY=VALUE lines, no expansion.
for (const p of [join(ROOT, '.env')]) {
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

// Only these CoinGecko paths may be proxied (allowlist, no free proxy).
const ALLOWED = [
  /^\/onchain\/networks\/solana\/(trending_pools|new_pools)$/,
  /^\/onchain\/networks\/solana\/tokens\/[A-Za-z0-9]+\/info$/,
  /^\/onchain\/networks\/solana\/tokens\/[A-Za-z0-9]+$/,
  /^\/onchain\/networks\/solana\/pools\/[A-Za-z0-9]+$/,
  /^\/onchain\/networks\/solana\/pools\/[A-Za-z0-9]+\/ohlcv\/[A-Za-z0-9]+$/,
  /^\/onchain\/networks\/solana\/tokens\/[A-Za-z0-9]+\/top_holders$/,
  /^\/onchain\/pools\/megafilter$/,
  /^\/global$/,
  /^\/search\/trending$/,
  /^\/simple\/price$/,
  /^\/coins\/markets$/,
];

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/cg/')) {
      const cgPath = url.pathname.slice('/api/cg'.length);
      if (!ALLOWED.some((re) => re.test(cgPath.split('?')[0]))) {
        res.writeHead(403, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'path not allowed' }));
        return;
      }
      const key = process.env.COINGECKO_API_KEY;
      if (!key) {
        res.writeHead(500, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'COINGECKO_API_KEY not set on server' }));
        return;
      }
      const r = await fetch(CG_BASE + cgPath + url.search, {
        headers: { 'x-cg-pro-api-key': key, accept: 'application/json' },
      });
      const body = await r.text();
      res.writeHead(r.status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(body);
      return;
    }
    // Static site (dashboard). No directory traversal.
    let rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = normalize(join(SITE, rel));
    if (!file.startsWith(SITE)) {
      res.writeHead(403); res.end('forbidden'); return;
    }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch (e) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});

server.listen(PORT, () => console.log(`Long Tail Daily Brief on http://localhost:${PORT}`));
