# Analisis — best-spot-the-difference-game-20261215-0400

Diverifikasi ulang 15 Des 2026 pukul 11:06 WIB (pasca-buka 11:00 WIB) dari API
make.fun + kit resmi + skill live v1.5.383.

- Judul: Make the best spot the difference game; reward $100, 50 tempat
  berbayar ($20/$11/$7/$5/$3, $2 untuk 6–14, $1 untuk 15–50).
- Gratis: entryFeeUsd null. Deadline 16 Des 2026 11:00 WIB (24 jam).
- Blind rounds: cutoff ronde berikutnya 15 Des 17:00 WIB (10:00Z) — submit
  sebelum itu supaya masuk ronde 1.
- Saat dicek sudah 28 submission; field akan besar (game $100 sebelumnya
  12 ribu+ entri), jadi cover screenshot + kedalaman fitur menentukan.

## Deliverables
- Repo GitHub publik oyenn86 dibuat setelah 11:00 WIB: makefun-spot-the-difference
  (dicek API: 404 = bebas), lisensi MIT, main.ts Node di root.
- vendor/makefun-game.ts dari kit tanpa diubah.
- game/ statis offline, keyboard + mouse, tanpa network request.
- 4 screenshot asli sesi ini (Chrome for Testing 160, 1280x720, <=256 KiB):
  dua gambar nyaris identik berdampingan, marker perbedaan ditemukan,
  beberapa belum ditemukan, counter sisa perbedaan — di semua screenshot.
- dossier.json deterministik via main.ts (dua run byte identik).
- Transkrip sesi pasca-buka ini saja (bundle pola Boss: --no-discover +
  --session + --parent-session + --muse-usage).

## Desain: "Double Dusk — Spot the Difference"
Tiga scene lukisan canvas prosedural, masing-masing 8 perbedaan:
1. Pasar Malam (night market: bianglala, lampion, warung sate, kucing).
2. Harbor at Dawn (mercusuar, perahu layar, dermaga).
3. Temple Garden (pagoda, jembatan merah, kolam koi, pohon sakura).
Fitur: klik panel mana pun, marker cincin di kedua panel, timer + skor +
streak multiplier, kesalahan mengurangi waktu, 3 hint per level (cincin
berdenyut), kaca pembesar (M / tahan Shift), crosshair keyboard
(panah/WASD + Enter, Tab pindah panel), pause, suara WebAudio, bintang
level, skor kampanye + best tersimpan, overlay selesai di atas panel.
Mode screenshot deterministik via ?shot=play|harbor|garden|complete.
