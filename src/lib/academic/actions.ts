"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  AcademicYear,
  Cohort,
  Teacher,
  ClassItem,
  Subject,
  Student,
  TeachingAssignment,
  TeacherJpLoad,
} from "./types";
import {
  FALLBACK_ACADEMIC_YEARS,
  FALLBACK_COHORTS,
  FALLBACK_TEACHERS,
  FALLBACK_CLASSES,
  FALLBACK_SUBJECTS,
} from "./fallback-data";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

// Helper mendapatkan active school id
async function getTargetSchoolId(schoolId?: string): Promise<string> {
  if (schoolId) return schoolId;
  try {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get("active_school_id")?.value;
    if (cookieVal) return cookieVal;
  } catch {
    // Ignore
  }
  return INITIAL_SCHOOLS[0].id;
}

// -------------------------------------------------------------
// 1. DATA KELAS & METRIK OKUPANSI
// -------------------------------------------------------------
export async function getClassesWithOccupancy(
  schoolId?: string,
  academicYearId?: string
): Promise<{
  classes: ClassItem[];
  academicYears: AcademicYear[];
  teachers: Teacher[];
  cohorts: Cohort[];
  activeAcademicYear: AcademicYear | null;
  summary: {
    totalClasses: number;
    totalCapacity: number;
    totalOccupied: number;
    occupancyPercent: number;
    homeroomAssignedCount: number;
    roomsAssignedCount: number;
  };
}> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    // 1. Ambil Tahun Ajaran
    const { data: dbYears } = await supabase
      .from("academic_years")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("is_active", { ascending: false });

    const academicYears = (dbYears as AcademicYear[]) || FALLBACK_ACADEMIC_YEARS;
    const activeAcademicYear =
      academicYears.find((y) => (academicYearId ? y.id === academicYearId : y.is_active)) ||
      academicYears[0] ||
      null;

    // 2. Ambil Guru
    const { data: dbTeachers } = await supabase
      .from("teachers")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("full_name", { ascending: true });

    const teachers = (dbTeachers as Teacher[]) || FALLBACK_TEACHERS;

    // 3. Ambil Angkatan
    const { data: dbCohorts } = await supabase
      .from("cohorts")
      .select("*")
      .eq("school_id", targetSchoolId);

    const cohorts = (dbCohorts as Cohort[]) || FALLBACK_COHORTS;

    // 4. Ambil Kelas
    let classQuery = supabase
      .from("classes")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("grade_level", { ascending: true })
      .order("name", { ascending: true });

    if (activeAcademicYear) {
      classQuery = classQuery.eq("academic_year_id", activeAcademicYear.id);
    }

    const { data: dbClasses } = await classQuery;

    let classes: ClassItem[] = [];

    if (dbClasses && dbClasses.length > 0) {
      // Ambil jumlah siswa per kelas dari tabel students
      const { data: dbStudents } = await supabase
        .from("students")
        .select("id, class_id")
        .eq("school_id", targetSchoolId)
        .eq("status", "active");

      const studentCountMap: Record<string, number> = {};
      if (dbStudents) {
        dbStudents.forEach((st: any) => {
          if (st.class_id) {
            studentCountMap[st.class_id] = (studentCountMap[st.class_id] || 0) + 1;
          }
        });
      }

      const teacherMap = new Map(teachers.map((t) => [t.id, t]));
      const cohortMap = new Map(cohorts.map((c) => [c.id, c.name]));

      classes = dbClasses.map((cls: any) => {
        const homeroom = cls.homeroom_teacher_id
          ? teacherMap.get(cls.homeroom_teacher_id)
          : null;
        return {
          id: cls.id,
          school_id: cls.school_id,
          academic_year_id: cls.academic_year_id,
          cohort_id: cls.cohort_id,
          cohort_name: cls.cohort_id ? cohortMap.get(cls.cohort_id) || "Angkatan 2026" : "Angkatan 2026",
          name: cls.name,
          grade_level: cls.grade_level,
          room_name: cls.room_name || null,
          homeroom_teacher_id: cls.homeroom_teacher_id,
          homeroom_teacher: homeroom
            ? {
                id: homeroom.id,
                full_name: homeroom.full_name,
                employee_number: homeroom.employee_number,
              }
            : null,
          seat_quota: cls.seat_quota || 30,
          student_count: studentCountMap[cls.id] || 0,
        };
      });
    } else {
      // Fallback data
      classes = FALLBACK_CLASSES;
    }

    // Hitung ringkasan
    const totalClasses = classes.length;
    const totalCapacity = classes.reduce((sum, c) => sum + (c.seat_quota || 30), 0);
    const totalOccupied = classes.reduce((sum, c) => sum + (c.student_count || 0), 0);
    const occupancyPercent =
      totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0;
    const homeroomAssignedCount = classes.filter((c) => c.homeroom_teacher_id).length;
    const roomsAssignedCount = classes.filter((c) => c.room_name).length;

    return {
      classes,
      academicYears,
      teachers,
      cohorts,
      activeAcademicYear,
      summary: {
        totalClasses,
        totalCapacity,
        totalOccupied,
        occupancyPercent,
        homeroomAssignedCount,
        roomsAssignedCount,
      },
    };
  } catch (err) {
    console.error("Error getClassesWithOccupancy:", err);
    return {
      classes: FALLBACK_CLASSES,
      academicYears: FALLBACK_ACADEMIC_YEARS,
      teachers: FALLBACK_TEACHERS,
      cohorts: FALLBACK_COHORTS,
      activeAcademicYear: FALLBACK_ACADEMIC_YEARS[0],
      summary: {
        totalClasses: 12,
        totalCapacity: 360,
        totalOccupied: 264,
        occupancyPercent: 73,
        homeroomAssignedCount: 12,
        roomsAssignedCount: 1,
      },
    };
  }
}

// -------------------------------------------------------------
// 2. KELOLA KELAS & ROSTER SISWA
// -------------------------------------------------------------
export async function createClass(data: {
  school_id?: string;
  academic_year_id: string;
  name: string;
  grade_level: number;
  room_name?: string | null;
  homeroom_teacher_id?: string | null;
  seat_quota: number;
}) {
  const targetSchoolId = await getTargetSchoolId(data.school_id);
  const supabase = await createClient();

  const { data: newClass, error } = await supabase
    .from("classes")
    .insert([
      {
        school_id: targetSchoolId,
        academic_year_id: data.academic_year_id,
        name: data.name,
        grade_level: data.grade_level,
        room_name: data.room_name || null,
        homeroom_teacher_id: data.homeroom_teacher_id || null,
        seat_quota: data.seat_quota || 30,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error createClass:", error);
    throw new Error(error.message);
  }

  revalidatePath("/classes");
  return newClass;
}

export async function updateClass(
  id: string,
  data: {
    name?: string;
    grade_level?: number;
    room_name?: string | null;
    homeroom_teacher_id?: string | null;
    seat_quota?: number;
  }
) {
  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("classes")
    .update(data)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updateClass:", error);
    throw new Error(error.message);
  }

  revalidatePath("/classes");
  return updated;
}

export async function getClassRoster(classId: string): Promise<Student[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("students")
    .select("*")
    .eq("class_id", classId)
    .order("nis", { ascending: true });

  if (error || !data || data.length === 0) {
    // Return sample roster for demonstration if none found
    return Array.from({ length: 22 }).map((_, idx) => ({
      id: `sample-student-${idx + 1}`,
      school_id: "11111111-1111-1111-1111-111111111101",
      class_id: classId,
      full_name: [
        "Ahmad Pratama", "Aisyah Putri", "Bilal Hidayat", "Daffa Santoso",
        "Faris Saputra", "Fathir Kurniawan", "Fatimah Lestari", "Hana Utami",
        "Ibrahim Wijaya", "Khadijah Wulandari", "Maryam Rahmawati", "Muhammad Ramadhan",
        "Naila Anggraini", "Naufal Kusuma", "Rafi Mahendra", "Rayhan Firmansyah",
        "Salma Zulkarnain", "Yusuf Wardhana", "Zahra Setiawan", "Zaid Nugraha",
        "Ali Al-Ghifari", "Hamzah Al-Fatih"
      ][idx],
      nis: `2026${String(idx + 1).padStart(4, "0")}`,
      nisn: `002026${String(idx + 1).padStart(4, "0")}`,
      gender: idx % 2 === 0 ? "L" : "P",
      status: "active",
    }));
  }

  return data as Student[];
}

// -------------------------------------------------------------
// 3. CRUD MATA PELAJARAN
// -------------------------------------------------------------
export async function getSubjects(schoolId?: string): Promise<Subject[]> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("subjects")
    .select("*")
    .eq("school_id", targetSchoolId)
    .order("category", { ascending: true })
    .order("code", { ascending: true });

  if (error || !data || data.length === 0) {
    return FALLBACK_SUBJECTS;
  }

  return data as Subject[];
}

export async function createSubject(data: {
  school_id?: string;
  code: string;
  name: string;
  category: "Wajib" | "Muatan Lokal" | "Diniyah / Tahfidz";
  default_jp: number;
  kkm: number;
  is_active?: boolean;
}) {
  const targetSchoolId = await getTargetSchoolId(data.school_id);
  const supabase = await createClient();

  const { data: subject, error } = await supabase
    .from("subjects")
    .insert([
      {
        school_id: targetSchoolId,
        code: data.code,
        name: data.name,
        category: data.category,
        default_jp: data.default_jp || 2,
        kkm: data.kkm || 75,
        is_active: data.is_active !== undefined ? data.is_active : true,
      },
    ])
    .select()
    .single();

  if (error) {
    console.error("Error createSubject:", error);
    throw new Error(error.message);
  }

  revalidatePath("/subjects");
  return subject;
}

export async function updateSubject(
  id: string,
  data: Partial<Subject>
) {
  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("subjects")
    .update(data)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updateSubject:", error);
    throw new Error(error.message);
  }

  revalidatePath("/subjects");
  return updated;
}

export async function deleteSubject(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("subjects").delete().eq("id", id);
  if (error) {
    console.error("Error deleteSubject:", error);
    throw new Error(error.message);
  }
  revalidatePath("/subjects");
  return true;
}

// -------------------------------------------------------------
// 4. PENUGASAN MENGAJAR & BEBAN JP GURU
// -------------------------------------------------------------
export async function getTeachingAssignmentsData(
  schoolId?: string,
  classId?: string
): Promise<{
  classes: ClassItem[];
  subjects: Subject[];
  teachers: Teacher[];
  assignments: TeachingAssignment[];
  teacherJpLoads: TeacherJpLoad[];
  selectedClass: ClassItem | null;
  activeAcademicYear: AcademicYear | null;
}> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  // 1. Tahun Ajaran aktif
  const { data: dbYears } = await supabase
    .from("academic_years")
    .select("*")
    .eq("school_id", targetSchoolId)
    .eq("is_active", true)
    .limit(1);

  const activeAcademicYear =
    (dbYears && dbYears[0] as AcademicYear) || FALLBACK_ACADEMIC_YEARS[0];

  // 2. Daftar kelas
  const { data: dbClasses } = await supabase
    .from("classes")
    .select("*")
    .eq("school_id", targetSchoolId)
    .order("grade_level", { ascending: true })
    .order("name", { ascending: true });

  const classes: ClassItem[] = (dbClasses as ClassItem[]) || FALLBACK_CLASSES;
  const selectedClass =
    classes.find((c) => (classId ? c.id === classId : true)) || classes[0] || null;

  // 3. Daftar Mata Pelajaran
  const { data: dbSubjects } = await supabase
    .from("subjects")
    .select("*")
    .eq("school_id", targetSchoolId)
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  const subjects = (dbSubjects as Subject[]) || FALLBACK_SUBJECTS;

  // 4. Daftar Guru
  const { data: dbTeachers } = await supabase
    .from("teachers")
    .select("*")
    .eq("school_id", targetSchoolId)
    .order("full_name", { ascending: true });

  const teachers = (dbTeachers as Teacher[]) || FALLBACK_TEACHERS;

  // 5. Seluruh Penugasan Mengajar di Tahun Ajaran Aktif (untuk hitung beban JP)
  const { data: dbAllAssignments } = await supabase
    .from("teaching_assignments")
    .select("*, subject:subjects(*), teacher:teachers(*), class_item:classes(*)")
    .eq("school_id", targetSchoolId);

  const allAssignments: TeachingAssignment[] =
    (dbAllAssignments as TeachingAssignment[]) || [];

  // Hitung Beban JP per guru
  const teacherLoadMap = new Map<string, { total_jp: number; assignments: any[] }>();
  teachers.forEach((t) => {
    teacherLoadMap.set(t.id, { total_jp: 0, assignments: [] });
  });

  allAssignments.forEach((assign) => {
    const entry = teacherLoadMap.get(assign.teacher_id);
    if (entry) {
      entry.total_jp += assign.jp_per_week || 0;
      entry.assignments.push({
        class_name: assign.class_item?.name || "Kelas",
        subject_name: assign.subject?.name || "Mapel",
        jp_per_week: assign.jp_per_week || 0,
      });
    }
  });

  const teacherJpLoads: TeacherJpLoad[] = teachers.map((teacher) => {
    const entry = teacherLoadMap.get(teacher.id) || { total_jp: 0, assignments: [] };
    const max_jp = teacher.max_jp_weekly || 24;
    const percentage = Math.round((entry.total_jp / max_jp) * 100);
    return {
      teacher,
      total_jp: entry.total_jp,
      max_jp,
      percentage,
      is_overload: entry.total_jp > max_jp,
      assignments: entry.assignments,
    };
  }).sort((a, b) => b.total_jp - a.total_jp);

  // Penugasan spesifik untuk kelas terpilih
  const currentClassAssignments = selectedClass
    ? allAssignments.filter((a) => a.class_id === selectedClass.id)
    : [];

  return {
    classes,
    subjects,
    teachers,
    assignments: currentClassAssignments,
    teacherJpLoads,
    selectedClass,
    activeAcademicYear,
  };
}

export async function saveTeachingAssignments(
  classId: string,
  academicYearId: string,
  assignments: {
    subject_id: string;
    teacher_id: string;
    jp_per_week: number;
  }[]
) {
  const supabase = await createClient();

  // Dapatkan school_id dari kelas
  const { data: cls } = await supabase
    .from("classes")
    .select("school_id")
    .eq("id", classId)
    .single();

  const schoolId = cls?.school_id || INITIAL_SCHOOLS[0].id;

  // Hapus penugasan lama kelas ini
  await supabase.from("teaching_assignments").delete().eq("class_id", classId);

  // Masukkan penugasan baru
  if (assignments.length > 0) {
    const rows = assignments.map((a) => ({
      school_id: schoolId,
      academic_year_id: academicYearId,
      class_id: classId,
      subject_id: a.subject_id,
      teacher_id: a.teacher_id,
      jp_per_week: a.jp_per_week || 2,
    }));

    const { error } = await supabase.from("teaching_assignments").insert(rows);
    if (error) {
      console.error("Error saveTeachingAssignments:", error);
      throw new Error(error.message);
    }
  }

  revalidatePath("/teaching-assignments");
  return { success: true };
}

export async function copyAssignmentsFromClass(
  sourceClassId: string,
  targetClassId: string,
  academicYearId: string
) {
  const supabase = await createClient();

  // 1. Ambil penugasan dari source class
  const { data: sourceAssignments, error: fetchErr } = await supabase
    .from("teaching_assignments")
    .select("subject_id, teacher_id, jp_per_week, school_id")
    .eq("class_id", sourceClassId);

  if (fetchErr) throw new Error(fetchErr.message);
  if (!sourceAssignments || sourceAssignments.length === 0) {
    throw new Error("Kelas sumber belum memiliki penugasan mengajar untuk disalin.");
  }

  // 2. Hapus penugasan target class
  await supabase.from("teaching_assignments").delete().eq("class_id", targetClassId);

  // 3. Insert ke target class
  const rows = sourceAssignments.map((a) => ({
    school_id: a.school_id,
    academic_year_id: academicYearId,
    class_id: targetClassId,
    subject_id: a.subject_id,
    teacher_id: a.teacher_id,
    jp_per_week: a.jp_per_week,
  }));

  const { error: insertErr } = await supabase.from("teaching_assignments").insert(rows);
  if (insertErr) throw new Error(insertErr.message);

  revalidatePath("/teaching-assignments");
  return { success: true, count: rows.length };
}
