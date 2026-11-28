"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Laptop,
  HelpCircle,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  Upload,
  Download,
  Languages,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Subject } from "@/lib/academic/types";
import { QuestionType, UpgradedCbtQuestion } from "@/lib/cbt/types";
import {
  importCbtQuestionsBatch,
  saveUpgradedQuestion,
} from "@/lib/cbt/actions";
import { deleteCbtQuestion } from "@/lib/fase5/actions";

interface QuestionsClientProps {
  schoolId: string;
  subjects: Subject[];
  questions: UpgradedCbtQuestion[];
  stats: {
    total: number;
    pg: number;
    bs: number;
    isian: number;
    esai: number;
  };
}

const TYPE_BADGE: Record<string, { label: string; className: string }> = {
  PG: { label: "Pilihan Ganda", className: "bg-blue-50 text-blue-700 border-blue-200" },
  BS: { label: "Benar / Salah", className: "bg-teal-50 text-teal-700 border-teal-200" },
  ISIAN: { label: "Isian Singkat", className: "bg-amber-50 text-amber-700 border-amber-200" },
  ESAI: { label: "Esai", className: "bg-purple-50 text-purple-700 border-purple-200" },
};

export function QuestionsClient({
  schoolId,
  subjects,
  questions,
  stats,
}: QuestionsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [editing, setEditing] = useState<UpgradedCbtQuestion | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form states
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [gradeLevel, setGradeLevel] = useState(4);
  const [questionType, setQuestionType] = useState<QuestionType>("PG");
  const [points, setPoints] = useState(20);
  const [isRtl, setIsRtl] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correct, setCorrect] = useState("A");
  const [shortAnswer, setShortAnswer] = useState("");
  const [difficulty, setDifficulty] = useState("Sedang");
  const [isSaving, setIsSaving] = useState(false);

  // CSV Import states
  const [csvSubjectId, setCsvSubjectId] = useState(subjects[0]?.id || "");
  const [csvPreview, setCsvPreview] = useState<
    {
      question_type: string;
      grade_level: number;
      difficulty: string;
      points: number;
      question_text: string;
      option_a?: string;
      option_b?: string;
      option_c?: string;
      option_d?: string;
      correct_answer: string;
    }[]
  >([]);
  const [isImporting, setIsImporting] = useState(false);

  const openModal = (q: UpgradedCbtQuestion | null) => {
    if (q) {
      setEditing(q);
      setSubjectId(q.subject_id || subjects[0]?.id || "");
      setGradeLevel(q.grade_level);
      setQuestionType((q.question_type as QuestionType) || "PG");
      setPoints(q.points || 20);
      setIsRtl(Boolean(q.is_rtl));
      setQuestionText(q.question_text);
      setOptA(q.option_a || "");
      setOptB(q.option_b || "");
      setOptC(q.option_c || "");
      setOptD(q.option_d || "");
      setCorrect(q.correct_answer || "A");
      setShortAnswer(q.short_answer || q.correct_answer || "");
      setDifficulty(q.difficulty || "Sedang");
    } else {
      setEditing(null);
      setSubjectId(subjects[0]?.id || "");
      setGradeLevel(4);
      setQuestionType("PG");
      setPoints(20);
      setIsRtl(false);
      setQuestionText("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setCorrect("A");
      setShortAnswer("");
      setDifficulty("Sedang");
    }
    setModalOpen(true);
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return questions.filter((item) => {
      const matchSearch = !q || item.question_text.toLowerCase().includes(q);
      const matchSubj = subjectFilter === "all" || item.subject_id === subjectFilter;
      const matchType = typeFilter === "all" || item.question_type === typeFilter;
      const matchGrade = gradeFilter === "all" || String(item.grade_level) === gradeFilter;
      return matchSearch && matchSubj && matchType && matchGrade;
    });
  }, [questions, search, subjectFilter, typeFilter, gradeFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    setIsSaving(true);
    const res = await saveUpgradedQuestion({
      id: editing?.id,
      school_id: schoolId,
      subject_id: subjectId || null,
      grade_level: gradeLevel,
      question_type: questionType,
      points,
      is_rtl: isRtl,
      question_text: questionText,
      option_a: optA,
      option_b: optB,
      option_c: optC,
      option_d: optD,
      correct_answer:
        questionType === "BS"
          ? correct === "Salah"
            ? "Salah"
            : "Benar"
          : questionType === "ISIAN"
          ? shortAnswer
          : questionType === "ESAI"
          ? ""
          : correct,
      short_answer: shortAnswer,
      difficulty,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan soal");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  const handleDelete = async (item: UpgradedCbtQuestion) => {
    if (!confirm("Hapus soal ini dari Bank Soal?")) return;
    setBusyId(item.id);
    await deleteCbtQuestion(item.id);
    setBusyId(null);
    router.refresh();
  };

  const handleDownloadTemplate = () => {
    const csv = [
      "question_type,grade_level,difficulty,points,question_text,option_a,option_b,option_c,option_d,correct_answer",
      'PG,4,Mudah,20,"Hasil dari 12 + 8 adalah ...",18,19,20,21,C',
      'BS,4,Mudah,20,"Matahari terbit dari arah timur.",Benar,Salah,,,Benar',
      'ISIAN,4,Sedang,20,"Lambang sila pertama Pancasila adalah ...",,,,,"Bintang"',
      'ESAI,4,Sulit,20,"Jelaskan manfaat menjaga kebersihan lingkungan sekolah!",,,,,',
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-bank-soal-cbt.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
      if (lines.length < 2) return;
      const parsed = lines.slice(1).map((line) => {
        const cols = line
          .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
          .map((c) => c.replace(/^"|"$/g, "").trim());
        return {
          question_type: cols[0] || "PG",
          grade_level: Number(cols[1]) || 4,
          difficulty: cols[2] || "Sedang",
          points: Number(cols[3]) || 20,
          question_text: cols[4] || "",
          option_a: cols[5] || "",
          option_b: cols[6] || "",
          option_c: cols[7] || "",
          option_d: cols[8] || "",
          correct_answer: cols[9] || "A",
        };
      });
      setCsvPreview(parsed.filter((p) => p.question_text));
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (csvPreview.length === 0) return;
    setIsImporting(true);
    const res = await importCbtQuestionsBatch({
      school_id: schoolId,
      subject_id: csvSubjectId || null,
      rows: csvPreview,
    });
    setIsImporting(false);
    if (!res.success) {
      alert(res.error || "Gagal mengimpor CSV");
      return;
    }
    setCsvPreview([]);
    setCsvModalOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            CBT — Bank Soal Terpadu
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola soal Pilihan Ganda, Benar/Salah, Isian Singkat, dan Esai (mendukung teks Arab RTL & Impor CSV).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setCsvModalOpen(true)}
            className="gap-1.5 rounded-xl"
          >
            <Upload className="w-4 h-4" />
            Impor CSV
          </Button>
          <Button
            type="button"
            onClick={() => openModal(null)}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tambah Soal
          </Button>
        </div>
      </div>

      {/* Sub-nav */}
      <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
        <Link
          href="/cbt/exams"
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5"
        >
          <Laptop className="w-3.5 h-3.5" />
          Paket Ujian
        </Link>
        <Link
          href="/cbt/questions"
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-900 shadow-2xs flex items-center gap-1.5"
        >
          <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
          Bank Soal ({stats.total})
        </Link>
      </div>

      {/* 5 Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total Soal", val: stats.total, color: "text-slate-900" },
          { label: "Pilihan Ganda", val: stats.pg, color: "text-blue-700" },
          { label: "Benar / Salah", val: stats.bs, color: "text-teal-700" },
          { label: "Isian Singkat", val: stats.isian, color: "text-amber-700" },
          { label: "Esai", val: stats.esai, color: "text-purple-700" },
        ].map((st) => (
          <div
            key={st.label}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs"
          >
            <p className="text-[11px] font-medium text-slate-500">{st.label}</p>
            <p className={`text-2xl font-bold mt-0.5 ${st.color}`}>{st.val}</p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari isi pertanyaan soal..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Tipe</option>
            <option value="PG">Pilihan Ganda</option>
            <option value="BS">Benar / Salah</option>
            <option value="ISIAN">Isian Singkat</option>
            <option value="ESAI">Esai</option>
          </select>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Mapel</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Tingkat</option>
            {[1, 2, 3, 4, 5, 6].map((g) => (
              <option key={g} value={String(g)}>
                Tingkat {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Question List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-12 text-center text-xs text-slate-400">
            Belum ada butir soal sesuai filter.
          </div>
        ) : (
          filtered.map((q, idx) => {
            const typeBadge = TYPE_BADGE[q.question_type] || TYPE_BADGE.PG;
            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-400 font-mono">
                        #{idx + 1}
                      </span>
                      <Badge variant="outline" className={typeBadge.className}>
                        {typeBadge.label}
                      </Badge>
                      <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                        {q.subject?.name || "Umum"} • Tingkat {q.grade_level}
                      </Badge>
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                        {q.points} Poin
                      </Badge>
                      <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                        {q.difficulty}
                      </Badge>
                      {q.is_rtl && (
                        <Badge variant="outline" className="bg-indigo-50 text-indigo-700 border-indigo-200 gap-1">
                          <Languages className="w-3 h-3" />
                          Arab RTL
                        </Badge>
                      )}
                    </div>
                    <p
                      dir={q.is_rtl ? "rtl" : "ltr"}
                      className={`font-semibold text-slate-900 ${
                        q.is_rtl ? "text-xl leading-loose font-serif" : "text-sm"
                      }`}
                    >
                      {q.question_text}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openModal(q)}
                      className="h-8 px-2.5 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === q.id}
                      onClick={() => handleDelete(q)}
                      className="h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {q.question_type === "PG" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                    {(
                      [
                        { key: "A", val: q.option_a },
                        { key: "B", val: q.option_b },
                        { key: "C", val: q.option_c },
                        { key: "D", val: q.option_d },
                      ] as const
                    ).map((opt) => {
                      const isCorrect = q.correct_answer === opt.key;
                      return (
                        <div
                          key={opt.key}
                          className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                            isCorrect
                              ? "bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold"
                              : "bg-slate-50/70 border-slate-100 text-slate-600"
                          }`}
                        >
                          <span className="font-mono font-bold">{opt.key}.</span>
                          <span className="flex-1 truncate">{opt.val}</span>
                          {isCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {(q.question_type === "BS" || q.question_type === "ISIAN") && (
                  <p className="text-xs text-emerald-700 font-semibold">
                    Kunci Jawaban: {q.short_answer || q.correct_answer}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Tambah/Edit Soal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? "Edit Butir Soal" : "Tambah Soal Baru"}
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe Soal</label>
                  <select
                    value={questionType}
                    onChange={(e) => setQuestionType(e.target.value as QuestionType)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold"
                  >
                    <option value="PG">Pilihan Ganda</option>
                    <option value="BS">Benar / Salah</option>
                    <option value="ISIAN">Isian Singkat</option>
                    <option value="ESAI">Esai</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mapel</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"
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
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6].map((g) => (
                      <option key={g} value={g}>
                        Kelas {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Poin</label>
                  <Input
                    type="number"
                    min={1}
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  <option value="Mudah">Kesulitan: Mudah</option>
                  <option value="Sedang">Kesulitan: Sedang</option>
                  <option value="Sulit">Kesulitan: Sulit</option>
                </select>

                <label className="flex items-center gap-2 text-xs font-semibold text-indigo-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isRtl}
                    onChange={(e) => setIsRtl(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Mode Teks Arab (RTL)</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pertanyaan Soal *
                </label>
                <textarea
                  dir={isRtl ? "rtl" : "ltr"}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  rows={3}
                  required
                  placeholder={isRtl ? "اكتب السؤال هنا..." : "Tuliskan isi pertanyaan..."}
                  className={`w-full rounded-lg border border-slate-200 bg-white p-3 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    isRtl ? "text-lg font-serif" : "text-xs"
                  }`}
                />
              </div>

              {questionType === "PG" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Opsi A *</label>
                      <Input value={optA} onChange={(e) => setOptA(e.target.value)} required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Opsi B *</label>
                      <Input value={optB} onChange={(e) => setOptB(e.target.value)} required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Opsi C *</label>
                      <Input value={optC} onChange={(e) => setOptC(e.target.value)} required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Opsi D *</label>
                      <Input value={optD} onChange={(e) => setOptD(e.target.value)} required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Kunci Jawaban Benar
                    </label>
                    <select
                      value={correct}
                      onChange={(e) => setCorrect(e.target.value)}
                      className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold"
                    >
                      <option value="A">Pilihan A</option>
                      <option value="B">Pilihan B</option>
                      <option value="C">Pilihan C</option>
                      <option value="D">Pilihan D</option>
                    </select>
                  </div>
                </>
              )}

              {questionType === "BS" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kunci Jawaban Benar / Salah
                  </label>
                  <select
                    value={correct === "Salah" ? "Salah" : "Benar"}
                    onChange={(e) => setCorrect(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold"
                  >
                    <option value="Benar">Benar</option>
                    <option value="Salah">Salah</option>
                  </select>
                </div>
              )}

              {questionType === "ISIAN" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kunci Jawaban Singkat *
                  </label>
                  <Input
                    value={shortAnswer}
                    onChange={(e) => setShortAnswer(e.target.value)}
                    placeholder="Contoh: Jakarta"
                    required
                  />
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Soal"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Impor CSV */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Impor Massal Soal via CSV</h3>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl p-3">
                <span className="text-blue-800 font-medium">
                  Belum punya format CSV? Unduh template terlebih dahulu.
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadTemplate}
                  className="gap-1 bg-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  Template CSV
                </Button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Target Mata Pelajaran
                </label>
                <select
                  value={csvSubjectId}
                  onChange={(e) => setCsvSubjectId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Pilih File CSV
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpload}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              {csvPreview.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                  Siap mengimpor <strong>{csvPreview.length}</strong> butir soal ke Bank Soal.
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setCsvModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="button"
                  disabled={csvPreview.length === 0 || isImporting}
                  onClick={handleConfirmImport}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isImporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    `Impor ${csvPreview.length} Soal`
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
