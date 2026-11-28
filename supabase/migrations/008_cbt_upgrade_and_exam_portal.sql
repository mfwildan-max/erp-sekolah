-- =========================================================================
-- MIGRATION & SEED: 008_cbt_upgrade_and_exam_portal.sql
-- UPGRADE MODUL CBT & PORTAL UJIAN SISWA (/exam/[code])
-- Catatan: Menggunakan tipe TEXT untuk semua kolom status/tipe.
-- =========================================================================

-- 1. Upgrade Tabel cbt_questions
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS question_type TEXT NOT NULL DEFAULT 'PG';
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS points INT NOT NULL DEFAULT 10;
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS is_rtl BOOLEAN DEFAULT FALSE;
ALTER TABLE public.cbt_questions ADD COLUMN IF NOT EXISTS short_answer TEXT;

-- Pastikan opsi bisa null untuk tipe Benar/Salah, Isian Singkat, dan Esai
ALTER TABLE public.cbt_questions ALTER COLUMN option_a DROP NOT NULL;
ALTER TABLE public.cbt_questions ALTER COLUMN option_b DROP NOT NULL;
ALTER TABLE public.cbt_questions ALTER COLUMN option_c DROP NOT NULL;
ALTER TABLE public.cbt_questions ALTER COLUMN option_d DROP NOT NULL;

-- 2. Upgrade Tabel cbt_exams
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS exam_code TEXT;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS exam_token TEXT NOT NULL DEFAULT '123456';
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS target_group TEXT NOT NULL DEFAULT 'Per Kelas';
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS shuffle_questions BOOLEAN DEFAULT FALSE;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS shuffle_options BOOLEAN DEFAULT FALSE;
ALTER TABLE public.cbt_exams ADD COLUMN IF NOT EXISTS show_score_immediately BOOLEAN DEFAULT TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cbt_exams_code
    ON public.cbt_exams (exam_code) WHERE exam_code IS NOT NULL;

-- 3. Tabel Relasi Soal dalam Paket Ujian
CREATE TABLE IF NOT EXISTS public.cbt_exam_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.cbt_exams(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.cbt_questions(id) ON DELETE CASCADE,
    sort_order INT NOT NULL DEFAULT 1,
    UNIQUE (exam_id, question_id)
);

-- 4. Tabel Sesi Pengerjaan Ujian Siswa
CREATE TABLE IF NOT EXISTS public.cbt_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES public.cbt_exams(id) ON DELETE CASCADE,
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    student_nis TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'in_progress',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    auto_score INT NOT NULL DEFAULT 0,
    manual_score INT NOT NULL DEFAULT 0,
    total_score INT NOT NULL DEFAULT 0,
    tab_switch_count INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_cbt_attempts_exam
    ON public.cbt_attempts (exam_id, started_at DESC);

-- 5. Tabel Jawaban Per Soal Siswa
CREATE TABLE IF NOT EXISTS public.cbt_attempt_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.cbt_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.cbt_questions(id) ON DELETE CASCADE,
    answer_text TEXT,
    is_flagged BOOLEAN DEFAULT FALSE,
    is_correct BOOLEAN DEFAULT FALSE,
    awarded_points INT NOT NULL DEFAULT 0,
    UNIQUE (attempt_id, question_id)
);

-- 6. Row Level Security (RLS)
ALTER TABLE public.cbt_exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_attempt_answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public cbt_exam_questions select" ON public.cbt_exam_questions;
CREATE POLICY "Public cbt_exam_questions select" ON public.cbt_exam_questions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public cbt_exam_questions manage" ON public.cbt_exam_questions;
CREATE POLICY "Public cbt_exam_questions manage" ON public.cbt_exam_questions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public cbt_attempts select" ON public.cbt_attempts;
CREATE POLICY "Public cbt_attempts select" ON public.cbt_attempts FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public cbt_attempts manage" ON public.cbt_attempts;
CREATE POLICY "Public cbt_attempts manage" ON public.cbt_attempts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public cbt_attempt_answers select" ON public.cbt_attempt_answers;
CREATE POLICY "Public cbt_attempt_answers select" ON public.cbt_attempt_answers FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public cbt_attempt_answers manage" ON public.cbt_attempt_answers;
CREATE POLICY "Public cbt_attempt_answers manage" ON public.cbt_attempt_answers FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH: 5 SOAL (TERMASUK ARAB/RTL & ESAI) + 1 PAKET SIAP TES
-- =========================================================================

INSERT INTO public.cbt_questions (id, school_id, subject_id, grade_level, question_type, points, is_rtl, question_text, option_a, option_b, option_c, option_d, correct_answer, short_answer, difficulty)
VALUES
('fffffff3-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888802', 4, 'PG', 20, FALSE, 'Hasil dari 25 x 4 + 15 adalah ...', '100', '110', '115', '125', 'C', NULL, 'Mudah'),
('fffffff3-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888804', 4, 'BS', 20, FALSE, 'Air yang dipanaskan hingga 100 derajat Celcius akan mengalami proses menguap.', 'Benar', 'Salah', NULL, NULL, 'Benar', 'Benar', 'Mudah'),
('fffffff3-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888803', 4, 'ISIAN', 20, FALSE, 'Ibukota negara Indonesia saat ini adalah ...', NULL, NULL, NULL, NULL, 'Jakarta', 'Jakarta', 'Mudah'),
('fffffff3-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888809', 4, 'PG', 20, TRUE, 'مَا مَعْنَى كَلِمَةِ «اَلْحَمْدُ لِلّٰهِ» فِي سُوْرَةِ الْفَاتِحَةِ؟', 'Segala puji bagi Allah', 'Maha Pengasih', 'Tunjukilah kami jalan lurus', 'Raja hari pembalasan', 'A', NULL, 'Sedang'),
('fffffff3-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888801', 4, 'ESAI', 20, FALSE, 'Jelaskan 3 adab utama seorang murid terhadap guru di sekolah menurut ajaran Islam!', NULL, NULL, NULL, NULL, '', NULL, 'Sedang')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cbt_exams (id, school_id, subject_id, title, exam_type, grade_level, duration_minutes, total_questions, participant_count, status, exam_code, exam_token, target_group, shuffle_questions, shuffle_options, show_score_immediately)
VALUES
('fffffff4-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888801', 'Simulasi Ujian CBT Terpadu 2026', 'Tryout', 4, 45, 5, 0, 'published', 'UJIAN-DEMO-2026', '123456', 'Per Kelas', FALSE, FALSE, TRUE)
ON CONFLICT (id) DO UPDATE SET
  exam_code = EXCLUDED.exam_code,
  exam_token = EXCLUDED.exam_token,
  status = 'published';

INSERT INTO public.cbt_exam_questions (exam_id, question_id, sort_order)
VALUES
('fffffff4-0000-0000-0000-000000000001', 'fffffff3-0000-0000-0000-000000000001', 1),
('fffffff4-0000-0000-0000-000000000001', 'fffffff3-0000-0000-0000-000000000002', 2),
('fffffff4-0000-0000-0000-000000000001', 'fffffff3-0000-0000-0000-000000000003', 3),
('fffffff4-0000-0000-0000-000000000001', 'fffffff3-0000-0000-0000-000000000004', 4),
('fffffff4-0000-0000-0000-000000000001', 'fffffff3-0000-0000-0000-000000000005', 5)
ON CONFLICT (exam_id, question_id) DO NOTHING;
