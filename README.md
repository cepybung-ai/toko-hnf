# TokoCetak

Aplikasi kasir, stok, dan laporan toko untuk **TokoCetak** — kasir/POS, stok barang, tarif fotocopy & cetak foto, pengeluaran, laporan keuangan, sinkron cloud, dan cetak struk thermal.

TokoCetak bisa dipakai lewat browser (PWA), APK Android, atau aplikasi Windows. Aplikasi tetap bisa dipakai tanpa internet; data tersimpan di perangkat dan akan disinkronkan saat koneksi kembali bila Mode Cloud aktif.

## Unduh installer

Semua rilis ada di halaman **[GitHub Releases TokoCetak](https://github.com/cepybung-ai/toko-hnf/releases/latest)**.

### Versi 1.4.1

| Perangkat | File | Keterangan |
|-----------|------|------------|
| Android | [TokoCetak-v1.4.1-android.apk](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.1/TokoCetak-v1.4.1-android.apk) | APK siap pasang, mendukung printer thermal Bluetooth & USB OTG langsung |
| Windows | [TokoCetak-v1.4.1-windows-setup.exe](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.1/TokoCetak-v1.4.1-windows-setup.exe) | Installer Windows (pilih folder instalasi) |
| Windows | [TokoCetak-v1.4.1-windows-portable.exe](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.1/TokoCetak-v1.4.1-windows-portable.exe) | Versi portable, bisa langsung dijalankan tanpa instal |
| Web / PWA | [cepybung-ai.github.io/toko-hnf](https://cepybung-ai.github.io/toko-hnf/) | Langsung buka di browser, bisa dipasang sebagai aplikasi |

> File installer tidak disimpan di dalam repo. Installer diunggah otomatis ke GitHub Releases setiap rilis baru.

## Fitur utama

- **Kasir/POS** — tab Barang ATK & Jasa, filter kategori, tampilan grid/daftar, pencarian, jual per pcs/pack, scan kode barang (kamera atau USB scanner), keranjang, pembayaran, kembalian, struk, dan potongan harga.
- **Stok barang & restok** — tambah/edit barang, satuan pack & dus, stok minimum, harga modal, harga jual, Barang Masuk (Restok), serta pencatatan pengeluaran belanja stok.
- **Tarif layanan** — atur tarif fotocopy, cetak dokumen, dan cetak foto.
- **Pengeluaran & laporan** — catat pengeluaran, lihat laba rugi, riwayat transaksi, unduh CSV, dan cetak laporan.
- **Pengguna** — akun admin & kasir dengan PIN masing-masing.
- **Mode Cloud (TokoCetak Cloud)** — sinkron data antar perangkat secara otomatis, tarif berlangganan, dan pembayaran via transfer bank.
- **Printer struk** — dialog cetak sistem di browser/PC, atau printer thermal langsung lewat Bluetooth/USB OTG di APK Android. Pengaturan printer disimpan per perangkat.
- **Offline** — data tersimpan lokal, perubahan saat offline masuk antrean dan dikirim otomatis saat online kembali.
- **Tampilan** — mode terang/gelap, warna aksen, dan layout responsif untuk HP maupun desktop.

## Instal di Android

### Lewat APK

1. Unduh [TokoCetak-v1.4.1-android.apk](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.1/TokoCetak-v1.4.1-android.apk).
2. Buka file APK di HP Android.
3. Jika diminta, izinkan **Instal aplikasi dari sumber ini** untuk aplikasi File/Chrome yang Anda pakai.
4. Pilih **Instal**, lalu buka **TokoCetak**.
5. Saat pertama kali mencetak dengan Bluetooth/USB, izinkan akses **Bluetooth** atau **USB** yang muncul di layar.

APK memuat alamat resmi aplikasi, jadi pastikan HP terhubung internet saat pertama kali membuka agar tampilan terbaru termuat.

### Lewat browser (PWA)

Buka [https://cepybung-ai.github.io/toko-hnf/](https://cepybung-ai.github.io/toko-hnf/) di Chrome Android, lalu:

- menu tiga titik → **Instal aplikasi** / **Tambahkan ke layar utama**.

Atau di Safari iPhone/iPad: tombol **Bagikan** → **Tambahkan ke Layar Utama**.

## Instal di Windows / PC

### Installer atau portable EXE

1. Unduh [installer Windows](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.1/TokoCetak-v1.4.1-windows-setup.exe) atau [versi portable](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.1/TokoCetak-v1.4.1-windows-portable.exe).
2. Jika Windows SmartScreen menampilkan peringatan, pilih **More info → Run anyway** (aplikasi dibuat dari repo resmi TokoCetak).
3. Jalankan **TokoCetak** dari Start Menu / shortcut desktop, atau langsung dari file portable.

### Lewat browser (PWA)

1. Buka [https://cepybung-ai.github.io/toko-hnf/](https://cepybung-ai.github.io/toko-hnf/) di Chrome atau Edge.
2. Klik ikon **Instal** di ujung kanan bilah alamat, atau menu browser → **Instal TokoCetak**.

## Pengaturan printer struk

Buka **Pengaturan → Printer Struk**. Pengaturan ini berlaku khusus untuk perangkat yang sedang dipakai.

Jika printer belum dipilih, printer Bluetooth/USB belum terhubung, Bluetooth nonaktif, atau printer gagal dihubungi saat mencetak, TokoCetak menampilkan **dialog peringatan "Printer Belum Terhubung"** dengan tombol menuju Pengaturan Printer Struk.

### Dialog Cetak Sistem (browser, PWA, PC)

Mode bawaan ini membuka dialog cetak bawaan perangkat. Di Windows, instal driver printer thermal dari merek printer Anda terlebih dahulu, lalu pilih printer tersebut di dialog cetak. Ukuran kertas 58 mm atau 80 mm bisa dipilih di pengaturan.

### Bluetooth Thermal Langsung (APK Android)

Cara pakai:

1. Pasangkan printer thermal dengan HP melalui **Pengaturan Bluetooth Android**.
2. Di TokoCetak, buka **Pengaturan → Printer Struk**.
3. Pilih mode **Bluetooth Thermal Langsung (APK Android)**.
4. Pilih lebar kertas **58 mm** atau **80 mm**, aktifkan **Cetak Otomatis** bila ingin struk langsung tercetak setelah transaksi.
5. Tekan **Cari Printer Bluetooth**, pilih printer Anda, lalu **Simpan Printer**.
6. Tekan **Tes Cetak** dan izinkan izin Bluetooth jika diminta.

> Mode Bluetooth langsung hanya berfungsi di APK Android. Di browser/PWA/PC, TokoCetak otomatis memakai dialog cetak sistem.

### USB OTG Thermal Langsung (APK Android)

1. Sambungkan printer thermal ke HP menggunakan kabel USB OTG.
2. Pilih mode **USB OTG Thermal Langsung (APK Android)**, atur lebar kertas, lalu **Cari Printer USB**.
3. Pilih printer yang terdeteksi, tekan **Simpan Printer**, lalu **Tes Cetak**.
4. Saat muncul permintaan izin akses USB, pilih **OK/Allow**.

Jika printer USB tidak terdeteksi, coba cabut-sambungkan kabel, pastikan printer dalam keadaan menyala, dan gunakan kabel OTG yang mendukung data.

### Cetak ulang struk

Buka menu **Laporan → Riwayat Transaksi**, lalu tekan tombol cetak (ikon printer) pada baris transaksi yang diinginkan. Struk memakai data transaksi dan identitas toko saat transaksi dibuat, sehingga tidak berubah walaupun data toko atau sinkronisasi berjalan.

## Mode Cloud & sinkronisasi

Mode cloud bersifat opsional. Buka **Pengaturan → Mode Cloud (TokoCetak)** untuk menghubungkan toko.

- **Daftar / masuk:** daftar akun 3 langkah (Akun → Toko → Keamanan) dengan PIN Admin 3–6 digit (hindari 123/1234) dan PIN Kasir opsional. Perangkat lain cukup masuk dengan email dan kata sandi untuk mengambil data toko.
- **Sinkron otomatis:** perubahan lokal langsung diantrekan dan diunggah saat internet tersedia; data dari perangkat lain diunduh saat aplikasi dibuka dan secara berkala. Tersedia tombol **Sinkron Sekarang** dan **Cek Status**.
- **Aman untuk data lama:** masuk ke akun cloud tidak menghapus data lokal. Data digabungkan berdasarkan ID unik; penghapusan memakai penanda hapus (tombstone), dan antrean offline tetap tersimpan.
- **Struk saat sinkron:** proses sinkron ditunda sementara ketika dialog cetak sedang terbuka, dan data struk tidak diubah oleh sinkronisasi.
- **Langganan:** paket **Bulanan Rp25.000** (30 hari) atau **Tahunan Rp250.000** (365 hari, hemat Rp50.000). Akun baru mendapat trial 14 hari. Saat langganan habis, aplikasi menjadi baca-saja sampai diperpanjang.
- **Pembayaran:** transfer ke rekening **bluAccount 003913400778 a.n. CEPI ANANDA** dengan nominal paket ditambah 3 digit kode unik (mis. Rp250.123). Salin nominal/rekening dari modal, kirim bukti via WhatsApp ke admin **087875041643**, lalu tekan **Saya sudah transfer**. Aktivasi paling lama 1×24 jam.
- **Keamanan:** kata sandi akun cloud tidak disimpan di `localStorage`; token sesi disimpan di perangkat untuk sinkron otomatis. PIN login lokal tetap tersimpan di perangkat agar aplikasi bisa dipakai offline.

### Stok minus, bentrok, dan konflik

- Penjualan saat stok tidak mencukupi tetap disimpan dan stok dapat menjadi minus/oversold.
- Jika dua perangkat menjual stok terakhir secara bersamaan, transaksi dengan waktu efektif paling awal dianggap menang. Transaksi yang kalah tidak dihapus otomatis, melainkan dicatat di **Pengaturan → Konflik Stok**.
- Barang dengan kode sama yang diinput manual tetap disimpan (tidak dihapus otomatis oleh sinkron).
- Admin dapat menyelesaikan konflik dengan **Void** transaksi (stok dikembalikan lewat mutasi kompensasi) atau menambah **Stok kompensasi**.

## Akun awal

| Role  | PIN |
|-------|-----|
| Admin | 123 |
| Kasir | 123 |

PIN dapat diubah melalui menu profil. Pengguna baru dapat ditambahkan oleh admin lewat menu **Kelola Pengguna**. Disarankan mengganti PIN awal setelah instalasi.

## Mode offline & pembaruan aplikasi

- Semua aset (Tailwind, Alpine.js, Chart.js, html5-qrcode, Font Awesome, font) tersimpan lokal di folder `vendor/`, sehingga tidak bergantung CDN.
- `sw.js` menyimpan file aplikasi ke cache `toko-hnf-*`. Versi baru muncul sebagai banner **Versi baru tersedia**; tekan **Perbarui** untuk memasang versi baru tanpa menghapus data.
- `version.json` dibandingkan dengan versi aplikasi saat dibuka, saat kembali ke tab, saat internet kembali, dan tiap 30 menit.

## Penyimpanan data & kompatibilitas

- Data lokal disimpan di `localStorage` dengan kunci `toko_hnf_*`. Jangan menghapus data situs/aplikasi jika tidak ingin kehilangan data lokal yang belum tersinkron.
- **Jangan mengubah alamat web resmi, `appId` (`com.tokocetak.app`), kunci penyimpanan `toko_hnf_*`, nama cache `toko-hnf-*`, atau struktur folder.** Data pengguna dan pembaruan aplikasi bergantung pada nilai tersebut.
- Data baru dikirim ke server hanya jika **Mode Cloud** diaktifkan.

## Menjalankan lokal (untuk pengembangan)

Aplikasi web murni HTML, CSS, dan JavaScript; `index.html` ada di root repo.

```bash
python3 -m http.server 8777
```

Lalu buka `http://localhost:8777/`. Membuka `index.html` langsung lewat `file://` tetap bisa, tetapi service worker/PWA dan mode offline tidak aktif.

## Cara build & rilis

### Rilis web/PWA

Naikkan versi di tiga tempat: `version.json`, `APP_VERSION` di `script.js`, dan `SW_VERSION` di `sw.js`. Jika ada aset offline baru, tambahkan ke `PRECACHE_PATHS` di `sw.js`. Commit dan push ke `main` (tanpa menulis ulang riwayat/force push). GitHub Pages menyajikan file dari root repo.

### Build Android APK (Capacitor)

Pembungkus ada di `mobile/` dengan plugin native `ThermalPrinterPlugin` (Bluetooth SPP ESC/POS dan USB Host bulk transfer). Prasyarat: Node.js 24, JDK 21, Android SDK (`platform-tools`, `platforms;android-37.0`, `build-tools;37.0.0`).

```bash
cd mobile
npm ci
npx cap sync android
cd android
./gradlew assembleDebug --no-daemon
```

Hasil: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

### Build aplikasi Windows (Electron)

Pembungkus ada di `desktop/`. Build installer/portable sebaiknya di Windows.

```bash
cd desktop
npm ci
npm run dist
```

Hasil: `desktop/dist/*.exe` (installer NSIS dan portable).

### Rilis otomatis GitHub Actions

Workflow `.github/workflows/build-apps.yml` membangun APK Android dan EXE Windows, lalu otomatis membuat/memperbarui GitHub Release sesuai versi di `version.json` (mis. tag `v1.4.1`) dengan aset:

- `TokoCetak-v1.4.1-android.apk`
- `TokoCetak-v1.4.1-windows-setup.exe`
- `TokoCetak-v1.4.1-windows-portable.exe`

Workflow berjalan saat push ke `main` yang mengubah `mobile/`, `desktop/`, workflow, atau `version.json`, dan bisa dijalankan manual dari tab **Actions**.

Catatan keamanan: jangan menyimpan `.apk`, `.aab`, `.exe`, keystore, atau `.env` di repo (semua sudah masuk `.gitignore`).

## Troubleshooting singkat

- **Muncul dialog "Printer Belum Terhubung":** pastikan printer sudah dipilih di Pengaturan → Printer Struk, printer menyala, Bluetooth aktif/kabel USB OTG terpasang, lalu coba lagi. Di Windows, pastikan driver printer terpasang.
- **APK tidak mau mencetak Bluetooth:** pastikan printer sudah dipasangkan di Pengaturan Bluetooth Android, izin Bluetooth diberikan, dan printer tidak sedang terhubung ke HP lain.
- **Printer USB tidak terdeteksi:** gunakan kabel OTG data, pastikan printer menyala, lalu tekan ulang **Cari Printer USB**.
- **Struk kosong/terpotong:** coba ganti lebar kertas 58 mm ↔ 80 mm dan pastikan kertas thermal terpasang benar.
- **Data tidak muncul di perangkat lain:** pastikan kedua perangkat memakai akun cloud toko yang sama, terhubung internet, lalu tekan **Sinkron Sekarang**.
- **Tampilan belum berubah setelah update:** tekan banner **Perbarui** atau tutup lalu buka ulang aplikasi.

## Teknologi

- HTML5, CSS3, JavaScript
- Alpine.js 3.14.9, Chart.js 4.4.1, Tailwind CSS, Font Awesome 6.5.2, html5-qrcode 2.3.8 (semua lokal di `vendor/`)
- Service Worker + Web App Manifest (PWA)
- Capacitor 9 + plugin native Android (Bluetooth Classic SPP & USB Host ESC/POS)
- Electron + electron-builder (Windows)
