# PMOG Kas Kelas — Aplikasi Pencatatan Kas / Iuran Kelas & Rekap Bulanan Siswa

Aplikasi web modern berbasis **Next.js (App Router) + TypeScript + Tailwind CSS** untuk pencatatan kas/iuran kelas siswa, sinkronisasi otomatis Log Transaksi ke Matriks Rekap Bulanan, pelaporan WhatsApp, cetak PDF, serta sistem lisensi kriptografis **Ed25519 Signed Activation Receipt** yang terikat pada identitas Sekolah & Kelas (`schoolSlug` + `classSlug`).

---

## Fitur Utama

1. **Arsitektur Modular & Penyimpanan `localStorage` Berversi (`v1`)**:
   - Auto-save setiap perubahan secara instan di browser.
   - Validasi skema anti-corrupt (`isValidStorageSchemaV1`) dengan pemulihan otomatis ke seed data jika data rusak.
   - Fitur **Reset ke Data Contoh** (25 siswa & 29 transaksi kas masuk senilai Rp 2.900.000 sesuai gambar referensi), **Duplikasi Transaksi**, **Duplikasi Profil Kelas/Periode Baru**, serta **Backup & Restore JSON**.
2. **Identitas Sekolah & Kelas Dinamis**:
   - Ubah **Nama Sekolah**, **Nama Kelas**, **Tahun Ajaran**, **Nominal Iuran Bulanan Default**, dan **Batas Bulan Berjalan (Cutoff Tunggakan)** langsung dari header.
   - Otomatis memperbarui header aplikasi, header cetak PDF, template laporan WhatsApp, dan verifikasi ikatan lisensi.
3. **Dua Tampilan Laporan Modern & Tersinkronisasi Otomatis**:
   - **Tabel 1 — Matriks Rekap Bulanan Siswa (`Agustus` s.d. `Juni`)**: Menampilkan nominal per bulan, highlight kuning tegas untuk tunggakan s.d. bulan berjalan, total per siswa, total per bulan, dan Grand Total. Klik sel bulan mana pun untuk *Quick-Action* catat/batalkan pembayaran.
   - **Tabel 2 — Riwayat / Log Transaksi Kas Masuk**: Mendukung tambah, edit, hapus, ubah status (`Done`/`Pending`), dan duplikasi transaksi.
4. **Share ke WhatsApp (`wa.me`) & Salin Teks**:
   - Pilihan format **Rekap Ringkas & Daftar Tunggakan** atau **Rekap Lengkap per Siswa**.
5. **Lisensi Kriptografis Asimetris Ed25519 (Zero Secret in Client)**:
   - Penandatanganan token hanya dilakukan di server (`POST /api/license/activate`) menggunakan `process.env.LICENSE_PRIVATE_KEY`.
   - Verifikasi offline di browser (`src/lib/license/verifier.ts`) menggunakan Web Crypto API dan `NEXT_PUBLIC_LICENSE_PUBLIC_KEY`.

---

## Cara Menjalankan

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan server development
npm run dev

# 3. (Opsional) Generate pasangan kunci Ed25519 baru
npm run license:keygen

# 4. (Opsional) Buat signed token lisensi uji via CLI
npm run license:sign -- "SDN 01 Bekasi" "Kelas 4A" "PRO_CLASS"
```
