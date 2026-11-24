# BLUEPRINT — Sistem ERP Sekolah Multi-Tenant (Referensi: Edupiere)

Dokumen ini menjadi acuan tunggal (*single source of truth*) bagi developer dan agen AI dalam membangun sistem ERP Sekolah Multi-Tenant yang mendukung banyak unit sekolah di bawah satu yayasan.

---

## 1. Visi & Tech Stack

* **Frontend & Fullstack Framework:** Next.js (App Router, TypeScript)
* **Styling & UI Components:** Tailwind CSS + `shadcn/ui` + Lucide Icons
* **Backend & Database:** Supabase (PostgreSQL, Supabase Auth, Row Level Security / RLS, Storage)
* **Validasi Form & Skema:** Zod + React Hook Form
* **Deployment:** Vercel

---

## 2. Arsitektur Multi-Tenant

Sistem menganut struktur hierarki **Yayasan (`foundations`) → Unit Sekolah (`schools`)**.

* **Context Switcher:** Pengguna yang memiliki akses ke lebih dari satu unit sekolah (misalnya Pengurus Yayasan atau Guru lintas unit) dapat berpindah unit aktif melalui *dropdown switcher* di pojok kanan atas tanpa perlu *logout*.
* **Isolasi Data (RLS):** Setiap tabel operasional wajib memiliki kolom `school_id`. Seluruh *query* dilindungi oleh *Row Level Security* (RLS) di level PostgreSQL agar data antar-sekolah tidak pernah bocor.
* **Pengaturan Tenant:** Setiap unit sekolah memiliki profil mandiri, konfigurasi domain kustom (`custom_domain`), dan pola pembuatan Nomor Induk Siswa otomatis (`nis_pattern`, misal: `{YEAR}{LEVEL}{SEQ:4}`).

---

## 3. Sistem Autentikasi & RBAC Granular

### 3.1 Login Multi-Identifier
Halaman login mendukung masuk menggunakan beberapa identitas yang dipetakan ke akun Supabase Auth:
* **Admin / Staf / Guru:** Email atau Nomor Pegawai/Guru (`employee_number`).
* **Siswa:** Nomor Induk Siswa (`nis`).
* **Wali Murid:** Nomor HP (`phone`) dilengkapi alur **Aktivasi Akun Wali** (verifikasi nomor HP terdaftar + buat kata sandi).

### 3.2 Hierarki Peran Bawaan (Level)
Setiap unit sekolah otomatis mendapatkan 7 peran bawaan yang dapat disesuaikan izinnya (*checkbox* granular):

| Peran | Level | Deskripsi Tanggung Jawab |
| :--- | :---: | :--- |
| **Super Admin Yayasan** | `100` | Akses penuh lintas seluruh unit sekolah di bawah yayasan (flag di tabel `profiles`). |
| **Admin Sekolah** | `50` | Pengaturan penuh unit sekolah, RBAC, kelola menu, dan data master. |
| **Kepala Sekolah** | `40` | Monitoring seluruh operasional, persetujuan Modul Ajar/RPP, dan laporan eksekutif. |
| **Kepala TU** | `35` | Administrasi siswa/guru, surat-menyurat, dan pengelolaan struktur kelas. |
| **Bendahara** | `30` | Tagihan SPP, pembayaran, kas, dan laporan keuangan sekolah. |
| **Waka Kesiswaan** | `20` | Absensi siswa, perizinan, pelanggaran/prestasi, dan pembinaan. |
| **Guru** | `10` | Input absensi, penugasan mengajar, Tahfidz/Tahsin, CBT, dan Academic Studio. |
| **Wali Murid / Siswa** | `0` | Portal pemantauan kehadiran, progres Tahfidz, tagihan, dan rapor. |

### 3.3 Konvensi Kode Izin (`permissions.code`)
Menggunakan format `<modul>.<entitas>.<aksi>`, contoh:
* `tenant.settings.manage`
* `rbac.roles.manage`
* `academic.classes.view`, `academic.classes.manage`
* `academic.assignments.manage`

### 3.4 Kelola Menu Dinamis
Sidebar navigasi dirender secara dinamis berdasarkan tabel `school_menus` yang terhubung dengan `required_permission_code`, sehingga Admin Sekolah dapat menyembunyikan atau mengubah urutan menu per unit.

---

## 4. Struktur Akademik & Kelas (Fase 1)

1. **Tahun Ajaran (`academic_years`):** Hanya satu tahun ajaran/semester yang berstatus aktif (`is_active = true`) per sekolah dalam satu waktu.
2. **Angkatan (`cohorts`):** Pengelompokan siswa berdasarkan tahun masuk untuk pelacakan lulusan.
3. **Kelas (`classes`):** Terikat pada Tahun Ajaran aktif, memiliki Wali Kelas (`homeroom_teacher_id`), tingkat (`grade_level`), dan **Kuota Bangku (`seat_quota`)**. Sistem menampilkan rasio keterisian bangku secara *real-time* (via view `v_class_occupancy`).
4. **Mata Pelajaran (`subjects`):** Kode mapel, kategori (Wajib, Muatan Lokal, Diniyah/Tahfidz), dan nilai KKM.
5. **Penugasan Mengajar (`teaching_assignments`):** Menghubungkan **Guru + Mata Pelajaran + Kelas** beserta bobot **Jam Pelajaran per Minggu (`jp_per_week`)**. Sistem memantau total beban JP per guru terhadap batas maksimal JP mingguan (via view `v_teacher_jp_load`).

---

## 5. Roadmap Pengerjaan Bertahap (Panduan Agen AI)

Kerjakan proyek secara bertahap. Selesaikan dan uji satu fase sebelum lanjut ke fase berikutnya:

* **Fase 1 — Pondasi, RBAC & Struktur Kelas (Prioritas Saat Ini):**
  * Setup Next.js + Supabase + skema SQL `001_foundation_rbac_academic.sql`.
  * Layout shell (Sidebar dinamis + Header *School Context Switcher*).
  * Halaman Login Multi-Identifier & Aktivasi Akun Wali.
  * Modul Setup Tenant: Pengaturan Sekolah, Peran & Akses (matrix checkbox), Kelola Menu.
  * Modul Struktur Akademik: Tahun Ajaran, Angkatan, Data Guru/Siswa/Wali, Kelas (dengan kuota bangku), Mapel, dan Penugasan Mengajar (dengan indikator beban JP).
* **Fase 2 — Operasional Kehadiran & Jadwal:**
  * Absensi mandiri guru (Swafoto + Validasi radius GPS).
  * Absensi harian siswa & pengajuan izin online.
* **Fase 3 — Modul Unggulan (Tahfidz & Academic Studio AI):**
  * Halaqoh, input setoran Tahfidz/Tahsin (Juz, Surat, Ayat, Baris, kualitas), dan grafik capaian.
  * Academic Studio (Pembuatan Modul Ajar/RPP/LKPD via Gemini API + alur *review* Kepala Sekolah).
* **Fase 4 — PPDB, CBT, Keuangan & Integrasi WA:**
  * Wizard PPDB 8 langkah & portal pendaftar.
  * CBT (Bank Soal & Paket Ujian).
  * Tagihan/Kas & Webhook Notifikasi WhatsApp/Email otomatis beserta log pengiriman.

---

## 6. Aturan Pengembangan untuk Agen AI

1. **Wajib Validasi Tenant:** Setiap Server Action atau Route Handler wajib memverifikasi `active_school_id` dan izin pengguna melalui fungsi database `auth_has_permission`.
2. **Jangan Bypass RLS di Client:** Gunakan `supabase` browser/server client dengan sesi pengguna aktif. Hindari menggunakan `service_role_key` kecuali untuk proses khusus seperti aktivasi akun atau *webhook* latar belakang.
3. **Konsistensi UI:** Gunakan komponen `shadcn/ui` (Table, Dialog, Sheet, Badge, Tabs) dan pastikan setiap halaman tabel mendukung pencarian, filter, serta *empty state* yang informatif.