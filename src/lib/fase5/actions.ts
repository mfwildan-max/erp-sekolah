"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendWaNotification } from "@/lib/notifications/wa";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { AcademicYear, Subject } from "@/lib/academic/types";
import { FALLBACK_ACADEMIC_YEARS, FALLBACK_SUBJECTS } from "@/lib/academic/fallback-data";
import { StudentWithClass } from "@/lib/attendance/types";
import { FALLBACK_STUDENTS } from "@/lib/attendance/fallback-data";
import {
  CbtExam,
  CbtExamsContextData,
  CbtQuestion,
  CbtQuestionsContextData,
  FinanceContextData,
  FinanceInvoice,
  PpdbApplicant,
  PpdbContextData,
  PpdbWave,
} from "./types";
import {
  FALLBACK_CBT_EXAMS,
  FALLBACK_CBT_QUESTIONS,
  FALLBACK_FINANCE_INVOICES,
  FALLBACK_PPDB_APPLICANTS,
  FALLBACK_PPDB_WAVES,
} from "./fallback-data";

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
// 1. MODUL PPDB
// =========================================================================
export async function getPpdbContext(schoolId?: string): Promise<PpdbContextData> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbYears }, { data: dbWaves }, { data: dbApplicants }] =
      await Promise.all([
        supabase
          .from("academic_years")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("is_active", { ascending: false }),
        supabase
          .from("ppdb_waves")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("start_date", { ascending: true }),
        supabase
          .from("ppdb_applicants")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("created_at", { ascending: false }),
      ]);

    const academicYears: AcademicYear[] =
      dbYears && dbYears.length > 0
        ? (dbYears as AcademicYear[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_YEARS
        : [];

    const waves: PpdbWave[] =
      dbWaves && dbWaves.length > 0
        ? (dbWaves as PpdbWave[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_PPDB_WAVES
        : [];

    const waveMap = new Map(waves.map((w) => [w.id, w]));

    const applicants: PpdbApplicant[] =
      dbApplicants && dbApplicants.length > 0
        ? (dbApplicants as PpdbApplicant[]).map((a) => ({
            ...a,
            wave: a.wave_id ? waveMap.get(a.wave_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_PPDB_APPLICANTS
        : [];

    return { academicYears, waves, applicants };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      return {
        academicYears: FALLBACK_ACADEMIC_YEARS,
        waves: FALLBACK_PPDB_WAVES,
        applicants: FALLBACK_PPDB_APPLICANTS,
      };
    }
    return { academicYears: [], waves: [], applicants: [] };
  }
}

export async function savePpdbWave(payload: {
  id?: string;
  school_id?: string;
  academic_year_id?: string | null;
  name: string;
  start_date: string;
  end_date: string;
  registration_fee: number;
  quota: number;
  is_active: boolean;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      academic_year_id: payload.academic_year_id || null,
      name: payload.name.trim(),
      start_date: payload.start_date,
      end_date: payload.end_date,
      registration_fee: Number(payload.registration_fee) || 0,
      quota: Number(payload.quota) || 60,
      is_active: payload.is_active,
    };

    if (payload.id) {
      const { error } = await supabase.from("ppdb_waves").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("ppdb_waves").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/ppdb");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan gelombang PPDB",
    };
  }
}

export async function togglePpdbWaveActive(id: string, isActive: boolean) {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("ppdb_waves")
      .update({ is_active: isActive })
      .eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/ppdb");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status gelombang",
    };
  }
}

export async function savePpdbApplicant(payload: {
  school_id?: string;
  wave_id?: string | null;
  full_name: string;
  nisn?: string;
  gender: "L" | "P";
  origin_school?: string;
  parent_name?: string;
  parent_phone?: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  const regNum = `PPDB-${new Date().getFullYear()}-${String(
    Math.floor(100 + Math.random() * 900)
  )}`;

  try {
    const { error } = await supabase.from("ppdb_applicants").insert({
      school_id: targetSchoolId,
      wave_id: payload.wave_id || null,
      registration_number: regNum,
      full_name: payload.full_name.trim(),
      nisn: payload.nisn?.trim() || null,
      gender: payload.gender,
      origin_school: payload.origin_school?.trim() || null,
      parent_name: payload.parent_name?.trim() || null,
      parent_phone: payload.parent_phone?.trim() || null,
      document_status: "pending",
      payment_status: "unpaid",
    });

    if (error) return { success: false, error: error.message };
    revalidatePath("/ppdb");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menambah pendaftar",
    };
  }
}

export async function updatePpdbApplicantStatus(payload: {
  id: string;
  document_status?: "pending" | "verified" | "rejected";
  payment_status?: "unpaid" | "paid";
}) {
  const supabase = await createClient();
  const updates: Record<string, string> = {};
  if (payload.document_status) updates.document_status = payload.document_status;
  if (payload.payment_status) updates.payment_status = payload.payment_status;

  try {
    const { error } = await supabase
      .from("ppdb_applicants")
      .update(updates)
      .eq("id", payload.id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/ppdb");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui status pendaftar",
    };
  }
}

// =========================================================================
// 2. MODUL CBT (BANK SOAL & PAKET UJIAN)
// =========================================================================
export async function getCbtQuestionsContext(
  schoolId?: string
): Promise<CbtQuestionsContextData> {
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

    const subjectMap = new Map(subjects.map((s) => [s.id, s]));

    const questions: CbtQuestion[] =
      dbQuestions && dbQuestions.length > 0
        ? (dbQuestions as CbtQuestion[]).map((q) => ({
            ...q,
            subject: q.subject_id ? subjectMap.get(q.subject_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CBT_QUESTIONS
        : [];

    return { subjects, questions };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      return { subjects: FALLBACK_SUBJECTS, questions: FALLBACK_CBT_QUESTIONS };
    }
    return { subjects: [], questions: [] };
  }
}

export async function saveCbtQuestion(payload: {
  id?: string;
  school_id?: string;
  subject_id?: string | null;
  grade_level: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: "A" | "B" | "C" | "D";
  difficulty: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      subject_id: payload.subject_id || null,
      grade_level: Number(payload.grade_level) || 1,
      question_text: payload.question_text.trim(),
      option_a: payload.option_a.trim(),
      option_b: payload.option_b.trim(),
      option_c: payload.option_c.trim(),
      option_d: payload.option_d.trim(),
      correct_answer: payload.correct_answer,
      difficulty: payload.difficulty,
    };

    if (payload.id) {
      const { error } = await supabase.from("cbt_questions").update(row).eq("id", payload.id);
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
      error: err instanceof Error ? err.message : "Gagal menyimpan soal CBT",
    };
  }
}

export async function deleteCbtQuestion(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("cbt_questions").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/cbt/questions");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus soal",
    };
  }
}

export async function getCbtExamsContext(
  schoolId?: string
): Promise<CbtExamsContextData> {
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

    const subjectMap = new Map(subjects.map((s) => [s.id, s]));

    const exams: CbtExam[] =
      dbExams && dbExams.length > 0
        ? (dbExams as CbtExam[]).map((e) => ({
            ...e,
            subject: e.subject_id ? subjectMap.get(e.subject_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CBT_EXAMS
        : [];

    return { subjects, exams };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      return { subjects: FALLBACK_SUBJECTS, exams: FALLBACK_CBT_EXAMS };
    }
    return { subjects: [], exams: [] };
  }
}

export async function saveCbtExam(payload: {
  id?: string;
  school_id?: string;
  subject_id?: string | null;
  title: string;
  exam_type: string;
  grade_level: number;
  duration_minutes: number;
  total_questions: number;
  status: "draft" | "published";
  scheduled_at?: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      subject_id: payload.subject_id || null,
      title: payload.title.trim(),
      exam_type: payload.exam_type,
      grade_level: Number(payload.grade_level) || 1,
      duration_minutes: Number(payload.duration_minutes) || 60,
      total_questions: Number(payload.total_questions) || 25,
      status: payload.status,
      scheduled_at: payload.scheduled_at || new Date().toISOString().split("T")[0],
    };

    if (payload.id) {
      const { error } = await supabase.from("cbt_exams").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("cbt_exams").insert(row);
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

export async function toggleCbtExamStatus(id: string, nextStatus: "draft" | "published") {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("cbt_exams")
      .update({ status: nextStatus })
      .eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/cbt/exams");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status paket ujian",
    };
  }
}

export async function deleteCbtExam(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("cbt_exams").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/cbt/exams");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus paket ujian",
    };
  }
}

// =========================================================================
// 3. MODUL KEUANGAN
// =========================================================================
export async function getFinanceContext(schoolId?: string): Promise<FinanceContextData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbStudents }, { data: dbInvoices }] = await Promise.all([
      supabase
        .from("students")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("status", "active")
        .order("full_name", { ascending: true }),
      supabase
        .from("finance_invoices")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("due_date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

    const students: StudentWithClass[] =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS
        : [];

    const studentMap = new Map(students.map((s) => [s.id, s]));

    const invoices: FinanceInvoice[] =
      dbInvoices && dbInvoices.length > 0
        ? (dbInvoices as FinanceInvoice[]).map((inv) => ({
            ...inv,
            student: inv.student_id ? studentMap.get(inv.student_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_FINANCE_INVOICES
        : [];

    const totalAmount = invoices.reduce((sum, i) => sum + Number(i.amount || 0), 0);
    const paidAmount = invoices
      .filter((i) => i.status === "paid")
      .reduce((sum, i) => sum + Number(i.amount || 0), 0);
    const unpaidAmount = totalAmount - paidAmount;

    return {
      students,
      invoices,
      kpi: { totalAmount, paidAmount, unpaidAmount },
    };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      const invs = FALLBACK_FINANCE_INVOICES;
      const totalAmount = invs.reduce((sum, i) => sum + Number(i.amount || 0), 0);
      const paidAmount = invs
        .filter((i) => i.status === "paid")
        .reduce((sum, i) => sum + Number(i.amount || 0), 0);
      return {
        students: FALLBACK_STUDENTS,
        invoices: invs,
        kpi: { totalAmount, paidAmount, unpaidAmount: totalAmount - paidAmount },
      };
    }
    return {
      students: [],
      invoices: [],
      kpi: { totalAmount: 0, paidAmount: 0, unpaidAmount: 0 },
    };
  }
}

export async function createFinanceInvoice(payload: {
  school_id?: string;
  student_id: string;
  title: string;
  category: string;
  amount: number;
  due_date: string;
  notes?: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  const invNo = `INV-${new Date().toISOString().slice(0, 7).replace("-", "")}-${String(
    Math.floor(100 + Math.random() * 900)
  )}`;

  try {
    const { error } = await supabase.from("finance_invoices").insert({
      school_id: targetSchoolId,
      student_id: payload.student_id,
      invoice_number: invNo,
      title: payload.title.trim(),
      category: payload.category,
      amount: Number(payload.amount) || 0,
      due_date: payload.due_date,
      status: "unpaid",
      notes: payload.notes?.trim() || null,
    });

    if (error) return { success: false, error: error.message };
    revalidatePath("/finance");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal membuat tagihan",
    };
  }
}

export async function recordInvoicePayment(payload: {
  id: string;
  payment_method: "Tunai" | "Transfer Bank" | "QRIS";
  notes?: string;
}) {
  const supabase = await createClient();
  try {
    const { data: updatedInvoice, error } = await supabase
      .from("finance_invoices")
      .update({
        status: "paid",
        payment_method: payload.payment_method,
        paid_at: new Date().toISOString(),
        notes: payload.notes?.trim() || `Pembayaran dicatat via ${payload.payment_method}`,
      })
      .eq("id", payload.id)
      .select("school_id, title, invoice_number, amount")
      .single();

    if (error) return { success: false, error: error.message };

    if (updatedInvoice) {
      await sendWaNotification({
        school_id: updatedInvoice.school_id,
        recipient_name: "Wali Murid",
        recipient_phone: "081200000002",
        event_type: "finance_payment",
        message: `[Edupiere] Terima kasih, pembayaran ${updatedInvoice.title} (${updatedInvoice.invoice_number}) sebesar Rp ${Number(updatedInvoice.amount).toLocaleString("id-ID")} telah LUNAS via ${payload.payment_method}.`,
      });
    }

    revalidatePath("/finance");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mencatat pembayaran",
    };
  }
}

export async function deleteFinanceInvoice(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("finance_invoices").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/finance");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus tagihan",
    };
  }
}
