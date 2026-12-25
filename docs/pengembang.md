# Untuk pengembang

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
```

Build release APK ditandatangani memakai release keystore resmi (file keystore tidak boleh di-commit):

```bash
export ANDROID_KEYSTORE_FILE=/path/keystore/tokocetak-release.p12
export ANDROID_KEYSTORE_PASSWORD='...'
export ANDROID_KEY_ALIAS='tokocetak'
export ANDROID_KEY_PASSWORD='...'
cd android
./gradlew assembleRelease --no-daemon
```

Hasil: `mobile/android/app/build/outputs/apk/release/app-release.apk`.

Di GitHub Actions, keystore dan password disimpan sebagai Secrets repo: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Workflow mendekode keystore sementara, membangun `assembleRelease`, memverifikasi tanda tangan dengan `apksigner`, lalu menghapus file keystore dari runner.

### Build aplikasi Windows (Electron)

Pembungkus ada di `desktop/`. Build installer/portable sebaiknya di Windows.

```bash
cd desktop
npm ci
npm run dist
```

Hasil: `desktop/dist/*.exe` (installer NSIS dan portable).

### Rilis otomatis GitHub Actions

Workflow `.github/workflows/build-apps.yml` membangun APK Android release yang ditandatangani dan EXE Windows, lalu otomatis membuat/memperbarui GitHub Release sesuai versi di `version.json` (mis. tag `v1.4.2`) dengan aset:

- `TokoCetak-v1.4.2-android.apk`
- `TokoCetak-v1.4.2-windows-setup.exe`
- `TokoCetak-v1.4.2-windows-portable.exe`

Workflow berjalan saat push ke `main` yang mengubah `mobile/`, `desktop/`, workflow, atau `version.json`, dan bisa dijalankan manual dari tab **Actions**.

Catatan keamanan: jangan menyimpan `.apk`, `.aab`, `.exe`, keystore, atau `.env` di repo (semua sudah masuk `.gitignore`). Simpan backup keystore dan password-nya secara permanen di tempat aman; jika hilang, aplikasi dengan `applicationId` yang sama tidak bisa di-update lagi.

## Teknologi

- HTML5, CSS3, JavaScript
- Alpine.js 3.14.9, Chart.js 4.4.1, Tailwind CSS, Font Awesome 6.5.2, html5-qrcode 2.3.8 (semua lokal di `vendor/`)
- Service Worker + Web App Manifest (PWA)
- Capacitor 9 + plugin native Android (Bluetooth Classic SPP & USB Host ESC/POS)
- Electron + electron-builder (Windows)
