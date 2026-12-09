// Long Tail Daily Brief — Dashboard v1.
// Reads the daily snapshot JSON (site/data/YYYY-MM-DD.json). No API key,
// no live fetch: the snapshot is taken 1x/day by scripts/snapshot.mjs.
const SNAPSHOT = 'data/2026-12-09.json';

function usd(n) {
  const v = Number(n);
  if (!isFinite(v)) return '—';
  return '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 });
}
function pct(v) {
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
function poolCell(a) {
  const flags = flagFor(a);
  return '<span class="poolname">' + a.name + '</span>' +
    (flags.length ? '<br><span class="flag">⚠ ' + flags.join(' · ') + '</span>' : '') +
    '<br><span class="pooladdr">' + a.address.slice(0, 8) + '…' + a.address.slice(-4) + '</span>';
}
function changeCell(v) {
  const n = Number(v);
  const cls = n >= 0 ? 'up' : 'down';
  return '<span class="' + cls + '">' + pct(v) + '</span>';
}

fetch(SNAPSHOT)
  .then((r) => { if (!r.ok) throw new Error('snapshot ' + r.status); return r.json(); })
  .then((snap) => {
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

    // Card 1 — trending top 10
    const trending = snap.trending_pools.data.slice(0, 10);
    document.getElementById('trending-body').innerHTML = trending.map((p) => {
      const a = p.attributes;
      const traders = a.transactions && a.transactions.h24 ? a.transactions.h24.unique_traders : null;
      return '<tr><td>' + poolCell(a) + '</td>' +
        '<td>' + changeCell(a.price_change_percentage.h24) + '</td>' +
        '<td>' + usd(a.volume_usd.h24) + '</td>' +
        '<td>' + usd(a.reserve_in_usd) + '</td>' +
        '<td>' + (traders === null ? '—' : traders.toLocaleString('en-US')) + '</td></tr>';
    }).join('');

    // Card 2 — new pools top 10
    const fresh = snap.new_pools.data.slice(0, 10);
    document.getElementById('new-body').innerHTML = fresh.map((p) => {
      const a = p.attributes;
      return '<tr><td>' + poolCell(a) + '</td>' +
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
  })
  .catch((e) => {
    document.getElementById('snap-date').textContent = 'Gagal memuat snapshot: ' + e.message;
  });
