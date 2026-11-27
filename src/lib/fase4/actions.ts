"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { AcademicYear, Subject, Teacher } from "@/lib/academic/types";
import {
  FALLBACK_ACADEMIC_YEARS,
  FALLBACK_SUBJECTS,
  FALLBACK_TEACHERS,
} from "@/lib/academic/fallback-data";
import { StudentWithClass } from "@/lib/attendance/types";
import { FALLBACK_STUDENTS } from "@/lib/attendance/fallback-data";
import {
  AcademicDocStatus,
  AcademicDocument,
  AcademicStudioContextData,
  HalaqohGroup,
  TahfidzContextData,
  TahfidzRecord,
} from "./types";
import {
  FALLBACK_ACADEMIC_DOCUMENTS,
  FALLBACK_HALAQOH_GROUPS,
  FALLBACK_TAHFIDZ_RECORDS,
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

function computeQualityLabel(records: TahfidzRecord[]): string {
  if (records.length === 0) return "-";
  const scoreMap: Record<string, number> = {
    Mumtaz: 4,
    "Jayyid Jiddan": 3,
    Jayyid: 2,
    "Perlu Bimbingan": 1,
  };
  const total = records.reduce((acc, r) => acc + (scoreMap[r.quality] || 2), 0);
  const avg = total / records.length;
  if (avg >= 3.5) return "Mumtaz";
  if (avg >= 2.6) return "Jayyid Jiddan";
  if (avg >= 1.8) return "Jayyid";
  return "Perlu Bimbingan";
}

// =========================================================================
// 1. MODUL HALAQOH & TAHFIDZ
// =========================================================================
export async function getTahfidzContext(
  schoolId?: string
): Promise<TahfidzContextData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();
  const todayStr = new Date().toISOString().split("T")[0];

  try {
    const [
      { data: dbYears },
      { data: dbHalaqoh },
      { data: dbStudents },
      { data: dbTeachers },
      { data: dbRecords },
    ] = await Promise.all([
      supabase
        .from("academic_years")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("is_active", { ascending: false }),
      supabase
        .from("halaqoh_groups")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("name", { ascending: true }),
      supabase
        .from("students")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("status", "active")
        .order("full_name", { ascending: true }),
      supabase
        .from("teachers")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("is_active", true)
        .order("full_name", { ascending: true }),
      supabase
        .from("tahfidz_records")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("record_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    const academicYears: AcademicYear[] =
      dbYears && dbYears.length > 0
        ? (dbYears as AcademicYear[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_YEARS
        : [];

    const teachers: Teacher[] =
      dbTeachers && dbTeachers.length > 0
        ? (dbTeachers as Teacher[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHERS
        : [];

    const students: StudentWithClass[] =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS
        : [];

    const teacherMap = new Map(teachers.map((t) => [t.id, t]));
    const studentMap = new Map(students.map((s) => [s.id, s]));

    const halaqohGroups: HalaqohGroup[] =
      dbHalaqoh && dbHalaqoh.length > 0
        ? (dbHalaqoh as HalaqohGroup[]).map((h) => ({
            ...h,
            mentor: h.mentor_teacher_id ? teacherMap.get(h.mentor_teacher_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_HALAQOH_GROUPS
        : [];

    const halaqohMap = new Map(halaqohGroups.map((h) => [h.id, h]));

    const records: TahfidzRecord[] =
      dbRecords && dbRecords.length > 0
        ? (dbRecords as TahfidzRecord[]).map((r) => ({
            ...r,
            student: studentMap.get(r.student_id) || null,
            halaqoh: r.halaqoh_id ? halaqohMap.get(r.halaqoh_id) || null : null,
            teacher: r.teacher_id ? teacherMap.get(r.teacher_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TAHFIDZ_RECORDS
        : [];

    const todayDeposits = records.filter((r) => r.record_date === todayStr).length;
    const achievedCount = records.filter((r) => r.target_status === "Tercapai").length;
    const targetAchievementPercent =
      records.length > 0 ? Math.round((achievedCount / records.length) * 100) : 0;

    return {
      academicYears,
      halaqohGroups,
      students,
      teachers,
      records,
      kpi: {
        totalActiveStudents: students.length,
        todayDeposits,
        averageQualityLabel: computeQualityLabel(records),
        targetAchievementPercent,
      },
    };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      return {
        academicYears: FALLBACK_ACADEMIC_YEARS,
        halaqohGroups: FALLBACK_HALAQOH_GROUPS,
        students: FALLBACK_STUDENTS,
        teachers: FALLBACK_TEACHERS,
        records: FALLBACK_TAHFIDZ_RECORDS,
        kpi: {
          totalActiveStudents: FALLBACK_STUDENTS.length,
          todayDeposits: FALLBACK_TAHFIDZ_RECORDS.filter((r) => r.record_date === todayStr).length,
          averageQualityLabel: computeQualityLabel(FALLBACK_TAHFIDZ_RECORDS),
          targetAchievementPercent: 75,
        },
      };
    }
    return {
      academicYears: [],
      halaqohGroups: [],
      students: [],
      teachers: [],
      records: [],
      kpi: {
        totalActiveStudents: 0,
        todayDeposits: 0,
        averageQualityLabel: "-",
        targetAchievementPercent: 0,
      },
    };
  }
}

export async function saveTahfidzRecord(payload: {
  id?: string;
  school_id?: string;
  academic_year_id?: string | null;
  halaqoh_id?: string | null;
  student_id: string;
  teacher_id?: string | null;
  record_date: string;
  juz: number;
  surah_name: string;
  ayah_start: number;
  ayah_end: number;
  line_count: number;
  quality: string;
  target_status: string;
  notes?: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      academic_year_id: payload.academic_year_id || null,
      halaqoh_id: payload.halaqoh_id || null,
      student_id: payload.student_id,
      teacher_id: payload.teacher_id || null,
      record_date: payload.record_date,
      juz: Number(payload.juz) || 30,
      surah_name: payload.surah_name.trim(),
      ayah_start: Number(payload.ayah_start) || 1,
      ayah_end: Number(payload.ayah_end) || 10,
      line_count: Number(payload.line_count) || 15,
      quality: payload.quality,
      target_status: payload.target_status,
      notes: payload.notes?.trim() || null,
    };

    if (payload.id) {
      const { error } = await supabase
        .from("tahfidz_records")
        .update(row)
        .eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("tahfidz_records").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/tahfidz");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan setoran tahfidz",
    };
  }
}

export async function deleteTahfidzRecord(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("tahfidz_records").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/tahfidz");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus catatan tahfidz",
    };
  }
}

// =========================================================================
// 2. MODUL ACADEMIC STUDIO (PERANGKAT AJAR)
// =========================================================================
export async function getAcademicStudioContext(
  schoolId?: string
): Promise<AcademicStudioContextData> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbYears }, { data: dbSubjects }, { data: dbTeachers }, { data: dbDocs }] =
      await Promise.all([
        supabase
          .from("academic_years")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("is_active", { ascending: false }),
        supabase
          .from("subjects")
          .select("*")
          .eq("school_id", targetSchoolId)
          .eq("is_active", true)
          .order("name", { ascending: true }),
        supabase
          .from("teachers")
          .select("*")
          .eq("school_id", targetSchoolId)
          .eq("is_active", true)
          .order("full_name", { ascending: true }),
        supabase
          .from("academic_documents")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("updated_at", { ascending: false }),
      ]);

    const academicYears: AcademicYear[] =
      dbYears && dbYears.length > 0
        ? (dbYears as AcademicYear[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_YEARS
        : [];

    const subjects: Subject[] =
      dbSubjects && dbSubjects.length > 0
        ? (dbSubjects as Subject[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_SUBJECTS
        : [];

    const teachers: Teacher[] =
      dbTeachers && dbTeachers.length > 0
        ? (dbTeachers as Teacher[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHERS
        : [];

    const subjectMap = new Map(subjects.map((s) => [s.id, s]));
    const teacherMap = new Map(teachers.map((t) => [t.id, t]));

    const documents: AcademicDocument[] =
      dbDocs && dbDocs.length > 0
        ? (dbDocs as AcademicDocument[]).map((d) => ({
            ...d,
            subject: d.subject_id ? subjectMap.get(d.subject_id) || null : null,
            teacher: d.teacher_id ? teacherMap.get(d.teacher_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_DOCUMENTS
        : [];

    const summary = {
      total: documents.length,
      draft: documents.filter((d) => d.status === "draft").length,
      pending_review: documents.filter((d) => d.status === "pending_review").length,
      revision_needed: documents.filter((d) => d.status === "revision_needed").length,
      approved: documents.filter((d) => d.status === "approved").length,
    };

    return {
      academicYears,
      subjects,
      teachers,
      documents,
      summary,
    };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      const docs = FALLBACK_ACADEMIC_DOCUMENTS;
      return {
        academicYears: FALLBACK_ACADEMIC_YEARS,
        subjects: FALLBACK_SUBJECTS,
        teachers: FALLBACK_TEACHERS,
        documents: docs,
        summary: {
          total: docs.length,
          draft: docs.filter((d) => d.status === "draft").length,
          pending_review: docs.filter((d) => d.status === "pending_review").length,
          revision_needed: docs.filter((d) => d.status === "revision_needed").length,
          approved: docs.filter((d) => d.status === "approved").length,
        },
      };
    }
    return {
      academicYears: [],
      subjects: [],
      teachers: [],
      documents: [],
      summary: { total: 0, draft: 0, pending_review: 0, revision_needed: 0, approved: 0 },
    };
  }
}

export async function saveAcademicDocument(payload: {
  id?: string;
  school_id?: string;
  academic_year_id?: string | null;
  subject_id?: string | null;
  teacher_id?: string | null;
  title: string;
  doc_type: string;
  grade_level: number;
  semester: string;
  learning_objectives?: string;
  content_summary?: string;
  status: AcademicDocStatus;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      academic_year_id: payload.academic_year_id || null,
      subject_id: payload.subject_id || null,
      teacher_id: payload.teacher_id || null,
      title: payload.title.trim(),
      doc_type: payload.doc_type,
      grade_level: Number(payload.grade_level) || 1,
      semester: payload.semester,
      learning_objectives: payload.learning_objectives?.trim() || null,
      content_summary: payload.content_summary?.trim() || null,
      status: payload.status,
      updated_at: new Date().toISOString(),
    };

    if (payload.id) {
      const { error } = await supabase
        .from("academic_documents")
        .update(row)
        .eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("academic_documents").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/academic-studio");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan perangkat ajar",
    };
  }
}

export async function updateAcademicDocumentStatus(payload: {
  id: string;
  status: AcademicDocStatus;
  reviewer_note?: string;
}) {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  try {
    const { error } = await supabase
      .from("academic_documents")
      .update({
        status: payload.status,
        reviewer_note: payload.reviewer_note?.trim() || null,
        reviewed_at:
          payload.status === "approved" || payload.status === "revision_needed"
            ? nowIso
            : null,
        updated_at: nowIso,
      })
      .eq("id", payload.id);

    if (error) return { success: false, error: error.message };
    revalidatePath("/academic-studio");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui status perangkat",
    };
  }
}

export async function deleteAcademicDocument(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("academic_documents").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/academic-studio");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus perangkat ajar",
    };
  }
}
