# Long Tail Daily Brief — Survival Radar Harian Solana

Daily briefing (dashboard + faceless video) dari data long-tail Solana.
Setiap hari menjawab 3 hal dengan data saja, tanpa ajakan beli/jual:

1. **Apa yang paling ramai hari ini?** — top trending pools Solana.
2. **Apa yang baru lahir?** — pool baru 24 jam terakhir.
3. **Yang kemarin ramai, hari ini bagaimana? (Survival Radar)** — pool yang
   trending/new kemarin dilacak dari hari ke hari: likuiditasnya masih ada
   atau menguap, harganya naik/turun berapa.

Setiap pool diberi flag risiko transparan (likuiditas kecil, umur < 24 jam,
mint/freeze authority masih aktif, top-10 holder terkonsentrasi).
**Data saja, bukan saran finansial. Bukan ajakan beli/jual.**

Dibangun untuk **Long Tail: a CoinGecko API Hackathon on Solana**
(CoinGecko API × Superteam Earn), track **Analytics, Data & Media**.
Deadline submit: 15 Dec 2026, 23:59 UTC. Hasil: 22 Dec 2026.

## Status

- **Hari 1 (8 Des 2026):** repo + server proxy + snapshot pertama
  (`data/snapshots/2026-12-08.json`: 20 trending + 20 new pools).
- **Hari 2 (8 Des 2026):** Dashboard v1 (`site/index.html` + `site/app.js`) —
  3 kartu (Trending / Baru lahir / Pasar global) + koin paling dicari,
  dibaca dari snapshot lokal di `site/data/`, tanpa API key.
  Survival Radar menyusul Hari 3 (10 Des), generator video Hari 5 (12 Des).
- **Hari 3 (9 Des 2026):** snapshot kedua (`data/snapshots/2026-12-09.json`:
  20 trending + 20 new pools, market cap global ~$1.757 triliun, dominasi
  BTC 54,38%); dashboard kini membaca snapshot 9 Des.
- **Survival Radar (9 Des 2026, dikerjakan 9 Des sore):** bandingkan snapshot
  8 vs 9 Des (`scripts/survival.mjs` → `data/survival-2026-12-09.json`,
  tampil sebagai kartu 4 di dashboard): 8/20 trending 8 Des masih di top 20,
  12 keluar; 0/20 pool baru 8 Des masih di top 20; median perubahan
  likuiditas yang bertahan −5,5%; yang paling jatuh SATINU/SOL −78,9%.
- **Flag risiko lapis-2 (9 Des 2026):** `scripts/risk.mjs` dari token-info
  CoinGecko → `data/risk-2026-12-09.json` (6 token): GT Score, top-10 holder,
  mint/freeze authority. Contoh: QBTC GT 65,0 + top-10 35,8% + holder 1.705;
  CLAUDIA GT 93,2 tanpa flag.
- **Generator video (kerangka, 9 Des 2026):** `video/brief-to-script.mjs`
  mengubah snapshot + survival menjadi naskah narasi Bahasa Indonesia
  60–90 detik (contoh 9 Des: 147 kata, ~59 detik, tanpa ajakan beli/jual).
  VO + render menyusul 12 Des.
- **Snapshot 11 Des 2026 (diambil 11 Des 15:26 WIB):** snapshot ketiga
  (`data/snapshots/2026-12-11.json`: 20 trending + 20 new pools, market cap
  global ~$1,720 triliun, dominasi BTC 54,0%); dashboard kini membaca
  snapshot 11 Des. **Snapshot 10 Des tidak pernah diambil dan tidak
  di-backfill** — Survival Radar kali ini membandingkan 9 vs 11 Des,
  jeda 2 hari (bukan harian), dilabeli apa adanya di
  `data/survival-2026-12-11.json` (`gap_days: 2`) dan di dashboard:
  7/20 trending 9 Des masih di top 20 pada 11 Des, 13 keluar; 0/20 pool
  baru 9 Des masih di top 20; median perubahan likuiditas yang bertahan
  −3,2%. Flag risiko lapis-2 belum digenerate untuk 11 Des.

- **Snapshot 12 Des 2026 (diambil 12 Des 16:25 WIB):** snapshot keempat
  (`data/snapshots/2026-12-12.json`: 20 trending + 20 new pools, market cap
  global ~$1,759 triliun, dominasi BTC 54,3%); dashboard kini membaca
  snapshot 12 Des. Survival Radar membandingkan 11 vs 12 Des, jeda 1 hari
  (`data/survival-2026-12-12.json`, `gap_days: 1`): 6/20 trending 11 Des
  masih di top 20 pada 12 Des, 14 keluar; 0/20 pool baru 11 Des masih di
  top 20; median perubahan likuiditas yang bertahan +9,2%. Flag risiko
  lapis-2 belum digenerate untuk 12 Des.

- **Snapshot 13 Des 2026 (diambil 13 Des 16:12 WIB):** snapshot kelima
  (`data/snapshots/2026-12-13.json`: 20 trending + 20 new pools, market cap
  global ~$1,775 triliun, dominasi BTC 54,4%); dashboard kini membaca
  snapshot 13 Des. Survival Radar membandingkan 12 vs 13 Des, jeda 1 hari
  (`data/survival-2026-12-13.json`, `gap_days: 1`): 10/20 trending 12 Des
  masih di top 20 pada 13 Des, 10 keluar; 0/20 pool baru 12 Des masih di
  top 20; median perubahan likuiditas yang bertahan +0,7%. Snapshot
  10 Des tetap tidak diambil dan tidak di-backfill. Flag risiko
  lapis-2 belum digenerate untuk 13 Des.

## Screenshots

Dashboard dengan snapshot 13 Des 2026 (data CoinGecko API):

![Dashboard Long Tail Daily Brief](docs/screenshots/01-dashboard.png)

![Top trending pools Solana + flag risiko](docs/screenshots/02-trending-pools.png)

![Survival Radar 2026-12-12 vs 2026-12-13](docs/screenshots/03-survival-radar.png)

## Cara jalan (setup)

```bash
cp .env.example .env        # isi COINGECKO_API_KEY dengan key Analyst kamu
npm install                 # tidak ada dependensi runtime (Node 20+ saja)
npm run snapshot            # ambil snapshot hari ini -> data/snapshots/YYYY-MM-DD.json
npm start                   # server di http://localhost:3000
```

Server menyajikan dashboard statis dari `site/` dan proxy CoinGecko di
`/api/cg/*`. **API key tidak pernah dikirim ke browser** — key hanya dibaca
server dari `.env` dan diteruskan sebagai header ke CoinGecko.
Jangan pernah commit `.env` (sudah di `.gitignore`).

## How CoinGecko API is used

Semua data pasar berasal dari CoinGecko API (Pro v3, `pro-api.coingecko.com`):

| Kebutuhan | Endpoint |
|---|---|
| Trending pools Solana | `GET /onchain/networks/solana/trending_pools` |
| Pool baru Solana | `GET /onchain/networks/solana/new_pools` |
| Pasar global | `GET /global` |
| Koin trending | `GET /search/trending` |
| Detail + safety token | `GET /onchain/networks/solana/tokens/{address}/info` (GT Score, mint/freeze authority, holders) |
| Candle pool (Survival Radar) | `GET /onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` |
| Screening (lapis ke-2) | `GET /onchain/pools/megafilter` (Analyst+) |
| Top holders (lapis ke-2) | `GET /onchain/networks/solana/tokens/{address}/top_holders` (Analyst+) |

Data CoinGecko adalah inti produk: dashboard, snapshot harian, dan naskah
video semuanya dibuat dari angka API ini. Atribusi CoinGecko tampil di
dashboard dan di setiap tempat data ditampilkan.
Skor/flag risiko yang kami hitung adalah milik kami, bukan field CoinGecko —
ditulis jelas di UI.

## How Solana is used

Semua data pool/token diambil dari network `solana` di CoinGecko Onchain API
(`/onchain/networks/solana/...`). Alamat pool dan mint token Solana adalah
identitas utama setiap baris data dan kunci pelacakan Survival Radar dari
hari ke hari. Tidak ada transaksi, tidak ada penandatanganan — hanya baca
data onchain.

## Data

Market data by [CoinGecko API](https://www.coingecko.com/en/api).
Snapshot harian tersimpan di `data/snapshots/YYYY-MM-DD.json` (1×/hari,
bukan live tiap load) supaya Survival Radar bisa membandingkan hari ke hari
dan dashboard tidak menghantam rate limit.

## Lisensi

MIT — lihat `LICENSE`.
