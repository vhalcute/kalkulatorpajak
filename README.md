# Kalkulator Pajak Pembelian Barang & Jasa

Aplikasi web untuk menghitung Pajak Pertambahan Nilai (PPN) dan Pajak Penghasilan (PPh Pasal 22 untuk barang & PPh Pasal 23 untuk jasa) secara presisi hingga ketelitian 0,01, lengkap dengan sinkronisasi cloud Firebase Firestore dan siap dideploy ke Vercel melalui GitHub.

## Fitur Utama
- **Mode Perhitungan Ganda**: Hitung dari **Nilai yang Dibayarkan** (menggunakan rumus presisi `DPP = Nilai Dibayar ÷ (1 - Tarif PPh)`) maupun dari **Harga Bruto (Include PPN)**.
- **Ketelitian 0,01 & Rupiah Bulat**: Menjamin nilai **Cek Aktual (`DPP - PPh`)** tepat sama dengan **Nilai Dibayar** tanpa selisih pembulatan.
- **Matriks 4 Skenario**: Tampilan perbandingan sejajar untuk transaksi Barang & Jasa pada kedua basis nominal.
- **Sinkronisasi Firebase Firestore & Google Auth**: Riwayat perhitungan tersimpan aman per akun di proyek Firebase `kalkulatorpajak-e9fbb` (dengan mode penyimpanan lokal peramban saat belum masuk).
- **Ekspor CSV & Cetak**: Unduh rekapitulasi perhitungan ke format CSV atau cetak langsung.

## Pengaturan GitHub, Vercel & Firebase
1. **GitHub**: Hubungkan/push repositori aplikasi ini ke GitHub melalui panel GitHub.
2. **Vercel**:
   - Buka [Vercel](https://vercel.com), pilih **Add New Project**, lalu impor repositori GitHub Anda.
   - Konfigurasi build sudah diatur otomatis melalui `vercel.json` (`npm run build`, output `dist`).
3. **Firebase Authorized Domains** (agar login Google berfungsi di domain Vercel):
   - Buka [Firebase Console](https://console.firebase.google.com/project/kalkulatorpajak-e9fbb/authentication/settings).
   - Masuk ke **Authentication → Settings → Authorized domains**.
   - Klik **Add domain** dan masukkan domain aplikasi Vercel Anda (misalnya `nama-proyek.vercel.app`).
