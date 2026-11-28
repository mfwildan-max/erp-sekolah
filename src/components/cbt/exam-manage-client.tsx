"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckSquare,
  BarChart2,
  Save,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Edit3,
  X,
  Plus,
  ClipboardPaste,
  Sparkles,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CbtAttemptAnswer,
  CbtAttemptRecord,
  QuestionType,
  UpgradedCbtExam,
  UpgradedCbtQuestion,
} from "@/lib/cbt/types";
import {
  addQuestionsAndAttachToExam,
  gradeEssayManual,
  syncExamQuestionsAndSettings,
} from "@/lib/cbt/actions";

interface ExamManageClientProps {
  exam: UpgradedCbtExam;
  allQuestions: UpgradedCbtQuestion[];
  initialSelectedIds: string[];
  attempts: CbtAttemptRecord[];
  answersByAttempt: Record<string, CbtAttemptAnswer[]>;
}

function parsePastedQuestions(raw: string): {
  question_type: QuestionType;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  short_answer: string;
  points: number;
}[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  // 1. Cek jika format CSV (baris memiliki >= 5 koma/titik koma)
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 0 && (lines[0].includes(";") || lines[0].split(",").length >= 5)) {
    const out: any[] = [];
    for (const line of lines) {
      if (line.toLowerCase().startsWith("tipe") || line.toLowerCase().startsWith("question")) {
        continue;
      }
      const sep = line.includes(";") ? ";" : ",";
      const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
      if (cols.length >= 2) {
        const qType = (["PG", "BS", "ISIAN", "ESAI"].includes(cols[0]?.toUpperCase())
          ? cols[0].toUpperCase()
          : "PG") as QuestionType;
        out.push({
          question_type: qType,
          question_text: cols[1] || "Pertanyaan",
          option_a: cols[2] || "-",
          option_b: cols[3] || "-",
          option_c: cols[4] || "-",
          option_d: cols[5] || "-",
          correct_answer: cols[6] || "A",
          short_answer: qType === "ISIAN" ? cols[6] || "" : "",
          points: Number(cols[7]) || 10,
        });
      }
    }
    if (out.length > 0) return out;
  }

  // 2. Format Teks Word / Bernomor (1. Pertanyaan \n A. ... \n B. ... \n Kunci: A)
  const blocks = trimmed.split(/\n\s*\n+|(?=^\d+[\.\)]\s+)/m).map((b) => b.trim()).filter(Boolean);
  const parsed: any[] = [];
  for (const blk of blocks) {
    const blines = blk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (blines.length === 0) continue;

    let qText = blines[0].replace(/^\d+[\.\)]\s*/, "").trim();
    let optA = "-";
    let optB = "-";
    let optC = "-";
    let optD = "-";
    let key = "A";

    for (let i = 1; i < blines.length; i++) {
      const l = blines[i];
      if (/^A[\.\)]\s*/i.test(l)) optA = l.replace(/^A[\.\)]\s*/i, "");
      else if (/^B[\.\)]\s*/i.test(l)) optB = l.replace(/^B[\.\)]\s*/i, "");
      else if (/^C[\.\)]\s*/i.test(l)) optC = l.replace(/^C[\.\)]\s*/i, "");
      else if (/^D[\.\)]\s*/i.test(l)) optD = l.replace(/^D[\.\)]\s*/i, "");
      else if (/^(Kunci|Jawaban)\s*:\s*/i.test(l)) {
        key = l.replace(/^(Kunci|Jawaban)\s*:\s*/i, "").trim().toUpperCase();
      } else {
        qText += " " + l;
      }
    }

    const hasOptions = optA !== "-" && optB !== "-";
    parsed.push({
      question_type: hasOptions ? "PG" : "ESAI",
      question_text: qText,
      option_a: optA,
      option_b: optB,
      option_c: optC,
      option_d: optD,
      correct_answer: hasOptions ? key : "Menunggu koreksi guru",
      short_answer: "",
      points: 10,
    });
  }
  return parsed;
}

export function ExamManageClient({
  exam,
  allQuestions,
  initialSelectedIds,
  attempts,
  answersByAttempt,
}: ExamManageClientProps) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [shuffleQ, setShuffleQ] = useState(exam.shuffle_questions);
  const [shuffleOpt, setShuffleOpt] = useState(exam.shuffle_options);
  const [showScore, setShowScore] = useState(exam.show_score_immediately);
  const [token, setToken] = useState(exam.exam_token || "123456");
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Essay grading modal
  const [gradingAttempt, setGradingAttempt] = useState<CbtAttemptRecord | null>(null);
  const [essayScores, setEssayScores] = useState<Record<string, number>>({});
  const [isGrading, setIsGrading] = useState(false);

  // Modal 1: Quick Create Question
  const [quickOpen, setQuickOpen] = useState(false);
  const [qType, setQType] = useState<QuestionType>("PG");
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [qKey, setQKey] = useState("A");
  const [qShort, setQShort] = useState("");
  const [qPoints, setQPoints] = useState(10);
  const [qRtl, setQRtl] = useState(false);
  const [isAddingQuick, setIsAddingQuick] = useState(false);

  // Modal 2: Paste Text / CSV
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteRaw, setPasteRaw] = useState("");
  const [isAddingPaste, setIsAddingPaste] = useState(false);

  // Modal 3: Generate AI
  const [aiOpen, setAiOpen] = useState(false);
  const [aiSubject, setAiSubject] = useState(exam.subject?.name || "Matematika");
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiType, setAiType] = useState<QuestionType>("PG");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const toggleQuestion = (qId: string) => {
    setSelectedIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const handleSaveConfig = async () => {
    setIsSaving(true);
    setSavedMsg(null);
    const res = await syncExamQuestionsAndSettings({
      exam_id: exam.id,
      question_ids: selectedIds,
      shuffle_questions: shuffleQ,
      shuffle_options: shuffleOpt,
      show_score_immediately: showScore,
      exam_token: token,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan paket ujian");
      return;
    }
    setSavedMsg(`Berhasil menyimpan ${selectedIds.length} soal & pengaturan paket ujian.`);
    router.refresh();
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim()) return;
    setIsAddingQuick(true);
    const res = await addQuestionsAndAttachToExam({
      exam_id: exam.id,
      school_id: exam.school_id,
      subject_id: exam.subject_id,
      grade_level: exam.grade_level,
      questions: [
        {
          question_type: qType,
          question_text: qText,
          option_a: qType === "BS" ? "Benar" : optA || "-",
          option_b: qType === "BS" ? "Salah" : optB || "-",
          option_c: optC || "-",
          option_d: optD || "-",
          correct_answer:
            qType === "ISIAN" ? qShort : qType === "ESAI" ? "Menunggu koreksi guru" : qKey,
          short_answer: qType === "ISIAN" ? qShort : "",
          points: qPoints,
          is_rtl: qRtl,
        },
      ],
    });
    setIsAddingQuick(false);
    if (!res.success) {
      alert(res.error || "Gagal menambah soal.");
      return;
    }
    setSelectedIds((prev) => [...new Set([...prev, ...res.addedIds])]);
    setQText("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    setQShort("");
    setQuickOpen(false);
    setSavedMsg("1 soal baru berhasil dibuat dan langsung masuk ke paket ujian.");
    router.refresh();
  };

  const handlePasteImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parsePastedQuestions(pasteRaw);
    if (parsed.length === 0) {
      alert("Tidak ada soal yang terbaca. Pastikan format teks atau CSV sudah sesuai.");
      return;
    }
    setIsAddingPaste(true);
    const res = await addQuestionsAndAttachToExam({
      exam_id: exam.id,
      school_id: exam.school_id,
      subject_id: exam.subject_id,
      grade_level: exam.grade_level,
      questions: parsed,
    });
    setIsAddingPaste(false);
    if (!res.success) {
      alert(res.error || "Gagal mengimpor soal.");
      return;
    }
    setSelectedIds((prev) => [...new Set([...prev, ...res.addedIds])]);
    setPasteRaw("");
    setPasteOpen(false);
    setSavedMsg(`${res.addedIds.length} soal berhasil diimpor dan langsung masuk ke paket.`);
    router.refresh();
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPasteRaw(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim()) return;
    setIsGeneratingAi(true);
    try {
      const apiRes = await fetch("/api/ai/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName: aiSubject,
          topic: aiTopic,
          count: aiCount,
          questionType: aiType,
        }),
      });
      const json = await apiRes.json();
      if (!json.questions || !Array.isArray(json.questions)) {
        throw new Error("Respons AI kosong");
      }
      const res = await addQuestionsAndAttachToExam({
        exam_id: exam.id,
        school_id: exam.school_id,
        subject_id: exam.subject_id,
        grade_level: exam.grade_level,
        questions: json.questions,
      });
      if (!res.success) {
        alert(res.error || "Gagal menyimpan soal AI.");
      } else {
        setSelectedIds((prev) => [...new Set([...prev, ...res.addedIds])]);
        setAiTopic("");
        setAiOpen(false);
        setSavedMsg(`${res.addedIds.length} soal AI berhasil dibuat dan langsung masuk ke paket.`);
        router.refresh();
      }
    } catch (err: any) {
      alert(err?.message || "Gagal membuat soal dengan AI.");
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const essayQuestions = allQuestions.filter(
    (q) => selectedIds.includes(q.id) && q.question_type === "ESAI"
  );

  const openGradingModal = (att: CbtAttemptRecord) => {
    setGradingAttempt(att);
    const ansList = answersByAttempt[att.id] || [];
    const map: Record<string, number> = {};
    for (const eq of essayQuestions) {
      const found = ansList.find((a) => a.question_id === eq.id);
      map[eq.id] = found?.awarded_points || 0;
    }
    setEssayScores(map);
  };

  const handleSaveGrades = async () => {
    if (!gradingAttempt) return;
    setIsGrading(true);
    for (const eq of essayQuestions) {
      await gradeEssayManual({
        attempt_id: gradingAttempt.id,
        question_id: eq.id,
        awarded_points: essayScores[eq.id] || 0,
        exam_id: exam.id,
      });
    }
    setIsGrading(false);
    setGradingAttempt(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/cbt/exams"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Daftar Paket Ujian
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Kelola Paket: {exam.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kode Link: <span className="font-mono font-bold text-blue-600 dark:text-blue-400">/exam/{exam.exam_code}</span> •{" "}
            {selectedIds.length} Soal Terpilih
          </p>
        </div>
      </div>

      <Tabs defaultValue="questions" className="space-y-4">
        <TabsList className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <TabsTrigger value="questions" className="rounded-lg text-xs font-semibold gap-1.5">
            <CheckSquare className="w-3.5 h-3.5" />
            Susun Soal & Pengaturan ({selectedIds.length})
          </TabsTrigger>
          <TabsTrigger value="results" className="rounded-lg text-xs font-semibold gap-1.5">
            <BarChart2 className="w-3.5 h-3.5" />
            Hasil & Koreksi ({attempts.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: SUSUN SOAL & PENGATURAN */}
        <TabsContent value="questions" className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleQ}
                    onChange={(e) => setShuffleQ(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 text-blue-600"
                  />
                  Acak Urutan Soal
                </label>
                <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shuffleOpt}
                    onChange={(e) => setShuffleOpt(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 text-blue-600"
                  />
                  Acak Opsi PG
                </label>
                <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showScore}
                    onChange={(e) => setShowScore(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 text-blue-600"
                  />
                  Tampilkan Skor Otomatis
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">Token:</span>
                  <Input
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="h-8 w-24 font-mono text-xs"
                  />
                </div>
              </div>

              {/* 3 Pintasan Input Soal + Simpan Paket */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuickOpen(true)}
                  className="h-9 text-xs gap-1.5 rounded-xl border-slate-200 dark:border-slate-700"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  Buat Soal Cepat
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPasteOpen(true)}
                  className="h-9 text-xs gap-1.5 rounded-xl border-slate-200 dark:border-slate-700"
                >
                  <ClipboardPaste className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Paste Teks / CSV
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAiOpen(true)}
                  className="h-9 text-xs gap-1.5 rounded-xl border-purple-200 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 bg-purple-50/50 dark:bg-purple-500/10 hover:bg-purple-100/60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Soal AI
                </Button>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSaveConfig}
                  className="h-9 bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl text-xs"
                >
                  {isSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Simpan Paket ({selectedIds.length})
                </Button>
              </div>
            </div>

            {savedMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 text-xs text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{savedMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              {allQuestions.map((q) => {
                const isChecked = selectedIds.includes(q.id);
                return (
                  <label
                    key={q.id}
                    className={`flex items-start gap-3 py-3 px-3.5 rounded-xl cursor-pointer transition-colors border ${
                      isChecked
                        ? "bg-blue-50/70 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/40"
                        : "border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleQuestion(q.id)}
                      className="mt-1 rounded border-slate-300 dark:border-slate-600 text-blue-600"
                    />
                    <div className="flex-1 space-y-1 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-500/30"
                        >
                          {q.question_type}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30"
                        >
                          {q.points} Poin
                        </Badge>
                        <span className="text-slate-500 dark:text-slate-400">
                          • Tingkat {q.grade_level}
                        </span>
                      </div>
                      <p
                        dir={q.is_rtl ? "rtl" : "ltr"}
                        className="font-semibold text-slate-900 dark:text-slate-100 leading-relaxed"
                      >
                        {q.question_text}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: HASIL & KOREKSI */}
        <TabsContent value="results">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                    <th className="py-3.5 px-5">Nama Siswa & NIS</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Pindah Tab</th>
                    <th className="py-3.5 px-4">Skor Otomatis</th>
                    <th className="py-3.5 px-4">Skor Esai</th>
                    <th className="py-3.5 px-4">Total Skor</th>
                    <th className="py-3.5 px-5 text-right">Koreksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {attempts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        Belum ada siswa yang mengerjakan paket ujian ini.
                      </td>
                    </tr>
                  ) : (
                    attempts.map((att) => (
                      <tr key={att.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{att.student_name}</p>
                          <p className="text-[11px] font-mono text-slate-400">
                            NIS: {att.student_nis}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant="outline"
                            className={
                              att.status === "submitted"
                                ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/35"
                                : "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/35"
                            }
                          >
                            {att.status === "submitted" ? "Selesai" : "Mengerjakan"}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4">
                          {att.tab_switch_count > 0 ? (
                            <Badge
                              variant="outline"
                              className="bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/35 gap-1"
                            >
                              <AlertTriangle className="w-3 h-3" />
                              {att.tab_switch_count}x
                            </Badge>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">0x (Aman)</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-800 dark:text-slate-200">{att.auto_score}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-800 dark:text-slate-200">{att.manual_score}</td>
                        <td className="py-3.5 px-4 font-bold text-blue-700 dark:text-blue-400 text-sm">
                          {att.total_score}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {essayQuestions.length > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openGradingModal(att)}
                              className="h-8 text-xs gap-1"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Koreksi Esai
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal 1: + Buat Soal Cepat */}
      {quickOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Buat Soal Cepat (Otomatis Masuk Paket)
              </h3>
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleQuickCreate} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Tipe</label>
                  <select
                    value={qType}
                    onChange={(e) => setQType(e.target.value as QuestionType)}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 px-2.5 text-xs"
                  >
                    <option value="PG">Pilihan Ganda</option>
                    <option value="BS">Benar / Salah</option>
                    <option value="ISIAN">Isian Singkat</option>
                    <option value="ESAI">Esai</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Poin</label>
                  <Input
                    type="number"
                    min={1}
                    value={qPoints}
                    onChange={(e) => setQPoints(Number(e.target.value))}
                    className="h-9"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={qRtl}
                      onChange={(e) => setQRtl(e.target.checked)}
                    />
                    Teks Arab (RTL)
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Pertanyaan *
                </label>
                <textarea
                  required
                  rows={3}
                  dir={qRtl ? "rtl" : "ltr"}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Tulis pertanyaan..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 p-2.5 text-xs"
                />
              </div>

              {qType === "PG" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <Input placeholder="Opsi A" value={optA} onChange={(e) => setOptA(e.target.value)} required />
                  <Input placeholder="Opsi B" value={optB} onChange={(e) => setOptB(e.target.value)} required />
                  <Input placeholder="Opsi C" value={optC} onChange={(e) => setOptC(e.target.value)} required />
                  <Input placeholder="Opsi D" value={optD} onChange={(e) => setOptD(e.target.value)} required />
                  <div className="col-span-2">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Kunci Jawaban
                    </label>
                    <select
                      value={qKey}
                      onChange={(e) => setQKey(e.target.value)}
                      className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 px-2.5 text-xs"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </div>
                </div>
              )}

              {qType === "BS" && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kunci Jawaban
                  </label>
                  <select
                    value={qKey === "Salah" ? "Salah" : "Benar"}
                    onChange={(e) => setQKey(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 px-2.5 text-xs"
                  >
                    <option value="Benar">Benar</option>
                    <option value="Salah">Salah</option>
                  </select>
                </div>
              )}

              {qType === "ISIAN" && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kunci Jawaban Singkat *
                  </label>
                  <Input
                    required
                    value={qShort}
                    onChange={(e) => setQShort(e.target.value)}
                    placeholder="Contoh: Jakarta"
                  />
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setQuickOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={isAddingQuick} className="bg-blue-600 hover:bg-blue-700 text-white">
                  {isAddingQuick && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Simpan & Masukkan Paket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Paste Teks / Impor CSV */}
      {pasteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Paste Teks Word / Impor CSV ke Paket
              </h3>
              <button
                type="button"
                onClick={() => setPasteOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePasteImport} className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="text-slate-500 dark:text-slate-400">
                  Tempel soal bernomor dari Word atau unggah file CSV:
                </p>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer font-semibold">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih File CSV
                  <input type="file" accept=".csv,.txt" onChange={handleCsvFile} className="hidden" />
                </label>
              </div>

              <textarea
                rows={9}
                required
                value={pasteRaw}
                onChange={(e) => setPasteRaw(e.target.value)}
                placeholder={`Contoh format teks:\n1. Ibu kota Indonesia adalah...\nA. Bandung\nB. Jakarta\nC. Surabaya\nD. Medan\nKunci: B\n\nAtau format CSV:\nPG;Ibu kota Indonesia?;Bandung;Jakarta;Surabaya;Medan;B;10`}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 p-3 font-mono text-xs"
              />

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setPasteOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={isAddingPaste} className="bg-amber-600 hover:bg-amber-700 text-white">
                  {isAddingPaste && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Parse & Masukkan Paket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Generate Soal AI */}
      {aiOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Generate Soal Otomatis dengan AI
              </h3>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleGenerateAi} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mata Pelajaran
                </label>
                <Input value={aiSubject} onChange={(e) => setAiSubject(e.target.value)} required />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Topik / Materi Pokok *
                </label>
                <Input
                  required
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Contoh: Pecahan Senilai atau Hukum Tajwid Nun Mati"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jumlah Soal
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={aiCount}
                    onChange={(e) => setAiCount(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tipe Soal
                  </label>
                  <select
                    value={aiType}
                    onChange={(e) => setAiType(e.target.value as QuestionType)}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/70 px-2.5 text-xs"
                  >
                    <option value="PG">Pilihan Ganda</option>
                    <option value="BS">Benar / Salah</option>
                    <option value="ISIAN">Isian Singkat</option>
                    <option value="ESAI">Esai</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setAiOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isGeneratingAi}
                  className="bg-purple-600 hover:bg-purple-700 text-white gap-1.5"
                >
                  {isGeneratingAi ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Generate & Masukkan Paket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Koreksi Esai */}
      {gradingAttempt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Koreksi Jawaban Esai — {gradingAttempt.student_name}
                </h3>
                <p className="text-[11px] text-slate-400">NIS: {gradingAttempt.student_nis}</p>
              </div>
              <button
                type="button"
                onClick={() => setGradingAttempt(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto text-xs">
              {essayQuestions.map((eq, i) => {
                const ans = (answersByAttempt[gradingAttempt.id] || []).find(
                  (a) => a.question_id === eq.id
                );
                return (
                  <div
                    key={eq.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 bg-slate-50/60 dark:bg-slate-950/50"
                  >
                    <p className="font-bold text-slate-900 dark:text-slate-100">
                      Esai #{i + 1} (Maks. {eq.points} Poin): {eq.question_text}
                    </p>
                    <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-3 text-slate-700 dark:text-slate-200">
                      {ans?.answer_text || (
                        <span className="italic text-slate-400">Tidak dijawab</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Berikan Skor:</span>
                      <Input
                        type="number"
                        min={0}
                        max={eq.points}
                        value={essayScores[eq.id] || 0}
                        onChange={(e) =>
                          setEssayScores((prev) => ({
                            ...prev,
                            [eq.id]: Number(e.target.value),
                          }))
                        }
                        className="h-8 w-24 font-mono text-center"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2 bg-slate-50/70 dark:bg-slate-950/60">
              <Button type="button" variant="outline" onClick={() => setGradingAttempt(null)}>
                Batal
              </Button>
              <Button
                type="button"
                disabled={isGrading}
                onClick={handleSaveGrades}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isGrading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Nilai Esai"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
