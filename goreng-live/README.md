# Goreng LIVE

Game overlay TikTok LIVE (satu fail `index.html`, kanvas 9:16). Hadiah penonton masuk kuali sebagai
cucur / pisang goreng / keropok lekor / ayam goreng dengan gambar profil penonton. Hos angkat sendiri
dengan SPACE. Data acara dibaca daripada TikFinity (`ws://localhost:21213`) sahaja.

| Syiling | Goreng |
|---|---|
| 1 | Cucur |
| 5+ | Pisang Goreng |
| 30+ | Keropok Lekor |
| 100+ | Ayam Goreng |
| 500+ | Ayam Goreng Raja |

- Setiap hadiah digoreng ikut bentuk hadiah itu (gambar hadiah dari TikFinity), saiz ikut nilai syiling.
- Like = api dapur makin marak (masak lebih laju); setiap 100 like seorang = 1 Cucur Hati ❤ (boleh tukar/OFF dalam panel).
- Komen `sos` / `cili` / `sambal`, `kicap`, `mayo` = sos atas goreng penonton itu sendiri.
- Pelanggan Setia no.1 dapat pinggan emas; ahli langganan dapat pinggan ungu ⭐.
- Tahap pelanggan ikut jumlah syiling: 🥉 Tetap 100+, 🥈 VIP 500+, 💎 Sultan Gerai 2000+ (warna pinggan berubah).
- Follow / share keluar dalam suapan (share = api marak sekejap).
- Ciri dalam game (ON/OFF): notis hadiah, bar sasaran goreng, pemasa, Pelanggan Setia, kiraan, suapan, info, bunyi, auto angkat.
- `kawalan.html` = panel kawalan dalam tetingkap berasingan (tak ditangkap dalam LIVE): ON/OFF, sasaran, pemasa,
  dan simulasi hadiah/like/komen untuk uji sebelum LIVE (ditanda UJIAN, tak dikira).
- Kekunci: SPACE/Enter/▲ angkat · ◀ ▶ pilih · A auto · M bunyi · L info · F skrin penuh · Ctrl+Shift+R kosongkan senarai.
- Tiada suara/TTS, bunyi mati secara lalai, teks skrin tidak meminta gift/like/follow.

## Ujian

```
pip install playwright
python -m playwright install chromium
python goreng-live/ujian/ujian_penuh.py
```

23 kumpulan ujian (jenis goreng, combo, gambar profil, had kuali, SEMPURNA, tiada hangus, auto, like,
sos, simpanan, kekunci, WebSocket TikFinity palsu, peraturan teks skrin, ujian tekanan 3 minit, mod uji
& nisbah 9:16, panel kawalan, simulasi, follow/share/langganan, tahap, like jadi cucur, butang muat semula, bentuk hadiah). Laporan + tangkapan skrin di `goreng-live/ujian/hasil/`. GitHub Actions menjalankannya
di Linux dan Windows (`.github/workflows/ujian-goreng-live.yml`).

## Bunyi
Rakaman domain awam dari Wikimedia Commons: "Frying fries going in and out of oil.ogg" (ezwa) dan "Zzrrrp sizzle.ogg" (stephan), dipotong dan dijadikan gelung.
