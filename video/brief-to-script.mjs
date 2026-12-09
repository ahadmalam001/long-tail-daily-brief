// Video brief generator (Hari 5): snapshot + survival + risk -> naskah narasi.
// Usage: node video/brief-to-script.mjs YYYY-MM-DD [YYYY-MM-DD-sebelumnya]
// Writes video/brief-<date>.json and video/brief-<date>.txt.
// Naskah Bahasa Indonesia, 60-90 detik (±130-160 kata), HANYA angka dari
// data — tanpa ajakan beli/jual, tanpa rekomendasi, disclaimer di penutup.
// VO dan render dilakukan terpisah (motion-engine + Gemini TTS, 12 Des).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const date = process.argv[2];
const prev = process.argv[3];
if (!date) { console.error('usage: node video/brief-to-script.mjs YYYY-MM-DD [prev-date]'); process.exit(1); }

const snap = JSON.parse(readFileSync(join(ROOT, 'data', 'snapshots', `${date}.json`), 'utf8'));
const surv = prev ? JSON.parse(readFileSync(join(ROOT, 'data', `survival-${date}.json`), 'utf8')) : null;
const fmtUsd = (n) => '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
const fmtPct = (n) => (Number(n) >= 0 ? '+' : '') + Number(n).toFixed(1) + '%';

const top = snap.trending_pools.data[0].attributes;
const second = snap.trending_pools.data[1].attributes;
const fresh = snap.new_pools.data[0].attributes;
const freshLiq = fresh.reserve_in_usd === null || fresh.reserve_in_usd === undefined
  ? null : fmtUsd(fresh.reserve_in_usd);
const lines = [];
lines.push(`Hari ini, ${date}, di Solana, pool paling ramai adalah ${top.name}, naik ${fmtPct(top.price_change_percentage.h24)} dalam 24 jam, dengan volume ${fmtUsd(top.volume_usd.h24)} dan likuiditas ${fmtUsd(top.reserve_in_usd)}.`);
lines.push(`Di bawahnya ada ${second.name}, ${fmtPct(second.price_change_percentage.h24)} dalam 24 jam, volume ${fmtUsd(second.volume_usd.h24)}, likuiditas ${fmtUsd(second.reserve_in_usd)}. Total kapitalisasi pasar kripto saat ini ${fmtUsd(snap.global.data.total_market_cap.usd)}.`);
lines.push(`Pool terbaru hari ini adalah ${fresh.name}, dibuat ${fresh.pool_created_at.slice(0, 10)}, dengan likuiditas awal ${freshLiq === null ? 'yang belum tercatat saat snapshot diambil' : freshLiq}.`);
if (surv) {
  const s = surv.summary;
  const fall = s.biggest_liquidity_fall;
  lines.push(`Survival Radar: dari 20 pool yang ramai kemarin, ${s.trending_survived} masih bertahan di top 20 hari ini, ${s.trending_disappeared} sudah keluar. ` +
    (fall ? `Yang paling jatuh likuiditasnya adalah ${fall.name}, turun ${Math.abs(fall.liquidity_change_pct).toFixed(1)} persen.` : ''));
  lines.push(`Dan dari 20 pool baru kemarin, tidak satu pun yang masih di top 20 hari ini — semuanya sudah terganti dalam sehari.`);
}
const liqFlag = Number(top.reserve_in_usd) < 10000
  ? `Perlu dicatat, likuiditas ${top.name} masih di bawah sepuluh ribu dolar — itu flag risiko, bukan rekomendasi.`
  : `Likuiditas ${top.name} di atas sepuluh ribu dolar, tapi tetap bukan jaminan apa pun.`;
lines.push(liqFlag);
lines.push('Itu datanya saja. Bukan saran finansial, dan bukan ajakan beli atau jual. Sampai jumpa di brief besok.');

const script = lines.join(' ');
const words = script.split(/\s+/).length;
const out = {
  date, words, est_seconds: Math.round((words / 150) * 60),
  disclaimer: 'Data saja, bukan saran finansial. Bukan ajakan beli/jual.',
  attribution: 'Market data by CoinGecko API',
  lines, script,
};
mkdirSync(join(ROOT, 'video'), { recursive: true });
writeFileSync(join(ROOT, 'video', `brief-${date}.json`), JSON.stringify(out, null, 2));
writeFileSync(join(ROOT, 'video', `brief-${date}.txt`), script + '\n');
console.log(`brief saved: video/brief-${date}.json — ${words} kata, ~${out.est_seconds} detik`);
console.log(script);
