-- =========================================================================
-- MIGRATION & SEED: 009_lms_portal_and_ppdb_public.sql
-- LMS PORTAL SISWA (/portal/lms/[id]) & PPDB PUBLIK (/ppdb/register/[school_slug])
-- Catatan: Menggunakan tipe TEXT untuk semua kolom status/tipe agar bebas bentrok enum.
-- =========================================================================

-- 1. Pembaruan Tabel lms_lessons (dukungan link PDF & estimasi durasi)
ALTER TABLE public.lms_lessons
  ADD COLUMN IF NOT EXISTS pdf_url TEXT,
  ADD COLUMN IF NOT EXISTS duration_minutes INT NOT NULL DEFAULT 10;

-- 2. Tabel Progres Belajar Siswa per Materi
CREATE TABLE IF NOT EXISTS public.lms_lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.lms_courses(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lms_lessons(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT TRUE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lesson_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_lms_progress_course_student
  ON public.lms_lesson_progress (course_id, student_id);

-- 3. Pembaruan Tabel ppdb_applicants untuk kelengkapan formulir publik
ALTER TABLE public.ppdb_applicants
  ADD COLUMN IF NOT EXISTS birth_place TEXT,
  ADD COLUMN IF NOT EXISTS birth_date DATE,
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT;

-- 4. Row Level Security (RLS) untuk lms_lesson_progress & akses publik PPDB/LMS
ALTER TABLE public.lms_lesson_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public lms_lesson_progress select" ON public.lms_lesson_progress;
CREATE POLICY "Public lms_lesson_progress select"
  ON public.lms_lesson_progress FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public lms_lesson_progress manage" ON public.lms_lesson_progress;
CREATE POLICY "Public lms_lesson_progress manage"
  ON public.lms_lesson_progress FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH: 2 KURSUS LMS + BAB & MATERI + PROGRES AWAL
-- =========================================================================

INSERT INTO public.lms_courses (id, school_id, subject_id, teacher_id, title, description, grade_level, status)
VALUES
(
  '50505050-0000-0000-0000-000000000001',
  '11111111-1111-1111-1111-111111111101',
  '88888888-8888-8888-8888-888888888802',
  '66666666-6666-6666-6666-666666666601',
  'Matematika Dasar — Berhitung & Geometri',
  'Kursus interaktif pengenalan angka, operasi hitung dasar, dan bangun datar untuk kelas awal.',
  1,
  'published'
),
(
  '50505050-0000-0000-0000-000000000002',
  '11111111-1111-1111-1111-111111111101',
  '88888888-8888-8888-8888-888888888801',
  '66666666-6666-6666-6666-666666666602',
  'Bahasa Arab & Tahsin Dasar',
  'Pengenalan huruf hijaiyah, makharijul huruf, serta kosakata harian bahasa Arab.',
  2,
  'published'
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  status = EXCLUDED.status;

INSERT INTO public.lms_lessons (id, course_id, chapter_title, lesson_title, content_type, content_body, video_url, pdf_url, duration_minutes, sort_order)
VALUES
(
  '50505051-0000-0000-0000-000000000001',
  '50505050-0000-0000-0000-000000000001',
  'Bab 1: Bilangan Cacah',
  'Mengenal Angka 1 sampai 20',
  'Teks',
  'Bilangan cacah dimulai dari 0, 1, 2, hingga seterusnya. Pada pertemuan ini siswa berlatih membaca lambang bilangan 1 sampai 20 dan menghitung benda konkret di sekitar kelas.',
  NULL,
  NULL,
  10,
  1
),
(
  '50505051-0000-0000-0000-000000000002',
  '50505050-0000-0000-0000-000000000001',
  'Bab 1: Bilangan Cacah',
  'Video Penjumlahan Mudah',
  'Video',
  'Simak video pembelajaran penjumlahan bilangan 1–20 dengan teknik berhitung cepat.',
  'https://www.youtube.com/watch?v=M7lc1UVf-VE',
  NULL,
  12,
  2
),
(
  '50505051-0000-0000-0000-000000000003',
  '50505050-0000-0000-0000-000000000001',
  'Bab 2: Bangun Datar',
  'Modul PDF: Segitiga, Persegi, & Lingkaran',
  'Dokumen',
  'Unduh atau baca modul ringkas mengenai ciri-ciri bangun datar dan contohnya di kehidupan sehari-hari.',
  NULL,
  'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  15,
  3
),
(
  '50505051-0000-0000-0000-000000000004',
  '50505050-0000-0000-0000-000000000002',
  'Bab 1: Makharijul Huruf',
  'Pengenalan Alif sampai Kha',
  'Teks',
  'Pelajari tempat keluarnya huruf (makhraj) Al-Halq dan Al-Lisan untuk pelafalan huruf hijaiyah yang fasih.',
  NULL,
  NULL,
  10,
  1
),
(
  '50505051-0000-0000-0000-000000000005',
  '50505050-0000-0000-0000-000000000002',
  'Bab 2: Mufradat Harian',
  'Video Kosakata Di Dalam Kelas',
  'Video',
  'Tonton video percakapan singkat mengenai benda-benda di dalam kelas dalam bahasa Arab.',
  'https://www.youtube.com/watch?v=M7lc1UVf-VE',
  NULL,
  8,
  2
)
ON CONFLICT (id) DO UPDATE SET
  chapter_title = EXCLUDED.chapter_title,
  lesson_title = EXCLUDED.lesson_title,
  content_type = EXCLUDED.content_type,
  content_body = EXCLUDED.content_body,
  video_url = EXCLUDED.video_url,
  pdf_url = EXCLUDED.pdf_url,
  duration_minutes = EXCLUDED.duration_minutes,
  sort_order = EXCLUDED.sort_order;

INSERT INTO public.lms_enrollments (course_id, student_id)
VALUES
('50505050-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999001'),
('50505050-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999002'),
('50505050-0000-0000-0000-000000000002', '99999999-9999-9999-9999-999999999001')
ON CONFLICT (course_id, student_id) DO NOTHING;

INSERT INTO public.lms_lesson_progress (course_id, lesson_id, student_id, is_completed)
VALUES
('50505050-0000-0000-0000-000000000001', '50505051-0000-0000-0000-000000000001', '99999999-9999-9999-9999-999999999001', true)
ON CONFLICT (lesson_id, student_id) DO NOTHING;
