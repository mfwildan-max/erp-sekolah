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
  Copy,
  Check,
  Settings2,
  KeyRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Subject } from "@/lib/academic/types";
import { UpgradedCbtExam } from "@/lib/cbt/types";
import { saveUpgradedExam } from "@/lib/cbt/actions";
import { deleteCbtExam, toggleCbtExamStatus } from "@/lib/fase5/actions";

interface ExamsClientProps {
  schoolId: string;
  subjects: Subject[];
  exams: UpgradedCbtExam[];
}

export function ExamsClient({ schoolId, subjects, exams }: ExamsClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UpgradedCbtExam | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [examType, setExamType] = useState("UKK");
  const [targetGroup, setTargetGroup] = useState("Per Kelas");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [gradeLevel, setGradeLevel] = useState(4);
  const [duration, setDuration] = useState(60);
  const [examCode, setExamCode] = useState("");
  const [examToken, setExamToken] = useState("123456");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [isSaving, setIsSaving] = useState(false);

  const openModal = (exam: UpgradedCbtExam | null) => {
    if (exam) {
      setEditing(exam);
      setTitle(exam.title);
      setExamType(exam.exam_type);
      setTargetGroup(exam.target_group || "Per Kelas");
      setSubjectId(exam.subject_id || subjects[0]?.id || "");
      setGradeLevel(exam.grade_level);
      setDuration(exam.duration_minutes);
      setExamCode(exam.exam_code || "");
      setExamToken(exam.exam_token || "123456");
      setStatus((exam.status as "draft" | "published") || "draft");
    } else {
      setEditing(null);
      setTitle("");
      setExamType("UKK");
      setTargetGroup("Per Kelas");
      setSubjectId(subjects[0]?.id || "");
      setGradeLevel(4);
      setDuration(60);
      setExamCode(`UJIAN-${Math.floor(1000 + Math.random() * 9000)}`);
      setExamToken("123456");
      setStatus("draft");
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSaving(true);
    const res = await saveUpgradedExam({
      id: editing?.id,
      school_id: schoolId,
      subject_id: subjectId || null,
      title,
      exam_type: examType,
      target_group: targetGroup,
      grade_level: gradeLevel,
      duration_minutes: duration,
      exam_code: examCode,
      exam_token: examToken,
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

  const handleCopyLink = (exam: UpgradedCbtExam) => {
    const code = exam.exam_code || "UJIAN-DEMO-2026";
    const url = `${window.location.origin}/exam/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedId(exam.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleStatus = async (exam: UpgradedCbtExam) => {
    setBusyId(exam.id);
    await toggleCbtExamStatus(
      exam.id,
      exam.status === "published" ? "draft" : "published"
    );
    setBusyId(null);
    router.refresh();
  };

  const handleDelete = async (exam: UpgradedCbtExam) => {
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
            CBT — Paket Ujian & Link Siswa
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Atur paket ujian, kode akses & token, susun soal dari Bank Soal, serta bagikan link ujian siswa.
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

      {/* Sub-nav */}
      <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
        <Link
          href="/cbt/exams"
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-2xs flex items-center gap-1.5"
        >
          <Laptop className="w-3.5 h-3.5 text-blue-600" />
          Paket Ujian ({exams.length})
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exams.map((exam) => {
          const isPublished = exam.status === "published";
          const code = exam.exam_code || "UJIAN-DEMO-2026";
          return (
            <div
              key={exam.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-blue-200 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200">
                    {exam.target_group || "Per Kelas"} • Kelas {exam.grade_level}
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
                    {exam.exam_type} • {exam.subject?.name || "Terpadu"}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-[10px] text-slate-400">Kode Link</p>
                    <p className="font-mono font-bold text-slate-800">{code}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400 flex items-center justify-end gap-1">
                      <KeyRound className="w-3 h-3" /> Token
                    </p>
                    <p className="font-mono font-bold text-blue-700">{exam.exam_token}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                    <Clock className="w-3.5 h-3.5 text-slate-400 mx-auto mb-0.5" />
                    <p className="text-xs font-bold text-slate-900">{exam.duration_minutes} mnt</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                    <FileQuestion className="w-3.5 h-3.5 text-slate-400 mx-auto mb-0.5" />
                    <p className="text-xs font-bold text-slate-900">{exam.total_questions} Soal</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 text-center">
                    <Users className="w-3.5 h-3.5 text-slate-400 mx-auto mb-0.5" />
                    <p className="text-xs font-bold text-slate-900">{exam.participant_count} Siswa</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(exam)}
                    className="h-8 text-xs gap-1 text-blue-700 border-blue-200 hover:bg-blue-50"
                  >
                    {copiedId === exam.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Tersalin!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Link Ujian
                      </>
                    )}
                  </Button>
                  <Link
                    href={`/cbt/exams/${exam.id}`}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    Kelola Paket
                  </Link>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === exam.id}
                    onClick={() => handleToggleStatus(exam)}
                    className="h-7 text-[11px] gap-1"
                  >
                    {isPublished ? (
                      <>
                        <Archive className="w-3 h-3" />
                        Tarik Draft
                      </>
                    ) : (
                      <>
                        <Send className="w-3 h-3 text-emerald-600" />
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
                      className="h-7 px-2 text-xs"
                    >
                      <Pencil className="w-3 h-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === exam.id}
                      onClick={() => handleDelete(exam)}
                      className="h-7 px-2 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Paket Ujian *
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: UKK 2026 — Matematika Kelas 4"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Target</label>
                  <select
                    value={targetGroup}
                    onChange={(e) => setTargetGroup(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="Per Kelas">Per Kelas</option>
                    <option value="Calon Siswa PPDB">Calon Siswa PPDB</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Ujian</label>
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
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mapel</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat</label>
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(Number(e.target.value))}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6].map((g) => (
                      <option key={g} value={g}>
                        Kelas {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Durasi (Mnt)</label>
                  <Input
                    type="number"
                    min={5}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Link</label>
                  <Input
                    value={examCode}
                    onChange={(e) => setExamCode(e.target.value.toUpperCase())}
                    className="font-mono text-xs"
                    required
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Token Masuk</label>
                  <Input
                    value={examToken}
                    onChange={(e) => setExamToken(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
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
