-- =========================================================================
-- MIGRATION & SEED: 009_lms_tahsin_izin_reports.sql
-- FASE 8: LMS, TAHSIN, JURNAL MENGAJAR, & LAPORAN OPERASIONAL
-- Catatan: Menggunakan tipe TEXT untuk semua kolom status/jenis.
-- =========================================================================

-- 1. Tabel Kursus LMS
CREATE TABLE IF NOT EXISTS public.lms_courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    grade_level INT NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'draft',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lms_lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
    chapter_title TEXT NOT NULL DEFAULT 'Bab 1',
    lesson_title TEXT NOT NULL,
    content_type TEXT NOT NULL DEFAULT 'Teks',
    content_body TEXT,
    video_url TEXT,
    sort_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lms_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (course_id, student_id)
);

-- 2. Tabel Catatan Tahsin
CREATE TABLE IF NOT EXISTS public.tahsin_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    record_date DATE NOT NULL DEFAULT CURRENT_DATE,
    book_level TEXT NOT NULL DEFAULT 'Iqro 3',
    page_number INT NOT NULL DEFAULT 1,
    fluency TEXT NOT NULL DEFAULT 'Lancar',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel Jurnal Mengajar Guru
CREATE TABLE IF NOT EXISTS public.teaching_journals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    journal_date DATE NOT NULL DEFAULT CURRENT_DATE,
    topic TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Row Level Security (RLS)
ALTER TABLE public.lms_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lms_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tahsin_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teaching_journals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public lms_courses select" ON public.lms_courses;
CREATE POLICY "Public lms_courses select" ON public.lms_courses FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public lms_courses manage" ON public.lms_courses;
CREATE POLICY "Public lms_courses manage" ON public.lms_courses FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public lms_lessons select" ON public.lms_lessons;
CREATE POLICY "Public lms_lessons select" ON public.lms_lessons FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public lms_lessons manage" ON public.lms_lessons;
CREATE POLICY "Public lms_lessons manage" ON public.lms_lessons FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public lms_enrollments select" ON public.lms_enrollments;
CREATE POLICY "Public lms_enrollments select" ON public.lms_enrollments FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public lms_enrollments manage" ON public.lms_enrollments;
CREATE POLICY "Public lms_enrollments manage" ON public.lms_enrollments FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public tahsin_records select" ON public.tahsin_records;
CREATE POLICY "Public tahsin_records select" ON public.tahsin_records FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public tahsin_records manage" ON public.tahsin_records;
CREATE POLICY "Public tahsin_records manage" ON public.tahsin_records FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public teaching_journals select" ON public.teaching_journals;
CREATE POLICY "Public teaching_journals select" ON public.teaching_journals FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public teaching_journals manage" ON public.teaching_journals;
CREATE POLICY "Public teaching_journals manage" ON public.teaching_journals FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH (SD IT Cendekia Mulia: 11111111-1111-1111-1111-111111111101)
-- =========================================================================

INSERT INTO public.lms_courses (id, school_id, subject_id, teacher_id, title, description, grade_level, status)
VALUES
('50505050-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888802', '66666666-6666-6666-6666-666666666601', 'Matematika Dasar — Berhitung & Geometri', 'Kursus interaktif pengenalan angka, penjumlahan, dan bangun datar.', 1, 'published'),
('50505050-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888804', '66666666-6666-6666-6666-666666666603', 'IPA Kelas 4 — Energi & Perubahan Wujud', 'Eksperimen sains sederhana dan video pembelajaran interaktif.', 4, 'draft')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lms_lessons (id, course_id, chapter_title, lesson_title, content_type, content_body, video_url, sort_order)
VALUES
('50505051-0000-0000-0000-000000000001', '50505050-0000-0000-0000-000000000001', 'Bab 1: Bilangan Cacah', 'Mengenal Angka 1 sampai 20', 'Teks', 'Pelajari cara membaca dan menulis bilangan 1 hingga 20 dengan benda konkret di sekitar kelas.', NULL, 1),
('50505051-0000-0000-0000-000000000002', '50505050-0000-0000-0000-000000000001', 'Bab 1: Bilangan Cacah', 'Video Penjumlahan Mudah', 'Video', 'Tonton video penjelasan penjumlahan menggunakan metode jari.', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 2)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lms_enrollments (course_id, student_id)
VALUES
('50505050-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999001'),
('50505050-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999002')
ON CONFLICT (course_id, student_id) DO NOTHING;

INSERT INTO public.tahsin_records (id, school_id, student_id, teacher_id, record_date, book_level, page_number, fluency, notes)
VALUES
('60606060-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999001', '66666666-6666-6666-6666-666666666604', CURRENT_DATE, 'Iqro 4', 18, 'Lancar', 'Makhraj huruf ain sudah tepat'),
('60606060-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999002', '66666666-6666-6666-6666-666666666607', CURRENT_DATE, 'Al-Qur''an', 12, 'Lancar', 'Tajwid mad thabi''i baik'),
('60606060-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999003', '66666666-6666-6666-6666-666666666604', CURRENT_DATE, 'Iqro 2', 24, 'Perlu Bimbingan', 'Latih perbedaan huruf dzal dan zay')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teaching_journals (id, school_id, teacher_id, class_id, subject_id, journal_date, topic, notes)
VALUES
('70707070-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '66666666-6666-6666-6666-666666666601', '77777777-7777-7777-7777-777777777701', '88888888-8888-8888-8888-888888888802', CURRENT_DATE, 'Penjumlahan Bilangan 1 s/d 20', 'Seluruh siswa aktif mengerjakan latihan soal di papan tulis.')
ON CONFLICT (id) DO NOTHING;
