-- =========================================================================
-- MIGRATION & SEED: 007_wa_logs_and_auth.sql
-- FASE 6: RIWAYAT NOTIFIKASI WHATSAPP (wa_logs)
-- Catatan: Menggunakan tipe TEXT untuk status agar bebas bentrok enum.
-- =========================================================================

CREATE TABLE IF NOT EXISTS public.wa_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    recipient_name TEXT NOT NULL,
    recipient_phone TEXT NOT NULL,
    event_type TEXT NOT NULL,
    message TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT 'fonnte',
    status TEXT NOT NULL DEFAULT 'Terkirim',
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wa_logs_school_date
    ON public.wa_logs (school_id, created_at DESC);

ALTER TABLE public.wa_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public wa_logs select" ON public.wa_logs;
CREATE POLICY "Public wa_logs select" ON public.wa_logs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public wa_logs manage" ON public.wa_logs;
CREATE POLICY "Public wa_logs manage" ON public.wa_logs FOR ALL USING (true) WITH CHECK (true);

-- Seed Data Contoh Log Notifikasi WhatsApp (SD IT Cendekia Mulia)
INSERT INTO public.wa_logs (id, school_id, recipient_name, recipient_phone, event_type, message, provider, status, error_message)
VALUES
('20202020-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101', 'Wali Ahmad Fauzan Pratama', '081234560001', 'attendance_daily', '[Edupiere] Assalamu''alaikum, ananda Ahmad Fauzan Pratama tercatat HADIR hari ini di Kelas 1A.', 'fonnte', 'Terkirim', NULL),
('20202020-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111101', 'Wali Aisyah Putri Azzahra', '081234560002', 'finance_payment', '[Edupiere] Terima kasih, pembayaran SPP Bulan November 2026 sebesar Rp 450.000 telah kami terima (LUNAS).', 'fonnte', 'Terkirim', NULL),
('20202020-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111101', 'Wali Bilal Ramadhan Hakim', '081200009999', 'attendance_daily', '[Edupiere] Informasi kehadiran: ananda Bilal Ramadhan Hakim tercatat TERLAMBAT 10 menit hari ini.', 'wablas', 'Gagal', 'Nomor WhatsApp tidak terdaftar atau token webhook belum dikonfigurasi')
ON CONFLICT (id) DO NOTHING;
