"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { Subject } from "@/lib/academic/types";
import { FALLBACK_SUBJECTS } from "@/lib/academic/fallback-data";
import {
  CbtAttemptAnswer,
  CbtAttemptRecord,
  QuestionType,
  UpgradedCbtExam,
  UpgradedCbtQuestion,
} from "./types";
import { FALLBACK_UPGRADED_EXAMS, FALLBACK_UPGRADED_QUESTIONS } from "./fallback-data";

async function getTargetSchoolId(schoolId?: string): Promise<string> {
  if (schoolId) return schoolId;
  try {
    const cookieStore = await cookies();
    const val = cookieStore.get("active_school_id")?.value;
    if (val) return val;
  } catch {
    // Ignore
  }
  return INITIAL_SCHOOLS[0].id;
}

// =========================================================================
// 1. BANK SOAL (4 TIPE + RTL + CSV IMPORT)
// =========================================================================
export async function getUpgradedQuestionsContext(schoolId?: string): Promise<{
  subjects: Subject[];
  questions: UpgradedCbtQuestion[];
  stats: {
    total: number;
    pg: number;
    bs: number;
    isian: number;
    esai: number;
  };
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbSubjects }, { data: dbQuestions }] = await Promise.all([
      supabase
        .from("subjects")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("cbt_questions")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("created_at", { ascending: false }),
    ]);

    const subjects: Subject[] =
      dbSubjects && dbSubjects.length > 0
        ? (dbSubjects as Subject[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_SUBJECTS
        : [];
    const subjMap = new Map(subjects.map((s) => [s.id, s]));

    const questions: UpgradedCbtQuestion[] =
      dbQuestions && dbQuestions.length > 0
        ? (dbQuestions as UpgradedCbtQuestion[]).map((q) => ({
            ...q,
            question_type: q.question_type || "PG",
            points: q.points || 10,
            is_rtl: Boolean(q.is_rtl),
            subject: q.subject_id ? subjMap.get(q.subject_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_UPGRADED_QUESTIONS
        : [];

    const stats = {
      total: questions.length,
      pg: questions.filter((q) => q.question_type === "PG").length,
      bs: questions.filter((q) => q.question_type === "BS").length,
      isian: questions.filter((q) => q.question_type === "ISIAN").length,
      esai: questions.filter((q) => q.question_type === "ESAI").length,
    };

    return { subjects, questions, stats };
  } catch {
    const questions = FALLBACK_UPGRADED_QUESTIONS;
    return {
      subjects: FALLBACK_SUBJECTS,
      questions,
      stats: {
        total: questions.length,
        pg: questions.filter((q) => q.question_type === "PG").length,
        bs: questions.filter((q) => q.question_type === "BS").length,
        isian: questions.filter((q) => q.question_type === "ISIAN").length,
        esai: questions.filter((q) => q.question_type === "ESAI").length,
      },
    };
  }
}

export async function saveUpgradedQuestion(payload: {
  id?: string;
  school_id?: string;
  subject_id?: string | null;
  grade_level: number;
  question_type: QuestionType;
  points: number;
  is_rtl: boolean;
  question_text: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_answer: string;
  short_answer?: string;
  difficulty: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      subject_id: payload.subject_id || null,
      grade_level: Number(payload.grade_level) || 1,
      question_type: payload.question_type,
      points: Number(payload.points) || 10,
      is_rtl: Boolean(payload.is_rtl),
      question_text: payload.question_text.trim(),
      option_a: payload.question_type === "PG" ? payload.option_a?.trim() || "" : payload.question_type === "BS" ? "Benar" : null,
      option_b: payload.question_type === "PG" ? payload.option_b?.trim() || "" : payload.question_type === "BS" ? "Salah" : null,
      option_c: payload.question_type === "PG" ? payload.option_c?.trim() || "" : null,
      option_d: payload.question_type === "PG" ? payload.option_d?.trim() || "" : null,
      correct_answer: payload.correct_answer.trim(),
      short_answer:
        payload.question_type === "ISIAN" || payload.question_type === "BS"
          ? payload.short_answer?.trim() || payload.correct_answer.trim()
          : null,
      difficulty: payload.difficulty,
    };

    if (payload.id) {
      const { error } = await supabase
        .from("cbt_questions")
        .update(row)
        .eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("cbt_questions").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/cbt/questions");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan soal",
    };
  }
}

export async function importCbtQuestionsBatch(payload: {
  school_id?: string;
  subject_id?: string | null;
  rows: {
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
  }[];
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const records = payload.rows.map((r) => ({
      school_id: targetSchoolId,
      subject_id: payload.subject_id || null,
      grade_level: Number(r.grade_level) || 1,
      question_type: (r.question_type || "PG").toUpperCase(),
      difficulty: r.difficulty || "Sedang",
      points: Number(r.points) || 10,
      is_rtl: false,
      question_text: r.question_text.trim(),
      option_a: r.option_a?.trim() || null,
      option_b: r.option_b?.trim() || null,
      option_c: r.option_c?.trim() || null,
      option_d: r.option_d?.trim() || null,
      correct_answer: r.correct_answer.trim(),
      short_answer: r.question_type === "ISIAN" ? r.correct_answer.trim() : null,
    }));

    const { error } = await supabase.from("cbt_questions").insert(records);
    if (error) return { success: false, error: error.message };

    revalidatePath("/cbt/questions");
    return { success: true, count: records.length };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengimpor CSV",
    };
  }
}

// =========================================================================
// 2. PAKET UJIAN & KELOLA PAKET (/cbt/exams, /cbt/exams/[id])
// =========================================================================
export async function getUpgradedExamsContext(schoolId?: string): Promise<{
  subjects: Subject[];
  exams: UpgradedCbtExam[];
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbSubjects }, { data: dbExams }] = await Promise.all([
      supabase
        .from("subjects")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("cbt_exams")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("created_at", { ascending: false }),
    ]);

    const subjects: Subject[] =
      dbSubjects && dbSubjects.length > 0
        ? (dbSubjects as Subject[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_SUBJECTS
        : [];
    const subjMap = new Map(subjects.map((s) => [s.id, s]));

    const exams: UpgradedCbtExam[] =
      dbExams && dbExams.length > 0
        ? (dbExams as UpgradedCbtExam[]).map((e) => ({
            ...e,
            exam_code: e.exam_code || `UJIAN-${e.id.slice(0, 6).toUpperCase()}`,
            exam_token: e.exam_token || "123456",
            target_group: e.target_group || "Per Kelas",
            subject: e.subject_id ? subjMap.get(e.subject_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_UPGRADED_EXAMS
        : [];

    return { subjects, exams };
  } catch {
    return { subjects: FALLBACK_SUBJECTS, exams: FALLBACK_UPGRADED_EXAMS };
  }
}

export async function saveUpgradedExam(payload: {
  id?: string;
  school_id?: string;
  subject_id?: string | null;
  title: string;
  exam_type: string;
  target_group: string;
  grade_level: number;
  duration_minutes: number;
  exam_code?: string;
  exam_token: string;
  status: "draft" | "published";
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  const cleanCode =
    payload.exam_code?.trim().toUpperCase().replace(/\s+/g, "-") ||
    `CBT-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    const row = {
      school_id: targetSchoolId,
      subject_id: payload.subject_id || null,
      title: payload.title.trim(),
      exam_type: payload.exam_type,
      target_group: payload.target_group,
      grade_level: Number(payload.grade_level) || 1,
      duration_minutes: Number(payload.duration_minutes) || 60,
      exam_code: cleanCode,
      exam_token: payload.exam_token.trim() || "123456",
      status: payload.status,
    };

    if (payload.id) {
      const { error } = await supabase.from("cbt_exams").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase
        .from("cbt_exams")
        .insert({ ...row, total_questions: 0, participant_count: 0 });
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/cbt/exams");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan paket ujian",
    };
  }
}

export async function getExamManageContext(
  examId: string,
  schoolId?: string
): Promise<{
  exam: UpgradedCbtExam | null;
  allQuestions: UpgradedCbtQuestion[];
  selectedQuestionIds: string[];
  attempts: CbtAttemptRecord[];
  answersByAttempt: Record<string, CbtAttemptAnswer[]>;
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbExam }, { data: dbAllQ }, { data: dbSelected }, { data: dbAttempts }] =
      await Promise.all([
        supabase.from("cbt_exams").select("*").eq("id", examId).single(),
        supabase
          .from("cbt_questions")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("created_at", { ascending: false }),
        supabase
          .from("cbt_exam_questions")
          .select("question_id")
          .eq("exam_id", examId),
        supabase
          .from("cbt_attempts")
          .select("*")
          .eq("exam_id", examId)
          .order("started_at", { ascending: false }),
      ]);

    const allQuestions =
      dbAllQ && dbAllQ.length > 0
        ? (dbAllQ as UpgradedCbtQuestion[])
        : FALLBACK_UPGRADED_QUESTIONS;

    const attempts = (dbAttempts as CbtAttemptRecord[]) || [];
    const answersByAttempt: Record<string, CbtAttemptAnswer[]> = {};

    if (attempts.length > 0) {
      const { data: dbAns } = await supabase
        .from("cbt_attempt_answers")
        .select("*")
        .in(
          "attempt_id",
          attempts.map((a) => a.id)
        );
      for (const ans of (dbAns as CbtAttemptAnswer[]) || []) {
        if (!answersByAttempt[ans.attempt_id]) answersByAttempt[ans.attempt_id] = [];
        answersByAttempt[ans.attempt_id].push(ans);
      }
    }

    const exam = dbExam
      ? (dbExam as UpgradedCbtExam)
      : FALLBACK_UPGRADED_EXAMS.find((e) => e.id === examId) || null;

    return {
      exam,
      allQuestions,
      selectedQuestionIds: (dbSelected || []).map((r) => r.question_id),
      attempts,
      answersByAttempt,
    };
  } catch {
    return {
      exam: FALLBACK_UPGRADED_EXAMS.find((e) => e.id === examId) || null,
      allQuestions: FALLBACK_UPGRADED_QUESTIONS,
      selectedQuestionIds: FALLBACK_UPGRADED_QUESTIONS.map((q) => q.id),
      attempts: [],
      answersByAttempt: {},
    };
  }
}

export async function syncExamQuestionsAndSettings(payload: {
  exam_id: string;
  question_ids: string[];
  shuffle_questions: boolean;
  shuffle_options: boolean;
  show_score_immediately: boolean;
  exam_token: string;
}) {
  const supabase = await createClient();
  try {
    await supabase.from("cbt_exam_questions").delete().eq("exam_id", payload.exam_id);

    if (payload.question_ids.length > 0) {
      const rows = payload.question_ids.map((qid, i) => ({
        exam_id: payload.exam_id,
        question_id: qid,
        sort_order: i + 1,
      }));
      await supabase.from("cbt_exam_questions").insert(rows);
    }

    await supabase
      .from("cbt_exams")
      .update({
        total_questions: payload.question_ids.length,
        shuffle_questions: payload.shuffle_questions,
        shuffle_options: payload.shuffle_options,
        show_score_immediately: payload.show_score_immediately,
        exam_token: payload.exam_token.trim() || "123456",
      })
      .eq("id", payload.exam_id);

    revalidatePath(`/cbt/exams/${payload.exam_id}`);
    revalidatePath("/cbt/exams");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui soal paket",
    };
  }
}

export async function gradeEssayManual(payload: {
  attempt_id: string;
  question_id: string;
  awarded_points: number;
  exam_id: string;
}) {
  const supabase = await createClient();
  try {
    await supabase.from("cbt_attempt_answers").upsert(
      {
        attempt_id: payload.attempt_id,
        question_id: payload.question_id,
        awarded_points: Number(payload.awarded_points) || 0,
        is_correct: Number(payload.awarded_points) > 0,
      },
      { onConflict: "attempt_id,question_id" }
    );

    const { data: allAns } = await supabase
      .from("cbt_attempt_answers")
      .select("awarded_points, question_id")
      .eq("attempt_id", payload.attempt_id);

    const { data: attempt } = await supabase
      .from("cbt_attempts")
      .select("auto_score")
      .eq("id", payload.attempt_id)
      .single();

    const totalSum = (allAns || []).reduce((s, a) => s + Number(a.awarded_points || 0), 0);
    const autoScore = Number(attempt?.auto_score || 0);
    const manualScore = Math.max(0, totalSum - autoScore);

    await supabase
      .from("cbt_attempts")
      .update({
        manual_score: manualScore,
        total_score: totalSum,
      })
      .eq("id", payload.attempt_id);

    revalidatePath(`/cbt/exams/${payload.exam_id}`);
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan nilai esai",
    };
  }
}

// =========================================================================
// 3. PORTAL UJIAN SISWA (/exam/[code])
// =========================================================================
export async function getPublicExamByCode(code: string): Promise<{
  exam: UpgradedCbtExam | null;
  questions: Omit<UpgradedCbtQuestion, "correct_answer" | "short_answer">[];
}> {
  await connection();
  const cleanCode = code.trim().toUpperCase();
  const supabase = await createClient();

  try {
    const { data: dbExam } = await supabase
      .from("cbt_exams")
      .select("*")
      .eq("exam_code", cleanCode)
      .single();

    if (dbExam) {
      const { data: links } = await supabase
        .from("cbt_exam_questions")
        .select("question_id, sort_order")
        .eq("exam_id", dbExam.id)
        .order("sort_order", { ascending: true });

      const qIds = (links || []).map((l) => l.question_id);
      let questions: UpgradedCbtQuestion[] = [];
      if (qIds.length > 0) {
        const { data: dbQs } = await supabase
          .from("cbt_questions")
          .select("*")
          .in("id", qIds);
        const qMap = new Map(((dbQs as UpgradedCbtQuestion[]) || []).map((q) => [q.id, q]));
        questions = qIds
          .map((id) => qMap.get(id))
          .filter((q): q is UpgradedCbtQuestion => Boolean(q));
      }

      // Strip answer keys before sending to student client
      const safeQuestions = questions.map(
        ({ correct_answer: _c, short_answer: _s, ...rest }) => rest
      );

      return { exam: dbExam as UpgradedCbtExam, questions: safeQuestions };
    }
  } catch {
    // Fallback
  }

  const fallbackExam =
    FALLBACK_UPGRADED_EXAMS.find((e) => e.exam_code === cleanCode) || null;
  if (!fallbackExam) return { exam: null, questions: [] };

  const safeFallback = FALLBACK_UPGRADED_QUESTIONS.map(
    ({ correct_answer: _c, short_answer: _s, ...rest }) => rest
  );
  return { exam: fallbackExam, questions: safeFallback };
}

export async function startStudentExamAttempt(payload: {
  exam_id: string;
  school_id: string;
  student_name: string;
  student_nis: string;
  token_input: string;
  expected_token: string;
}): Promise<{ success: boolean; attemptId?: string; error?: string }> {
  if (payload.token_input.trim().toUpperCase() !== payload.expected_token.trim().toUpperCase()) {
    return {
      success: false,
      error: "Token ujian tidak valid. Periksa kembali token dari pengawas.",
    };
  }

  const supabase = await createClient();
  try {
    const { data, error } = await supabase
      .from("cbt_attempts")
      .insert({
        exam_id: payload.exam_id,
        school_id: payload.school_id,
        student_name: payload.student_name.trim(),
        student_nis: payload.student_nis.trim(),
        status: "in_progress",
      })
      .select("id")
      .single();

    if (error || !data) {
      return {
        success: true,
        attemptId: `local-${Date.now()}`,
      };
    }

    return { success: true, attemptId: data.id };
  } catch {
    return { success: true, attemptId: `local-${Date.now()}` };
  }
}

export async function autoSaveExamAnswer(payload: {
  attempt_id: string;
  question_id: string;
  answer_text: string;
  is_flagged: boolean;
  tab_switch_count: number;
}) {
  if (payload.attempt_id.startsWith("local-")) return { success: true };

  const supabase = await createClient();
  try {
    await Promise.all([
      supabase.from("cbt_attempt_answers").upsert(
        {
          attempt_id: payload.attempt_id,
          question_id: payload.question_id,
          answer_text: payload.answer_text,
          is_flagged: payload.is_flagged,
        },
        { onConflict: "attempt_id,question_id" }
      ),
      supabase
        .from("cbt_attempts")
        .update({ tab_switch_count: payload.tab_switch_count })
        .eq("id", payload.attempt_id),
    ]);
    return { success: true };
  } catch {
    return { success: false };
  }
}

function normalizeBsAnswer(val: string): string {
  const v = val.trim().toLowerCase();
  if (v === "a" || v === "benar" || v === "true" || v === "b") {
    if (v === "b") return "salah";
    return "benar";
  }
  if (v === "salah" || v === "false") return "salah";
  return v;
}

export async function submitStudentExam(payload: {
  attempt_id: string;
  exam_id: string;
  answers: Record<string, { answer_text: string; is_flagged: boolean }>;
  tab_switch_count: number;
}): Promise<{
  success: boolean;
  auto_score: number;
  max_auto_score: number;
  correct_count: number;
  auto_question_count: number;
  essay_count: number;
}> {
  await connection();
  const supabase = await createClient();
  let autoScore = 0;
  let maxAutoScore = 0;
  let correctCount = 0;
  let autoQuestionCount = 0;
  let essayCount = 0;

  try {
    const { data: links } = await supabase
      .from("cbt_exam_questions")
      .select("question_id")
      .eq("exam_id", payload.exam_id);
    const qIds = (links || []).map((l) => l.question_id);

    let questions: UpgradedCbtQuestion[] = FALLBACK_UPGRADED_QUESTIONS;
    if (qIds.length > 0) {
      const { data: dbQs } = await supabase
        .from("cbt_questions")
        .select("*")
        .in("id", qIds);
      if (dbQs && dbQs.length > 0) questions = dbQs as UpgradedCbtQuestion[];
    }

    const gradedRows = questions.map((q) => {
      const ans = payload.answers[q.id]?.answer_text || "";
      const ansNorm = ans.trim().toLowerCase();
      const flagged = payload.answers[q.id]?.is_flagged || false;
      const ptsValue = Number(q.points) || 10;
      let isCorrect = false;
      let pts = 0;

      if (q.question_type === "ESAI") {
        essayCount += 1;
      } else {
        autoQuestionCount += 1;
        maxAutoScore += ptsValue;

        if (q.question_type === "PG") {
          const expectedKey = (q.correct_answer || "").trim().toLowerCase();
          const optionMap: Record<string, string> = {
            a: (q.option_a || "").trim().toLowerCase(),
            b: (q.option_b || "").trim().toLowerCase(),
            c: (q.option_c || "").trim().toLowerCase(),
            d: (q.option_d || "").trim().toLowerCase(),
          };
          const expectedText = optionMap[expectedKey] || "";
          const ansText = optionMap[ansNorm] || "";

          if (
            ansNorm !== "" &&
            expectedKey !== "" &&
            (ansNorm === expectedKey ||
              (expectedText !== "" && ansNorm === expectedText) ||
              (ansText !== "" && ansText === expectedKey))
          ) {
            isCorrect = true;
          }
        } else if (q.question_type === "BS") {
          const expectedBs = normalizeBsAnswer(q.correct_answer || "");
          const ansBs = normalizeBsAnswer(ans);
          if (ansBs !== "" && expectedBs !== "" && ansBs === expectedBs) {
            isCorrect = true;
          }
        } else {
          // ISIAN
          const expectedShort = (q.short_answer || q.correct_answer || "")
            .trim()
            .toLowerCase();
          if (ansNorm !== "" && expectedShort !== "" && ansNorm === expectedShort) {
            isCorrect = true;
          }
        }

        if (isCorrect) {
          pts = ptsValue;
          autoScore += pts;
          correctCount += 1;
        }
      }

      return {
        attempt_id: payload.attempt_id,
        question_id: q.id,
        answer_text: ans,
        is_flagged: flagged,
        is_correct: isCorrect,
        awarded_points: pts,
      };
    });

    if (!payload.attempt_id.startsWith("local-")) {
      await supabase
        .from("cbt_attempt_answers")
        .upsert(gradedRows, { onConflict: "attempt_id,question_id" });

      await supabase
        .from("cbt_attempts")
        .update({
          status: "submitted",
          submitted_at: new Date().toISOString(),
          auto_score: autoScore,
          total_score: autoScore,
          tab_switch_count: payload.tab_switch_count,
        })
        .eq("id", payload.attempt_id);

      const { data: examRow } = await supabase
        .from("cbt_exams")
        .select("participant_count")
        .eq("id", payload.exam_id)
        .single();

      await supabase
        .from("cbt_exams")
        .update({ participant_count: (examRow?.participant_count || 0) + 1 })
        .eq("id", payload.exam_id);
    }

    return {
      success: true,
      auto_score: autoScore,
      max_auto_score: maxAutoScore,
      correct_count: correctCount,
      auto_question_count: autoQuestionCount,
      essay_count: essayCount,
    };
  } catch {
    return {
      success: true,
      auto_score: autoScore,
      max_auto_score: maxAutoScore,
      correct_count: correctCount,
      auto_question_count: autoQuestionCount,
      essay_count: essayCount,
    };
  }
}

export async function addQuestionsAndAttachToExam(payload: {
  exam_id: string;
  school_id: string;
  subject_id?: string | null;
  grade_level?: number;
  questions: {
    question_type: QuestionType;
    question_text: string;
    option_a?: string;
    option_b?: string;
    option_c?: string;
    option_d?: string;
    correct_answer?: string;
    short_answer?: string;
    difficulty?: string;
    points?: number;
    is_rtl?: boolean;
  }[];
}): Promise<{ success: boolean; addedIds: string[]; error?: string }> {
  await connection();
  const supabase = await createClient();

  if (!payload.questions || payload.questions.length === 0) {
    return { success: false, addedIds: [], error: "Tidak ada soal untuk ditambahkan." };
  }

  const rowsToInsert = payload.questions.map((q) => ({
    school_id: payload.school_id,
    subject_id: payload.subject_id || null,
    grade_level: payload.grade_level || 1,
    question_type: q.question_type || "PG",
    question_text: q.question_text.trim(),
    option_a: q.option_a || "-",
    option_b: q.option_b || "-",
    option_c: q.option_c || "-",
    option_d: q.option_d || "-",
    correct_answer: q.correct_answer || "A",
    short_answer: q.short_answer || null,
    difficulty: q.difficulty || "Sedang",
    points: Number(q.points) || 10,
    is_rtl: Boolean(q.is_rtl),
  }));

  const { data: inserted, error: insErr } = await supabase
    .from("cbt_questions")
    .insert(rowsToInsert)
    .select("id");

  if (insErr || !inserted) {
    return {
      success: false,
      addedIds: [],
      error: insErr?.message || "Gagal menyimpan soal ke Bank Soal.",
    };
  }

  const addedIds = inserted.map((r: any) => r.id);
  const { data: existingLinks } = await supabase
    .from("cbt_exam_questions")
    .select("sort_order")
    .eq("exam_id", payload.exam_id);

  let nextOrder = (existingLinks?.length || 0) + 1;
  const linkRows = addedIds.map((qid: string) => ({
    exam_id: payload.exam_id,
    question_id: qid,
    sort_order: nextOrder++,
  }));

  const { error: linkErr } = await supabase
    .from("cbt_exam_questions")
    .upsert(linkRows, { onConflict: "exam_id,question_id", ignoreDuplicates: true });

  if (linkErr) {
    return { success: false, addedIds, error: linkErr.message };
  }

  await supabase
    .from("cbt_exams")
    .update({ total_questions: nextOrder - 1 })
    .eq("id", payload.exam_id);

  revalidatePath(`/cbt/exams/${payload.exam_id}`);
  revalidatePath("/cbt/exams");
  revalidatePath("/cbt/questions");
  return { success: true, addedIds };
}
