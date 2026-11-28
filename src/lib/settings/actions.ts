"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { AcademicYear, Cohort } from "@/lib/academic/types";
import {
  FALLBACK_ACADEMIC_YEARS,
  FALLBACK_CLASSES,
  FALLBACK_COHORTS,
  FALLBACK_TEACHERS,
} from "@/lib/academic/fallback-data";
import { FALLBACK_STUDENTS } from "@/lib/attendance/fallback-data";
import {
  DashboardSummaryData,
  GradeLevelItem,
  SchoolMenuItem,
  SchoolProfileData,
} from "./types";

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

const FALLBACK_MENUS = (schoolId: string): SchoolMenuItem[] => [
  { id: "m1", school_id: schoolId, menu_key: "dashboard", menu_label: "Dashboard Operasional", group_name: "OPERASIONAL HARIAN", href: "/dashboard", is_enabled: true, sort_order: 1 },
  { id: "m2", school_id: schoolId, menu_key: "attendance", menu_label: "Absensi Siswa", group_name: "OPERASIONAL HARIAN", href: "/attendance", is_enabled: true, sort_order: 2 },
  { id: "m3", school_id: schoolId, menu_key: "absensi-saya", menu_label: "Absensi Saya & Izin", group_name: "OPERASIONAL HARIAN", href: "/absensi-saya", is_enabled: true, sort_order: 3 },
  { id: "m4", school_id: schoolId, menu_key: "ppdb", menu_label: "PPDB Online", group_name: "OPERASIONAL HARIAN", href: "/ppdb", is_enabled: true, sort_order: 4 },
  { id: "m5", school_id: schoolId, menu_key: "cbt", menu_label: "CBT & Ujian", group_name: "OPERASIONAL HARIAN", href: "/cbt/exams", is_enabled: true, sort_order: 5 },
  { id: "m6", school_id: schoolId, menu_key: "finance", menu_label: "Keuangan & SPP", group_name: "OPERASIONAL HARIAN", href: "/finance", is_enabled: true, sort_order: 6 },
  { id: "m7", school_id: schoolId, menu_key: "academic-studio", menu_label: "Academic Studio", group_name: "OPERASIONAL HARIAN", href: "/academic-studio", is_enabled: true, sort_order: 7 },
  { id: "m8", school_id: schoolId, menu_key: "tahfidz", menu_label: "Halaqoh & Tahfidz", group_name: "OPERASIONAL HARIAN", href: "/tahfidz", is_enabled: true, sort_order: 8 },
  { id: "m9", school_id: schoolId, menu_key: "teachers", menu_label: "Data Pegawai & Guru", group_name: "ADMINISTRASI", href: "/teachers", is_enabled: true, sort_order: 9 },
  { id: "m10", school_id: schoolId, menu_key: "students", menu_label: "Data Siswa & Wali", group_name: "ADMINISTRASI", href: "/students", is_enabled: true, sort_order: 10 },
];

const FALLBACK_GRADE_LEVELS = (schoolId: string): GradeLevelItem[] => [
  { id: "g1", school_id: schoolId, level_number: 1, name: "Tingkat 1 (Fase A)", description: "Kelas 1 Sekolah Dasar", is_active: true },
  { id: "g2", school_id: schoolId, level_number: 2, name: "Tingkat 2 (Fase A)", description: "Kelas 2 Sekolah Dasar", is_active: true },
  { id: "g3", school_id: schoolId, level_number: 3, name: "Tingkat 3 (Fase B)", description: "Kelas 3 Sekolah Dasar", is_active: true },
  { id: "g4", school_id: schoolId, level_number: 4, name: "Tingkat 4 (Fase B)", description: "Kelas 4 Sekolah Dasar", is_active: true },
  { id: "g5", school_id: schoolId, level_number: 5, name: "Tingkat 5 (Fase C)", description: "Kelas 5 Sekolah Dasar", is_active: true },
  { id: "g6", school_id: schoolId, level_number: 6, name: "Tingkat 6 (Fase C)", description: "Kelas 6 Sekolah Dasar", is_active: true },
];

// =========================================================================
// 1. DASHBOARD KPI
// =========================================================================
export async function getDashboardSummary(
  schoolId?: string
): Promise<DashboardSummaryData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();
  const today = new Date().toISOString().split("T")[0];
  const fallbackSchool =
    INITIAL_SCHOOLS.find((s) => s.id === targetSchoolId) || INITIAL_SCHOOLS[0];

  try {
    const [
      { data: schoolRow },
      { count: studentCount },
      { count: teacherCount },
      { count: classCount },
      { data: attToday },
    ] = await Promise.all([
      supabase.from("schools").select("name").eq("id", targetSchoolId).single(),
      supabase
        .from("students")
        .select("*", { count: "exact", head: true })
        .eq("school_id", targetSchoolId)
        .eq("status", "active"),
      supabase
        .from("teachers")
        .select("*", { count: "exact", head: true })
        .eq("school_id", targetSchoolId)
        .eq("is_active", true),
      supabase
        .from("classes")
        .select("*", { count: "exact", head: true })
        .eq("school_id", targetSchoolId),
      supabase
        .from("student_attendances")
        .select("status")
        .eq("school_id", targetSchoolId)
        .eq("date", today),
    ]);

    const totalStudents =
      studentCount && studentCount > 0
        ? studentCount
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_STUDENTS.length
        : 0;
    const totalTeachers =
      teacherCount && teacherCount > 0
        ? teacherCount
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_TEACHERS.length
        : 0;
    const totalClasses =
      classCount && classCount > 0
        ? classCount
        : targetSchoolId === INITIAL_SCHOOLS[0].id
        ? FALLBACK_CLASSES.length
        : 0;

    const totalAtt = attToday?.length || 0;
    const presentCount =
      attToday?.filter((a) => a.status === "H" || a.status === "T").length || 0;
    const attendancePercent =
      totalAtt > 0 ? Math.round((presentCount / totalAtt) * 100) : 96;

    return {
      schoolName: schoolRow?.name || fallbackSchool.name,
      totalStudents,
      totalTeachers,
      totalClasses,
      attendancePercent,
      presentToday: presentCount,
      totalAttendanceRecordsToday: totalAtt,
    };
  } catch {
    return {
      schoolName: fallbackSchool.name,
      totalStudents: FALLBACK_STUDENTS.length,
      totalTeachers: FALLBACK_TEACHERS.length,
      totalClasses: FALLBACK_CLASSES.length,
      attendancePercent: 96,
      presentToday: 0,
      totalAttendanceRecordsToday: 0,
    };
  }
}

// =========================================================================
// 2. PENGATURAN SEKOLAH & ATURAN ABSENSI
// =========================================================================
export async function getSchoolProfile(
  schoolId?: string
): Promise<SchoolProfileData> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();
  const fallbackSchool =
    INITIAL_SCHOOLS.find((s) => s.id === targetSchoolId) || INITIAL_SCHOOLS[0];

  try {
    const { data } = await supabase
      .from("schools")
      .select("*")
      .eq("id", targetSchoolId)
      .single();

    if (data) return data as SchoolProfileData;
  } catch {
    // Fallback
  }

  return {
    id: fallbackSchool.id,
    name: fallbackSchool.name,
    slug: fallbackSchool.slug,
    code: fallbackSchool.code,
    level: fallbackSchool.level,
    foundation_name: fallbackSchool.foundation_name,
    npsn: "20109988",
    city: "Jakarta Selatan",
    website: "https://cendekiamulia.sch.id",
    principal_name: "Umar Rahayu, M.Pd.",
    principal_nip: "198205122009031004",
    logo_url: null,
    stamp_url: null,
    is_active: true,
    address: "Jl. Pendidikan Cendekia No. 12, Jakarta Selatan",
    phone: "021-5550192",
    email: "info@cendekiamulia.sch.id",
    custom_domain: "",
    nis_pattern: "{YEAR}{LEVEL}{SEQ:4}",
    max_students: 500,
    max_teachers: 150,
    check_in_time: "07:15",
    late_tolerance_minutes: 15,
    check_out_time: "15:00",
    gps_radius_meters: 150,
  };
}

export async function updateSchoolProfile(payload: {
  id: string;
  name: string;
  level: string;
  foundation_name?: string;
  npsn?: string;
  city?: string;
  website?: string;
  principal_name?: string;
  principal_nip?: string;
  logo_url?: string | null;
  stamp_url?: string | null;
  address: string;
  phone: string;
  email: string;
  nis_pattern: string;
  max_students: number;
  max_teachers: number;
  custom_domain?: string;
}) {
  await connection();
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("schools")
      .update({
        name: payload.name.trim(),
        level: payload.level,
        foundation_name: payload.foundation_name?.trim() || null,
        npsn: payload.npsn?.trim() || null,
        city: payload.city?.trim() || null,
        website: payload.website?.trim() || null,
        principal_name: payload.principal_name?.trim() || null,
        principal_nip: payload.principal_nip?.trim() || null,
        logo_url: payload.logo_url || null,
        stamp_url: payload.stamp_url || null,
        address: payload.address.trim() || null,
        phone: payload.phone.trim() || null,
        email: payload.email.trim() || null,
        nis_pattern: payload.nis_pattern.trim() || "{YEAR}{LEVEL}{SEQ:4}",
        max_students: Number(payload.max_students) || 500,
        max_teachers: Number(payload.max_teachers) || 150,
        custom_domain: payload.custom_domain?.trim() || null,
      })
      .eq("id", payload.id);

    if (error) return { success: false, error: error.message };
    revalidatePath("/settings/school");
    revalidatePath("/dashboard");
    revalidatePath("/rapor");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan profil sekolah",
    };
  }
}

export async function updateAttendanceRules(payload: {
  id: string;
  check_in_time: string;
  late_tolerance_minutes: number;
  check_out_time: string;
  gps_radius_meters: number;
}) {
  const supabase = await createClient();
  try {
    const { error } = await supabase
      .from("schools")
      .update({
        check_in_time: payload.check_in_time,
        late_tolerance_minutes: Number(payload.late_tolerance_minutes) || 15,
        check_out_time: payload.check_out_time,
        gps_radius_meters: Number(payload.gps_radius_meters) || 150,
      })
      .eq("id", payload.id);

    if (error) return { success: false, error: error.message };
    revalidatePath("/settings/attendance-rules");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan aturan absensi",
    };
  }
}

// =========================================================================
// 3. KELOLA MENU (school_menus)
// =========================================================================
export async function getSchoolMenus(schoolId?: string): Promise<SchoolMenuItem[]> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();
  try {
    const { data } = await supabase
      .from("school_menus")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("sort_order", { ascending: true });

    if (data && data.length > 0) return data as SchoolMenuItem[];
  } catch {
    // Fallback
  }
  return FALLBACK_MENUS(targetSchoolId);
}

export async function toggleSchoolMenu(payload: {
  id: string;
  school_id: string;
  menu_key: string;
  menu_label: string;
  group_name: string;
  href: string;
  is_enabled: boolean;
  sort_order: number;
}) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("school_menus").upsert(
      {
        school_id: payload.school_id,
        menu_key: payload.menu_key,
        menu_label: payload.menu_label,
        group_name: payload.group_name,
        href: payload.href,
        is_enabled: payload.is_enabled,
        sort_order: payload.sort_order,
      },
      { onConflict: "school_id,menu_key" }
    );
    if (error) return { success: false, error: error.message };
    revalidatePath("/settings/menus");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status menu",
    };
  }
}

// =========================================================================
// 4. MASTER AKADEMIK: TAHUN AJARAN, ANGKATAN, TINGKATAN KELAS
// =========================================================================
export async function getAcademicYears(schoolId?: string): Promise<AcademicYear[]> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();
  try {
    const { data } = await supabase
      .from("academic_years")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("is_active", { ascending: false })
      .order("start_date", { ascending: false });

    if (data && data.length > 0) return data as AcademicYear[];
  } catch {
    // Fallback
  }
  return targetSchoolId === INITIAL_SCHOOLS[0].id ? FALLBACK_ACADEMIC_YEARS : [];
}

export async function saveAcademicYear(payload: {
  id?: string;
  school_id?: string;
  name: string;
  semester: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  try {
    if (payload.is_active) {
      await supabase
        .from("academic_years")
        .update({ is_active: false })
        .eq("school_id", targetSchoolId);
    }

    const row = {
      school_id: targetSchoolId,
      name: payload.name.trim(),
      semester: payload.semester,
      start_date: payload.start_date,
      end_date: payload.end_date,
      is_active: payload.is_active,
    };

    if (payload.id) {
      const { error } = await supabase.from("academic_years").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("academic_years").insert(row);
      if (error) return { success: false, error: error.message };
    }

    revalidatePath("/academic-years");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan tahun ajaran",
    };
  }
}

export async function setActiveAcademicYear(schoolId: string, yearId: string) {
  const supabase = await createClient();
  try {
    await supabase
      .from("academic_years")
      .update({ is_active: false })
      .eq("school_id", schoolId);
    const { error } = await supabase
      .from("academic_years")
      .update({ is_active: true })
      .eq("id", yearId);
    if (error) return { success: false, error: error.message };
    revalidatePath("/academic-years");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mengaktifkan tahun ajaran",
    };
  }
}

export async function deleteAcademicYear(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("academic_years").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/academic-years");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus tahun ajaran",
    };
  }
}

export async function getCohorts(schoolId?: string): Promise<Cohort[]> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();
  try {
    const { data } = await supabase
      .from("cohorts")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("entry_year", { ascending: false });
    if (data && data.length > 0) return data as Cohort[];
  } catch {
    // Fallback
  }
  return targetSchoolId === INITIAL_SCHOOLS[0].id ? FALLBACK_COHORTS : [];
}

export async function saveCohort(payload: {
  id?: string;
  school_id?: string;
  name: string;
  entry_year: number;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  try {
    const row = {
      school_id: targetSchoolId,
      name: payload.name.trim(),
      entry_year: Number(payload.entry_year) || new Date().getFullYear(),
    };
    if (payload.id) {
      const { error } = await supabase.from("cohorts").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("cohorts").insert(row);
      if (error) return { success: false, error: error.message };
    }
    revalidatePath("/cohorts");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan angkatan",
    };
  }
}

export async function deleteCohort(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("cohorts").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/cohorts");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus angkatan",
    };
  }
}

export async function getGradeLevels(schoolId?: string): Promise<GradeLevelItem[]> {
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();
  try {
    const { data } = await supabase
      .from("grade_levels")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("level_number", { ascending: true });
    if (data && data.length > 0) return data as GradeLevelItem[];
  } catch {
    // Fallback
  }
  return FALLBACK_GRADE_LEVELS(targetSchoolId);
}

export async function saveGradeLevel(payload: {
  id?: string;
  school_id?: string;
  level_number: number;
  name: string;
  description?: string;
  is_active: boolean;
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  try {
    const row = {
      school_id: targetSchoolId,
      level_number: Number(payload.level_number) || 1,
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      is_active: payload.is_active,
    };
    if (payload.id && !payload.id.startsWith("g")) {
      const { error } = await supabase.from("grade_levels").update(row).eq("id", payload.id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase
        .from("grade_levels")
        .upsert(row, { onConflict: "school_id,level_number" });
      if (error) return { success: false, error: error.message };
    }
    revalidatePath("/grade-levels");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan tingkatan kelas",
    };
  }
}

export async function deleteGradeLevel(id: string) {
  const supabase = await createClient();
  try {
    const { error } = await supabase.from("grade_levels").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidatePath("/grade-levels");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal menghapus tingkatan kelas",
    };
  }
}
