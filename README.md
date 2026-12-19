<<<<<<< HEAD
<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/463e7999-a5c0-4267-8add-45c795245ecb

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
=======
# idRapor

Aplikasi web pengelolaan nilai dan cetak rapor **Kurikulum Merdeka (SD, SMP, SMA)** berbasis **Deep Learning**, dilengkapi kontrol akses terpusat, sinkronisasi real-time **Cloud Firestore**, dan ekspor PDF siap cetak.

---

## Fitur Utama

### 1. Autentikasi, Keamanan Sesi & Kontrol Akses
- **Google Sign-In Terverifikasi**: Login menggunakan akun Google yang sudah terdaftar dan disetujui oleh Admin.
- **Kontrol Masa Berlaku Akun**: Admin dapat mengatur peran (`admin` / `guru`), status (`active` / `suspended`), dan tanggal kedaluwarsa akses (*expired date*) per akun.
- **Single Active Device Session**: Perlindungan sesi aktif satu perangkat dengan *heartbeat* berkala sehingga login dari perangkat kedua tidak menimpa sesi perangkat yang sedang aktif.
- **Antrean Permintaan Masuk**: Akun Google yang belum terdaftar dan mencoba login akan otomatis tercatat di Dashboard Admin untuk disetujui atau ditolak.

### 2. Dashboard Administrator
- **Manajemen Pengguna**: Tambah, edit, nonaktifkan, hapus akun, atur masa berlaku akses, dan reset kunci sesi perangkat.
- **Pemantauan Aktivitas**: Lihat status **Online / Offline** secara real-time beserta waktu **Login** dan **Logout** terakhir.
- **Backup & Import Daftar User (JSON)**: Cadangkan dan pulihkan daftar hak akses pengguna (`Cadangkan User` & `Import Data User`).
- **Backup & Import Data Rapor Buatan User (JSON)**: Ekspor dan pulihkan data ruang kerja yang dibuat oleh masing-masing pengguna (identitas sekolah, data siswa, mapel, nilai, dan laporan unit), baik **per pengguna** maupun **semua pengguna sekaligus** (`Export Semua Data Rapor` & `Import Backup Data Rapor`). Mendukung format bundle admin, cadangan satuan, maupun JSON ekspor dari Dashboard Guru.
- **Mode Guru (idRapor)**: Admin dapat langsung beralih ke ruang kerja rapor lengkap.

### 3. Ruang Kerja Guru (Kurikulum Merdeka & Deep Learning)
- **Ringkasan (Dashboard)**: Progres pengisian nilai per mata pelajaran, panduan alur kerja 6 langkah, serta ekspor/impor cadangan data pribadi dalam format **JSON** dan **CSV**.
- **Data Sekolah**: Pengaturan jenjang (`SD`, `SMP`, `SMA`), kelas, fase, semester, tahun pelajaran, data Kepala Sekolah, dan Wali Kelas.
- **Data Siswa**: Biodata peserta didik, foto siswa, data orang tua/wali, rekap ketidakhadiran (Sakit/Izin/Alpa), catatan wali kelas, keputusan kenaikan/kelulusan, dan riwayat mutasi.
- **Mata Pelajaran & TP**: Preset mata pelajaran per jenjang, pengelolaan Ruang Lingkup / Unit, KB/KKTP, Tujuan Pembelajaran (TP), serta dukungan opsi **Bedakan Per Agama** pada mata pelajaran Pendidikan Agama.
- **Asesmen Sumatif**: Input nilai UH dan Tugas per unit, UTS, UAS, serta konfigurasi bobot nilai akhir (`Lingkup`, `UTS`, `UAS`).
- **Asesmen Formatif**: Penilaian ketercapaian TP (`KKTP`) dan pengaturan tampilan deskripsi capaian di rapor.
- **Kokurikuler (Deep Learning)**: Pengelolaan tema, dimensi profil, dan capaian kokurikuler siswa.
- **Ekstrakurikuler**: Daftar ekstrakurikuler dan pencatatan predikat/keterangan per siswa.

### 4. Laporan & Cetak Siap Pakai
- **Rekap Nilai (Leger)**: Tabel leger nilai akhir seluruh siswa dan mata pelajaran.
- **Laporan Perkembangan Unit**:
  - Terhubung **dua arah secara langsung** dengan **Asesmen Sumatif** (satu sumber data, tanpa duplikasi penyimpanan).
  - Mendukung mode input **UH + Tugas** maupun **Nilai Unit Ringkas** (`nilaiUnitManual`) dengan dialog konfirmasi agar data tidak tertimpa secara diam-diam.
  - Pengaturan **Periode** & checklist unit per mapel, catatan wali kelas per periode, serta indikator perbandingan tren antar periode (`▲`, `▼`, `=`).
  - Laporan cetak 1 halaman per siswa dengan format hitam-putih ramah cetak (penanda `(*)` pada nilai di bawah KB/KKTP).
- **Sampul Rapor, Nilai Rapor & Cetak Mutasi**:
  - Pratinjau kertas **A4**, **F4 (Folio)**, dan **Letter** dengan kontrol zoom.
  - Pengaturan jenis & ukuran huruf, spasi baris, margin, warna header tabel, dan visibilitas bagian rapor.
  - Mode cetak **1 Siswa** atau **Semua Siswa**, cetak langsung via browser, dan **Download PDF**.

### 5. Informasi & Pengaturan
- **FAQ & Tutorial**: Panduan singkat penggunaan aplikasi dilengkapi kolom pencarian FAQ.
- **Pengaturan Tampilan & Akun**: Pilihan **Light Mode**, **Dark Mode**, atau **Ikuti Sistem** yang tersimpan otomatis, serta tombol keluar akun.

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4, Lucide Icons, Motion
- **Visual 3D Login**: Three.js
- **Backend & Database**: Firebase Authentication (Google Provider) & Cloud Firestore
- **Ekspor Dokumen**: jsPDF & html2canvas-pro
- **Validasi Keamanan Rules**: ESLint + `@firebase/eslint-plugin-security-rules`

---

## Struktur Proyek

```text
├── firebase-applet-config.json   # Konfigurasi proyek Firebase & database ID
├── firebase-blueprint.json       # Blueprint skema entitas & path Firestore
├── firestore.rules               # Aturan keamanan & validasi skema Firestore
├── firestore.rules.test.ts       # Pengujian aturan keamanan Firestore
├── security_spec.md              # Spesifikasi keamanan & skenario uji
├── eslint.config.js              # Konfigurasi ESLint untuk security rules
├── package.json
└── src/
    ├── components/               # Sidebar, Lembar Cetak (Rapor, Sampul, Mutasi, Unit), dll.
    ├── context/                  # RaportContext (state lokal + sinkronisasi real-time Firestore)
    ├── data/                     # Data awal & preset mata pelajaran per jenjang
    ├── pages/                    # Seluruh halaman aplikasi (Admin, Guru, Laporan, Informasi, Settings)
    ├── types/                    # Definisi tipe TypeScript
    ├── utils/                    # Kalkulasi nilai, backup JSON/CSV, ekspor PDF, sinkronisasi Firestore
    ├── firebase.ts               # Inisialisasi Firebase Auth, Firestore & error handler
    ├── App.tsx                   # Routing internal & tata letak utama
    └── index.css                 # Token tema Light/Dark & aturan cetak (@media print)
```

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 18+ (disarankan Node.js 20+)
- Akun & proyek Firebase dengan **Authentication (Google Sign-In)** dan **Cloud Firestore** aktif

### Langkah Instalasi

1. **Clone repositori & pasang dependensi**
   ```bash
   git clone <url-repositori-anda>
   cd <nama-folder-proyek>
   npm install
   ```

2. **Pastikan konfigurasi Firebase sudah sesuai**
   - Sesuaikan `firebase-applet-config.json` dengan kredensial proyek Firebase Anda (`apiKey`, `authDomain`, `projectId`, `appId`, dan `firestoreDatabaseId`).
   - Pastikan domain lokal (mis. `localhost`) terdaftar di **Authorized domains** pada Firebase Authentication.
   - Deploy `firestore.rules` ke proyek Firebase Anda.

3. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan pada `http://localhost:3000`.

### Perintah Tambahan

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Vite di port `3000` |
| `npm run build` | Membangun bundle produksi ke folder `dist/` |
| `npm run preview` | Menjalankan pratinjau hasil build produksi |
| `npm run lint` | Memeriksa tipe TypeScript (`tsc --noEmit`) |
| `npx eslint firestore.rules` | Memvalidasi keamanan `firestore.rules` |

---

## Struktur Koleksi Cloud Firestore

| Path Koleksi | Fungsi |
| :--- | :--- |
| `/users/{userId}` | Profil pengguna terautentikasi dan preferensi tema |
| `/managedUsers/{accessId}` | Daftar putih pengguna, peran (`admin`/`guru`), status, dan masa berlaku |
| `/activeSessions/{accessId}` | Kunci sesi perangkat aktif serta catatan login & logout terakhir |
| `/accessRequests/{accessId}` | Antrean email Google belum terdaftar yang mencoba masuk |
| `/workspaces/{userId}` | Pengaturan sekolah, bobot nilai, kokurikuler, preferensi cetak, dan periode laporan unit |
| `/workspaces/{userId}/students/{studentId}` | Data biodata siswa, orang tua/wali, absensi, dan mutasi |
| `/workspaces/{userId}/subjects/{subjectId}` | Daftar mata pelajaran, ruang lingkup/unit, dan TP |
| `/workspaces/{userId}/extracurriculars/{extraId}` | Master kegiatan ekstrakurikuler |
| `/workspaces/{userId}/assessments/{studentId}` | Nilai sumatif, formatif, ekstrakurikuler, dan kokurikuler per siswa |

> **Catatan Keamanan**: Seluruh akses baca/tulis pada koleksi di atas diatur melalui `firestore.rules` dengan verifikasi email Google, isolasi kepemilikan `ownerId`, validasi tipe/batas ukuran field, serta pembatasan hak akses khusus Admin. Disarankan untuk meninjau kembali `firestore.rules` sebelum mempublikasikan aplikasi secara luas.

---

## Kontak & Dukungan

Untuk permohonan akses, dukungan teknis, atau informasi penggunaan aplikasi:
- **Email**: `ramidiantoridho@gmail.com`
- **WhatsApp**: [0813 6411 846](https://wa.me/628136411846)
>>>>>>> 60be1907d689a63d2f95ad068c979c39939d58fc
