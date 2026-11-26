-- =========================================================================
-- MIGRATION & SEED: 004_attendance_module.sql
-- FASE 3: DATA INDUK & MODUL ABSENSI (SISWA, GURU, PERIZINAN)
-- =========================================================================

-- 1. Tabel Absensi Siswa
CREATE TABLE IF NOT EXISTS public.student_attendances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status VARCHAR(2) NOT NULL CHECK (status IN ('H', 'S', 'I', 'A', 'T')),
    note TEXT,
    recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (school_id, student_id, date)
);

CREATE INDEX IF NOT EXISTS idx_student_att_school_date
    ON public.student_attendances (school_id, date, class_id);

-- 2. Tabel Absensi Mandiri Guru
CREATE TABLE IF NOT EXISTS public.teacher_attendances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    check_in_at TIMESTAMPTZ,
    check_out_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'on_time' CHECK (status IN ('on_time', 'late', 'permit', 'sick', 'absent')),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (school_id, teacher_id, date)
);

CREATE INDEX IF NOT EXISTS idx_teacher_att_school_date
    ON public.teacher_attendances (school_id, date, teacher_id);

-- 3. Tabel Pengajuan & Persetujuan Izin (Guru & Siswa)
CREATE TABLE IF NOT EXISTS public.leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    applicant_type VARCHAR(10) NOT NULL CHECK (applicant_type IN ('teacher', 'student')),
    teacher_id UUID REFERENCES public.teachers(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    leave_type VARCHAR(2) NOT NULL CHECK (leave_type IN ('S', 'I')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(15) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    review_note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leave_req_school_status
    ON public.leave_requests (school_id, status, created_at DESC);

-- 4. Kebijakan Row Level Security (RLS)
ALTER TABLE public.student_attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public student_attendances select" ON public.student_attendances;
CREATE POLICY "Public student_attendances select" ON public.student_attendances FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public student_attendances manage" ON public.student_attendances;
CREATE POLICY "Public student_attendances manage" ON public.student_attendances FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public teacher_attendances select" ON public.teacher_attendances;
CREATE POLICY "Public teacher_attendances select" ON public.teacher_attendances FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public teacher_attendances manage" ON public.teacher_attendances;
CREATE POLICY "Public teacher_attendances manage" ON public.teacher_attendances FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public leave_requests select" ON public.leave_requests;
CREATE POLICY "Public leave_requests select" ON public.leave_requests FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public leave_requests manage" ON public.leave_requests;
CREATE POLICY "Public leave_requests manage" ON public.leave_requests FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH (SD IT Cendekia Mulia: 11111111-1111-1111-1111-111111111101)
-- =========================================================================

-- A. Pastikan beberapa data contoh Siswa tersedia pada Kelas 1A & 1B
INSERT INTO public.students (id, school_id, class_id, cohort_id, full_name, nis, nisn, gender, status)
VALUES
('99999999-9999-9999-9999-999999999001', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777701', '55555555-5555-5555-5555-555555555501', 'Ahmad Fauzan Pratama', '202601001', '0164829101', 'L', 'active'),
('99999999-9999-9999-9999-999999999002', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777701', '55555555-5555-5555-5555-555555555501', 'Aisyah Putri Azzahra', '202601002', '0164829102', 'P', 'active'),
('99999999-9999-9999-9999-999999999003', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777701', '55555555-5555-5555-5555-555555555501', 'Bilal Ramadhan Hakim', '202601003', '0164829103', 'L', 'active'),
('99999999-9999-9999-9999-999999999004', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777701', '55555555-5555-5555-5555-555555555501', 'Fatimah Khairunnisa', '202601004', '0164829104', 'P', 'active'),
('99999999-9999-9999-9999-999999999005', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777701', '55555555-5555-5555-5555-555555555501', 'Muhammad Rayyan Al-Fatih', '202601005', '0164829105', 'L', 'active'),
('99999999-9999-9999-9999-999999999006', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777702', '55555555-5555-5555-5555-555555555501', 'Zayd Abdurrahman', '202601006', '0164829106', 'L', 'active'),
('99999999-9999-9999-9999-999999999007', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777702', '55555555-5555-5555-5555-555555555501', 'Nadia Safira Maulida', '202601007', '0164829107', 'P', 'active'),
('99999999-9999-9999-9999-999999999008', '11111111-1111-1111-1111-111111111101', '77777777-7777-7777-7777-777777777702', '55555555-5555-5555-5555-555555555501', 'Rafa Azka Wijaya', '202601008', '0164829108', 'L', 'active')
ON CONFLICT (id) DO NOTHING;

-- B. Riwayat Absensi Siswa (Hari ini)
INSERT INTO public.student_attendances (school_id, academic_year_id, class_id, student_id, date, status, note)
VALUES
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', '99999999-9999-9999-9999-999999999001', CURRENT_DATE, 'H', NULL),
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', '99999999-9999-9999-9999-999999999002', CURRENT_DATE, 'H', NULL),
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', '99999999-9999-9999-9999-999999999003', CURRENT_DATE, 'T', 'Terlambat 10 menit karena hujan'),
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', '99999999-9999-9999-9999-999999999004', CURRENT_DATE, 'S', 'Demam, surat keterangan orang tua'),
('11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', '77777777-7777-7777-7777-777777777701', '99999999-9999-9999-9999-999999999005', CURRENT_DATE, 'H', NULL)
ON CONFLICT (school_id, student_id, date) DO NOTHING;

-- C. Riwayat Absensi Guru
INSERT INTO public.teacher_attendances (school_id, teacher_id, date, check_in_at, check_out_at, status, latitude, longitude, note)
VALUES
('11111111-1111-1111-1111-111111111101', '66666666-6666-6666-6666-666666666601', CURRENT_DATE, (CURRENT_DATE || ' 06:55:00+07')::timestamptz, NULL, 'on_time', -6.2088, 106.8456, 'Hadir di area gerbang sekolah'),
('11111111-1111-1111-1111-111111111101', '66666666-6666-6666-6666-666666666602', CURRENT_DATE, (CURRENT_DATE || ' 07:22:00+07')::timestamptz, NULL, 'late', -6.2089, 106.8457, 'Terlambat 7 menit'),
('11111111-1111-1111-1111-111111111101', '66666666-6666-6666-6666-666666666601', CURRENT_DATE - INTERVAL '1 day', ((CURRENT_DATE - INTERVAL '1 day')::date || ' 06:58:00+07')::timestamptz, ((CURRENT_DATE - INTERVAL '1 day')::date || ' 15:10:00+07')::timestamptz, 'on_time', -6.2088, 106.8456, 'Normal')
ON CONFLICT (school_id, teacher_id, date) DO NOTHING;

-- D. Pengajuan Izin Contoh (Pending & Approved)
INSERT INTO public.leave_requests (id, school_id, applicant_type, teacher_id, student_id, leave_type, start_date, end_date, reason, status)
VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0001', '11111111-1111-1111-1111-111111111101', 'teacher', '66666666-6666-6666-6666-666666666603', NULL, 'I', CURRENT_DATE + INTERVAL '1 day', CURRENT_DATE + INTERVAL '1 day', 'Mengikuti seminar pelatihan kurikulum merdeka di dinas pendidikan', 'pending'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0002', '11111111-1111-1111-1111-111111111101', 'student', NULL, '99999999-9999-9999-9999-999999999004', 'S', CURRENT_DATE, CURRENT_DATE, 'Istirahat di rumah karena demam ringan (surat wali murid terlampir)', 'approved'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0003', '11111111-1111-1111-1111-111111111101', 'student', NULL, '99999999-9999-9999-9999-999999999007', 'I', CURRENT_DATE, CURRENT_DATE + INTERVAL '1 day', 'Izin menghadiri acara keluarga di luar kota', 'pending')
ON CONFLICT (id) DO NOTHING;
