-- =========================================================================
-- MIGRATION & SEED: 010_users_signatures_settings.sql
-- FASE 9: MANAJEMEN PENGGUNA, AKTIVASI WALI, TTD DIGITAL, & GATEWAY
-- =========================================================================

-- 1. Tabel Manajemen Pengguna / Staf per Sekolah
CREATE TABLE IF NOT EXISTS public.school_staff_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    role_name TEXT NOT NULL DEFAULT 'Guru',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_staff_users_school
    ON public.school_staff_users (school_id, created_at DESC);

-- 2. Kolom Tanda Tangan Digital pada Tabel profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS signature_data_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS auto_stamp_signature BOOLEAN DEFAULT FALSE;

-- 3. Tabel Undangan Aktivasi Orang Tua / Wali
CREATE TABLE IF NOT EXISTS public.parent_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
    parent_name TEXT NOT NULL,
    parent_phone TEXT NOT NULL,
    invite_token TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel Konfigurasi Notifikasi Sekolah (Kontak Admin, Brevo, WA Gateway)
CREATE TABLE IF NOT EXISTS public.school_notification_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL UNIQUE REFERENCES public.schools(id) ON DELETE CASCADE,
    admin_email TEXT,
    admin_wa TEXT,
    brevo_api_key TEXT,
    brevo_sender_email TEXT,
    wa_provider TEXT NOT NULL DEFAULT 'fonnte',
    wa_webhook_url TEXT,
    wa_api_token TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Row Level Security (RLS)
ALTER TABLE public.school_staff_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_notification_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public school_staff_users select" ON public.school_staff_users;
CREATE POLICY "Public school_staff_users select" ON public.school_staff_users FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public school_staff_users manage" ON public.school_staff_users;
CREATE POLICY "Public school_staff_users manage" ON public.school_staff_users FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public parent_invitations select" ON public.parent_invitations;
CREATE POLICY "Public parent_invitations select" ON public.parent_invitations FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public parent_invitations manage" ON public.parent_invitations;
CREATE POLICY "Public parent_invitations manage" ON public.parent_invitations FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public school_notification_settings select" ON public.school_notification_settings;
CREATE POLICY "Public school_notification_settings select" ON public.school_notification_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public school_notification_settings manage" ON public.school_notification_settings;
CREATE POLICY "Public school_notification_settings manage" ON public.school_notification_settings FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA CONTOH (SD IT Cendekia Mulia: 11111111-1111-1111-1111-111111111101)
-- =========================================================================

INSERT INTO public.school_staff_users (id, school_id, full_name, email, phone, role_name, is_active)
VALUES
('80808080-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', 'Admin Yayasan Cendekia', 'admin@cendekiamulia.sch.id', '081234567800', 'Super Admin Yayasan', TRUE),
('80808080-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', 'Lutfia Wulandari, S.Pd.', 'lutfia@cendekiamulia.sch.id', '081234567801', 'Guru', TRUE),
('80808080-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', 'Umar Rahayu, M.Pd.', 'umar@cendekiamulia.sch.id', '081234567804', 'Kepala Sekolah', TRUE),
('80808080-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111101', 'Siti Aminah, S.E.', 'bendahara@cendekiamulia.sch.id', '081234567809', 'Bendahara', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.parent_invitations (id, school_id, student_id, parent_name, parent_phone, invite_token, status)
VALUES
('81818181-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', '99999999-9999-9999-9999-999999999001', 'Bapak Hendra Pratama', '081234560001', 'WALI-2026', 'pending')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.school_notification_settings (school_id, admin_email, admin_wa, brevo_sender_email, wa_provider, wa_webhook_url)
VALUES
('11111111-1111-1111-1111-111111111101', 'tu@cendekiamulia.sch.id', '081234567800', 'noreply@cendekiamulia.sch.id', 'fonnte', 'https://api.fonnte.com/send')
ON CONFLICT (school_id) DO NOTHING;
