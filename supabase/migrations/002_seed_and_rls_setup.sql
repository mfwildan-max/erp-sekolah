-- =========================================================================
-- SCRIPT SETUP RLS & SEED DATA LENGKAP UNTUK SUPABASE
-- Jalankan skrip ini di SQL Editor pada Dashboard Supabase Anda:
-- https://supabase.com/dashboard/project/cewhhzdnhrdyvygfmggi/sql
-- =========================================================================

-- 1. Tambahkan kolom display_name jika belum ada di tabel roles
ALTER TABLE public.roles ADD COLUMN IF NOT EXISTS display_name VARCHAR(150);

-- 2. Kebijakan RLS untuk roles, permissions, dan role_permissions
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- Policy SELECT (Bisa dibaca oleh anon dan authenticated pengguna)
DROP POLICY IF EXISTS "Allow select on roles" ON public.roles;
CREATE POLICY "Allow select on roles" ON public.roles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow select on permissions" ON public.permissions;
CREATE POLICY "Allow select on permissions" ON public.permissions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow select on role_permissions" ON public.role_permissions;
CREATE POLICY "Allow select on role_permissions" ON public.role_permissions FOR SELECT USING (true);

-- Policy INSERT, UPDATE, DELETE untuk role_permissions (agar halaman Peran & Akses bisa menyimpan data langsung)
DROP POLICY IF EXISTS "Allow insert on role_permissions" ON public.role_permissions;
CREATE POLICY "Allow insert on role_permissions" ON public.role_permissions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update on role_permissions" ON public.role_permissions;
CREATE POLICY "Allow update on role_permissions" ON public.role_permissions FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow delete on role_permissions" ON public.role_permissions;
CREATE POLICY "Allow delete on role_permissions" ON public.role_permissions FOR DELETE USING (true);

-- Policy INSERT untuk roles & permissions
DROP POLICY IF EXISTS "Allow insert on roles" ON public.roles;
CREATE POLICY "Allow insert on roles" ON public.roles FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow insert on permissions" ON public.permissions;
CREATE POLICY "Allow insert on permissions" ON public.permissions FOR INSERT WITH CHECK (true);

-- 3. SEED YAYASAN & UNIT SEKOLAH
INSERT INTO public.foundations (id, name, slug)
VALUES ('00000000-0000-0000-0000-000000000001', 'Yayasan Pendidikan Cendekia Mulia', 'cendekia-mulia')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.schools (id, foundation_id, name, slug, code, level, max_students, max_teachers, subscription_plan)
VALUES 
('11111111-1111-1111-1111-111111111101', '00000000-0000-0000-0000-000000000001', 'SD IT Cendekia Mulia', 'sdit-cendekia', 'SDIT-01', 'SD', 500, 150, 'premium'),
('11111111-1111-1111-1111-111111111102', '00000000-0000-0000-0000-000000000001', 'SMP IT Cendekia Mulia', 'smpit-cendekia', 'SMPIT-01', 'SMP', 400, 100, 'premium'),
('11111111-1111-1111-1111-111111111103', '00000000-0000-0000-0000-000000000001', 'SMA IT Cendekia Mulia', 'smait-cendekia', 'SMAIT-01', 'SMA', 350, 80, 'premium')
ON CONFLICT (slug) DO NOTHING;

-- 4. SEED 8 ROLES
INSERT INTO public.roles (id, name, display_name, level, description, is_system)
VALUES
('22222222-2222-2222-2222-222222222201', 'superadmin', 'Super Admin Yayasan', 100, 'Akses penuh lintas seluruh unit sekolah di bawah yayasan.', TRUE),
('22222222-2222-2222-2222-222222222202', 'school_admin', 'Admin Sekolah', 50, 'Pengaturan penuh unit sekolah, RBAC, kelola menu, dan data master.', TRUE),
('22222222-2222-2222-2222-222222222203', 'principal', 'Kepala Sekolah', 40, 'Monitoring seluruh operasional, persetujuan Modul Ajar/RPP, dan laporan eksekutif.', TRUE),
('22222222-2222-2222-2222-222222222204', 'head_of_admin', 'Kepala TU', 35, 'Administrasi siswa/guru, surat-menyurat, dan pengelolaan struktur kelas.', TRUE),
('22222222-2222-2222-2222-222222222205', 'treasurer', 'Bendahara', 30, 'Tagihan SPP, pembayaran, kas, dan laporan keuangan sekolah.', TRUE),
('22222222-2222-2222-2222-222222222206', 'student_affairs', 'Waka Kesiswaan', 20, 'Absensi siswa, perizinan, pelanggaran/prestasi, dan pembinaan.', TRUE),
('22222222-2222-2222-2222-222222222207', 'teacher', 'Guru', 10, 'Input absensi, penugasan mengajar, Tahfidz/Tahsin, CBT, dan Academic Studio.', TRUE),
('22222222-2222-2222-2222-222222222208', 'guardian_student', 'Wali Murid / Siswa', 0, 'Portal pemantauan kehadiran, progres Tahfidz, tagihan, dan rapor.', TRUE)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  display_name = EXCLUDED.display_name,
  level = EXCLUDED.level,
  description = EXCLUDED.description;

-- 5. SEED PERMISSIONS
INSERT INTO public.permissions (id, code, module, name, description)
VALUES
('33333333-3333-3333-3333-333333333301', 'tenant.settings.view', 'tenant', 'Lihat Pengaturan Tenant', 'Melihat profil dan informasi unit sekolah.'),
('33333333-3333-3333-3333-333333333302', 'tenant.settings.manage', 'tenant', 'Kelola Pengaturan Tenant', 'Mengubah profil, domain, kuota, dan branding unit sekolah.'),
('33333333-3333-3333-3333-333333333303', 'tenant.rules.manage', 'tenant', 'Kelola Aturan Sekolah', 'Mengatur aturan absensi dan pembinaan.'),
('33333333-3333-3333-3333-333333333304', 'rbac.roles.view', 'rbac', 'Lihat Peran & Izin', 'Melihat daftar peran dan matriks izin.'),
('33333333-3333-3333-3333-333333333305', 'rbac.roles.manage', 'rbac', 'Kelola Peran & Izin', 'Menambah, mengubah, dan menetapkan izin ke peran.'),
('33333333-3333-3333-3333-333333333306', 'rbac.users.assign', 'rbac', 'Tetapkan Peran Pengguna', 'Menetapkan peran kepada staf, guru, atau pengguna.'),
('33333333-3333-3333-3333-333333333307', 'academic.years.manage', 'academic', 'Kelola Tahun Ajaran', 'Mengaktifkan atau mengubah tahun ajaran.'),
('33333333-3333-3333-3333-333333333308', 'academic.classes.view', 'academic', 'Lihat Rombongan Belajar', 'Melihat daftar rombel dan kuota bangku.'),
('33333333-3333-3333-3333-333333333309', 'academic.classes.manage', 'academic', 'Kelola Rombongan Belajar', 'Membuat, mengubah kelas, wali kelas, dan kuota.'),
('33333333-3333-3333-3333-333333333310', 'academic.subjects.manage', 'academic', 'Kelola Mata Pelajaran', 'Mengatur mata pelajaran dan KKM.'),
('33333333-3333-3333-3333-333333333311', 'academic.assignments.manage', 'academic', 'Kelola Penugasan Mengajar', 'Menugaskan guru ke mapel & kelas beserta JP.'),
('33333333-3333-3333-3333-333333333312', 'attendance.teacher.verify', 'attendance', 'Verifikasi Presensi Guru', 'Melihat dan menyetujui absensi radius guru.'),
('33333333-3333-3333-3333-333333333313', 'attendance.student.manage', 'attendance', 'Kelola Presensi Siswa', 'Input presensi harian siswa dan perizinan.'),
('33333333-3333-3333-3333-333333333314', 'attendance.reports.view', 'attendance', 'Lihat Laporan Presensi', 'Mengunduh rekap kehadiran.'),
('33333333-3333-3333-3333-333333333315', 'tahfidz.records.input', 'tahfidz', 'Input Setoran Tahfidz', 'Mencatat setoran juz, surat, ayat, dan baris.'),
('33333333-3333-3333-3333-333333333316', 'tahfidz.records.view', 'tahfidz', 'Lihat Capaian Tahfidz', 'Melihat progres setoran dan grafik capaian siswa.'),
('33333333-3333-3333-3333-333333333317', 'tahfidz.targets.manage', 'tahfidz', 'Kelola Target Tahfidz', 'Mengatur target hafalan per kelas/angkatan.'),
('33333333-3333-3333-3333-333333333318', 'finance.invoices.manage', 'finance', 'Kelola Tagihan SPP', 'Membuat dan menerbitkan invoice pembayaran siswa.'),
('33333333-3333-3333-3333-333333333319', 'finance.payments.record', 'finance', 'Catat Pembayaran', 'Mencatat pembayaran tunai/transfer dan kuitansi.'),
('33333333-3333-3333-3333-333333333320', 'finance.reports.view', 'finance', 'Laporan Keuangan', 'Melihat neraca kas dan rekapitulasi pembayaran.')
ON CONFLICT (code) DO NOTHING;

-- 6. SEED DEFAULT ROLE_PERMISSIONS
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT '22222222-2222-2222-2222-222222222201', id FROM public.permissions
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT '22222222-2222-2222-2222-222222222202', id FROM public.permissions
ON CONFLICT DO NOTHING;
