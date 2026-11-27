"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendWaNotification } from "@/lib/notifications/wa";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { AcademicYear, ClassItem, Cohort, Teacher } from "@/lib/academic/types";
import {
  FALLBACK_ACADEMIC_YEARS,
  FALLBACK_CLASSES,
  FALLBACK_COHORTS,
  FALLBACK_TEACHERS,
} from "@/lib/academic/fallback-data";
import {
  AttendanceStatusCode,
  LeaveRequestRecord,
  LeaveRequestStatus,
  LeaveType,
  StudentAttendanceRecord,
  StudentAttendanceRowInput,
  StudentWithClass,
  TeacherAttendanceRecord,
  TeacherAttendanceStatus,
} from "./types";
import {
  FALLBACK_LEAVE_REQUESTS,
  FALLBACK_STUDENT_ATTENDANCES,
  FALLBACK_STUDENTS,
  FALLBACK_TEACHER_ATTENDANCES,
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

function getDateRangeArray(startStr: string, endStr: string): string[] {
  const dates: string[] = [];
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [startStr];
  const cursor = new Date(start);
  let guard = 0;
  while (cursor <= end && guard < 31) {
    dates.push(cursor.toISOString().split("T")[0]);
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }
  return dates.length > 0 ? dates : [startStr];
}

// =========================================================================
// 1. DATA INDUK SISWA
// =========================================================================
export async function getStudentsData(schoolId?: string): Promise<{
  students: StudentWithClass[];
  classes: ClassItem[];
  cohorts: Cohort[];
}> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbStudents }, { data: dbClasses }, { data: dbCohorts }] = await Promise.all([
      supabase
        .from("students")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("full_name", { ascending: true }),
      supabase
        .from("classes")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("grade_level", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("cohorts")
        .select("*")
        .eq("school_id", targetSchoolId)
        .order("entry_year", { ascending: false }),
    ]);

    const classes: ClassItem[] =
      dbClasses && dbClasses.length > 0
        ? (dbClasses as ClassItem[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CLASSES
        : [];

    const cohorts: Cohort[] =
      dbCohorts && dbCohorts.length > 0
        ? (dbCohorts as Cohort[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_COHORTS
        : [];

    const rawStudents =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS
        : [];

    const classMap = new Map(classes.map((c) => [c.id, c]));
    const students = rawStudents.map((st) => {
      const cls = st.class_id ? classMap.get(st.class_id) : undefined;
      return {
        ...st,
        class_name: cls?.name || st.class_name || "Belum ditempatkan",
        grade_level: cls?.grade_level || st.grade_level,
      };
    });

    return { students, classes, cohorts };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      return {
        students: FALLBACK_STUDENTS,
        classes: FALLBACK_CLASSES,
        cohorts: FALLBACK_COHORTS,
      };
    }
    return { students: [], classes: [], cohorts: [] };
  }
}

export async function saveStudent(payload: {
  id?: string;
  school_id?: string;
  full_name: string;
  nis: string;
  nisn?: string;
  gender: "L" | "P";
  class_id?: string | null;
  cohort_id?: string | null;
  status: "active" | "graduated" | "transferred" | "inactive";
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      full_name: payload.full_name.trim(),
      nis: payload.nis.trim(),
      nisn: payload.nisn?.trim() || null,
      gender: payload.gender,
      class_id: payload.class_id || null,
      cohort_id: payload.cohort_id || null,
      status: payload.status,
    };

    if (payload.id) {
      const { error } = await supabase.from("students").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("students").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/students");
    revalidatePath("/classes");
    revalidatePath("/attendance");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menyimpan data siswa" };
  }
}

export async function deleteStudent(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("students").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/students");
    revalidatePath("/classes");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menghapus siswa" };
  }
}

// =========================================================================
// 2. DATA INDUK GURU
// =========================================================================
export async function getTeachersData(schoolId?: string): Promise<{
  teachers: Teacher[];
}> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const { data: dbTeachers } = await supabase
      .from("teachers")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("full_name", { ascending: true });

    const teachers =
      dbTeachers && dbTeachers.length > 0
        ? (dbTeachers as Teacher[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHERS
        : [];

    return { teachers };
  } catch {
    return {
      teachers: targetSchoolId === INITIAL_SCHOOLS[0].id ? FALLBACK_TEACHERS : [],
    };
  }
}

export async function saveTeacher(payload: {
  id?: string;
  school_id?: string;
  full_name: string;
  employee_number: string;
  phone: string;
  max_jp_weekly: number;
  is_active: boolean;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const row = {
      school_id: targetSchoolId,
      full_name: payload.full_name.trim(),
      employee_number: payload.employee_number.trim(),
      phone: payload.phone.trim(),
      max_jp_weekly: Number(payload.max_jp_weekly) || 24,
      is_active: payload.is_active,
    };

    if (payload.id) {
      const { error } = await supabase.from("teachers").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("teachers").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/teachers");
    revalidatePath("/classes");
    revalidatePath("/teaching-assignments");
    revalidatePath("/absensi-saya");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menyimpan data guru" };
  }
}

export async function deleteTeacher(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("teachers").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/teachers");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menghapus data guru" };
  }
}

// =========================================================================
// 3. ABSENSI SISWA HARIAN
// =========================================================================
export async function getStudentAttendanceContext(
  schoolId?: string,
  classId?: string,
  dateStr?: string
): Promise<{
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear | null;
  classes: ClassItem[];
  selectedClassId: string;
  date: string;
  students: StudentWithClass[];
  attendances: Record<string, { status: AttendanceStatusCode; note: string }>;
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const targetDate = dateStr || new Date().toISOString().split("T")[0];
  const supabase = await createClient();

  try {
    const [{ data: dbYears }, { data: dbClasses }] = await Promise.all([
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
    ]);

    const academicYears: AcademicYear[] =
      dbYears && dbYears.length > 0
        ? (dbYears as AcademicYear[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_ACADEMIC_YEARS
        : [];
    const activeAcademicYear = academicYears.find((y) => y.is_active) || academicYears[0] || null;

    const classes: ClassItem[] =
      dbClasses && dbClasses.length > 0
        ? (dbClasses as ClassItem[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CLASSES
        : [];

    const selectedClassId =
      classId && classes.some((c) => c.id === classId) ? classId : classes[0]?.id || "";

    if (!selectedClassId) {
      return {
        academicYears,
        activeAcademicYear,
        classes,
        selectedClassId: "",
        date: targetDate,
        students: [],
        attendances: {},
      };
    }

    const [{ data: dbStudents }, { data: dbAtt }] = await Promise.all([
      supabase
        .from("students")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("class_id", selectedClassId)
        .eq("status", "active")
        .order("full_name", { ascending: true }),
      supabase
        .from("student_attendances")
        .select("*")
        .eq("school_id", targetSchoolId)
        .eq("class_id", selectedClassId)
        .eq("date", targetDate),
    ]);

    const students: StudentWithClass[] =
      dbStudents && dbStudents.length > 0
        ? (dbStudents as StudentWithClass[])
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS.filter((s) => s.class_id === selectedClassId)
        : [];

    const attMap: Record<string, { status: AttendanceStatusCode; note: string }> = {};
    if (dbAtt && dbAtt.length > 0) {
      for (const row of dbAtt as StudentAttendanceRecord[]) {
        attMap[row.student_id] = {
          status: row.status,
          note: row.note || "",
        };
      }
    } else if (targetSchoolId === INITIAL_SCHOOLS[0].id && targetDate === new Date().toISOString().split("T")[0]) {
      for (const row of FALLBACK_STUDENT_ATTENDANCES.filter((a) => a.class_id === selectedClassId)) {
        attMap[row.student_id] = {
          status: row.status,
          note: row.note || "",
        };
      }
    }

    return {
      academicYears,
      activeAcademicYear,
      classes,
      selectedClassId,
      date: targetDate,
      students,
      attendances: attMap,
    };
  } catch {
    const defaultClass = FALLBACK_CLASSES[0]?.id || "";
    return {
      academicYears: FALLBACK_ACADEMIC_YEARS,
      activeAcademicYear: FALLBACK_ACADEMIC_YEARS[0],
      classes: FALLBACK_CLASSES,
      selectedClassId: defaultClass,
      date: targetDate,
      students: FALLBACK_STUDENTS.filter((s) => s.class_id === defaultClass),
      attendances: {},
    };
  }
}

export async function saveStudentAttendancesBatch(payload: {
  school_id?: string;
  academic_year_id?: string | null;
  class_id: string;
  date: string;
  rows: StudentAttendanceRowInput[];
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const records = payload.rows.map((r) => ({
      school_id: targetSchoolId,
      academic_year_id: payload.academic_year_id || null,
      class_id: payload.class_id,
      student_id: r.student_id,
      date: payload.date,
      status: r.status,
      note: r.note?.trim() || null,
      updated_at: new Date().toISOString(),
    }));

    if (records.length === 0) return { success: true };

    const { error } = await supabase
      .from("student_attendances")
      .upsert(records, { onConflict: "school_id,student_id,date" });

    if (error) return { success: false, error: error.message };

    const presentCount = payload.rows.filter((r) => r.status === "H" || r.status === "T").length;
    await sendWaNotification({
      school_id: targetSchoolId,
      recipient_name: "Wali Kelas & Orang Tua",
      recipient_phone: "081200000001",
      event_type: "attendance_daily",
      message: `[Edupiere] Rekap absensi tanggal ${payload.date} disimpan: ${presentCount}/${payload.rows.length} siswa hadir/terlambat.`,
    });

    revalidatePath("/attendance");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menyimpan absensi siswa" };
  }
}

// =========================================================================
// 4. ABSENSI MANDIRI GURU & PERSETUJUAN IZIN
// =========================================================================
export async function getTeacherSelfAttendanceContext(schoolId?: string): Promise<{
  teachers: Teacher[];
  students: StudentWithClass[];
  teacherAttendances: TeacherAttendanceRecord[];
  leaveRequests: LeaveRequestRecord[];
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const [{ data: dbTeachers }, { data: dbStudents }, { data: dbTeacherAtt }, { data: dbLeaves }] =
      await Promise.all([
        supabase
          .from("teachers")
          .select("*")
          .eq("school_id", targetSchoolId)
          .eq("is_active", true)
          .order("full_name", { ascending: true }),
        supabase
          .from("students")
          .select("*")
          .eq("school_id", targetSchoolId)
          .eq("status", "active")
          .order("full_name", { ascending: true }),
        supabase
          .from("teacher_attendances")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("date", { ascending: false })
          .order("check_in_at", { ascending: false })
          .limit(50),
        supabase
          .from("leave_requests")
          .select("*")
          .eq("school_id", targetSchoolId)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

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

    const teacherAttendances: TeacherAttendanceRecord[] =
      dbTeacherAtt && dbTeacherAtt.length > 0
        ? (dbTeacherAtt as TeacherAttendanceRecord[]).map((row) => ({
            ...row,
            teacher: teacherMap.get(row.teacher_id),
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHER_ATTENDANCES
        : [];

    const leaveRequests: LeaveRequestRecord[] =
      dbLeaves && dbLeaves.length > 0
        ? (dbLeaves as LeaveRequestRecord[]).map((row) => ({
            ...row,
            teacher: row.teacher_id ? teacherMap.get(row.teacher_id) || null : null,
            student: row.student_id ? studentMap.get(row.student_id) || null : null,
          }))
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_LEAVE_REQUESTS
        : [];

    return {
      teachers,
      students,
      teacherAttendances,
      leaveRequests,
    };
  } catch {
    if (targetSchoolId === INITIAL_SCHOOLS[0].id) {
      return {
        teachers: FALLBACK_TEACHERS,
        students: FALLBACK_STUDENTS,
        teacherAttendances: FALLBACK_TEACHER_ATTENDANCES,
        leaveRequests: FALLBACK_LEAVE_REQUESTS,
      };
    }
    return {
      teachers: [],
      students: [],
      teacherAttendances: [],
      leaveRequests: [],
    };
  }
}

export async function checkInTeacher(payload: {
  school_id?: string;
  teacher_id: string;
  latitude?: number | null;
  longitude?: number | null;
  note?: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  const now = new Date();
  const today = now.toISOString().split("T")[0];

  // Batas masuk jam 07:15
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const isLate = hours > 7 || (hours === 7 && minutes > 15);
  const status: TeacherAttendanceStatus = isLate ? "late" : "on_time";

  try {
    const { data, error } = await supabase
      .from("teacher_attendances")
      .upsert(
        {
          school_id: targetSchoolId,
          teacher_id: payload.teacher_id,
          date: today,
          check_in_at: now.toISOString(),
          status,
          latitude: payload.latitude ?? null,
          longitude: payload.longitude ?? null,
          note: payload.note?.trim() || (isLate ? "Check-in terlambat" : "Check-in tepat waktu"),
          updated_at: now.toISOString(),
        },
        { onConflict: "school_id,teacher_id,date" }
      )
      .select()
      .single();

    if (error) return { success: false, error: error.message };
    revalidatePath("/absensi-saya");
    return { success: true, record: data as TeacherAttendanceRecord };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal melakukan Check-In" };
  }
}

export async function checkOutTeacher(payload: {
  school_id?: string;
  teacher_id: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  const now = new Date();
  const today = now.toISOString().split("T")[0];

  try {
    const { data, error } = await supabase
      .from("teacher_attendances")
      .update({
        check_out_at: now.toISOString(),
        updated_at: now.toISOString(),
      })
      .eq("school_id", targetSchoolId)
      .eq("teacher_id", payload.teacher_id)
      .eq("date", today)
      .select()
      .single();

    if (error) return { success: false, error: error.message };
    revalidatePath("/absensi-saya");
    return { success: true, record: data as TeacherAttendanceRecord };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal melakukan Check-Out" };
  }
}

export async function submitLeaveRequest(payload: {
  school_id?: string;
  applicant_type: "teacher" | "student";
  teacher_id?: string | null;
  student_id?: string | null;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("leave_requests")
      .insert({
        school_id: targetSchoolId,
        applicant_type: payload.applicant_type,
        teacher_id: payload.applicant_type === "teacher" ? payload.teacher_id : null,
        student_id: payload.applicant_type === "student" ? payload.student_id : null,
        leave_type: payload.leave_type,
        start_date: payload.start_date,
        end_date: payload.end_date,
        reason: payload.reason.trim(),
        status: "pending",
      })
      .select()
      .single();

    if (error) return { success: false, error: error.message };
    revalidatePath("/absensi-saya");
    return { success: true, record: data as LeaveRequestRecord };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal mengirim pengajuan izin" };
  }
}

export async function reviewLeaveRequest(payload: {
  id: string;
  decision: Exclude<LeaveRequestStatus, "pending">;
  review_note?: string;
}) {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  try {
    // 1. Update status pengajuan izin
    const { data: leaveRow, error: updateErr } = await supabase
      .from("leave_requests")
      .update({
        status: payload.decision,
        review_note: payload.review_note?.trim() || null,
        reviewed_at: nowIso,
      })
      .eq("id", payload.id)
      .select()
      .single();

    if (updateErr) return { success: false, error: updateErr.message };

    // 2. Jika disetujui, sinkronkan otomatis ke tabel absensi terkait
    if (payload.decision === "approved" && leaveRow) {
      const dates = getDateRangeArray(leaveRow.start_date, leaveRow.end_date);

      if (leaveRow.applicant_type === "student" && leaveRow.student_id) {
        const { data: studentData } = await supabase
          .from("students")
          .select("class_id")
          .eq("id", leaveRow.student_id)
          .single();

        if (studentData?.class_id) {
          const studentRows = dates.map((d) => ({
            school_id: leaveRow.school_id,
            class_id: studentData.class_id,
            student_id: leaveRow.student_id,
            date: d,
            status: leaveRow.leave_type, // 'S' atau 'I'
            note: `Izin disetujui: ${leaveRow.reason}`,
            updated_at: nowIso,
          }));
          await supabase
            .from("student_attendances")
            .upsert(studentRows, { onConflict: "school_id,student_id,date" });
        }
      } else if (leaveRow.applicant_type === "teacher" && leaveRow.teacher_id) {
        const teacherStatus: TeacherAttendanceStatus =
          leaveRow.leave_type === "S" ? "sick" : "permit";
        const teacherRows = dates.map((d) => ({
          school_id: leaveRow.school_id,
          teacher_id: leaveRow.teacher_id,
          date: d,
          status: teacherStatus,
          note: `Izin disetujui: ${leaveRow.reason}`,
          updated_at: nowIso,
        }));
        await supabase
          .from("teacher_attendances")
          .upsert(teacherRows, { onConflict: "school_id,teacher_id,date" });
      }
    }

    revalidatePath("/absensi-saya");
    revalidatePath("/attendance");
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal memproses persetujuan izin" };
  }
}
