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

## Teknologi

- HTML5
- CSS3 (design system kustom)
- JavaScript
- Alpine.js
- Chart.js
- Tailwind CSS (CDN)
- Font Awesome
