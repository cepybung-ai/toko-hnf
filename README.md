# TokoCetak

Aplikasi kasir untuk toko fotocopy, cetak foto, dan ATK. Bisa dipakai tanpa internet.

## Unduh (versi 1.4.3)

| Perangkat | Tautan |
|---|---|
| Android | [APK](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.3/TokoCetak-v1.4.3-android.apk) |
| Windows | [Installer](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.3/TokoCetak-v1.4.3-windows-setup.exe) · [Portable](https://github.com/cepybung-ai/toko-hnf/releases/download/v1.4.3/TokoCetak-v1.4.3-windows-portable.exe) |
| Browser | [Buka aplikasi](https://cepybung-ai.github.io/toko-hnf/) |

PIN awal Admin dan Kasir: **123**. Segera ganti setelah masuk.

## Tampilan di HP

| Dashboard | Kasir | Stok |
|:---:|:---:|:---:|
| <img src="shots/hp-dashboard.png" width="240" alt="Dashboard di HP"> | <img src="shots/hp-kasir.png" width="240" alt="Kasir di HP"> | <img src="shots/hp-stok.png" width="240" alt="Stok di HP"> |

## Tampilan di komputer

<img src="shots/desktop-dashboard.png" width="800" alt="Dashboard desktop">

<img src="shots/desktop-kasir.png" width="800" alt="Kasir desktop">

## Tema

Mode terang dan gelap, dengan lima warna aksen: indigo, violet, emerald, blue, dan rose.

<img src="shots/tema.png" width="800" alt="Contoh variasi tema">

## Fitur

- Kasir: jual barang dan jasa, per pcs atau pack, scan kode, struk.
- Stok: barang masuk, stok minimum, harga modal dan jual.
- Tarif fotocopy, cetak dokumen, dan cetak foto.
- Pengeluaran, laba rugi, unduh CSV, cetak laporan.
- Akun Admin dan Kasir dengan PIN.
- Sinkron antarperangkat lewat Mode Cloud (opsional, berlangganan).

## Panduan

- [Pemasangan](docs/instal.md)
- [Printer struk](docs/printer.md)
- [Mode Cloud dan langganan](docs/cloud.md)
- [Untuk pengembang](docs/pengembang.md)

## Kendala umum

- **Muncul dialog "Printer Belum Terhubung":** pastikan printer sudah dipilih di Pengaturan → Printer Struk, printer menyala, Bluetooth aktif/kabel USB OTG terpasang, lalu coba lagi. Di Windows, pastikan driver printer terpasang.
- **APK tidak mau mencetak Bluetooth:** pastikan printer sudah dipasangkan di Pengaturan Bluetooth Android, izin Bluetooth diberikan, dan printer tidak sedang terhubung ke HP lain.
- **Printer USB tidak terdeteksi:** gunakan kabel OTG data, pastikan printer menyala, lalu tekan ulang **Cari Printer USB**.
- **Struk kosong/terpotong:** coba ganti lebar kertas 58 mm ↔ 80 mm dan pastikan kertas thermal terpasang benar.
- **Data tidak muncul di perangkat lain:** pastikan kedua perangkat memakai akun cloud toko yang sama, terhubung internet, lalu tekan **Sinkron Sekarang**.
- **Tampilan belum berubah setelah update:** tekan banner **Perbarui** atau tutup lalu buka ulang aplikasi.
