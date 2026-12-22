# Toko HNF

Aplikasi kasir dan dashboard toko statis untuk **Toko HNF** — kasir/POS, stok barang, tarif fotocopy & cetak foto, pengeluaran, laporan keuangan, serta cetak struk thermal.

## Fitur

- Dashboard omzet, laba, transaksi, stok menipis, dan grafik penjualan.
- Kasir/POS dengan tab Barang ATK & Jasa, filter kategori, tampilan grid/daftar, pencarian, tombol tambah per pcs/pack, scan kode barang (kamera atau input manual/USB scanner) yang langsung masuk keranjang, muat lebih banyak, keranjang ringkas, pembayaran, kembalian, dan cetak struk.
- Manajemen stok barang dengan form Tambah/Edit Barang baru: info barang, satuan pack & dus, stok awal/minimum, harga modal, harga jual pack, serta opsi jual per pcs lengkap dengan estimasi untung dan margin otomatis.
- Barang Masuk (Restok): cari barang, catat jumlah beli dan harga beli baru per pack/pcs, lihat total belanja dan peringatan perubahan modal, lalu stok, modal terbaru, dan pengeluaran belanja stok tersimpan otomatis.
- Pengaturan tarif fotocopy, cetak dokumen, dan cetak foto.
- Pencatatan pengeluaran dan laporan laba rugi.
- Kelola pengguna (admin/kasir) dengan PIN masing-masing.
- Potongan harga transaksi (persen atau nominal) dengan tombol aktif/nonaktif di menu Pengaturan.
- Tema terang/gelap dan pilihan warna aksen.
- Format input rupiah otomatis.
- Tampilan responsif untuk desktop dan mobile.

## Menjalankan

Aplikasi ini murni HTML, CSS, dan JavaScript. Tidak perlu build.

```bash
python3 -m http.server 8777
```

Lalu buka `http://localhost:8777/`.

Atau buka `index.html` langsung di browser.

## Akun awal

| Role  | PIN |
|-------|-----|
| Admin | 123 |
| Kasir | 123 |

PIN dapat diubah melalui menu profil. Pengguna baru dapat ditambahkan oleh admin lewat menu **Kelola Pengguna**.

## Penyimpanan data

Semua data disimpan di `localStorage` browser/perangkat. Tidak ada data yang dikirim ke server.

## Mode offline (PWA)

Aplikasi bisa dipasang sebagai aplikasi (PWA) dan dibuka tanpa internet.

- Semua pustaka (Tailwind, Alpine.js, Chart.js, html5-qrcode, Font Awesome, font Plus Jakarta Sans) disimpan di folder `vendor/`. Tidak ada permintaan ke CDN, jadi tidak ada aset yang gagal dimuat saat offline.
- `sw.js` menyimpan semua file aplikasi ke cache perangkat saat pertama kali dibuka. Setelah itu aplikasi selalu memakai cache versi yang terpasang, baik saat online maupun offline. Versi baru masuk hanya setelah pengguna menekan tombol **Perbarui** (service worker baru mengambil alih dan cache lama dihapus).
- `manifest.webmanifest` + `icons/` membuat aplikasi bisa dipasang: Chrome/Edge desktop (ikon Instal di ujung alamat), Chrome Android (Instal aplikasi / Tambahkan ke layar utama), Safari iPhone (Tambahkan ke Layar Utama).
- Pemasangan PWA butuh HTTPS. Di browser, buka lewat `http://localhost` atau HTTPS (misalnya GitHub Pages). Membuka `index.html` langsung lewat `file://` tetap jalan, tetapi tanpa service worker.

### Pemberitahuan versi baru

- `APP_VERSION` di `script.js` dibandingkan dengan `version.json` (dicek saat dibuka, saat tab aktif lagi, saat internet kembali, dan tiap 30 menit).
- Bila `version.json` lebih baru, muncul banner **Versi baru tersedia** dengan tombol **Perbarui** dan **Nanti**.
- **Perbarui** menyimpan data ke `localStorage` dulu, memasang service worker baru (cache versi baru), lalu memuat ulang aplikasi ke versi terbaru. Data tidak dihapus.
- **Nanti** menyembunyikan banner sampai aplikasi dibuka ulang.

### Saat merilis versi baru

1. Naikkan angka versi di tiga tempat: `version.json`, `APP_VERSION` di `script.js`, dan `SW_VERSION` di `sw.js`.
2. Bila ada aset baru di `vendor/`, `icons/`, atau file baru yang perlu offline, tambahkan juga ke `PRECACHE_PATHS` di `sw.js`.
3. Unggah ke `main`. Pengguna akan melihat banner saat pengecekan versi berikutnya.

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
