-- =========================================================================
-- MIGRATION: 001_foundation_rbac.sql
-- ERP SEKOLAH MULTI-TENANT (EDUPIERE)
-- Fondasi Yayasan, Unit Sekolah, Profil Pengguna, dan RBAC Granular
-- =========================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. YAYASAN (FOUNDATIONS)
CREATE TABLE IF NOT EXISTS public.foundations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. UNIT SEKOLAH (SCHOOLS)
CREATE TABLE IF NOT EXISTS public.schools (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    foundation_id UUID NOT NULL REFERENCES public.foundations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    code VARCHAR(50) NOT NULL,
    level VARCHAR(20) NOT NULL DEFAULT 'SD', -- 'TK', 'SD', 'SMP', 'SMA', 'SMK'
    address TEXT,
    phone VARCHAR(50),
    email VARCHAR(100),
    custom_domain VARCHAR(255),
    nis_pattern VARCHAR(100) DEFAULT '{YEAR}{LEVEL}{SEQ:4}',
    max_students INT DEFAULT 500,
    max_teachers INT DEFAULT 150,
    timezone VARCHAR(50) DEFAULT 'Asia/Jakarta',
    locale VARCHAR(10) DEFAULT 'id',
    subscription_plan VARCHAR(50) DEFAULT 'premium',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PROFIL PENGGUNA (PROFILES)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    foundation_id UUID REFERENCES public.foundations(id) ON DELETE SET NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(50),
    employee_number VARCHAR(100), -- NIP / No Pegawai
    nis VARCHAR(50),              -- NIS Siswa
    is_superadmin BOOLEAN NOT NULL DEFAULT FALSE,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. ROLES (PERAN HIERARKIS & KUSTOM)
CREATE TABLE IF NOT EXISTS public.roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE, -- NULL jika peran global yayasan
    name VARCHAR(100) NOT NULL,
    display_name VARCHAR(150) NOT NULL,
    level INT NOT NULL DEFAULT 10, -- 100: Super Admin, 50: Admin Sekolah, 40: Kepala Sekolah, 35: Kepala TU, 30: Bendahara, 20: Waka, 10: Guru, 0: Siswa/Wali
    description TEXT,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. PERMISSIONS (IZIN GRANULAR)
CREATE TABLE IF NOT EXISTS public.permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(100) UNIQUE NOT NULL, -- Format: <modul>.<entitas>.<aksi>
    module VARCHAR(50) NOT NULL,       -- 'tenant', 'rbac', 'academic', 'attendance', 'tahfidz', 'finance'
    name VARCHAR(150) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ROLE_PERMISSIONS (MAPPING IZIN KE PERAN)
CREATE TABLE IF NOT EXISTS public.role_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(role_id, permission_id)
);

-- 7. USER_ROLES (PENUGASAN PERAN KE PENGGUNA PER UNIT SEKOLAH)
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, school_id, role_id)
);

-- 8. FUNCTION: auth_has_permission
CREATE OR REPLACE FUNCTION public.auth_has_permission(
    p_school_id UUID,
    p_permission_code TEXT
) RETURNS BOOLEAN AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_has_perm BOOLEAN := FALSE;
BEGIN
    -- Super Admin Yayasan selalu memiliki semua izin
    IF EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = v_user_id AND is_superadmin = TRUE
    ) THEN
        RETURN TRUE;
    END IF;

    -- Periksa izin berdasarkan role pengguna di sekolah aktif
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles ur
        JOIN public.role_permissions rp ON rp.role_id = ur.role_id
        JOIN public.permissions p ON p.id = rp.permission_id
        WHERE ur.user_id = v_user_id
          AND (ur.school_id = p_school_id OR ur.school_id IS NULL)
          AND p.code = p_permission_code
    ) INTO v_has_perm;

    RETURN v_has_perm;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =========================================================================
-- SEED DATA AWAL
-- =========================================================================

-- Seed Yayasan
INSERT INTO public.foundations (id, name, slug)
VALUES ('00000000-0000-0000-0000-000000000001', 'Yayasan Pendidikan Cendekia Mulia', 'cendekia-mulia')
ON CONFLICT (slug) DO NOTHING;

-- Seed Unit Sekolah
INSERT INTO public.schools (id, foundation_id, name, slug, code, level, max_students, max_teachers, subscription_plan)
VALUES 
('11111111-1111-1111-1111-111111111101', '00000000-0000-0000-0000-000000000001', 'SD IT Cendekia Mulia', 'sdit-cendekia', 'SDIT-01', 'SD', 500, 150, 'premium'),
('11111111-1111-1111-1111-111111111102', '00000000-0000-0000-0000-000000000001', 'SMP IT Cendekia Mulia', 'smpit-cendekia', 'SMPIT-01', 'SMP', 400, 100, 'premium'),
('11111111-1111-1111-1111-111111111103', '00000000-0000-0000-0000-000000000001', 'SMA IT Cendekia Mulia', 'smait-cendekia', 'SMAIT-01', 'SMA', 350, 80, 'premium')
ON CONFLICT (slug) DO NOTHING;

-- Seed 7 Standar Hierarki Roles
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
ON CONFLICT DO NOTHING;

-- Seed Permissions Granular
INSERT INTO public.permissions (code, module, name, description)
VALUES
-- Tenant Settings
('tenant.settings.view', 'tenant', 'Lihat Pengaturan Tenant', 'Melihat profil dan informasi unit sekolah.'),
('tenant.settings.manage', 'tenant', 'Kelola Pengaturan Tenant', 'Mengubah profil, domain, kuota, dan branding unit sekolah.'),
('tenant.rules.manage', 'tenant', 'Kelola Aturan Sekolah', 'Mengatur aturan absensi dan pembinaan.'),
-- RBAC
('rbac.roles.view', 'rbac', 'Lihat Peran & Izin', 'Melihat daftar peran dan matriks izin.'),
('rbac.roles.manage', 'rbac', 'Kelola Peran & Izin', 'Menambah, mengubah, dan menetapkan izin ke peran.'),
('rbac.users.assign', 'rbac', 'Tetapkan Peran Pengguna', 'Menetapkan peran kepada staf, guru, atau pengguna.'),
-- Academic & Classes
('academic.years.manage', 'academic', 'Kelola Tahun Ajaran', 'Mengaktifkan atau mengubah tahun ajaran.'),
('academic.classes.view', 'academic', 'Lihat Rombongan Belajar', 'Melihat daftar rombel dan kuota bangku.'),
('academic.classes.manage', 'academic', 'Kelola Rombongan Belajar', 'Membuat, mengubah kelas, wali kelas, dan kuota.'),
('academic.subjects.manage', 'academic', 'Kelola Mata Pelajaran', 'Mengatur mata pelajaran dan KKM.'),
('academic.assignments.manage', 'academic', 'Kelola Penugasan Mengajar', 'Menugaskan guru ke mapel & kelas beserta JP.'),
-- Attendance
('attendance.teacher.verify', 'attendance', 'Verifikasi Presensi Guru', 'Melihat dan menyetujui absensi radius guru.'),
('attendance.student.manage', 'attendance', 'Kelola Presensi Siswa', 'Input presensi harian siswa dan perizinan.'),
('attendance.reports.view', 'attendance', 'Lihat Laporan Presensi', 'Mengunduh rekap kehadiran.'),
-- Tahfidz
('tahfidz.records.input', 'tahfidz', 'Input Setoran Tahfidz', 'Mencatat setoran juz, surat, ayat, dan baris.'),
('tahfidz.records.view', 'tahfidz', 'Lihat Capaian Tahfidz', 'Melihat progres setoran dan grafik capaian siswa.'),
('tahfidz.targets.manage', 'tahfidz', 'Kelola Target Tahfidz', 'Mengatur target hafalan per kelas/angkatan.'),
-- Finance
('finance.invoices.manage', 'finance', 'Kelola Tagihan SPP', 'Membuat dan menerbitkan invoice pembayaran siswa.'),
('finance.payments.record', 'finance', 'Catat Pembayaran', 'Mencatat pembayaran tunai/transfer dan kuitansi.'),
('finance.reports.view', 'finance', 'Laporan Keuangan', 'Melihat neraca kas dan rekapitulasi pembayaran.')
ON CONFLICT (code) DO NOTHING;
