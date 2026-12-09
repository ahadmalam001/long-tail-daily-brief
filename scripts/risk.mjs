// Risk layer-2: build a token risk table from saved token-info files.
// Usage: node scripts/risk.mjs YYYY-MM-DD
// Reads data/snapshots/token-info-*.json (fetched via CoinGecko token info
// endpoint), writes data/risk-<date>.json keyed by token mint address.
// Flags are OUR rules, stated in the output — not CoinGecko fields:
//   - GT Score < 70 -> "GT Score rendah (<70)"
//   - Top-10 holders > 30% -> "Top-10 holder terkonsentrasi (>30%)"
//   - Holders < 2.000 -> "Holder sedikit (<2.000)"
//   - mint/freeze authority active (a real address, not "no"/null) ->
//     "Mint authority masih aktif" / "Freeze authority masih aktif"
//   - is_honeypot == "yes" -> "Honeypot (menurut CoinGecko)"
// mint/freeze "no" = inactive, null = unknown (no flag, reported as such).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const date = process.argv[2];
if (!date) { console.error('usage: node scripts/risk.mjs YYYY-MM-DD'); process.exit(1); }

const dir = join(ROOT, 'data', 'snapshots');
const files = readdirSync(dir).filter((f) => f.startsWith('token-info-') && f.endsWith('.json'));
const tokens = {};
for (const f of files) {
  const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const a = d.data && d.data.attributes;
  if (!a || !a.address) continue;
  const gt = typeof a.gt_score === 'number' ? a.gt_score : null;
  const top10Raw = a.holders && a.holders.distribution_percentage ? a.holders.distribution_percentage.top_10 : null;
  const top10 = top10Raw === null || top10Raw === undefined ? null : Number(top10Raw);
  const top10Num = Number.isFinite(top10) ? top10 : null;
  const holders = a.holders && typeof a.holders.count === 'number' ? a.holders.count : null;
  const mint = a.mint_authority ?? null;
  const freeze = a.freeze_authority ?? null;
  const flags = [];
  if (gt !== null && gt < 70) flags.push('GT Score rendah (<70)');
  if (top10Num !== null && top10Num > 30) flags.push('Top-10 holder terkonsentrasi (>30%)');
  if (holders !== null && holders < 2000) flags.push('Holder sedikit (<2.000)');
  if (mint && mint !== 'no') flags.push('Mint authority masih aktif');
  if (freeze && freeze !== 'no') flags.push('Freeze authority masih aktif');
  if (a.is_honeypot === 'yes') flags.push('Honeypot (menurut CoinGecko)');
  tokens[a.address] = {
    name: a.name, symbol: a.symbol,
    gt_score: gt, gt_verified: !!a.gt_verified,
    holders_count: holders, top10_holder_pct: top10Num,
    mint_authority: mint, freeze_authority: freeze,
    is_honeypot: a.is_honeypot ?? 'unknown',
    flags,
  };
}
const out = {
  date,
  disclaimer: 'Flag risiko dihitung dari angka CoinGecko API dengan aturan kami (lihat README). Data saja, bukan saran finansial.',
  attribution: 'Market data by CoinGecko API',
  tokens,
};
writeFileSync(join(ROOT, 'data', `risk-${date}.json`), JSON.stringify(out, null, 2));
console.log(`risk saved: data/risk-${date}.json, ${Object.keys(tokens).length} token`);
for (const [addr, t] of Object.entries(tokens)) {
  console.log(`  ${t.symbol} GT ${t.gt_score?.toFixed(1)} holders ${t.holders_count} top10 ${t.top10_holder_pct?.toFixed(1)}% flags: ${t.flags.join('; ') || '—'}`);
}
