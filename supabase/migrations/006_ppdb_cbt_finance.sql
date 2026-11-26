-- =========================================================================
-- MIGRATION & SEED: 006_ppdb_cbt_finance.sql
-- FASE 5: PPDB, CBT (BANK SOAL & PAKET UJIAN), DAN KEUANGAN
-- Catatan: Menggunakan tipe TEXT untuk kolom status/tipe agar bebas bentrok enum.
-- =========================================================================

-- 1. MODUL PPDB
CREATE TABLE IF NOT EXISTS public.ppdb_waves (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    academic_year_id UUID REFERENCES public.academic_years(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    registration_fee BIGINT NOT NULL DEFAULT 250000,
    quota INT NOT NULL DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ppdb_waves_school ON public.ppdb_waves (school_id, is_active);

CREATE TABLE IF NOT EXISTS public.ppdb_applicants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    wave_id UUID REFERENCES public.ppdb_waves(id) ON DELETE SET NULL,
    registration_number TEXT NOT NULL,
    full_name TEXT NOT NULL,
    nisn TEXT,
    gender TEXT NOT NULL DEFAULT 'L',
    origin_school TEXT,
    parent_name TEXT,
    parent_phone TEXT,
    document_status TEXT NOT NULL DEFAULT 'pending',
    payment_status TEXT NOT NULL DEFAULT 'unpaid',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ppdb_applicants_school ON public.ppdb_applicants (school_id, document_status, created_at DESC);

-- 2. MODUL CBT (BANK SOAL & PAKET UJIAN)
CREATE TABLE IF NOT EXISTS public.cbt_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    grade_level INT NOT NULL DEFAULT 1,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_answer TEXT NOT NULL DEFAULT 'A',
    difficulty TEXT NOT NULL DEFAULT 'Sedang',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cbt_questions_school ON public.cbt_questions (school_id, subject_id, grade_level);

CREATE TABLE IF NOT EXISTS public.cbt_exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    exam_type TEXT NOT NULL DEFAULT 'UKK',
    grade_level INT NOT NULL DEFAULT 1,
    duration_minutes INT NOT NULL DEFAULT 60,
    total_questions INT NOT NULL DEFAULT 25,
    participant_count INT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft',
    scheduled_at DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cbt_exams_school ON public.cbt_exams (school_id, status, created_at DESC);

-- 3. MODUL KEUANGAN (TAGIHAN & PEMBAYARAN)
CREATE TABLE IF NOT EXISTS public.finance_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
    invoice_number TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'SPP',
    amount BIGINT NOT NULL DEFAULT 0,
    due_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'unpaid',
    payment_method TEXT,
    paid_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_finance_invoices_school ON public.finance_invoices (school_id, status, due_date DESC);

-- 4. ROW LEVEL SECURITY (RLS)
ALTER TABLE public.ppdb_waves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ppdb_applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cbt_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public ppdb_waves select" ON public.ppdb_waves;
CREATE POLICY "Public ppdb_waves select" ON public.ppdb_waves FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public ppdb_waves manage" ON public.ppdb_waves;
CREATE POLICY "Public ppdb_waves manage" ON public.ppdb_waves FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public ppdb_applicants select" ON public.ppdb_applicants;
CREATE POLICY "Public ppdb_applicants select" ON public.ppdb_applicants FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public ppdb_applicants manage" ON public.ppdb_applicants;
CREATE POLICY "Public ppdb_applicants manage" ON public.ppdb_applicants FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public cbt_questions select" ON public.cbt_questions;
CREATE POLICY "Public cbt_questions select" ON public.cbt_questions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public cbt_questions manage" ON public.cbt_questions;
CREATE POLICY "Public cbt_questions manage" ON public.cbt_questions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public cbt_exams select" ON public.cbt_exams;
CREATE POLICY "Public cbt_exams select" ON public.cbt_exams FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public cbt_exams manage" ON public.cbt_exams;
CREATE POLICY "Public cbt_exams manage" ON public.cbt_exams FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public finance_invoices select" ON public.finance_invoices;
CREATE POLICY "Public finance_invoices select" ON public.finance_invoices FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public finance_invoices manage" ON public.finance_invoices;
CREATE POLICY "Public finance_invoices manage" ON public.finance_invoices FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH (SD IT Cendekia Mulia: 11111111-1111-1111-1111-111111111101)
-- =========================================================================

-- A. PPDB Waves & Applicants
INSERT INTO public.ppdb_waves (id, school_id, academic_year_id, name, start_date, end_date, registration_fee, quota, is_active)
VALUES
('eeeeeee1-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'Gelombang 1 (Early Bird)', '2026-01-05', '2026-03-31', 250000, 60, TRUE),
('eeeeeee1-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '44444444-4444-4444-4444-444444444401', 'Gelombang 2 (Reguler)', '2026-04-01', '2026-06-30', 300000, 60, FALSE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.ppdb_applicants (id, school_id, wave_id, registration_number, full_name, nisn, gender, origin_school, parent_name, parent_phone, document_status, payment_status)
VALUES
('eeeeeee2-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', 'eeeeeee1-0000-0000-0000-000000000001', 'PPDB-2026-001', 'Salman Al-Farisi', '0174829001', 'L', 'TK IT Harapan Bangsa', 'Hendra Wijaya', '081288990011', 'verified', 'paid'),
('eeeeeee2-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', 'eeeeeee1-0000-0000-0000-000000000001', 'PPDB-2026-002', 'Khadijah Azzahra', '0174829002', 'P', 'RA Al-Ikhlas', 'Siti Aminah', '081288990022', 'pending', 'paid'),
('eeeeeee2-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', 'eeeeeee1-0000-0000-0000-000000000001', 'PPDB-2026-003', 'Umar Abdul Aziz', '0174829003', 'L', 'TK Islam Permata', 'Budi Santoso', '081288990033', 'pending', 'unpaid'),
('eeeeeee2-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111101', 'eeeeeee1-0000-0000-0000-000000000001', 'PPDB-2026-004', 'Hafshah Nurul Iman', '0174829004', 'P', 'TK Pembina Negeri', 'Dewi Lestari', '081288990044', 'verified', 'paid'),
('eeeeeee2-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111101', 'eeeeeee1-0000-0000-0000-000000000001', 'PPDB-2026-005', 'Hamzah Ramadhan', '0174829005', 'L', 'PAUD Ceria', 'Agus Pratama', '081288990055', 'rejected', 'unpaid')
ON CONFLICT (id) DO NOTHING;

-- B. CBT Bank Soal & Paket Ujian
INSERT INTO public.cbt_questions (id, school_id, subject_id, grade_level, question_text, option_a, option_b, option_c, option_d, correct_answer, difficulty)
VALUES
('fffffff1-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888802', 1, 'Hasil dari 14 + 9 adalah ...', '21', '22', '23', '24', 'C', 'Mudah'),
('fffffff1-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888802', 4, 'Sebuah persegi memiliki panjang sisi 12 cm. Keliling persegi tersebut adalah ...', '24 cm', '36 cm', '48 cm', '144 cm', 'C', 'Sedang'),
('fffffff1-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888803', 3, 'Sinonim dari kata "rajin" adalah ...', 'Malas', 'Tekun', 'Cepat', 'Pintar', 'B', 'Mudah'),
('fffffff1-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888804', 4, 'Perubahan wujud benda dari cair menjadi gas disebut ...', 'Membeku', 'Mencair', 'Menguap', 'Menyublim', 'C', 'Mudah'),
('fffffff1-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888801', 2, 'Rukun Islam yang keempat adalah ...', 'Shalat', 'Zakat', 'Puasa', 'Haji', 'C', 'Mudah'),
('fffffff1-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888806', 5, 'She ___ to school every morning by bicycle.', 'go', 'goes', 'going', 'went', 'B', 'Sedang')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cbt_exams (id, school_id, subject_id, title, exam_type, grade_level, duration_minutes, total_questions, participant_count, status, scheduled_at)
VALUES
('fffffff2-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888802', 'UKK 2026 — Matematika Kelas 4', 'UKK', 4, 90, 35, 48, 'published', CURRENT_DATE),
('fffffff2-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888803', 'Tes Seleksi Akademik PPDB Gelombang 1', 'Tes PPDB', 1, 60, 25, 32, 'published', CURRENT_DATE + INTERVAL '3 days'),
('fffffff2-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888804', 'PAS Ganjil — Ilmu Pengetahuan Alam', 'PAS', 5, 75, 30, 0, 'draft', CURRENT_DATE + INTERVAL '14 days'),
('fffffff2-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111101', '88888888-8888-8888-8888-888888888801', 'Tryout PAI & Budi Pekerti', 'Tryout', 6, 60, 40, 52, 'published', CURRENT_DATE - INTERVAL '2 days')
ON CONFLICT (id) DO NOTHING;

-- C. Finance Invoices
INSERT INTO public.finance_invoices (id, school_id, student_id, invoice_number, title, category, amount, due_date, status, payment_method, paid_at, notes)
VALUES
('10101010-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999001', 'INV-202611-001', 'SPP Bulan November 2026', 'SPP', 450000, CURRENT_DATE, 'paid', 'Transfer Bank', NOW() - INTERVAL '2 days', 'Lunas via VA BSI'),
('10101010-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999002', 'INV-202611-002', 'SPP Bulan November 2026', 'SPP', 450000, CURRENT_DATE, 'paid', 'Tunai', NOW() - INTERVAL '1 day', 'Dibayar langsung ke TU'),
('10101010-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999003', 'INV-202611-003', 'SPP Bulan November 2026', 'SPP', 450000, CURRENT_DATE + INTERVAL '5 days', 'unpaid', NULL, NULL, NULL),
('10101010-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999004', 'INV-202611-004', 'Daftar Ulang Tahun Ajaran 2026/2027', 'Daftar Ulang', 1750000, CURRENT_DATE - INTERVAL '3 days', 'unpaid', NULL, NULL, 'Menunggu konfirmasi wali murid'),
('10101010-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999005', 'INV-202611-005', 'Formulir & Seragam PPDB', 'PPDB', 650000, CURRENT_DATE, 'paid', 'QRIS', NOW(), 'Lunas via QRIS'),
('10101010-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999006', 'INV-202611-006', 'SPP Bulan November 2026', 'SPP', 450000, CURRENT_DATE + INTERVAL '5 days', 'unpaid', NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;
