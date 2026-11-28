-- =========================================================================
-- MIGRATION & SEED: 012_school_branding_and_app_settings.sql
-- SCHOOL BRANDING (LOGO, KOP, KEPALA SEKOLAH) & APP SETTINGS (WHITE-LABEL SAAS)
-- Catatan: Menggunakan tipe TEXT untuk semua kolom status/tipe agar bebas bentrok enum.
-- =========================================================================

-- 1. Pembaruan Tabel schools untuk Identitas Operasional & Kop Resmi
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS foundation_name TEXT DEFAULT 'Yayasan Pendidikan Cendekia Mulia',
  ADD COLUMN IF NOT EXISTS npsn TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT DEFAULT 'Jakarta Selatan',
  ADD COLUMN IF NOT EXISTS website TEXT,
  ADD COLUMN IF NOT EXISTS principal_name TEXT DEFAULT 'Umar Rahayu, M.Pd.',
  ADD COLUMN IF NOT EXISTS principal_nip TEXT,
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS stamp_url TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- 2. Tabel app_settings (Pengaturan White-Label & SaaS Platform)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  app_name TEXT NOT NULL DEFAULT 'Edupiere',
  app_tagline TEXT NOT NULL DEFAULT 'Sistem Manajemen Sekolah Modern',
  app_logo_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#2563eb',
  footer_copyright TEXT NOT NULL DEFAULT '© 2026 Edupiere. All rights reserved.',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Row Level Security (RLS)
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public app_settings select" ON public.app_settings;
CREATE POLICY "Public app_settings select"
  ON public.app_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public app_settings manage" ON public.app_settings;
CREATE POLICY "Public app_settings manage"
  ON public.app_settings FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public schools manage" ON public.schools;
CREATE POLICY "Public schools manage"
  ON public.schools FOR ALL USING (true) WITH CHECK (true);

-- =========================================================================
-- SEED DATA DEFAULT
-- =========================================================================

INSERT INTO public.app_settings (
  id,
  app_name,
  app_tagline,
  primary_color,
  footer_copyright
)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Edupiere',
  'Sistem Manajemen Sekolah Modern',
  '#2563eb',
  '© 2026 Edupiere. All rights reserved.'
)
ON CONFLICT (id) DO NOTHING;

UPDATE public.schools
SET
  foundation_name = COALESCE(foundation_name, 'Yayasan Pendidikan Cendekia Mulia'),
  city = COALESCE(city, 'Jakarta Selatan'),
  principal_name = COALESCE(principal_name, 'Umar Rahayu, M.Pd.'),
  is_active = COALESCE(is_active, TRUE)
WHERE id IN (
  '11111111-1111-1111-1111-111111111101',
  '11111111-1111-1111-1111-111111111102',
  '11111111-1111-1111-1111-111111111103'
);
