# Mode Cloud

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
