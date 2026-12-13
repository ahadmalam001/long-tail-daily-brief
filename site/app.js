// Long Tail Daily Brief — Dashboard v1.
// Reads the daily snapshot JSON (site/data/YYYY-MM-DD.json). No API key,
// no live fetch: the snapshot is taken 1x/day by scripts/snapshot.mjs.
const SNAPSHOT = 'data/2026-12-13.json';
const SURVIVAL = 'data/survival-2026-12-13.json';
// Risk lapis-2 belum digenerate untuk 13 Des — file tidak ada, dashboard
// jalan tanpa flag lapis-2 (flag 9 Des tidak dipakai ulang untuk pool 13 Des).
const RISK = 'data/risk-2026-12-13.json';

// Risk lapis-2 (dari token-info CoinGecko, aturan kami — lihat README):
// GT Score, top-10 holder, jumlah holder, mint/freeze authority.
let riskByToken = {};
function mintOf(pool) {
  try {
    const id = pool.relationships.base_token.data.id || '';
    return id.replace(/^solana_/, '');
  } catch (e) { return ''; }
}
function riskFlagsFor(pool) {
  const t = riskByToken[mintOf(pool)];
  if (!t) return [];
  const out = [];
  if (t.gt_score !== null && t.gt_score !== undefined) out.push('GT Score ' + Number(t.gt_score).toFixed(1));
  return out.concat(t.flags || []);
}

function usd(n) {
  if (n === null || n === undefined) return '—';
  const v = Number(n);
  if (!isFinite(v)) return '—';
  return '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 });
}
function pct(v) {
  if (v === null || v === undefined) return '—';
  const n = Number(v);
  if (!isFinite(n)) return '—';
  return (n >= 0 ? '+' : '') + n.toFixed(1) + '%';
}
function age(createdAt, fetchedAt) {
  const ms = new Date(fetchedAt).getTime() - new Date(createdAt).getTime();
  if (!isFinite(ms) || ms < 0) return '—';
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return mins + ' mnt';
  const h = Math.floor(mins / 60);
  if (h < 48) return h + ' jam';
  return Math.floor(h / 24) + ' hari';
}
function flagFor(a) {
  const flags = [];
  const liq = Number(a.reserve_in_usd);
  if (isFinite(liq) && liq < 10000) flags.push('Likuiditas kecil (<$10rb)');
  const h24 = Number(a.price_change_percentage && a.price_change_percentage.h24);
  if (isFinite(h24) && Math.abs(h24) > 500) flags.push('Gerakan ekstrem 24j');
  return flags;
}
function poolCell(a, pool) {
  const flags = flagFor(a);
  if (pool) flags.push.apply(flags, riskFlagsFor(pool));
  return '<span class="poolname">' + a.name + '</span>' +
    (flags.length ? '<br><span class="flag">⚠ ' + flags.join(' · ') + '</span>' : '') +
    '<br><span class="pooladdr">' + a.address.slice(0, 8) + '…' + a.address.slice(-4) + '</span>';
}
function changeCell(v) {
  const n = Number(v);
  const cls = n >= 0 ? 'up' : 'down';
  return '<span class="' + cls + '">' + pct(v) + '</span>';
}

function loadJson(url) {
  return fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); })
    .catch(() => null); // survival/risk boleh tidak ada — dashboard inti tetap jalan
}

Promise.all([loadJson(SNAPSHOT), loadJson(SURVIVAL), loadJson(RISK)])
  .then((parts) => {
    const snap = parts[0];
    if (!snap) throw new Error('snapshot gagal dimuat');
    const surv = parts[1];
    if (parts[2] && parts[2].tokens) riskByToken = parts[2].tokens;
    document.getElementById('snap-date').textContent =
      'Snapshot ' + snap.date + ' · diambil ' + snap.fetched_at_wib + ' · Solana';

    // Card 3 (global) — from snap.global.data
    const g = snap.global.data;
    const mcap = g.total_market_cap.usd;
    const dom = g.market_cap_percentage;
    document.getElementById('global-sub').textContent =
      'Total kapitalisasi pasar kripto saat snapshot diambil.';
    document.getElementById('global-grid').innerHTML =
      '<div class="stat"><b>' + usd(mcap) + '</b><span>Total market cap</span></div>' +
      '<div class="stat"><b>' + Number(dom.btc).toFixed(1) + '%</b><span>Dominasi BTC</span></div>' +
      '<div class="stat"><b>' + Number(dom.eth).toFixed(1) + '%</b><span>Dominasi ETH</span></div>' +
      '<div class="stat"><b>' + Number(dom.sol).toFixed(2) + '%</b><span>Dominasi SOL</span></div>' +
      '<div class="stat"><b>' + Number(g.active_cryptocurrencies).toLocaleString('en-US') + '</b><span>Koin aktif</span></div>' +
      '<div class="stat"><b>' + Number(g.markets).toLocaleString('en-US') + '</b><span>Market</span></div>';

    // Card 1 — trending top 10 (dengan flag risiko lapis-2 bila ada)
    const trending = snap.trending_pools.data.slice(0, 10);
    document.getElementById('trending-body').innerHTML = trending.map((p) => {
      const a = p.attributes;
      const traders = a.transactions && a.transactions.h24 ? a.transactions.h24.unique_traders : null;
      return '<tr><td>' + poolCell(a, p) + '</td>' +
        '<td>' + changeCell(a.price_change_percentage.h24) + '</td>' +
        '<td>' + usd(a.volume_usd.h24) + '</td>' +
        '<td>' + usd(a.reserve_in_usd) + '</td>' +
        '<td>' + (traders === null ? '—' : traders.toLocaleString('en-US')) + '</td></tr>';
    }).join('');

    // Card 2 — new pools top 10
    const fresh = snap.new_pools.data.slice(0, 10);
    document.getElementById('new-body').innerHTML = fresh.map((p) => {
      const a = p.attributes;
      return '<tr><td>' + poolCell(a, p) + '</td>' +
        '<td>' + age(a.pool_created_at, snap.fetched_at_utc) + '</td>' +
        '<td>' + changeCell(a.price_change_percentage.h24) + '</td>' +
        '<td>' + usd(a.volume_usd.h24) + '</td>' +
        '<td>' + usd(a.reserve_in_usd) + '</td></tr>';
    }).join('');

    // Card: most searched coins
    const coins = (snap.search_trending.coins || []).slice(0, 7);
    document.getElementById('search-list').innerHTML = coins.map((c) =>
      '<span style="display:inline-block;background:#eef2f6;border-radius:16px;padding:4px 12px;margin:0 6px 6px 0">' +
      c.item.name + ' (' + c.item.symbol + ')</span>').join('');

    // Card 4 — Survival Radar. Semua label tanggal diambil dari file
    // survival (from_date/to_date/gap_days), tidak pernah ditulis manual,
    // supaya tidak basi saat snapshot berganti hari.
    const survEl = document.getElementById('survival-body');
    const survSum = document.getElementById('survival-summary');
    if (survEl && surv) {
      const s = surv.summary;
      const from = surv.from_date, to = surv.to_date;
      const title = document.getElementById('survival-title');
      if (title) title.textContent = '4 — Survival Radar: ' + from + ' vs ' + to +
        ' (jeda ' + surv.gap_days + ' hari)';
      const head = document.getElementById('survival-head');
      if (head) head.innerHTML = '<th>Pool (' + from + ')</th><th>Status ' + to +
        '</th><th>Likuiditas ' + from + ' → ' + to + '</th><th>Perubahan likuiditas</th>' +
        '<th>Harga ' + from + ' → ' + to + '</th>';
      const note = document.getElementById('survival-note');
      if (note) note.textContent = 'Pool yang keluar dari top 20 tidak terlacak likuiditas/harganya di snapshot ' +
        to + ' — angkanya tidak dikarang, ditampilkan "—". Data saja, bukan saran finansial.';
      survSum.textContent = (surv.gap_note || ('Jeda ' + surv.gap_days + ' hari.')) + ' ' +
        'Dari ' + s.trending_total + ' pool trending ' + from + ', ' + s.trending_survived +
        ' masih di top 20 pada ' + to + ' dan ' + s.trending_disappeared + ' keluar. ' +
        'Dari ' + s.new_total + ' pool baru ' + from + ', ' + s.new_survived + ' masih di top 20. ' +
        'Median perubahan likuiditas yang bertahan: ' + pct(s.median_liquidity_change_pct_survivors) + '. ' +
        'Harga dihitung dari harga token ' + from + ' ke ' + to + ' (bukan field 24 jam).';
      survEl.innerHTML = surv.trending.map((r) => '<tr><td><span class="poolname">' + r.name + '</span>' +
        '<br><span class="pooladdr">' + r.address.slice(0, 8) + '…' + r.address.slice(-4) + '</span></td>' +
        '<td>' + (r.survived ? '<span class="up">Bertahan</span>' : '<span class="down">Keluar dari top 20</span>') + '</td>' +
        '<td>' + usd(r.liquidity_usd_from) + ' → ' + usd(r.liquidity_usd_to) + '</td>' +
        '<td>' + changeCell(r.liquidity_change_pct) + '</td>' +
        '<td>' + changeCell(r.price_change_pct) + '</td></tr>').join('');
    }
  })
  .catch((e) => {
    document.getElementById('snap-date').textContent = 'Gagal memuat snapshot: ' + e.message;
  });
