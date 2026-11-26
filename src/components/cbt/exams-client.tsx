"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Laptop,
  HelpCircle,
  Clock,
  FileQuestion,
  Users,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Send,
  Archive,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CbtExam, CbtExamsContextData } from "@/lib/fase5/types";
import {
  deleteCbtExam,
  saveCbtExam,
  toggleCbtExamStatus,
} from "@/lib/fase5/actions";

interface ExamsClientProps {
  schoolId: string;
  initialData: CbtExamsContextData;
}

export function ExamsClient({ schoolId, initialData }: ExamsClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CbtExam | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [examType, setExamType] = useState("UKK");
  const [subjectId, setSubjectId] = useState(initialData.subjects[0]?.id || "");
  const [gradeLevel, setGradeLevel] = useState(4);
  const [duration, setDuration] = useState(60);
  const [totalQuestions, setTotalQuestions] = useState(25);
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [isSaving, setIsSaving] = useState(false);

  const openModal = (exam: CbtExam | null) => {
    if (exam) {
      setEditing(exam);
      setTitle(exam.title);
      setExamType(exam.exam_type);
      setSubjectId(exam.subject_id || initialData.subjects[0]?.id || "");
      setGradeLevel(exam.grade_level);
      setDuration(exam.duration_minutes);
      setTotalQuestions(exam.total_questions);
      setStatus((exam.status as "draft" | "published") || "draft");
    } else {
      setEditing(null);
      setTitle("");
      setExamType("UKK");
      setSubjectId(initialData.subjects[0]?.id || "");
      setGradeLevel(4);
      setDuration(60);
      setTotalQuestions(25);
      setStatus("draft");
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSaving(true);
    const res = await saveCbtExam({
      id: editing?.id,
      school_id: schoolId,
      subject_id: subjectId || null,
      title,
      exam_type: examType,
      grade_level: gradeLevel,
      duration_minutes: duration,
      total_questions: totalQuestions,
      status,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan paket ujian");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  const handleToggleStatus = async (exam: CbtExam) => {
    setBusyId(exam.id);
    const next = exam.status === "published" ? "draft" : "published";
    await toggleCbtExamStatus(exam.id, next);
    setBusyId(null);
    router.refresh();
  };

  const handleDelete = async (exam: CbtExam) => {
    if (!confirm(`Hapus paket ujian "${exam.title}"?`)) return;
    setBusyId(exam.id);
    await deleteCbtExam(exam.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            CBT — Paket Ujian Online
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Atur paket ujian (UKK, PAS, Tryout, Tes PPDB), durasi pengerjaan, jumlah soal, dan publikasi.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => openModal(null)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Paket
        </Button>
      </div>

      <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
        <Link
          href="/cbt/exams"
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-2xs flex items-center gap-1.5"
        >
          <Laptop className="w-3.5 h-3.5 text-blue-600" />
          Paket Ujian ({initialData.exams.length})
        </Link>
        <Link
          href="/cbt/questions"
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Bank Soal
        </Link>
      </div>

      {/* Exam Cards Grid */}
      {initialData.exams.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs text-slate-400">
          Belum ada paket ujian yang dibuat. Klik &ldquo;+ Buat Paket&rdquo; untuk memulai.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {initialData.exams.map((exam) => {
            const isPublished = exam.status === "published";
            return (
              <div
                key={exam.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-blue-200 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className="bg-indigo-50 text-indigo-700 border-indigo-200"
                    >
                      {exam.exam_type} • Tingkat {exam.grade_level}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={
                        isPublished
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }
                    >
                      {isPublished ? "Terbit" : "Draft"}
                    </Badge>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-slate-900 leading-snug">
                      {exam.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Mapel: {exam.subject?.name || "Umum / Campuran"}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-center">
                      <Clock className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                      <p className="text-xs font-bold text-slate-900">
                        {exam.duration_minutes} mnt
                      </p>
                      <p className="text-[10px] text-slate-400">Durasi</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-center">
                      <FileQuestion className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                      <p className="text-xs font-bold text-slate-900">
                        {exam.total_questions}
                      </p>
                      <p className="text-[10px] text-slate-400">Soal</p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-center">
                      <Users className="w-3.5 h-3.5 text-slate-400 mx-auto mb-1" />
                      <p className="text-xs font-bold text-slate-900">
                        {exam.participant_count}
                      </p>
                      <p className="text-[10px] text-slate-400">Peserta</p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === exam.id}
                    onClick={() => handleToggleStatus(exam)}
                    className={`h-8 text-xs gap-1 ${
                      isPublished
                        ? "text-slate-600"
                        : "text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                    }`}
                  >
                    {isPublished ? (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        Tarik Draft
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Terbitkan
                      </>
                    )}
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openModal(exam)}
                      className="h-8 px-2.5 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === exam.id}
                      onClick={() => handleDelete(exam)}
                      className="h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Buat/Edit Paket */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? "Edit Paket Ujian" : "Buat Paket Ujian Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Paket Ujian *
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: UKK 2026 — Matematika Kelas 4"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis Ujian
                  </label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="UKK">UKK</option>
                    <option value="PAS">PAS</option>
                    <option value="PTS">PTS</option>
                    <option value="Tryout">Tryout</option>
                    <option value="Tes PPDB">Tes PPDB</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mapel
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {initialData.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tingkat
                  </label>
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(Number(e.target.value))}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6].map((g) => (
                      <option key={g} value={g}>
                        Tingkat {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Durasi (Menit)
                  </label>
                  <Input
                    type="number"
                    min={10}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jumlah Soal
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={totalQuestions}
                    onChange={(e) => setTotalQuestions(Number(e.target.value))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Status Awal
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Terbit</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Paket"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
