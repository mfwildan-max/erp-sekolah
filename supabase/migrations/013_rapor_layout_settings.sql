-- =========================================================================
-- MIGRATION & SEED: 013_rapor_layout_settings.sql
-- PENGATURAN TATA LETAK RAPOR DIGITAL (PER SCHOOL_ID)
-- Catatan: Menggunakan tipe TEXT untuk ukuran kertas/status agar bebas bentrok enum.
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.rapor_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL UNIQUE REFERENCES public.schools(id) ON DELETE CASCADE,
  paper_size TEXT NOT NULL DEFAULT 'A4',
  margin_top INT NOT NULL DEFAULT 15,
  margin_bottom INT NOT NULL DEFAULT 15,
  margin_left INT NOT NULL DEFAULT 15,
  margin_right INT NOT NULL DEFAULT 15,
  show_logo BOOLEAN NOT NULL DEFAULT TRUE,
  logo_size INT NOT NULL DEFAULT 64,
  kop_foundation TEXT,
  kop_school_name TEXT,
  kop_address TEXT,
  report_title TEXT NOT NULL DEFAULT 'LAPORAN HASIL BELAJAR (RAPOR)',
  show_predicate BOOLEAN NOT NULL DEFAULT TRUE,
  show_description BOOLEAN NOT NULL DEFAULT TRUE,
  show_attendance BOOLEAN NOT NULL DEFAULT TRUE,
  show_homeroom_note BOOLEAN NOT NULL DEFAULT TRUE,
  show_digital_signature BOOLEAN NOT NULL DEFAULT TRUE,
  signer_parent_label TEXT NOT NULL DEFAULT 'Orang Tua / Wali',
  signer_homeroom_label TEXT NOT NULL DEFAULT 'Wali Kelas',
  signer_principal_label TEXT NOT NULL DEFAULT 'Kepala Sekolah',
  print_city TEXT NOT NULL DEFAULT 'Jakarta Selatan',
  print_date_text TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security (RLS)
ALTER TABLE public.rapor_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public rapor_settings select" ON public.rapor_settings;
CREATE POLICY "Public rapor_settings select"
  ON public.rapor_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public rapor_settings manage" ON public.rapor_settings;
CREATE POLICY "Public rapor_settings manage"
  ON public.rapor_settings FOR ALL USING (true) WITH CHECK (true);

-- Seed Default untuk SD IT Cendekia Mulia
INSERT INTO public.rapor_settings (
  school_id,
  paper_size,
  margin_top,
  margin_bottom,
  margin_left,
  margin_right,
  show_logo,
  logo_size,
  kop_foundation,
  kop_school_name,
  kop_address,
  report_title,
  print_city
)
VALUES (
  '11111111-1111-1111-1111-111111111101',
  'A4',
  15,
  15,
  15,
  15,
  TRUE,
  64,
  'Yayasan Pendidikan Cendekia Mulia',
  'SD IT Cendekia Mulia',
  'Jl. Pendidikan Cendekia No. 12, Kebayoran Baru, Jakarta Selatan',
  'LAPORAN HASIL BELAJAR (RAPOR)',
  'Jakarta Selatan'
)
ON CONFLICT (school_id) DO NOTHING;
