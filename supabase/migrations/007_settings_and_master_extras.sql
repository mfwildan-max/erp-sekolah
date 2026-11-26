-- =========================================================================
-- MIGRATION & SEED: 007_settings_and_master_extras.sql
-- PENGATURAN SEKOLAH, ATURAN ABSENSI, KELOLA MENU, DAN TINGKATAN KELAS
-- =========================================================================

-- 1. Penambahan Kolom Aturan Absensi pada Tabel schools
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS check_in_time TEXT DEFAULT '07:15';
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS late_tolerance_minutes INT DEFAULT 15;
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS check_out_time TEXT DEFAULT '15:00';
ALTER TABLE public.schools ADD COLUMN IF NOT EXISTS gps_radius_meters INT DEFAULT 150;

-- Kebijakan update public.schools untuk pengaturan tenant
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public schools select" ON public.schools;
CREATE POLICY "Public schools select" ON public.schools FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public schools manage" ON public.schools;
CREATE POLICY "Public schools manage" ON public.schools FOR ALL USING (true) WITH CHECK (true);

-- 2. Tabel Kelola Menu Dinamis (school_menus)
CREATE TABLE IF NOT EXISTS public.school_menus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    menu_key TEXT NOT NULL,
    menu_label TEXT NOT NULL,
    group_name TEXT NOT NULL,
    href TEXT NOT NULL,
    is_enabled BOOLEAN DEFAULT TRUE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (school_id, menu_key)
);

ALTER TABLE public.school_menus ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public school_menus select" ON public.school_menus;
CREATE POLICY "Public school_menus select" ON public.school_menus FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public school_menus manage" ON public.school_menus;
CREATE POLICY "Public school_menus manage" ON public.school_menus FOR ALL USING (true) WITH CHECK (true);

-- 3. Tabel Tingkatan Kelas (grade_levels)
CREATE TABLE IF NOT EXISTS public.grade_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    level_number INT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (school_id, level_number)
);

ALTER TABLE public.grade_levels ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public grade_levels select" ON public.grade_levels;
CREATE POLICY "Public grade_levels select" ON public.grade_levels FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public grade_levels manage" ON public.grade_levels;
CREATE POLICY "Public grade_levels manage" ON public.grade_levels FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA AWAL (SD IT Cendekia Mulia: 11111111-1111-1111-1111-111111111101)
-- =========================================================================

-- A. Seed Menu Unit Sekolah
INSERT INTO public.school_menus (school_id, menu_key, menu_label, group_name, href, is_enabled, sort_order)
VALUES
('11111111-1111-1111-1111-111111111101', 'dashboard', 'Dashboard Operasional', 'OPERASIONAL HARIAN', '/dashboard', TRUE, 1),
('11111111-1111-1111-1111-111111111101', 'attendance', 'Absensi Siswa', 'OPERASIONAL HARIAN', '/attendance', TRUE, 2),
('11111111-1111-1111-1111-111111111101', 'absensi-saya', 'Absensi Saya & Izin', 'OPERASIONAL HARIAN', '/absensi-saya', TRUE, 3),
('11111111-1111-1111-1111-111111111101', 'ppdb', 'PPDB Online', 'OPERASIONAL HARIAN', '/ppdb', TRUE, 4),
('11111111-1111-1111-1111-111111111101', 'cbt', 'CBT & Ujian', 'OPERASIONAL HARIAN', '/cbt/exams', TRUE, 5),
('11111111-1111-1111-1111-111111111101', 'finance', 'Keuangan & SPP', 'OPERASIONAL HARIAN', '/finance', TRUE, 6),
('11111111-1111-1111-1111-111111111101', 'academic-studio', 'Academic Studio', 'OPERASIONAL HARIAN', '/academic-studio', TRUE, 7),
('11111111-1111-1111-1111-111111111101', 'tahfidz', 'Halaqoh & Tahfidz', 'OPERASIONAL HARIAN', '/tahfidz', TRUE, 8),
('11111111-1111-1111-1111-111111111101', 'teachers', 'Data Pegawai & Guru', 'ADMINISTRASI', '/teachers', TRUE, 9),
('11111111-1111-1111-1111-111111111101', 'students', 'Data Siswa & Wali', 'ADMINISTRASI', '/students', TRUE, 10)
ON CONFLICT (school_id, menu_key) DO NOTHING;

-- B. Seed Tingkatan Kelas (SD Tingkat 1 s/d 6)
INSERT INTO public.grade_levels (school_id, level_number, name, description, is_active)
VALUES
('11111111-1111-1111-1111-111111111101', 1, 'Tingkat 1 (Fase A)', 'Kelas 1 Sekolah Dasar', TRUE),
('11111111-1111-1111-1111-111111111101', 2, 'Tingkat 2 (Fase A)', 'Kelas 2 Sekolah Dasar', TRUE),
('11111111-1111-1111-1111-111111111101', 3, 'Tingkat 3 (Fase B)', 'Kelas 3 Sekolah Dasar', TRUE),
('11111111-1111-1111-1111-111111111101', 4, 'Tingkat 4 (Fase B)', 'Kelas 4 Sekolah Dasar', TRUE),
('11111111-1111-1111-1111-111111111101', 5, 'Tingkat 5 (Fase C)', 'Kelas 5 Sekolah Dasar', TRUE),
('11111111-1111-1111-1111-111111111101', 6, 'Tingkat 6 (Fase C)', 'Kelas 6 Sekolah Dasar', TRUE)
ON CONFLICT (school_id, level_number) DO NOTHING;
