"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { ClassItem, Subject, Teacher } from "@/lib/academic/types";
import {
  FALLBACK_CLASSES,
  FALLBACK_SUBJECTS,
  FALLBACK_TEACHERS,
} from "@/lib/academic/fallback-data";
import { StudentWithClass } from "@/lib/attendance/types";
import {
  FALLBACK_STUDENT_ATTENDANCES,
  FALLBACK_STUDENTS,
} from "@/lib/attendance/fallback-data";
import { FALLBACK_TAHFIDZ_RECORDS } from "@/lib/fase4/fallback-data";
import { FALLBACK_FINANCE_INVOICES } from "@/lib/fase5/fallback-data";
import { ClassScheduleCell } from "@/lib/fase7/types";
import { FALLBACK_SCHEDULES } from "@/lib/fase7/fallback-data";
import {
  LmsCourse,
  LmsEnrollment,
  LmsLesson,
  ReportsSummaryData,
  TahsinRecord,
  TeachingJournal,
} from "./types";
import {
  FALLBACK_LMS_COURSES,
  FALLBACK_LMS_LESSONS,
  FALLBACK_TAHSIN_RECORDS,
  FALLBACK_TEACHING_JOURNALS,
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
// 1. MODUL LMS
// =========================================================================
export async function getLmsContext(schoolId?: string): Promise<{
  courses: LmsCourse[];
  subjects: Subject[];
  teachers: Teacher[];
  kpi: {
    totalCourses: number;
    publishedCourses: number;
    draftCourses: number;
    totalEnrolledStudents: number;
  };
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [
      { data: dbCourses },
      { data: dbSubjects },
      { data: dbTeachers },
      { data: dbEnrollments },
      { data: dbLessons },
    ] = await Promise.all([
      supabase
        .from("lms_courses")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("created_at", { ascending: false }),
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
      supabase.from("lms_enrollments").select("course_id"),
      supabase.from("lms_lessons").select("course_id"),
    ]);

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

    const subjMap = new Map(subjects.map((s) => [s.id, s]));
    const teachMap = new Map(teachers.map((t) => [t.id, t]));

    const courses: LmsCourse[] =
      dbCourses && dbCourses.length > 0
        ? (dbCourses as LmsCourse[]).map((c) => ({
            ...c,
            subject: c.subject_id ? subjMap.get(c.subject_id) || null : null,
            teacher: c.teacher_id ? teachMap.get(c.teacher_id) || null : null,
            enrolled_count: (dbEnrollments || []).filter((e) => e.course_id === c.id).length,
            lesson_count: (dbLessons || []).filter((l) => l.course_id === c.id).length,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_LMS_COURSES
        : [];

    const totalCourses = courses.length;
    const publishedCourses = courses.filter((c) => c.status === "published").length;
    const draftCourses = totalCourses - publishedCourses;
    const totalEnrolledStudents = courses.reduce(
      (sum, c) => sum + (c.enrolled_count || 0),
      0
    );

    return {
      courses,
      subjects,
      teachers,
      kpi: { totalCourses, publishedCourses, draftCourses, totalEnrolledStudents },
    };
  } catch {
    return {
      courses: FALLBACK_LMS_COURSES,
      subjects: FALLBACK_SUBJECTS,
      teachers: FALLBACK_TEACHERS,
      kpi: { totalCourses: 2, publishedCourses: 1, draftCourses: 1, totalEnrolledStudents: 2 },
    };
  }
}

export async function saveLmsCourse(payload: {
  id?: string;
  school_id?: string;
  subject_id?: string | null;
  teacher_id?: string | null;
  title: string;
  description?: string;
  grade_level: number;
  status: "draft" | "published";
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      subject_id: payload.subject_id || null,
      teacher_id: payload.teacher_id || null,
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      grade_level: Number(payload.grade_level) || 1,
      status: payload.status,
    };

    if (payload.id) {
      const { error } = await supabase.from("lms_courses").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("lms_courses").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/lms");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan kursus",
    };
  }
}

export async function toggleLmsCourseStatus(
  id: string,
  status: "draft" | "published"
) {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("lms_courses")
      .update({ status })
      .eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/lms");
    revalidatePath(`/lms/${id}`);
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status kursus",
    };
  }
}

export async function getLmsCourseDetail(
  courseId: string,
  schoolId?: string
): Promise<{
  course: LmsCourse | null;
  lessons: LmsLesson[];
  enrollments: LmsEnrollment[];
  students: StudentWithClass[];
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbCourse }, { data: dbLessons }, { data: dbEnroll }, { data: dbStudents }] =
      await Promise.all([
        supabase.from("lms_courses").select("*").eq("id", courseId).single(),
        supabase
          .from("lms_lessons")
          .select("*")
          .eq("course_id", courseId)
          .order("sort_order", { ascending: true }),
        supabase.from("lms_enrollments").select("*").eq("course_id", courseId),
        supabase
          .from("students")
          .select("*")
          .eq("school_id", targetSchoolId)
          .eq("status", "active")
          .order("full_name", { ascending: true }),
      ]);

    const students: StudentWithClass[] =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS
        : [];
    const studentMap = new Map(students.map((s) => [s.id, s]));

    if (dbCourse) {
      return {
        course: dbCourse as LmsCourse,
        lessons: (dbLessons as LmsLesson[]) || [],
        enrollments: ((dbEnroll as LmsEnrollment[]) || []).map((e) => ({
          ...e,
          student: studentMap.get(e.student_id) || null,
        })),
        students,
      };
    }

    const fallbackCourse =
      FALLBACK_LMS_COURSES.find((c) => c.id === courseId) || null;
    return {
      course: fallbackCourse,
      lessons: FALLBACK_LMS_LESSONS.filter((l) => l.course_id === courseId),
      enrollments: [],
      students,
    };
  } catch {
    return {
      course: FALLBACK_LMS_COURSES.find((c) => c.id === courseId) || null,
      lessons: FALLBACK_LMS_LESSONS.filter((l) => l.course_id === courseId),
      enrollments: [],
      students: FALLBACK_STUDENTS,
    };
  }
}

export async function saveLmsLesson(payload: {
  course_id: string;
  chapter_title: string;
  lesson_title: string;
  content_type: "Teks" | "Video" | "Dokumen";
  content_body?: string;
  video_url?: string;
  sort_order: number;
}) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("lms_lessons").insert({
      course_id: payload.course_id,
      chapter_title: payload.chapter_title.trim(),
      lesson_title: payload.lesson_title.trim(),
      content_type: payload.content_type,
      content_body: payload.content_body?.trim() || null,
      video_url: payload.video_url?.trim() || null,
      sort_order: Number(payload.sort_order) || 1,
    });
    if (error) return { success: false, error: error.message };
    revalidatePath(`/lms/${payload.course_id}`);
    revalidatePath("/lms");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menambah materi",
    };
  }
}

export async function deleteLmsLesson(id: string, courseId: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("lms_lessons").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath(`/lms/${courseId}`);
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus materi",
    };
  }
}

export async function enrollStudentInCourse(courseId: string, studentId: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("lms_enrollments")
      .upsert(
        { course_id: courseId, student_id: studentId },
        { onConflict: "course_id,student_id" }
      );
    if (error) return { success: false, error: error.message };
    revalidatePath(`/lms/${courseId}`);
    revalidatePath("/lms");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mendaftarkan siswa",
    };
  }
}

// =========================================================================
// 2. MODUL TAHSIN
// =========================================================================
export async function getTahsinContext(schoolId?: string): Promise<{
  students: StudentWithClass[];
  teachers: Teacher[];
  records: TahsinRecord[];
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbStudents }, { data: dbTeachers }, { data: dbRecords }] =
      await Promise.all([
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
          .eq("is_active", true),
        supabase
          .from("tahsin_records")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("record_date", { ascending: false })
          .order("created_at", { ascending: false }),
      ]);

    const students: StudentWithClass[] =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS
        : [];
    const teachers: Teacher[] =
      dbTeachers && dbTeachers.length > 0
        ? (dbTeachers as Teacher[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHERS
        : [];

    const stMap = new Map(students.map((s) => [s.id, s]));
    const teachMap = new Map(teachers.map((t) => [t.id, t]));

    const records: TahsinRecord[] =
      dbRecords && dbRecords.length > 0
        ? (dbRecords as TahsinRecord[]).map((r) => ({
            ...r,
            student: stMap.get(r.student_id) || null,
            teacher: r.teacher_id ? teachMap.get(r.teacher_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TAHSIN_RECORDS
        : [];

    return { students, teachers, records };
  } catch {
    return {
      students: FALLBACK_STUDENTS,
      teachers: FALLBACK_TEACHERS,
      records: FALLBACK_TAHSIN_RECORDS,
    };
  }
}

export async function saveTahsinRecord(payload: {
  id?: string;
  school_id?: string;
  student_id: string;
  teacher_id?: string | null;
  record_date: string;
  book_level: string;
  page_number: number;
  fluency: string;
  notes?: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      student_id: payload.student_id,
      teacher_id: payload.teacher_id || null,
      record_date: payload.record_date,
      book_level: payload.book_level,
      page_number: Number(payload.page_number) || 1,
      fluency: payload.fluency,
      notes: payload.notes?.trim() || null,
    };

    if (payload.id) {
      const { error } = await supabase.from("tahsin_records").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("tahsin_records").insert(row);
      if (error) return { success: false, error: error.message };
    }
    revalidatePath("/tahsin");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan catatan tahsin",
    };
  }
}

export async function deleteTahsinRecord(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("tahsin_records").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/tahsin");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus catatan tahsin",
    };
  }
}

// =========================================================================
// 3. JADWAL MENGAJAR & JURNAL
// =========================================================================
export async function getMengajarContext(schoolId?: string): Promise<{
  teachers: Teacher[];
  classes: ClassItem[];
  subjects: Subject[];
  schedules: ClassScheduleCell[];
  journals: TeachingJournal[];
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [
      { data: dbTeachers },
      { data: dbClasses },
      { data: dbSubjects },
      { data: dbSchedules },
      { data: dbJournals },
    ] = await Promise.all([
      supabase.from("teachers").select("*").eq("school_id", targetSchoolId).eq("is_active", true),
      supabase.from("classes").select("*").eq("school_id", targetSchoolId),
      supabase.from("subjects").select("*").eq("school_id", targetSchoolId),
      supabase.from("class_schedules").select("*").eq("school_id", targetSchoolId),
      supabase
        .from("teaching_journals")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("journal_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const teachers: Teacher[] =
      dbTeachers && dbTeachers.length > 0
        ? (dbTeachers as Teacher[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHERS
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

    const teachMap = new Map(teachers.map((t) => [t.id, t]));
    const clsMap = new Map(classes.map((c) => [c.id, c]));
    const subjMap = new Map(subjects.map((s) => [s.id, s]));

    const schedules: ClassScheduleCell[] =
      dbSchedules && dbSchedules.length > 0
        ? (dbSchedules as ClassScheduleCell[]).map((s) => ({
            ...s,
            subject: s.subject_id ? subjMap.get(s.subject_id) || null : null,
            teacher: s.teacher_id ? teachMap.get(s.teacher_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_SCHEDULES
        : [];

    const journals: TeachingJournal[] =
      dbJournals && dbJournals.length > 0
        ? (dbJournals as TeachingJournal[]).map((j) => ({
            ...j,
            teacher: j.teacher_id ? teachMap.get(j.teacher_id) || null : null,
            class_item: j.class_id ? clsMap.get(j.class_id) || null : null,
            subject: j.subject_id ? subjMap.get(j.subject_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHING_JOURNALS
        : [];

    return { teachers, classes, subjects, schedules, journals };
  } catch {
    return {
      teachers: FALLBACK_TEACHERS,
      classes: FALLBACK_CLASSES,
      subjects: FALLBACK_SUBJECTS,
      schedules: FALLBACK_SCHEDULES,
      journals: FALLBACK_TEACHING_JOURNALS,
    };
  }
}

export async function saveTeachingJournal(payload: {
  school_id?: string;
  teacher_id: string;
  class_id: string;
  subject_id: string;
  journal_date: string;
  topic: string;
  notes?: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const { error } = await supabase.from("teaching_journals").insert({
      school_id: targetSchoolId,
      teacher_id: payload.teacher_id,
      class_id: payload.class_id,
      subject_id: payload.subject_id,
      journal_date: payload.journal_date,
      topic: payload.topic.trim(),
      notes: payload.notes?.trim() || null,
    });
    if (error) return { success: false, error: error.message };
    revalidatePath("/mengajar");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan jurnal mengajar",
    };
  }
}

// =========================================================================
// 4. PUSAT LAPORAN OPERASIONAL
// =========================================================================
export async function getReportsSummary(
  schoolId?: string
): Promise<ReportsSummaryData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [
      { data: dbStudents },
      { data: dbClasses },
      { data: dbAtt },
      { data: dbInvoices },
      { data: dbTahfidz },
    ] = await Promise.all([
      supabase.from("students").select("*").eq("school_id", targetSchoolId),
      supabase.from("classes").select("*").eq("school_id", targetSchoolId),
      supabase
        .from("student_attendances")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("date", { ascending: false })
        .limit(100),
      supabase
        .from("finance_invoices")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("due_date", { ascending: false })
        .limit(100),
      supabase
        .from("tahfidz_records")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("record_date", { ascending: false })
        .limit(100),
    ]);

    const students =
      dbStudents && dbStudents.length > 0 ? dbStudents : FALLBACK_STUDENTS;
    const classes =
      dbClasses && dbClasses.length > 0 ? dbClasses : FALLBACK_CLASSES;
    const stMap = new Map(students.map((s) => [s.id, s]));
    const clsMap = new Map(classes.map((c) => [c.id, c]));

    const rawAtt =
      dbAtt && dbAtt.length > 0 ? dbAtt : FALLBACK_STUDENT_ATTENDANCES;
    const attendanceRows = rawAtt.map((a) => {
      const st = stMap.get(a.student_id);
      const cls = clsMap.get(a.class_id);
      return {
        date: a.date,
        student_name: st?.full_name || "Siswa",
        nis: st?.nis || "-",
        class_name: cls?.name || "-",
        status: a.status,
        note: a.note || "",
      };
    });

    const rawInv =
      dbInvoices && dbInvoices.length > 0 ? dbInvoices : FALLBACK_FINANCE_INVOICES;
    const financeRows = rawInv.map((i) => ({
      invoice_number: i.invoice_number,
      student_name: stMap.get(i.student_id || "")?.full_name || "Siswa",
      title: i.title,
      category: i.category,
      amount: Number(i.amount || 0),
      status: i.status === "paid" ? "Lunas" : "Belum Lunas",
      payment_method: i.payment_method || "-",
    }));

    const rawTahfidz =
      dbTahfidz && dbTahfidz.length > 0 ? dbTahfidz : FALLBACK_TAHFIDZ_RECORDS;
    const tahfidzRows = rawTahfidz.map((t) => {
      const st = stMap.get(t.student_id);
      return {
        record_date: t.record_date,
        student_name: st?.full_name || "Santri",
        nis: st?.nis || "-",
        juz: t.juz,
        surah_name: t.surah_name,
        ayah_range: `${t.ayah_start}-${t.ayah_end}`,
        quality: t.quality,
        target_status: t.target_status,
      };
    });

    return { attendanceRows, financeRows, tahfidzRows };
  } catch {
    return { attendanceRows: [], financeRows: [], tahfidzRows: [] };
  }
}
