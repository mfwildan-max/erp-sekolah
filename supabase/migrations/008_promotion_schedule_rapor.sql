-- =========================================================================
-- MIGRATION & SEED: 008_promotion_schedule_rapor.sql
-- FASE 7: KENAIKAN KELAS, JAM PELAJARAN, JADWAL PELAJARAN, & RAPOR DIGITAL
-- Catatan: Menggunakan tipe TEXT untuk semua kolom status/jenis agar bebas error enum.
-- =========================================================================

-- 1. Tabel Slot Jam Pelajaran (Senin - Sabtu)
CREATE TABLE IF NOT EXISTS public.lesson_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    day_of_week TEXT NOT NULL DEFAULT 'Senin',
    slot_order INT NOT NULL DEFAULT 1,
    label TEXT NOT NULL,
    slot_type TEXT NOT NULL DEFAULT 'Pelajaran',
    start_time TEXT NOT NULL DEFAULT '07:00',
    end_time TEXT NOT NULL DEFAULT '07:35',
    duration_minutes INT NOT NULL DEFAULT 35,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lesson_slots_school_day
    ON public.lesson_slots (school_id, day_of_week, slot_order);

-- 2. Tabel Jadwal Pelajaran Kelas
CREATE TABLE IF NOT EXISTS public.class_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    day_of_week TEXT NOT NULL,
    slot_order INT NOT NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (school_id, academic_year_id, class_id, day_of_week, slot_order)
);

CREATE INDEX IF NOT EXISTS idx_class_schedules_teacher
    ON public.class_schedules (school_id, academic_year_id, day_of_week, slot_order, teacher_id);

-- 3. Tabel Rapor Digital Siswa
CREATE TABLE IF NOT EXISTS public.student_report_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'Belum Diisi',
    homeroom_note TEXT,
    finalized_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (school_id, academic_year_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.student_report_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_card_id UUID NOT NULL REFERENCES public.student_report_cards(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    score INT NOT NULL DEFAULT 0,
    predicate TEXT DEFAULT 'B',
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (report_card_id, subject_id)
);

-- 4. Row Level Security (RLS)
ALTER TABLE public.lesson_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_report_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_report_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public lesson_slots select" ON public.lesson_slots;
CREATE POLICY "Public lesson_slots select" ON public.lesson_slots FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public lesson_slots manage" ON public.lesson_slots;
CREATE POLICY "Public lesson_slots manage" ON public.lesson_slots FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public class_schedules select" ON public.class_schedules;
CREATE POLICY "Public class_schedules select" ON public.class_schedules FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public class_schedules manage" ON public.class_schedules;
CREATE POLICY "Public class_schedules manage" ON public.class_schedules FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public student_report_cards select" ON public.student_report_cards;
CREATE POLICY "Public student_report_cards select" ON public.student_report_cards FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public student_report_cards manage" ON public.student_report_cards;
CREATE POLICY "Public student_report_cards manage" ON public.student_report_cards FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public student_report_scores select" ON public.student_report_scores;
CREATE POLICY "Public student_report_scores select" ON public.student_report_scores FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public student_report_scores manage" ON public.student_report_scores;
CREATE POLICY "Public student_report_scores manage" ON public.student_report_scores FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH (SD IT Cendekia Mulia: 11111111-1111-1111-1111-111111111101)
-- =========================================================================

-- A. Slot Jam Pelajaran (Senin s/d Jumat - masing-masing 5 slot contoh)
INSERT INTO public.lesson_slots (id, school_id, day_of_week, slot_order, label, slot_type, start_time, end_time, duration_minutes)
VALUES
('30303030-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', 'Senin', 1, 'Jam ke-1', 'Pelajaran', '07:15', '07:50', 35),
('30303030-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', 'Senin', 2, 'Jam ke-2', 'Pelajaran', '07:50', '08:25', 35),
('30303030-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', 'Senin', 3, 'Istirahat Pagi', 'Istirahat', '08:25', '08:45', 20),
('30303030-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111101', 'Senin', 4, 'Jam ke-3', 'Pelajaran', '08:45', '09:20', 35),
('30303030-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111101', 'Senin', 5, 'Jam ke-4', 'Pelajaran', '09:20', '09:55', 35),
('30303030-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111101', 'Selasa', 1, 'Jam ke-1', 'Pelajaran', '07:15', '07:50', 35),
('30303030-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111101', 'Selasa', 2, 'Jam ke-2', 'Pelajaran', '07:50', '08:25', 35),
('30303030-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111101', 'Selasa', 3, 'Istirahat Pagi', 'Istirahat', '08:25', '08:45', 20),
('30303030-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111101', 'Selasa', 4, 'Jam ke-3', 'Pelajaran', '08:45', '09:20', 35),
('30303030-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111101', 'Rabu', 1, 'Jam ke-1', 'Pelajaran', '07:15', '07:50', 35),
('30303030-0000-0000-0000-000000000011', '11111111-1111-1111-1111-111111111101', 'Kamis', 1, 'Jam ke-1', 'Pelajaran', '07:15', '07:50', 35),
('30303030-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111101', 'Jumat', 1, 'Jam ke-1', 'Pelajaran', '07:15', '07:50', 35)
ON CONFLICT (id) DO NOTHING;

-- B. Sampel Jadwal Pelajaran Kelas 1A
INSERT INTO public.class_schedules (school_id, academic_year_id, class_id, day_of_week, slot_order, subject_id, teacher_id)
VALUES
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', 'Senin', 1, '88888888-8888-8888-8888-888888888802', '66666666-6666-6666-6666-666666666601'),
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', 'Senin', 2, '88888888-8888-8888-8888-888888888803', '66666666-6666-6666-6666-666666666602'),
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', 'Selasa', 1, '88888888-8888-8888-8888-888888888809', '66666666-6666-6666-6666-666666666604')
ON CONFLICT (school_id, academic_year_id, class_id, day_of_week, slot_order) DO NOTHING;

-- C. Sampel Rapor Digital Kelas 1A
INSERT INTO public.student_report_cards (id, school_id, academic_year_id, class_id, student_id, status, homeroom_note, finalized_at)
VALUES
('40404040-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', '99999999-9999-9999-9999-999999999001', 'Final', 'Ananda menunjukkan perkembangan belajar dan hafalan yang sangat baik.', NOW()),
('40404040-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', '99999999-9999-9999-9999-999999999002', 'Draf', 'Aktif berdiskusi di kelas dan rajin.', NULL)
ON CONFLICT (school_id, academic_year_id, student_id) DO NOTHING;
