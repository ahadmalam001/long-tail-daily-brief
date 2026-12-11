// Survival Radar: compare two daily snapshots (day A -> day B).
// Usage: node scripts/survival.mjs YYYY-MM-DD YYYY-MM-DD
// Reads data/snapshots/<A>.json and <B>.json, writes data/survival-<B>.json.
// Pure computation from saved snapshots — no network, no API key.
// A pool "survives" if its pool address is still in day B's trending top 20.
// Price change A->B uses base_token_price_usd from both snapshots (not the
// 24h field, which is a different window). Liquidity change likewise.
// Disappeared pools: current liquidity/price are NOT in day B's snapshot,
// so they are reported as unknown, not invented.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const [fromDate, toDate] = process.argv.slice(2);
if (!fromDate || !toDate) {
  console.error('usage: node scripts/survival.mjs YYYY-MM-DD YYYY-MM-DD');
  process.exit(1);
}
const load = (d) => JSON.parse(readFileSync(join(ROOT, 'data', 'snapshots', `${d}.json`), 'utf8'));
const A = load(fromDate);
const B = load(toDate);

const byAddr = (snap, list) => {
  const m = new Map();
  for (const p of snap[list].data) m.set(p.attributes.address, p.attributes);
  return m;
};
const bTrend = byAddr(B, 'trending_pools');
const bNew = byAddr(B, 'new_pools');
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const chg = (a, b) => (a === null || b === null || a === 0 ? null : ((b - a) / a) * 100);

function track(listName, aList) {
  return A[aList].data.map((p) => {
    const a = p.attributes;
    const inTrend = bTrend.get(a.address) || null;
    const inNew = !inTrend ? bNew.get(a.address) || null : null;
    const b = inTrend || inNew;
    const priceA = num(a.base_token_price_usd);
    const priceB = b ? num(b.base_token_price_usd) : null;
    const liqA = num(a.reserve_in_usd);
    const liqB = b ? num(b.reserve_in_usd) : null;
    return {
      name: a.name,
      address: a.address,
      pool_created_at: a.pool_created_at,
      status: b ? (inTrend ? 'bertahan di top 20' : 'bertahan (di daftar baru)') : 'keluar dari top 20',
      survived: !!b,
      price_usd_from: priceA,
      price_usd_to: priceB,
      price_change_pct: chg(priceA, priceB),
      liquidity_usd_from: liqA,
      liquidity_usd_to: liqB,
      liquidity_change_pct: chg(liqA, liqB),
      volume_usd_h24_to: b ? num(b.volume_usd && b.volume_usd.h24) : null,
      price_change_h24_to: b ? num(b.price_change_percentage && b.price_change_percentage.h24) : null,
    };
  });
}

const trending = track('trending', 'trending_pools');
const fresh = track('new', 'new_pools');
const surv = trending.filter((r) => r.survived);
const liqChanges = surv.map((r) => r.liquidity_change_pct).filter((v) => v !== null).sort((x, y) => x - y);
const median = liqChanges.length ? liqChanges[Math.floor(liqChanges.length / 2)] : null;
const biggestFall = [...surv].filter((r) => r.liquidity_change_pct !== null).sort((x, y) => x.liquidity_change_pct - y.liquidity_change_pct)[0] || null;

const gapDays = Math.round((Date.parse(toDate) - Date.parse(fromDate)) / 86400000);
const out = {
  from_date: fromDate,
  to_date: toDate,
  gap_days: gapDays,
  gap_note: gapDays === 1
    ? 'Perbandingan harian (jeda 1 hari).'
    : `Perbandingan jeda ${gapDays} hari (bukan harian) — snapshot hari di antaranya tidak diambil dan tidak di-backfill.`,
  from_fetched_at_wib: A.fetched_at_wib,
  to_fetched_at_wib: B.fetched_at_wib,
  disclaimer: 'Data saja, bukan saran finansial. Bukan ajakan beli/jual.',
  attribution: 'Market data by CoinGecko API',
  summary: {
    trending_total: trending.length,
    trending_survived: surv.length,
    trending_disappeared: trending.length - surv.length,
    new_total: fresh.length,
    new_survived: fresh.filter((r) => r.survived).length,
    median_liquidity_change_pct_survivors: median,
    biggest_liquidity_fall: biggestFall ? { name: biggestFall.name, liquidity_change_pct: biggestFall.liquidity_change_pct } : null,
  },
  trending,
  new_pools: fresh,
};
writeFileSync(join(ROOT, 'data', `survival-${toDate}.json`), JSON.stringify(out, null, 2));
console.log(`survival saved: data/survival-${toDate}.json`,
  `trending ${out.summary.trending_survived}/${out.summary.trending_total} bertahan,`,
  `new ${out.summary.new_survived}/${out.summary.new_total} bertahan,`,
  `median liq change survivors: ${median === null ? '—' : median.toFixed(1) + '%'}`);
