"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Clock,
  GraduationCap,
  KeyRound,
  User,
  AlertTriangle,
  CheckCircle2,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  Loader2,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { UpgradedCbtExam, UpgradedCbtQuestion } from "@/lib/cbt/types";
import {
  autoSaveExamAnswer,
  startStudentExamAttempt,
  submitStudentExam,
} from "@/lib/cbt/actions";

type SafeQuestion = Omit<UpgradedCbtQuestion, "correct_answer" | "short_answer">;

interface StudentExamPortalProps {
  exam: UpgradedCbtExam;
  questions: SafeQuestion[];
}

export function StudentExamPortal({ exam, questions }: StudentExamPortalProps) {
  const [stage, setStage] = useState<"gate" | "exam" | "done">("gate");
  const [studentName, setStudentName] = useState("");
  const [studentNis, setStudentNis] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [gateError, setGateError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const [attemptId, setAttemptId] = useState<string>("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<
    Record<string, { answer_text: string; is_flagged: boolean }>
  >({});
  const [secondsLeft, setSecondsLeft] = useState(exam.duration_minutes * 60);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [tabWarning, setTabWarning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultScore, setResultScore] = useState<{
    auto_score: number;
    max_auto_score: number;
    correct_count: number;
    auto_question_count: number;
    essay_count: number;
  } | null>(null);

  const handleFinalSubmit = useCallback(
    async (isAuto = false) => {
      if (isSubmitting || stage === "done") return;
      if (
        !isAuto &&
        !confirm("Kumpulkan seluruh jawaban ujian sekarang? Jawaban tidak dapat diubah setelah dikumpulkan.")
      ) {
        return;
      }

      setIsSubmitting(true);
      const res = await submitStudentExam({
        attempt_id: attemptId,
        exam_id: exam.id,
        answers,
        tab_switch_count: tabSwitchCount,
      });
      setIsSubmitting(false);
      setResultScore({
        auto_score: res.auto_score,
        max_auto_score: res.max_auto_score,
        correct_count: res.correct_count,
        auto_question_count: res.auto_question_count,
        essay_count: res.essay_count,
      });
      setStage("done");
    },
    [isSubmitting, stage, attemptId, exam.id, answers, tabSwitchCount]
  );

  // Countdown timer
  useEffect(() => {
    if (stage !== "exam") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinalSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [stage, handleFinalSubmit]);

  // Anti-cheat tab switch detector
  useEffect(() => {
    if (stage !== "exam") return;
    const onVisibility = () => {
      if (document.hidden) {
        setTabSwitchCount((c) => c + 1);
        setTabWarning(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stage]);

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    if (!studentName.trim() || !studentNis.trim() || !tokenInput.trim()) {
      setGateError("Nama, NIS, dan Token Ujian wajib diisi.");
      return;
    }

    setIsStarting(true);
    const res = await startStudentExamAttempt({
      exam_id: exam.id,
      school_id: exam.school_id,
      student_name: studentName,
      student_nis: studentNis,
      token_input: tokenInput,
      expected_token: exam.exam_token,
    });
    setIsStarting(false);

    if (!res.success || !res.attemptId) {
      setGateError(res.error || "Gagal memulai ujian.");
      return;
    }

    setAttemptId(res.attemptId);
    setStage("exam");
  };

  const currentQuestion = questions[currentIndex];

  const saveAndMove = async (nextIndex: number) => {
    if (currentQuestion && attemptId) {
      const curAns = answers[currentQuestion.id] || {
        answer_text: "",
        is_flagged: false,
      };
      autoSaveExamAnswer({
        attempt_id: attemptId,
        question_id: currentQuestion.id,
        answer_text: curAns.answer_text,
        is_flagged: curAns.is_flagged,
        tab_switch_count: tabSwitchCount,
      });
    }
    setCurrentIndex(nextIndex);
  };

  const updateAnswer = (qId: string, answerText: string) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        answer_text: answerText,
        is_flagged: prev[qId]?.is_flagged || false,
      },
    }));
  };

  const toggleFlag = (qId: string) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: {
        answer_text: prev[qId]?.answer_text || "",
        is_flagged: !(prev[qId]?.is_flagged || false),
      },
    }));
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // =========================================================================
  // STAGE 1: GERBANG MASUK UJIAN
  // =========================================================================
  if (stage === "gate") {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-lg p-7 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-md">
              <GraduationCap className="w-7 h-7" />
            </div>
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              Portal Ujian CBT Siswa • {exam.exam_code}
            </Badge>
            <h1 className="text-xl font-bold text-slate-900">{exam.title}</h1>
            <p className="text-xs text-slate-500">
              {questions.length} Soal • Durasi {exam.duration_minutes} Menit
            </p>
          </div>

          {exam.status !== "published" ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 text-center font-medium">
              Paket ujian ini masih berstatus Draft dan belum dibuka untuk siswa.
            </div>
          ) : (
            <form onSubmit={handleStartExam} className="space-y-4">
              {gateError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {gateError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap Siswa *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Masukkan nama lengkap Anda"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  NIS / Nomor Peserta *
                </label>
                <Input
                  value={studentNis}
                  onChange={(e) => setStudentNis(e.target.value)}
                  placeholder="Contoh: 202601001"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Token Ujian *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="Masukkan token dari pengawas"
                    className="pl-9 font-mono"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isStarting}
                className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold"
              >
                {isStarting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Mulai Mengerjakan Ujian"
                )}
              </Button>
            </form>
          )}
        </div>
      </main>
    );
  }

  // =========================================================================
  // STAGE 3: SELESAI UJIAN
  // =========================================================================
  if (stage === "done") {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Ujian Telah Dikumpulkan!
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Terima kasih, <strong>{studentName}</strong> ({studentNis}). Jawaban Anda telah tersimpan ke sistem.
            </p>
          </div>

          {exam.show_score_immediately && resultScore && (
            <div className="rounded-2xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/35 p-5 space-y-2.5">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase">
                Rincian Hasil Penilaian Otomatis
              </p>
              <p className="text-4xl font-extrabold text-blue-900 dark:text-slate-100">
                {resultScore.auto_score}
                <span className="text-base font-medium text-blue-600 dark:text-blue-400">
                  {" "}
                  / {resultScore.max_auto_score}
                </span>
              </p>
              <div className="flex items-center justify-center gap-3 text-xs text-blue-800 dark:text-slate-300 pt-1">
                <span>
                  Benar: <strong>{resultScore.correct_count}</strong> / {resultScore.auto_question_count} soal
                </span>
                {resultScore.essay_count > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-amber-700 dark:text-amber-400 font-medium">
                      {resultScore.essay_count} Esai menunggu koreksi guru
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-400">
            Catatan pengawas: Perpindahan tab terdeteksi {tabSwitchCount} kali.
          </p>

          <div className="pt-2 space-y-2">
            <Link
              href="/login"
              className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Home className="w-4 h-4" />
              Selesai & Kembali ke Beranda
            </Link>
            <button
              type="button"
              onClick={() => {
                setStage("gate");
                setAnswers({});
                setResultScore(null);
                setTabSwitchCount(0);
              }}
              className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Kembali ke Gerbang Ujian
            </button>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // STAGE 2: RUANG UJIAN AKTIF (TANPA SIDEBAR ADMIN)
  // =========================================================================
  const curState = currentQuestion
    ? answers[currentQuestion.id] || { answer_text: "", is_flagged: false }
    : { answer_text: "", is_flagged: false };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Exam Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 truncate">{exam.title}</h1>
            <p className="text-[11px] text-slate-500 truncate">
              {studentName} • NIS: {studentNis}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {tabSwitchCount > 0 && (
            <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Pindah Tab: {tabSwitchCount}x
            </Badge>
          )}

          <div
            className={`px-3.5 py-1.5 rounded-xl border font-mono text-sm font-bold flex items-center gap-1.5 ${
              secondsLeft <= 120
                ? "bg-rose-50 border-rose-200 text-rose-700 animate-pulse"
                : "bg-slate-900 border-slate-900 text-white"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>
        </div>
      </header>

      {/* Anti-Cheat Banner */}
      {tabWarning && (
        <div className="bg-rose-600 text-white px-6 py-2.5 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Peringatan: Anda terdeteksi keluar dari tab ujian ({tabSwitchCount}x). Aktivitas ini tercatat untuk pengawas.
          </span>
          <button
            type="button"
            onClick={() => setTabWarning(false)}
            className="underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Main Exam Content */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question Card */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-6 shadow-2xs">
          {currentQuestion && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Badge className="bg-blue-600 text-white">
                    Soal No. {currentIndex + 1} / {questions.length}
                  </Badge>
                  <Badge variant="outline">{currentQuestion.question_type}</Badge>
                  <span className="text-xs text-slate-400">
                    ({currentQuestion.points} Poin)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleFlag(currentQuestion.id)}
                  className={`px-3 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    curState.is_flagged
                      ? "bg-amber-100 border-amber-300 text-amber-800"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {curState.is_flagged ? "Ditandai Ragu-ragu" : "Tandai Ragu-ragu"}
                </button>
              </div>

              <p
                dir={currentQuestion.is_rtl ? "rtl" : "ltr"}
                className={`text-slate-900 font-semibold leading-relaxed ${
                  currentQuestion.is_rtl ? "text-2xl font-serif leading-loose" : "text-base"
                }`}
              >
                {currentQuestion.question_text}
              </p>

              {/* Answer Input by Question Type */}
              {currentQuestion.question_type === "PG" && (
                <div className="space-y-2.5 pt-2">
                  {(
                    [
                      { key: "A", val: currentQuestion.option_a },
                      { key: "B", val: currentQuestion.option_b },
                      { key: "C", val: currentQuestion.option_c },
                      { key: "D", val: currentQuestion.option_d },
                    ] as const
                  ).map((opt) => {
                    const selected = curState.answer_text === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => updateAnswer(currentQuestion.id, opt.key)}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex items-center gap-3 cursor-pointer ${
                          selected
                            ? "bg-blue-50 border-blue-500 text-blue-900 font-semibold shadow-2xs"
                            : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                            selected
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="text-sm">{opt.val}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQuestion.question_type === "BS" && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {["Benar", "Salah"].map((val) => {
                    const selected = curState.answer_text === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => updateAnswer(currentQuestion.id, val)}
                        className={`p-4 rounded-xl border font-bold text-sm cursor-pointer transition-all ${
                          selected
                            ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQuestion.question_type === "ISIAN" && (
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Jawaban Singkat Anda:
                  </label>
                  <Input
                    value={curState.answer_text}
                    onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                    placeholder="Ketik jawaban singkat Anda di sini..."
                    className="h-11 text-sm"
                  />
                </div>
              )}

              {currentQuestion.question_type === "ESAI" && (
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Uraian Jawaban Esai Anda:
                  </label>
                  <textarea
                    value={curState.answer_text}
                    onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                    rows={5}
                    placeholder="Tuliskan jawaban esai Anda secara lengkap..."
                    className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={currentIndex === 0}
              onClick={() => saveAndMove(currentIndex - 1)}
              className="gap-1.5 rounded-xl"
            >
              <ChevronLeft className="w-4 h-4" />
              Sebelumnya
            </Button>

            {currentIndex < questions.length - 1 ? (
              <Button
                type="button"
                onClick={() => saveAndMove(currentIndex + 1)}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
              >
                Selanjutnya
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleFinalSubmit(false)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Kumpulkan Ujian
              </Button>
            )}
          </div>
        </div>

        {/* Navigation Grid Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-5 h-fit shadow-2xs">
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Navigasi Nomor Soal
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const st = answers[q.id];
                const isCurrent = idx === currentIndex;
                const isFlagged = st?.is_flagged;
                const isAnswered = Boolean(st?.answer_text && st.answer_text.trim() !== "");

                let colorClass = "bg-slate-100 text-slate-600 border-slate-200";
                if (isFlagged) {
                  colorClass = "bg-amber-400 text-amber-950 border-amber-500 font-bold";
                } else if (isAnswered) {
                  colorClass = "bg-emerald-500 text-white border-emerald-600 font-bold";
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => saveAndMove(idx)}
                    className={`h-9 rounded-lg border text-xs font-mono cursor-pointer transition-all ${colorClass} ${
                      isCurrent ? "ring-2 ring-blue-600 ring-offset-1" : ""
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 space-y-1.5 text-[11px] text-slate-500">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" />
                <span>Sudah Dijawab</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-amber-400 inline-block" />
                <span>Ragu-ragu</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-slate-200 inline-block" />
                <span>Belum Dijawab</span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleFinalSubmit(false)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl"
          >
            <Send className="w-4 h-4" />
            Selesai & Kumpulkan
          </Button>
        </div>
      </div>
    </div>
  );
}
