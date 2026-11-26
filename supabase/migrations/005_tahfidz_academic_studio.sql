-- =========================================================================
-- MIGRATION & SEED: 005_tahfidz_academic_studio.sql
-- FASE 4: MODUL HALAQOH & TAHFIDZ + ACADEMIC STUDIO (PERANGKAT AJAR)
-- Catatan: Menggunakan tipe TEXT untuk status/kualitas agar bebas bentrok enum.
-- =========================================================================

-- 1. Tabel Kelompok Halaqoh
CREATE TABLE IF NOT EXISTS public.halaqoh_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    mentor_teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    target_juz TEXT DEFAULT 'Juz 30',
    schedule_note TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_halaqoh_school ON public.halaqoh_groups (school_id, is_active);

-- 2. Tabel Riwayat Setoran Tahfidz
CREATE TABLE IF NOT EXISTS public.tahfidz_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
    halaqoh_id UUID REFERENCES public.halaqoh_groups(id) ON DELETE SET NULL,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    record_date DATE NOT NULL DEFAULT CURRENT_DATE,
    juz INT NOT NULL DEFAULT 30,
    surah_name TEXT NOT NULL,
    ayah_start INT NOT NULL DEFAULT 1,
    ayah_end INT NOT NULL DEFAULT 10,
    line_count INT NOT NULL DEFAULT 15,
    quality TEXT NOT NULL DEFAULT 'Jayyid',
    target_status TEXT NOT NULL DEFAULT 'Proses',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tahfidz_school_date ON public.tahfidz_records (school_id, record_date DESC);

-- 3. Tabel Perangkat Ajar (Academic Studio)
CREATE TABLE IF NOT EXISTS public.academic_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    doc_type TEXT NOT NULL DEFAULT 'Modul Ajar',
    grade_level INT NOT NULL DEFAULT 1,
    semester TEXT NOT NULL DEFAULT 'Ganjil',
    learning_objectives TEXT,
    content_summary TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    reviewer_note TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_academic_docs_school_status ON public.academic_documents (school_id, status, updated_at DESC);

-- 4. Row Level Security (RLS)
ALTER TABLE public.halaqoh_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahfidz_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public halaqoh_groups select" ON public.halaqoh_groups;
CREATE POLICY "Public halaqoh_groups select" ON public.halaqoh_groups FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public halaqoh_groups manage" ON public.halaqoh_groups;
CREATE POLICY "Public halaqoh_groups manage" ON public.halaqoh_groups FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public tahfidz_records select" ON public.tahfidz_records;
CREATE POLICY "Public tahfidz_records select" ON public.tahfidz_records FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public tahfidz_records manage" ON public.tahfidz_records;
CREATE POLICY "Public tahfidz_records manage" ON public.tahfidz_records FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public academic_documents select" ON public.academic_documents;
CREATE POLICY "Public academic_documents select" ON public.academic_documents FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public academic_documents manage" ON public.academic_documents;
CREATE POLICY "Public academic_documents manage" ON public.academic_documents FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH (SD IT Cendekia Mulia: 11111111-1111-1111-1111-111111111101)
-- =========================================================================

-- A. Kelompok Halaqoh
INSERT INTO public.halaqoh_groups (id, school_id, academic_year_id, name, mentor_teacher_id, target_juz, schedule_note, is_active)
VALUES
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'Halaqoh Abu Bakar Ash-Shiddiq', '66666666-6666-6666-6666-666666666604', 'Juz 30', 'Senin, Rabu, Jumat (07:15 - 08:00)', TRUE),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'Halaqoh Umar bin Khattab', '66666666-6666-6666-6666-666666666606', 'Juz 29 - 30', 'Selasa & Kamis (07:15 - 08:00)', TRUE),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0003', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'Halaqoh Aisyah RA', '66666666-6666-6666-6666-666666666607', 'Juz 30', 'Setiap Hari Pagi (07:15 - 08:00)', TRUE)
ON CONFLICT (id) DO NOTHING;

-- B. Riwayat Setoran Tahfidz
INSERT INTO public.tahfidz_records (id, school_id, academic_year_id, halaqoh_id, student_id, teacher_id, record_date, juz, surah_name, ayah_start, ayah_end, line_count, quality, target_status, notes)
VALUES
('cccccccc-cccc-cccc-cccc-cccccccc0001', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001', '99999999-9999-9999-9999-999999999001', '66666666-6666-6666-6666-666666666604', CURRENT_DATE, 30, 'An-Naba', 1, 20, 15, 'Mumtaz', 'Tercapai', 'Makhraj dan mad sangat rapi'),
('cccccccc-cccc-cccc-cccc-cccccccc0002', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0003', '99999999-9999-9999-9999-999999999002', '66666666-6666-6666-6666-666666666607', CURRENT_DATE, 30, 'An-Naziat', 1, 26, 18, 'Mumtaz', 'Tercapai', 'Lancar tanpa jeda'),
('cccccccc-cccc-cccc-cccc-cccccccc0003', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0001', '99999999-9999-9999-9999-999999999003', '66666666-6666-6666-6666-666666666604', CURRENT_DATE, 30, 'Abasa', 1, 16, 12, 'Jayyid', 'Proses', 'Perhatikan panjang harakat ayat 11'),
('cccccccc-cccc-cccc-cccc-cccccccc0004', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0003', '99999999-9999-9999-9999-999999999004', '66666666-6666-6666-6666-666666666607', CURRENT_DATE - INTERVAL '1 day', 30, 'At-Takwir', 1, 14, 10, 'Jayyid Jiddan', 'Tercapai', 'Tajwid sudah baik'),
('cccccccc-cccc-cccc-cccc-cccccccc0005', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002', '99999999-9999-9999-9999-999999999005', '66666666-6666-6666-6666-666666666606', CURRENT_DATE - INTERVAL '1 day', 29, 'Al-Mulk', 1, 10, 14, 'Perlu Bimbingan', 'Perlu Pengulangan', 'Masih tertukar di ayat 6-8'),
('cccccccc-cccc-cccc-cccc-cccccccc0006', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbb0002', '99999999-9999-9999-9999-999999999006', '66666666-6666-6666-6666-666666666606', CURRENT_DATE, 30, 'Al-Infitar', 1, 19, 13, 'Jayyid Jiddan', 'Tercapai', 'Setoran ziyadah tuntas')
ON CONFLICT (id) DO NOTHING;

-- C. Dokumen Perangkat Ajar (Academic Studio)
INSERT INTO public.academic_documents (id, school_id, academic_year_id, subject_id, teacher_id, title, doc_type, grade_level, semester, learning_objectives, content_summary, status, reviewer_note)
VALUES
('dddddddd-dddd-dddd-dddd-dddddddd0001', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '88888888-8888-8888-8888-888888888802', '66666666-6666-6666-6666-666666666601', 'Modul Ajar Bilangan Cacah & Operasi Penjumlahan', 'Modul Ajar', 1, 'Ganjil', 'Siswa mampu membilang, membaca, dan menjumlahkan bilangan cacah sampai 20.', 'Pendekatan konkret-piktorial-abstrak dengan alat peraga stik es krim.', 'approved', 'Sudah sangat baik dan siap digunakan.'),
('dddddddd-dddd-dddd-dddd-dddddddd0002', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '88888888-8888-8888-8888-888888888803', '66666666-6666-6666-6666-666666666602', 'RPP Membaca Permulaan & Kosakata Sehari-hari', 'RPP', 1, 'Ganjil', 'Siswa mengenal huruf vokal, konsonan, dan membaca suku kata sederhana.', 'Kegiatan literasi interaktif dengan kartu kata bergambar.', 'pending_review', NULL),
('dddddddd-dddd-dddd-dddd-dddddddd0003', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '88888888-8888-8888-8888-888888888804', '66666666-6666-6666-6666-666666666603', 'LKPD Eksperimen Perubahan Wujud Benda', 'LKPD', 4, 'Ganjil', 'Siswa mengidentifikasi perubahan wujud padat, cair, dan gas melalui pengamatan.', 'Lembar kerja kelompok berisi panduan praktikum es batu dan lilin.', 'revision_needed', 'Mohon tambahkan rubrik penilaian keselamatan kerja siswa.'),
('dddddddd-dddd-dddd-dddd-dddddddd0004', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '88888888-8888-8888-8888-888888888809', '66666666-6666-6666-6666-666666666604', 'Bahan Ajar Panduan Tajwid Hukum Nun Sukun', 'Bahan Ajar', 3, 'Ganjil', 'Siswa mampu membedakan bacaan Idzhar, Idgham, Iqlab, dan Ikhfa.', 'Ringkasan kaidah disertai contoh ayat pendek Juz 30.', 'approved', 'Disetujui oleh Kepala Sekolah.'),
('dddddddd-dddd-dddd-dddd-dddddddd0005', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '88888888-8888-8888-8888-888888888801', '66666666-6666-6666-6666-666666666605', 'Modul Ajar Adab Kepada Orang Tua dan Guru', 'Modul Ajar', 2, 'Ganjil', 'Siswa membiasakan perilaku hormat dan santun dalam kehidupan sehari-hari.', 'Draft awal modul berbasis kisah teladan sahabat nabi.', 'draft', NULL),
('dddddddd-dddd-dddd-dddd-dddddddd0006', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '88888888-8888-8888-8888-888888888806', '66666666-6666-6666-6666-666666666607', 'LKPD My Daily Routine & Vocabulary', 'LKPD', 5, 'Ganjil', 'Students can describe daily activities using simple present tense.', 'Latihan menyusun kalimat dan mencocokkan gambar aktivitas.', 'pending_review', NULL)
ON CONFLICT (id) DO NOTHING;
