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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CbtQuestion, CbtQuestionsContextData } from "@/lib/fase5/types";
import { deleteCbtQuestion, saveCbtQuestion } from "@/lib/fase5/actions";

interface QuestionsClientProps {
  schoolId: string;
  initialData: CbtQuestionsContextData;
}

export function QuestionsClient({ schoolId, initialData }: QuestionsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CbtQuestion | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form states
  const [subjectId, setSubjectId] = useState(initialData.subjects[0]?.id || "");
  const [gradeLevel, setGradeLevel] = useState(1);
  const [questionText, setQuestionText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correct, setCorrect] = useState<"A" | "B" | "C" | "D">("A");
  const [difficulty, setDifficulty] = useState("Sedang");
  const [isSaving, setIsSaving] = useState(false);

  const openModal = (q: CbtQuestion | null) => {
    if (q) {
      setEditing(q);
      setSubjectId(q.subject_id || initialData.subjects[0]?.id || "");
      setGradeLevel(q.grade_level);
      setQuestionText(q.question_text);
      setOptA(q.option_a);
      setOptB(q.option_b);
      setOptC(q.option_c);
      setOptD(q.option_d);
      setCorrect((q.correct_answer as "A" | "B" | "C" | "D") || "A");
      setDifficulty(q.difficulty || "Sedang");
    } else {
      setEditing(null);
      setSubjectId(initialData.subjects[0]?.id || "");
      setGradeLevel(1);
      setQuestionText("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setCorrect("A");
      setDifficulty("Sedang");
    }
    setModalOpen(true);
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialData.questions.filter((item) => {
      const matchSearch = !q || item.question_text.toLowerCase().includes(q);
      const matchSubj = subjectFilter === "all" || item.subject_id === subjectFilter;
      const matchGrade = gradeFilter === "all" || String(item.grade_level) === gradeFilter;
      return matchSearch && matchSubj && matchGrade;
    });
  }, [initialData.questions, search, subjectFilter, gradeFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || !optA.trim() || !optB.trim()) return;
    setIsSaving(true);
    const res = await saveCbtQuestion({
      id: editing?.id,
      school_id: schoolId,
      subject_id: subjectId || null,
      grade_level: gradeLevel,
      question_text: questionText,
      option_a: optA,
      option_b: optB,
      option_c: optC,
      option_d: optD,
      correct_answer: correct,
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

  const handleDelete = async (item: CbtQuestion) => {
    if (!confirm("Hapus soal pilihan ganda ini?")) return;
    setBusyId(item.id);
    await deleteCbtQuestion(item.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-nav */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            CBT — Bank Soal Pilihan Ganda
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola koleksi butir soal pilihan ganda per mata pelajaran dan tingkat kelas.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => openModal(null)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Soal
        </Button>
      </div>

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
          Bank Soal ({initialData.questions.length})
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari isi pertanyaan soal..."
            className="pl-9"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
        >
          <option value="all">Semua Mata Pelajaran</option>
          {initialData.subjects.map((s) => (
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

      {/* Question List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-12 text-center text-xs text-slate-400">
            Belum ada butir soal sesuai filter.
          </div>
        ) : (
          filtered.map((q, idx) => (
            <div
              key={q.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-400 font-mono">
                      #{idx + 1}
                    </span>
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                      {q.subject?.name || "Umum"}
                    </Badge>
                    <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                      Tingkat {q.grade_level}
                    </Badge>
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                      {q.difficulty}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{q.question_text}</p>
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
            </div>
          ))
        )}
      </div>

      {/* Modal Tambah/Edit Soal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden my-8">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? "Edit Butir Soal" : "Tambah Soal Pilihan Ganda"}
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
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mata Pelajaran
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
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kesulitan
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="Mudah">Mudah</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Sulit">Sulit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pertanyaan Soal *
                </label>
                <textarea
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  rows={3}
                  required
                  placeholder="Tuliskan isi pertanyaan..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kunci Jawaban Benar
                </label>
                <select
                  value={correct}
                  onChange={(e) => setCorrect(e.target.value as "A" | "B" | "C" | "D")}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold"
                >
                  <option value="A">Pilihan A</option>
                  <option value="B">Pilihan B</option>
                  <option value="C">Pilihan C</option>
                  <option value="D">Pilihan D</option>
                </select>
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
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Soal"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
