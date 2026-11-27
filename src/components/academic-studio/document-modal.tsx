"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, FileText, Save, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AcademicYear, Subject, Teacher } from "@/lib/academic/types";
import { AcademicDocStatus, AcademicDocument } from "@/lib/fase4/types";
import { saveAcademicDocument } from "@/lib/fase4/actions";

interface DocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  document: AcademicDocument | null;
  schoolId: string;
  academicYears: AcademicYear[];
  subjects: Subject[];
  teachers: Teacher[];
}

export function DocumentModal({
  isOpen,
  onClose,
  onSuccess,
  document,
  schoolId,
  academicYears,
  subjects,
  teachers,
}: DocumentModalProps) {
  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState("Modul Ajar");
  const [subjectId, setSubjectId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [gradeLevel, setGradeLevel] = useState(1);
  const [semester, setSemester] = useState("Ganjil");
  const [learningObjectives, setLearningObjectives] = useState("");
  const [contentSummary, setContentSummary] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const activeYear = academicYears.find((y) => y.is_active) || academicYears[0];
    if (document) {
      setTitle(document.title);
      setDocType(document.doc_type);
      setSubjectId(document.subject_id || subjects[0]?.id || "");
      setTeacherId(document.teacher_id || teachers[0]?.id || "");
      setAcademicYearId(document.academic_year_id || activeYear?.id || "");
      setGradeLevel(document.grade_level || 1);
      setSemester(document.semester || "Ganjil");
      setLearningObjectives(document.learning_objectives || "");
      setContentSummary(document.content_summary || "");
    } else {
      setTitle("");
      setDocType("Modul Ajar");
      setSubjectId(subjects[0]?.id || "");
      setTeacherId(teachers[0]?.id || "");
      setAcademicYearId(activeYear?.id || "");
      setGradeLevel(1);
      setSemester("Ganjil");
      setLearningObjectives("");
      setContentSummary("");
    }
    setError(null);
  }, [document, isOpen, academicYears, subjects, teachers]);

  if (!isOpen) return null;

  const handleGenerateAi = async () => {
    if (!title.trim()) {
      setError("Isi Judul Perangkat Ajar terlebih dahulu sebelum generate dengan AI.");
      return;
    }

    setIsGeneratingAi(true);
    setError(null);
    try {
      const subjectObj = subjects.find((s) => s.id === subjectId);
      const res = await fetch("/api/ai/generate-modul", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          doc_type: docType,
          subject_name: subjectObj?.name || "Umum",
          grade_level: gradeLevel,
          semester,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menghasilkan draf AI.");
      } else {
        if (data.learning_objectives) setLearningObjectives(data.learning_objectives);
        if (data.content_summary) setContentSummary(data.content_summary);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal terhubung ke API AI.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSave = async (targetStatus: AcademicDocStatus) => {
    if (!title.trim()) {
      setError("Judul perangkat ajar wajib diisi.");
      return;
    }

    setIsSaving(true);
    setError(null);
    const res = await saveAcademicDocument({
      id: document?.id,
      school_id: schoolId,
      academic_year_id: academicYearId || null,
      subject_id: subjectId || null,
      teacher_id: teacherId || null,
      title,
      doc_type: docType,
      grade_level: gradeLevel,
      semester,
      learning_objectives: learningObjectives,
      content_summary: contentSummary,
      status: targetStatus,
    });
    setIsSaving(false);

    if (!res.success) {
      setError(res.error || "Gagal menyimpan perangkat ajar.");
      return;
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden my-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {document ? "Edit Perangkat Ajar" : "Buat Perangkat Ajar Baru"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Susun Modul Ajar, RPP, LKPD, atau Bahan Ajar untuk direview Kepala Sekolah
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

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Judul Perangkat Ajar <span className="text-rose-500">*</span>
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Modul Ajar Bilangan Cacah & Operasi Penjumlahan"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Perangkat
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="Modul Ajar">Modul Ajar</option>
                <option value="RPP">RPP</option>
                <option value="LKPD">LKPD</option>
                <option value="Bahan Ajar">Bahan Ajar</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mata Pelajaran
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="">-- Pilih Mapel --</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Guru Penyusun
              </label>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="">-- Pilih Guru --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tingkat / Kelas
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(Number(e.target.value))}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                {[1, 2, 3, 4, 5, 6].map((g) => (
                  <option key={g} value={g}>
                    Tingkat {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
              >
                <option value="Ganjil">Semester Ganjil</option>
                <option value="Genap">Semester Genap</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-semibold text-slate-500">
              Konten Perangkat Ajar
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isGeneratingAi || isSaving}
              onClick={handleGenerateAi}
              className="h-8 px-3 text-xs border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 gap-1.5"
            >
              {isGeneratingAi ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Menghasilkan Draf...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Draf dengan AI
                </>
              )}
            </Button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tujuan Pembelajaran
            </label>
            <textarea
              value={learningObjectives}
              onChange={(e) => setLearningObjectives(e.target.value)}
              rows={2}
              placeholder="Tuliskan capaian atau tujuan pembelajaran..."
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ringkasan Materi & Metode
            </label>
            <textarea
              value={contentSummary}
              onChange={(e) => setContentSummary(e.target.value)}
              rows={3}
              placeholder="Deskripsikan alur kegiatan inti, media, dan asesmen..."
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Batal
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => handleSave("draft")}
              className="gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan Draft
            </Button>
            <Button
              type="button"
              disabled={isSaving}
              onClick={() => handleSave("pending_review")}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              Ajukan Review
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
