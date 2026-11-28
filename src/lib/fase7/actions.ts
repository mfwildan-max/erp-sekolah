"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import {
  AcademicYear,
  ClassItem,
  Subject,
  Teacher,
  TeachingAssignment,
} from "@/lib/academic/types";
import {
  FALLBACK_ACADEMIC_YEARS,
  FALLBACK_CLASSES,
  FALLBACK_SUBJECTS,
  FALLBACK_TEACHERS,
} from "@/lib/academic/fallback-data";
import { StudentWithClass } from "@/lib/attendance/types";
import { FALLBACK_STUDENTS } from "@/lib/attendance/fallback-data";
import {
  ClassScheduleCell,
  LessonSlot,
  PromotionClassCard,
  PromotionContextData,
  RaporContextData,
  ReportScoreItem,
  ScheduleContextData,
  StudentReportCard,
} from "./types";
import { FALLBACK_LESSON_SLOTS, FALLBACK_SCHEDULES } from "./fallback-data";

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

function calcPredicate(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  return "D";
}

// =========================================================================
// 1. KENAIKAN & PROMOSI KELAS
// =========================================================================
export async function getPromotionContext(
  schoolId?: string
): Promise<PromotionContextData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbYears }, { data: dbClasses }, { data: dbStudents }] =
      await Promise.all([
        supabase
          .from("academic_years")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("is_active", { ascending: false }),
        supabase
          .from("classes")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("grade_level", { ascending: true })
          .order("name", { ascending: true }),
        supabase
          .from("students")
          .select("*")
          .eq("school_id", targetSchoolId)
          .eq("status", "active"),
      ]);

    const academicYears: AcademicYear[] =
      dbYears && dbYears.length > 0
        ? (dbYears as AcademicYear[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_YEARS
        : [];

    const rawClasses: ClassItem[] =
      dbClasses && dbClasses.length > 0
        ? (dbClasses as ClassItem[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CLASSES
        : [];

    const students: StudentWithClass[] =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS
        : [];

    const maxGrade = rawClasses.reduce((m, c) => Math.max(m, c.grade_level), 6);

    const classes: PromotionClassCard[] = rawClasses.map((c) => ({
      ...c,
      active_student_count: students.filter((s) => s.class_id === c.id).length,
    }));

    const totalActiveStudents = students.length;
    const finalGradeCount = students.filter((s) => {
      const cls = rawClasses.find((c) => c.id === s.class_id);
      return cls?.grade_level === maxGrade;
    }).length;
    const readyToPromoteCount = totalActiveStudents - finalGradeCount;

    return {
      academicYears,
      classes,
      students,
      kpi: {
        totalActiveStudents,
        readyToPromoteCount,
        finalGradeCount,
      },
    };
  } catch {
    return {
      academicYears: FALLBACK_ACADEMIC_YEARS,
      classes: FALLBACK_CLASSES.map((c) => ({ ...c, active_student_count: 0 })),
      students: FALLBACK_STUDENTS,
      kpi: {
        totalActiveStudents: FALLBACK_STUDENTS.length,
        readyToPromoteCount: FALLBACK_STUDENTS.length,
        finalGradeCount: 0,
      },
    };
  }
}

export async function executeClassPromotion(payload: {
  school_id?: string;
  mappings: { sourceClassId: string; targetClassId: string }[];
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  let updatedStudents = 0;

  try {
    for (const m of payload.mappings) {
      if (!m.targetClassId || m.targetClassId === "SKIP") continue;

      if (m.targetClassId === "ALUMNI") {
        const { data } = await supabase
          .from("students")
          .update({ status: "graduated", class_id: null })
          .eq("school_id", targetSchoolId)
          .eq("class_id", m.sourceClassId)
          .eq("status", "active")
          .select("id");
        updatedStudents += data?.length || 0;
      } else {
        const { data } = await supabase
          .from("students")
          .update({ class_id: m.targetClassId })
          .eq("school_id", targetSchoolId)
          .eq("class_id", m.sourceClassId)
          .eq("status", "active")
          .select("id");
        updatedStudents += data?.length || 0;
      }
    }

    revalidatePath("/classes/promotion");
    revalidatePath("/students");
    revalidatePath("/classes");
    return { success: true, updatedCount: updatedStudents };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengeksekusi kenaikan kelas",
    };
  }
}

// =========================================================================
// 2. JAM PELAJARAN
// =========================================================================
export async function getLessonSlots(schoolId?: string): Promise<LessonSlot[]> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const { data } = await supabase
      .from("lesson_slots")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("slot_order", { ascending: true });

    if (data && data.length > 0) return data as LessonSlot[];
  } catch {
    // Fallback
  }
  return targetSchoolId === INITIAL_SCHOOLS[0].id ? FALLBACK_LESSON_SLOTS : [];
}

export async function saveLessonSlot(payload: {
  id?: string;
  school_id?: string;
  day_of_week: string;
  slot_order: number;
  label: string;
  slot_type: "Pelajaran" | "Istirahat";
  start_time: string;
  end_time: string;
  duration_minutes: number;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      day_of_week: payload.day_of_week,
      slot_order: Number(payload.slot_order) || 1,
      label: payload.label.trim(),
      slot_type: payload.slot_type,
      start_time: payload.start_time,
      end_time: payload.end_time,
      duration_minutes: Number(payload.duration_minutes) || 35,
    };

    if (payload.id && !payload.id.startsWith("ls-")) {
      const { error } = await supabase.from("lesson_slots").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("lesson_slots").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/teaching/jam-pelajaran");
    revalidatePath("/teaching/jadwal");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan slot jam pelajaran",
    };
  }
}

export async function deleteLessonSlot(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("lesson_slots").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/teaching/jam-pelajaran");
    revalidatePath("/teaching/jadwal");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus slot jam pelajaran",
    };
  }
}

// =========================================================================
// 3. JADWAL PELAJARAN (MATRIKS + DETEKSI BENTROK GURU)
// =========================================================================
export async function getScheduleContext(
  schoolId?: string,
  academicYearId?: string
): Promise<ScheduleContextData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [
      { data: dbYears },
      { data: dbClasses },
      { data: dbSubjects },
      { data: dbTeachers },
      { data: dbAssignments },
      { data: dbSlots },
    ] = await Promise.all([
      supabase
        .from("academic_years")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("is_active", { ascending: false }),
      supabase
        .from("classes")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("grade_level", { ascending: true })
        .order("name", { ascending: true }),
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
        .eq("is_active", true),
      supabase
        .from("teaching_assignments")
        .select("*")
        .eq("school_id", targetSchoolId),
      supabase
        .from("lesson_slots")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("slot_order", { ascending: true }),
    ]);

    const academicYears: AcademicYear[] =
      dbYears && dbYears.length > 0
        ? (dbYears as AcademicYear[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_YEARS
        : [];
    const activeYearId =
      academicYearId ||
      academicYears.find((y) => y.is_active)?.id ||
      academicYears[0]?.id ||
      "";

    const classes: ClassItem[] =
      dbClasses && dbClasses.length > 0
        ? (dbClasses as ClassItem[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CLASSES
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
    const lessonSlots: LessonSlot[] =
      dbSlots && dbSlots.length > 0
        ? (dbSlots as LessonSlot[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_LESSON_SLOTS
        : [];

    let schedules: ClassScheduleCell[] = [];
    if (activeYearId) {
      const { data: dbSchedules } = await supabase
        .from("class_schedules")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("academic_year_id", activeYearId);

      const subjMap = new Map(subjects.map((s) => [s.id, s]));
      const teachMap = new Map(teachers.map((t) => [t.id, t]));

      if (dbSchedules && dbSchedules.length > 0) {
        schedules = (dbSchedules as ClassScheduleCell[]).map((sc) => ({
          ...sc,
          subject: sc.subject_id ? subjMap.get(sc.subject_id) || null : null,
          teacher: sc.teacher_id ? teachMap.get(sc.teacher_id) || null : null,
        }));
      } else if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
        schedules = FALLBACK_SCHEDULES;
      }
    }

    return {
      academicYears,
      classes,
      subjects,
      teachers,
      assignments: (dbAssignments as TeachingAssignment[]) || [],
      lessonSlots,
      schedules,
    };
  } catch {
    return {
      academicYears: FALLBACK_ACADEMIC_YEARS,
      classes: FALLBACK_CLASSES,
      subjects: FALLBACK_SUBJECTS,
      teachers: FALLBACK_TEACHERS,
      assignments: [],
      lessonSlots: FALLBACK_LESSON_SLOTS,
      schedules: FALLBACK_SCHEDULES,
    };
  }
}

export async function saveScheduleCell(payload: {
  school_id?: string;
  academic_year_id: string;
  class_id: string;
  day_of_week: string;
  slot_order: number;
  subject_id: string | null;
  teacher_id: string | null;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    if (!payload.subject_id) {
      await supabase
        .from("class_schedules")
        .delete()
        .eq("school_id", targetSchoolId)
        .eq("academic_year_id", payload.academic_year_id)
        .eq("class_id", payload.class_id)
        .eq("day_of_week", payload.day_of_week)
        .eq("slot_order", payload.slot_order);

      revalidatePath("/teaching/jadwal");
      return { success: true };
    }

    // Cek bentrok guru di kelas lain pada hari & jam yang sama
    if (payload.teacher_id) {
      const { data: conflicts } = await supabase
        .from("class_schedules")
        .select("id, class_id")
        .eq("school_id", targetSchoolId)
        .eq("academic_year_id", payload.academic_year_id)
        .eq("day_of_week", payload.day_of_week)
        .eq("slot_order", payload.slot_order)
        .eq("teacher_id", payload.teacher_id)
        .neq("class_id", payload.class_id);

      if (conflicts && conflicts.length > 0) {
        const { data: conflictClass } = await supabase
          .from("classes")
          .select("name")
          .eq("id", conflicts[0].class_id)
          .single();
        return {
          success: false,
          error: `Bentrok Jadwal! Guru pengampu sudah terjadwal di ${
            conflictClass?.name || "kelas lain"
          } pada hari ${payload.day_of_week} jam ke-${payload.slot_order}.`,
        };
      }
    }

    const { error } = await supabase.from("class_schedules").upsert(
      {
        school_id: targetSchoolId,
        academic_year_id: payload.academic_year_id,
        class_id: payload.class_id,
        day_of_week: payload.day_of_week,
        slot_order: payload.slot_order,
        subject_id: payload.subject_id,
        teacher_id: payload.teacher_id || null,
      },
      { onConflict: "school_id,academic_year_id,class_id,day_of_week,slot_order" }
    );

    if (error) return { success: false, error: error.message };
    revalidatePath("/teaching/jadwal");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan jadwal pelajaran",
    };
  }
}

// =========================================================================
// 4. RAPOR DIGITAL
// =========================================================================
export async function getRaporContext(
  schoolId?: string,
  academicYearId?: string,
  classId?: string
): Promise<RaporContextData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbYears }, { data: dbClasses }, { data: dbSubjects }] =
      await Promise.all([
        supabase
          .from("academic_years")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("is_active", { ascending: false }),
        supabase
          .from("classes")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("grade_level", { ascending: true })
          .order("name", { ascending: true }),
        supabase
          .from("subjects")
          .select("*")
          .eq("school_id", targetSchoolId)
          .eq("is_active", true)
          .order("name", { ascending: true }),
      ]);

    const academicYears: AcademicYear[] =
      dbYears && dbYears.length > 0
        ? (dbYears as AcademicYear[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_YEARS
        : [];
    const classes: ClassItem[] =
      dbClasses && dbClasses.length > 0
        ? (dbClasses as ClassItem[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CLASSES
        : [];
    const subjects: Subject[] =
      dbSubjects && dbSubjects.length > 0
        ? (dbSubjects as Subject[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_SUBJECTS
        : [];

    const selectedAcademicYearId =
      academicYearId && academicYears.some((y) => y.id === academicYearId)
        ? academicYearId
        : academicYears.find((y) => y.is_active)?.id || academicYears[0]?.id || "";
    const selectedClassId =
      classId && classes.some((c) => c.id === classId)
        ? classId
        : classes[0]?.id || "";

    if (!selectedClassId || !selectedAcademicYearId) {
      return {
        academicYears,
        classes,
        subjects,
        selectedAcademicYearId,
        selectedClassId,
        reportCards: [],
        kpi: { totalStudents: 0, notFilledCount: 0, draftCount: 0, finalCount: 0 },
      };
    }

    const [{ data: dbStudents }, { data: dbCards }] = await Promise.all([
      supabase
        .from("students")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("class_id", selectedClassId)
        .eq("status", "active")
        .order("full_name", { ascending: true }),
      supabase
        .from("student_report_cards")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("academic_year_id", selectedAcademicYearId)
        .eq("class_id", selectedClassId),
    ]);

    const students: StudentWithClass[] =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS.filter((s) => s.class_id === selectedClassId)
        : [];

    const cardIds = (dbCards || []).map((c) => c.id);
    let allScores: ReportScoreItem[] = [];
    if (cardIds.length > 0) {
      const { data: dbScores } = await supabase
        .from("student_report_scores")
        .select("*")
        .in("report_card_id", cardIds);
      allScores = (dbScores as ReportScoreItem[]) || [];
    }

    const cardByStudent = new Map((dbCards || []).map((c) => [c.student_id, c]));

    const reportCards: StudentReportCard[] = students.map((st) => {
      const card = cardByStudent.get(st.id);
      const scores = card
        ? allScores.filter((sc) => sc.report_card_id === card.id)
        : [];
      const filledCount = scores.filter((sc) => sc.score > 0).length;

      return {
        id: card?.id,
        school_id: targetSchoolId,
        academic_year_id: selectedAcademicYearId,
        class_id: selectedClassId,
        student_id: st.id,
        status: card?.status || "Belum Diisi",
        homeroom_note: card?.homeroom_note || "",
        finalized_at: card?.finalized_at || null,
        student: st,
        scores,
        filled_count: filledCount,
        total_subjects: subjects.length,
      };
    });

    const totalStudents = reportCards.length;
    const finalCount = reportCards.filter((r) => r.status === "Final").length;
    const draftCount = reportCards.filter((r) => r.status === "Draf").length;
    const notFilledCount = totalStudents - finalCount - draftCount;

    return {
      academicYears,
      classes,
      subjects,
      selectedAcademicYearId,
      selectedClassId,
      reportCards,
      kpi: { totalStudents, notFilledCount, draftCount, finalCount },
    };
  } catch {
    return {
      academicYears: FALLBACK_ACADEMIC_YEARS,
      classes: FALLBACK_CLASSES,
      subjects: FALLBACK_SUBJECTS,
      selectedAcademicYearId: FALLBACK_ACADEMIC_YEARS[0].id,
      selectedClassId: FALLBACK_CLASSES[0].id,
      reportCards: [],
      kpi: { totalStudents: 0, notFilledCount: 0, draftCount: 0, finalCount: 0 },
    };
  }
}

export async function saveRaporScores(payload: {
  school_id?: string;
  academic_year_id: string;
  class_id: string;
  student_id: string;
  homeroom_note: string;
  scores: { subject_id: string; score: number; description: string }[];
  finalize?: boolean;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  try {
    const nextStatus = payload.finalize ? "Final" : "Draf";
    const { data: card, error: cardErr } = await supabase
      .from("student_report_cards")
      .upsert(
        {
          school_id: targetSchoolId,
          academic_year_id: payload.academic_year_id,
          class_id: payload.class_id,
          student_id: payload.student_id,
          status: nextStatus,
          homeroom_note: payload.homeroom_note.trim() || null,
          finalized_at: payload.finalize ? nowIso : null,
          updated_at: nowIso,
        },
        { onConflict: "school_id,academic_year_id,student_id" }
      )
      .select("id")
      .single();

    if (cardErr || !card) {
      return { success: false, error: cardErr?.message || "Gagal menyimpan header rapor" };
    }

    const scoreRows = payload.scores.map((s) => ({
      report_card_id: card.id,
      subject_id: s.subject_id,
      score: Math.max(0, Math.min(100, Number(s.score) || 0)),
      predicate: calcPredicate(Number(s.score) || 0),
      description: s.description.trim() || null,
      updated_at: nowIso,
    }));

    if (scoreRows.length > 0) {
      const { error: scoreErr } = await supabase
        .from("student_report_scores")
        .upsert(scoreRows, { onConflict: "report_card_id,subject_id" });
      if (scoreErr) return { success: false, error: scoreErr.message };
    }

    revalidatePath("/rapor");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan nilai rapor",
    };
  }
}
