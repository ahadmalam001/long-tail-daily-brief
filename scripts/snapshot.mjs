// Daily snapshot fetcher: CoinGecko -> data/snapshots/YYYY-MM-DD.json
// Run: COINGECKO_API_KEY=... node scripts/snapshot.mjs
// (or put the key in .env; this script reads it the same minimal way as
// server.mjs). The key is used only as a request header, never written
// into the snapshot file.
import { mkdir, writeFile, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
for (const line of existsSync(join(ROOT, '.env')) ? readFileSync(join(ROOT, '.env'), 'utf8').split('\n') : []) {
  const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const BASE = 'https://pro-api.coingecko.com/api/v3';
const key = process.env.COINGECKO_API_KEY || '';

async function get(path) {
  const headers = { accept: 'application/json' };
  if (key) headers['x-cg-pro-api-key'] = key;
  const r = await fetch(BASE + path, { headers });
  if (!r.ok) throw new Error(`${path} -> HTTP ${r.status}`);
  return r.json();
}

const now = new Date();
const date = now.toISOString().slice(0, 10);
const snapshot = {
  date,
  fetched_at_utc: now.toISOString(),
  source: 'CoinGecko API (Pro v3, pro-api.coingecko.com)',
  network: 'solana',
  disclaimer: 'Data only. Not financial advice. Not a buy/sell recommendation.',
  attribution: 'Market data by CoinGecko API',
  trending_pools: await get('/onchain/networks/solana/trending_pools'),
  new_pools: await get('/onchain/networks/solana/new_pools'),
  global: await get('/global'),
  search_trending: await get('/search/trending'),
};

const dir = join(ROOT, 'data', 'snapshots');
mkdir(dir, { recursive: true }, (err) => {
  if (err) throw err;
  writeFile(join(dir, `${date}.json`), JSON.stringify(snapshot, null, 2), (e) => {
    if (e) throw e;
    console.log(`snapshot saved: data/snapshots/${date}.json`,
      `trending=${snapshot.trending_pools.data.length}`,
      `new=${snapshot.new_pools.data.length}`);
  });
});
