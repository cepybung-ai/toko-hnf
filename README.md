# TokoCetak

Aplikasi kasir dan dashboard toko statis untuk **TokoCetak** — kasir/POS, stok barang, tarif fotocopy & cetak foto, pengeluaran, laporan keuangan, serta cetak struk thermal.

Aplikasi berjalan langsung di browser, bisa dipasang sebagai PWA (Progressive Web App), dan tetap bisa dipakai tanpa internet setelah dibuka sekali.

## Fitur

- Dashboard omzet, laba, transaksi, stok menipis, dan grafik penjualan.
- Kasir/POS dengan tab Barang ATK & Jasa, filter kategori, tampilan grid/daftar, pencarian, tombol tambah per pcs/pack, scan kode barang (kamera atau input manual/USB scanner) yang langsung masuk keranjang, muat lebih banyak, keranjang ringkas, pembayaran, kembalian, dan cetak struk.
- Manajemen stok barang dengan form Tambah/Edit Barang: info barang, satuan pack & dus, stok awal/minimum, harga modal, harga jual pack, serta opsi jual per pcs lengkap dengan estimasi untung dan margin otomatis.
- Barang Masuk (Restok): cari barang, catat jumlah beli dan harga beli baru per pack/pcs, lihat total belanja dan peringatan perubahan modal, lalu stok, modal terbaru, dan pengeluaran belanja stok tersimpan otomatis.
- Pengaturan tarif fotocopy, cetak dokumen, dan cetak foto.
- Pencatatan pengeluaran dan laporan laba rugi.
- Kelola pengguna (admin/kasir) dengan PIN masing-masing.
- Potongan harga transaksi (persen atau nominal) dengan tombol aktif/nonaktif di menu Pengaturan.
- Mode Cloud (TokoCetak Cloud): masuk/daftar akun, sinkron data antar perangkat otomatis, dan langganan (trial, bulanan, tahunan) dengan pembayaran via transfer bank.
- Tema terang/gelap dan pilihan warna aksen.
- Format input rupiah otomatis.
- Tampilan responsif untuk desktop dan mobile.

## Instal di HP

### Lewat browser (PWA, disarankan)

Pemasangan PWA membutuhkan HTTPS. Buka alamat aplikasi resmi di browser HP:

`https://cepybung-ai.github.io/toko-hnf/`

- **Chrome Android:** buka alamat aplikasi → menu tiga titik → **Instal aplikasi** atau **Tambahkan ke layar utama**.
- **Safari iPhone/iPad:** buka alamat aplikasi → tombol **Bagikan** → **Tambahkan ke Layar Utama**.
- Setelah terpasang, ikon **TokoCetak** muncul di layar utama dan aplikasi bisa dibuka seperti aplikasi biasa, termasuk saat offline setelah pembukaan pertama.

### Lewat APK

Pembungkus Android (Capacitor) ada di folder `mobile/` dengan `appId` `com.tokocetak.app` dan nama aplikasi TokoCetak. APK tidak disimpan di repo; file APK dibangun melalui GitHub Actions (artifact `tokocetak-android-debug`) atau secara lokal (lihat bagian **Cara build & rilis**). Pembungkus ini memuat alamat resmi yang sama sehingga data lokal tetap aman. Jangan mengubah alamat web aplikasi karena data lokal pengguna terikat pada alamat/origin tersebut.

## Instal di PC

### Lewat browser (PWA)

1. Buka `https://cepybung-ai.github.io/toko-hnf/` di Chrome atau Edge desktop.
2. Klik ikon **Instal** di ujung kanan bilah alamat, atau menu browser → **Instal TokoCetak**.
3. Aplikasi akan muncul sebagai jendela terpisah dan bisa dibuka offline setelah pembukaan pertama.

Di Firefox atau browser lain, aplikasi tetap bisa dipakai lewat tab biasa. Untuk versi desktop, tersedia pembungkus Electron di folder `desktop/` yang menghasilkan installer dan portable EXE Windows (artifact `tokocetak-windows`); file `.exe` tidak disimpan di repo dan dibangun melalui GitHub Actions atau secara lokal (lihat bagian **Cara build & rilis**).

### Menjalankan lokal di komputer

Aplikasi ini murni HTML, CSS, dan JavaScript. Tidak perlu build/kompilasi.

```bash
python3 -m http.server 8777
```

Lalu buka `http://localhost:8777/`.

Membuka `index.html` langsung lewat `file://` tetap bisa menjalankan aplikasi, tetapi service worker/PWA dan mode offline tidak aktif.

## Akun awal

| Role  | PIN |
|-------|-----|
| Admin | 123 |
| Kasir | 123 |

PIN dapat diubah melalui menu profil. Pengguna baru dapat ditambahkan oleh admin lewat menu **Kelola Pengguna**. Disarankan mengganti PIN awal setelah instalasi.

## Penyimpanan data & kompatibilitas

- Secara bawaan semua data disimpan di `localStorage` browser/perangkat dengan kunci `toko_hnf_*` dan aplikasi tetap berjalan penuh tanpa internet. Data baru dikirim ke server bila Anda mengaktifkan **Mode Cloud (TokoCetak)** secara sukarela.
- **Jangan mengubah alamat web aplikasi, nama kunci penyimpanan `toko_hnf_*`, nama cache `toko-hnf-*`, atau struktur folder.** Data pengguna yang sudah ada bergantung pada origin/alamat web dan kunci tersebut; mengubahnya dapat membuat data lama tidak terbaca.
- Data toko hanya tersimpan di perangkat masing-masing kecuali Mode Cloud diaktifkan.

## Mode Cloud (TokoCetak Cloud)

Mode cloud bersifat opsional. Buka **Pengaturan → Mode Cloud (TokoCetak)** untuk menghubungkan toko.

- **Masuk & Daftar:** daftar akun 3 langkah (Akun → Toko → Keamanan) dengan PIN Admin 3–6 digit (hindari 123/1234) dan PIN Kasir opsional. Perangkat baru cukup masuk dengan email dan kata sandi untuk menarik data toko dari cloud.
- **Sinkronisasi:** perubahan data toko diunggah otomatis dan data dari perangkat lain diunduh otomatis. Tersedia tombol **Sinkron Sekarang** dan **Cek Status** di tab Akun.
- **Langganan:** paket **Bulanan Rp25.000** (30 hari) atau **Tahunan Rp250.000** (365 hari, hemat Rp50.000). Akun baru mendapat trial 14 hari. Saat langganan habis, aplikasi menjadi baca-saja sampai diperpanjang.
- **Pembayaran:** transfer ke rekening **bluAccount 003913400778 a.n. CEPI ANANDA** dengan nominal paket ditambah 3 digit kode unik (mis. Rp250.123). Salin nominal/rekening dari modal, kirim bukti via WhatsApp ke admin **087875041643**, lalu tekan **Saya sudah transfer**. Aktivasi paling lama 1×24 jam.
- **Keamanan:** kata sandi akun cloud tidak disimpan di `localStorage`; token sesi cloud disimpan di perangkat untuk sinkron otomatis. PIN pengguna untuk login lokal tersimpan di penyimpanan perangkat agar aplikasi tetap bisa dipakai offline.

## Mode offline (PWA)

Aplikasi bisa dipasang sebagai aplikasi (PWA) dan dibuka tanpa internet.

- Semua pustaka (Tailwind, Alpine.js, Chart.js, html5-qrcode, Font Awesome, font Plus Jakarta Sans) disimpan di folder `vendor/`. Tidak ada permintaan ke CDN, jadi tidak ada aset yang gagal dimuat saat offline.
- `sw.js` menyimpan semua file aplikasi ke cache perangkat saat pertama kali dibuka. Setelah itu aplikasi selalu memakai cache versi yang terpasang, baik saat online maupun offline. Versi baru masuk hanya setelah pengguna menekan tombol **Perbarui** (service worker baru mengambil alih dan cache lama dihapus).
- `manifest.webmanifest` + `icons/` membuat aplikasi bisa dipasang: Chrome/Edge desktop (ikon Instal di ujung alamat), Chrome Android (Instal aplikasi / Tambahkan ke layar utama), Safari iPhone (Tambahkan ke Layar Utama).
- Pemasangan PWA butuh HTTPS. Di browser, buka lewat `http://localhost` atau HTTPS (misalnya GitHub Pages).

### Pemberitahuan versi baru

- `APP_VERSION` di `script.js` dibandingkan dengan `version.json` (dicek saat dibuka, saat tab aktif lagi, saat internet kembali, dan tiap 30 menit).
- Bila `version.json` lebih baru, muncul banner **Versi baru tersedia** dengan tombol **Perbarui** dan **Nanti**.
- **Perbarui** menyimpan data ke `localStorage` dulu, memasang service worker baru (cache versi baru), lalu memuat ulang aplikasi ke versi terbaru. Data tidak dihapus.
- **Nanti** menyembunyikan banner sampai aplikasi dibuka ulang.

## Cara build & rilis

Aplikasi web/PWA ini tidak memiliki proses build: tidak ada `npm install`, bundler, atau langkah kompilasi. Yang di-deploy adalah file statis di root repo, dengan `index.html` tetap di root.

### Rilis ke GitHub Pages

1. Pastikan `index.html`, `script.js`, `style.css`, `sw.js`, `manifest.webmanifest`, `version.json`, folder `icons/`, dan folder `vendor/` berada di root repo sesuai struktur sekarang.
2. Bila merilis versi baru, naikkan angka versi di tiga tempat:
   - `version.json`
   - `APP_VERSION` di `script.js`
   - `SW_VERSION` di `sw.js`
3. Bila ada aset baru di `vendor/`, `icons/`, atau file baru yang perlu offline, tambahkan juga ke `PRECACHE_PATHS` di `sw.js`.
4. Commit dan push ke branch `main` tanpa menulis ulang riwayat git. GitHub Pages akan menyajikan file dari root repo (`.nojekyll` sudah tersedia).
5. Pengguna akan melihat banner **Versi baru tersedia** saat pengecekan versi berikutnya; data di perangkat tidak hilang.

### Build APK Android (Capacitor)

Pembungkus Android ada di `mobile/` dan memuat alamat aplikasi resmi yang tidak berubah. Prasyarat: Node.js 24, JDK 21, dan Android SDK (`platform-tools`, `platforms;android-37.0`, `build-tools;37.0.0`).

```bash
cd mobile
npm ci
npx cap sync android
cd android
./gradlew assembleDebug --no-daemon
```

Hasil build: `mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

### Build aplikasi desktop Windows (Electron)

Pembungkus Electron ada di `desktop/` dan memuat alamat aplikasi resmi yang tidak berubah. Build installer/portable EXE sebaiknya dijalankan di Windows.

```bash
cd desktop
npm ci
npm run dist
```

Hasil build: `desktop/dist/*.exe` (installer NSIS dan versi portable). Untuk menjalankan langsung saat pengembangan: `npm start`.

### Build otomatis lewat GitHub Actions

Workflow `.github/workflows/build-apps.yml` membangun APK Android (debug) dan EXE Windows secara otomatis saat ada push ke `main` yang mengubah `mobile/`, `desktop/`, atau file workflow itu sendiri, atau saat dijalankan manual lewat tab **Actions**:

- `tokocetak-android-debug`: artifact berisi `app-debug.apk`.
- `tokocetak-windows`: artifact berisi installer dan portable `.exe`.

Catatan keamanan & kompatibilitas:

- Jangan menyimpan file `.apk`, `.aab`, `.exe`, keystore, atau `.env` di repo ini; semuanya sudah masuk `.gitignore`.
- Jangan mengubah `appId`/`applicationId` (`com.tokocetak.app`), alamat web resmi, atau kunci penyimpanan `toko_hnf_*` agar data pengguna lama dan pembaruan aplikasi tetap kompatibel.

## Teknologi

- HTML5
- CSS3 (design system kustom)
- JavaScript
- Alpine.js 3.14.9 (lokal di `vendor/`)
- Chart.js 4.4.1 (lokal di `vendor/`)
- Tailwind CSS Play CDN (lokal di `vendor/`)
- Font Awesome 6.5.2 (lokal di `vendor/`)
- html5-qrcode 2.3.8 (lokal di `vendor/`)
- Service Worker + Web App Manifest (PWA)
- Capacitor 9 (pembungkus Android di `mobile/`)
- Electron + electron-builder (pembungkus desktop Windows di `desktop/`)
