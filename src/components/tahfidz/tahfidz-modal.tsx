"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, BookMarked, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AcademicYear, Teacher } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";
import { HalaqohGroup, TahfidzRecord } from "@/lib/fase4/types";
import { saveTahfidzRecord } from "@/lib/fase4/actions";

interface TahfidzModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  record: TahfidzRecord | null;
  schoolId: string;
  academicYears: AcademicYear[];
  halaqohGroups: HalaqohGroup[];
  students: StudentWithClass[];
  teachers: Teacher[];
}

const POPULAR_SURAHS = [
  "An-Naba",
  "An-Naziat",
  "Abasa",
  "At-Takwir",
  "Al-Infitar",
  "Al-Mutaffifin",
  "Al-Insyiqaq",
  "Al-Buruj",
  "At-Tariq",
  "Al-A'la",
  "Al-Ghasyiyah",
  "Al-Fajr",
  "Al-Mulk",
  "Al-Qalam",
  "Al-Haqqah",
  "Al-Baqarah",
];

export function TahfidzModal({
  isOpen,
  onClose,
  onSuccess,
  record,
  schoolId,
  academicYears,
  halaqohGroups,
  students,
  teachers,
}: TahfidzModalProps) {
  const [studentId, setStudentId] = useState("");
  const [halaqohId, setHalaqohId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [recordDate, setRecordDate] = useState("");
  const [juz, setJuz] = useState(30);
  const [surahName, setSurahName] = useState("An-Naba");
  const [ayahStart, setAyahStart] = useState(1);
  const [ayahEnd, setAyahEnd] = useState(15);
  const [lineCount, setLineCount] = useState(15);
  const [quality, setQuality] = useState("Mumtaz");
  const [targetStatus, setTargetStatus] = useState("Tercapai");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const activeYear = academicYears.find((y) => y.is_active) || academicYears[0];
    if (record) {
      setStudentId(record.student_id);
      setHalaqohId(record.halaqoh_id || "");
      setTeacherId(record.teacher_id || "");
      setAcademicYearId(record.academic_year_id || activeYear?.id || "");
      setRecordDate(record.record_date);
      setJuz(record.juz);
      setSurahName(record.surah_name);
      setAyahStart(record.ayah_start);
      setAyahEnd(record.ayah_end);
      setLineCount(record.line_count);
      setQuality(record.quality);
      setTargetStatus(record.target_status);
      setNotes(record.notes || "");
    } else {
      setStudentId(students[0]?.id || "");
      setHalaqohId(halaqohGroups[0]?.id || "");
      setTeacherId(halaqohGroups[0]?.mentor_teacher_id || teachers[0]?.id || "");
      setAcademicYearId(activeYear?.id || "");
      setRecordDate(new Date().toISOString().split("T")[0]);
      setJuz(30);
      setSurahName("An-Naba");
      setAyahStart(1);
      setAyahEnd(15);
      setLineCount(15);
      setQuality("Mumtaz");
      setTargetStatus("Tercapai");
      setNotes("");
    }
    setError(null);
  }, [record, isOpen, academicYears, halaqohGroups, students, teachers]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !surahName.trim()) {
      setError("Santri dan Nama Surat wajib diisi.");
      return;
    }

    setIsSaving(true);
    setError(null);
    const res = await saveTahfidzRecord({
      id: record?.id,
      school_id: schoolId,
      academic_year_id: academicYearId || null,
      halaqoh_id: halaqohId || null,
      student_id: studentId,
      teacher_id: teacherId || null,
      record_date: recordDate,
      juz,
      surah_name: surahName,
      ayah_start: ayahStart,
      ayah_end: ayahEnd,
      line_count: lineCount,
      quality,
      target_status: targetStatus,
      notes,
    });
    setIsSaving(false);

    if (!res.success) {
      setError(res.error || "Gagal menyimpan setoran tahfidz.");
      return;
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <BookMarked className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {record ? "Edit Setoran Tahfidz" : "Input Setoran Tahfidz Baru"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Catat capaian hafalan Al-Qur&apos;an (ziyadah / muraja&apos;ah) santri
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Santri <span className="text-rose-500">*</span>
              </label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.nis})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tanggal Setoran
              </label>
              <Input
                type="date"
                value={recordDate}
                onChange={(e) => setRecordDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kelompok Halaqoh
              </label>
              <select
                value={halaqohId}
                onChange={(e) => setHalaqohId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="">-- Pilih Halaqoh --</option>
                {halaqohGroups.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Guru Pembimbing (Musyrif)
              </label>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="">-- Pilih Pembimbing --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Juz (1-30)
              </label>
              <Input
                type="number"
                min={1}
                max={30}
                value={juz}
                onChange={(e) => setJuz(Number(e.target.value))}
                required
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Surat <span className="text-rose-500">*</span>
              </label>
              <Input
                list="surah-suggestions"
                value={surahName}
                onChange={(e) => setSurahName(e.target.value)}
                placeholder="Contoh: An-Naba"
                required
              />
              <datalist id="surah-suggestions">
                {POPULAR_SURAHS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ayat Mulai
              </label>
              <Input
                type="number"
                min={1}
                value={ayahStart}
                onChange={(e) => setAyahStart(Number(e.target.value))}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ayat Selesai
              </label>
              <Input
                type="number"
                min={1}
                value={ayahEnd}
                onChange={(e) => setAyahEnd(Number(e.target.value))}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jumlah Baris
              </label>
              <Input
                type="number"
                min={1}
                value={lineCount}
                onChange={(e) => setLineCount(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kualitas Bacaan
              </label>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="Mumtaz">Mumtaz (Sangat Baik)</option>
                <option value="Jayyid Jiddan">Jayyid Jiddan (Baik Sekali)</option>
                <option value="Jayyid">Jayyid (Baik)</option>
                <option value="Perlu Bimbingan">Perlu Bimbingan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status Target Sesi
              </label>
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="Tercapai">Tercapai</option>
                <option value="Proses">Proses</option>
                <option value="Perlu Pengulangan">Perlu Pengulangan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Catatan Pembimbing
            </label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan tajwid, kelancaran, atau makhraj..."
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Simpan Setoran
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
