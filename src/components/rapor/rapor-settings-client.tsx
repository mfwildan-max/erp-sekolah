"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  RaporLayoutSettings,
  saveRaporLayoutSettings,
} from "@/lib/rapor/settings-actions";
import { RaporPrintData } from "@/lib/rapor/print-actions";
import { RaporSheetDocument } from "@/components/rapor/rapor-sheet-document";

interface RaporSettingsClientProps {
  initialSettings: RaporLayoutSettings;
  schoolLogoUrl: string | null;
  schoolStampUrl: string | null;
  schoolPhone: string;
  principalName: string;
  principalNip: string | null;
}

export function RaporSettingsClient({
  initialSettings,
  schoolLogoUrl,
  schoolStampUrl,
  schoolPhone,
  principalName,
  principalNip,
}: RaporSettingsClientProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<RaporLayoutSettings>(initialSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const updateField = <K extends keyof RaporLayoutSettings>(
    key: K,
    value: RaporLayoutSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    const res = await saveRaporLayoutSettings(settings);
    setIsSaving(false);
    if (!res.success) {
      setFeedback({ type: "error", text: res.error || "Gagal menyimpan tata letak rapor." });
      return;
    }
    setFeedback({
      type: "success",
      text: "Pengaturan tata letak rapor berhasil disimpan dan disinkronkan ke halaman cetak.",
    });
    router.refresh();
  };

  // Sample data untuk Live Preview Real-Time
  const samplePreviewData: RaporPrintData = {
    school: {
      id: settings.school_id,
      name: settings.kop_school_name,
      foundation_name: settings.kop_foundation,
      address: settings.kop_address,
      phone: schoolPhone,
      city: settings.print_city,
      level: "SD",
      logo_url: schoolLogoUrl,
      stamp_url: schoolStampUrl,
      principal_nip: principalNip,
    },
    academicYear: {
      id: "sample-ta",
      name: "2025/2026",
      semester: "Ganjil",
    },
    student: {
      id: "sample-student",
      full_name: "Ahmad Fauzi",
      nis: "2025001",
      nisn: "0123456789",
      class_name: "1A",
      grade_level: 1,
      fase: "Fase A",
      homeroom_teacher: "Lutfia Wulandari, S.Pd.",
    },
    scores: [
      {
        subject_id: "s1",
        subject_name: "Pendidikan Agama Islam",
        score: 92,
        predicate: "A",
        description: "Sangat baik dalam memahami dan mempraktikkan adab harian serta hafalan surah pendek.",
      },
      {
        subject_id: "s2",
        subject_name: "Matematika",
        score: 88,
        predicate: "B",
        description: "Mampu melakukan operasi penjumlahan dan pengurangan bilangan cacah hingga 20 dengan lancar.",
      },
      {
        subject_id: "s3",
        subject_name: "Bahasa Indonesia",
        score: 90,
        predicate: "A",
        description: "Terampil membaca nyaring teks pendek dengan intonasi yang tepat.",
      },
    ],
    attendance: { sick: 1, permit: 1, absent: 0 },
    homeroomNote:
      "Ananda menunjukkan perkembangan belajar yang sangat baik, aktif berdiskusi, dan santun terhadap guru serta teman.",
    status: "Final",
    principalName,
    signatureDataUrl: null,
    autoStampSignature: true,
    printedDateLabel: settings.print_date_text,
    layoutSettings: settings,
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/rapor"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Rapor Digital
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Pengaturan Tata Letak Rapor
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Atur ukuran kertas, margin, kop surat, dan komponen rapor dengan pratinjau langsung di sebelah kanan.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Split-Screen 50% / 50% */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* PANEL KIRI (50% — FORM PENGATURAN) */}
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-6 shadow-2xs"
        >
          {/* 1. Ukuran Kertas & Margin */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              1. Ukuran Kertas & Margin (mm)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ukuran Kertas
                </label>
                <select
                  value={settings.paper_size}
                  onChange={(e) =>
                    updateField("paper_size", e.target.value as "A4" | "F4")
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-800 dark:text-slate-100"
                >
                  <option value="A4">A4 (210 × 297 mm)</option>
                  <option value="F4">F4 / Folio (215 × 330 mm)</option>
                </select>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">Atas</label>
                  <Input
                    type="number"
                    min={5}
                    max={40}
                    value={settings.margin_top}
                    onChange={(e) => updateField("margin_top", Number(e.target.value))}
                    className="h-9 text-xs text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">Bawah</label>
                  <Input
                    type="number"
                    min={5}
                    max={40}
                    value={settings.margin_bottom}
                    onChange={(e) => updateField("margin_bottom", Number(e.target.value))}
                    className="h-9 text-xs text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">Kiri</label>
                  <Input
                    type="number"
                    min={5}
                    max={40}
                    value={settings.margin_left}
                    onChange={(e) => updateField("margin_left", Number(e.target.value))}
                    className="h-9 text-xs text-center"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">Kanan</label>
                  <Input
                    type="number"
                    min={5}
                    max={40}
                    value={settings.margin_right}
                    onChange={(e) => updateField("margin_right", Number(e.target.value))}
                    className="h-9 text-xs text-center"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Kop & Identitas */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              2. Kop Surat & Judul Rapor
            </h2>

            <div className="flex items-center justify-between gap-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl p-3 border border-slate-200 dark:border-slate-800">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.show_logo}
                  onChange={(e) => updateField("show_logo", e.target.checked)}
                  className="rounded border-slate-300"
                />
                Tampilkan Logo Sekolah di Kop
              </label>

              {settings.show_logo && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Ukuran:</span>
                  <Input
                    type="number"
                    min={36}
                    max={100}
                    value={settings.logo_size}
                    onChange={(e) => updateField("logo_size", Number(e.target.value))}
                    className="h-7 w-16 text-xs text-center"
                  />
                  <span className="text-[11px] text-slate-400">px</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Baris Yayasan
                </label>
                <Input
                  value={settings.kop_foundation}
                  onChange={(e) => updateField("kop_foundation", e.target.value)}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Unit Sekolah
                </label>
                <Input
                  value={settings.kop_school_name}
                  onChange={(e) => updateField("kop_school_name", e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alamat Kop Surat
              </label>
              <Input
                value={settings.kop_address}
                onChange={(e) => updateField("kop_address", e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Judul Rapor
              </label>
              <Input
                value={settings.report_title}
                onChange={(e) => updateField("report_title", e.target.value)}
                className="text-xs font-semibold"
              />
            </div>
          </div>

          {/* 3. Komponen Rapor */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              3. Komponen yang Ditampilkan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                { key: "show_predicate" as const, label: "Kolom Predikat (A/B/C/D)" },
                { key: "show_description" as const, label: "Kolom Capaian Kompetensi" },
                { key: "show_attendance" as const, label: "Tabel Rekap Ketidakhadiran" },
                { key: "show_homeroom_note" as const, label: "Kotak Catatan Wali Kelas" },
                { key: "show_digital_signature" as const, label: "Tanda Tangan Digital Otomatis" },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 cursor-pointer text-slate-700 dark:text-slate-300"
                >
                  <input
                    type="checkbox"
                    checked={settings[item.key]}
                    onChange={(e) => updateField(item.key, e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 4. Pengaturan Tanda Tangan */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              4. Blok Tanda Tangan & Tanggal Cetak
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Label Pihak 1
                </label>
                <Input
                  value={settings.signer_parent_label}
                  onChange={(e) => updateField("signer_parent_label", e.target.value)}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Label Pihak 2
                </label>
                <Input
                  value={settings.signer_homeroom_label}
                  onChange={(e) => updateField("signer_homeroom_label", e.target.value)}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Label Pihak 3
                </label>
                <Input
                  value={settings.signer_principal_label}
                  onChange={(e) => updateField("signer_principal_label", e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kota Cetak
                </label>
                <Input
                  value={settings.print_city}
                  onChange={(e) => updateField("print_city", e.target.value)}
                  className="text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Cetak Rapor
                </label>
                <Input
                  value={settings.print_date_text}
                  onChange={(e) => updateField("print_date_text", e.target.value)}
                  placeholder="Contoh: 20 Desember 2025"
                  className="text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white gap-2 px-6"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Simpan Pengaturan Tata Letak
            </Button>
          </div>
        </form>

        {/* PANEL KANAN (50% — LIVE PREVIEW REAL-TIME) */}
        <div className="space-y-3 lg:sticky lg:top-20">
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-2.5 shadow-2xs">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Eye className="w-4 h-4 text-blue-600" />
              <span>Live Preview Real-Time</span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[11px] font-mono">
                <FileText className="w-3 h-3 mr-1" />
                {settings.paper_size} ({settings.paper_size === "A4" ? "210×297mm" : "215×330mm"})
              </Badge>
            </div>
          </div>

          <div className="bg-slate-200/80 dark:bg-slate-900/70 rounded-2xl border border-slate-300 dark:border-slate-800 p-4 sm:p-6 overflow-auto max-h-[82vh]">
            <div
              className="mx-auto transition-all duration-200"
              style={{
                maxWidth: settings.paper_size === "F4" ? "640px" : "600px",
              }}
            >
              <RaporSheetDocument
                data={samplePreviewData}
                layout={settings}
                isPreview={true}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
