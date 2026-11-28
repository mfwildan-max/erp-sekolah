"use server";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import {
  FALLBACK_ACADEMIC_YEARS,
  FALLBACK_CLASSES,
  FALLBACK_SUBJECTS,
  FALLBACK_TEACHERS,
} from "@/lib/academic/fallback-data";
import { FALLBACK_STUDENTS } from "@/lib/attendance/fallback-data";
import {
  getRaporLayoutSettings,
  RaporLayoutSettings,
} from "@/lib/rapor/settings-actions";

export interface RaporPrintScoreRow {
  subject_id: string;
  subject_name: string;
  score: number;
  predicate: string;
  description: string;
}

export interface RaporPrintData {
  school: {
    id: string;
    name: string;
    foundation_name: string;
    address: string;
    phone: string;
    city: string;
    level: string;
    logo_url: string | null;
    stamp_url: string | null;
    principal_nip: string | null;
  };
  academicYear: {
    id: string;
    name: string;
    semester: string;
  };
  student: {
    id: string;
    full_name: string;
    nis: string;
    nisn: string;
    class_name: string;
    grade_level: number;
    fase: string;
    homeroom_teacher: string;
  };
  scores: RaporPrintScoreRow[];
  attendance: {
    sick: number;
    permit: number;
    absent: number;
  };
  homeroomNote: string;
  status: string;
  principalName: string;
  signatureDataUrl: string | null;
  autoStampSignature: boolean;
  printedDateLabel: string;
  layoutSettings: RaporLayoutSettings;
}

function getKurikulumMerdekaFase(gradeLevel: number): string {
  if (gradeLevel <= 2) return "Fase A";
  if (gradeLevel <= 4) return "Fase B";
  if (gradeLevel <= 6) return "Fase C";
  if (gradeLevel <= 9) return "Fase D";
  if (gradeLevel === 10) return "Fase E";
  return "Fase F";
}

function calcPredicate(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score > 0) return "D";
  return "-";
}

export async function getRaporPrintData(
  studentId: string,
  yearId?: string
): Promise<RaporPrintData | null> {
  await connection();
  const cookieStore = await cookies();
  const activeSchoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const supabase = await createClient();

  const printedDateLabel = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  try {
    // 1. Student & Class
    const { data: dbStudent } = await supabase
      .from("students")
      .select("id, school_id, full_name, nis, nisn, class_id")
      .eq("id", studentId)
      .maybeSingle();

    const fbStudent = FALLBACK_STUDENTS.find((s) => s.id === studentId) || FALLBACK_STUDENTS[0];
    const targetSchoolId = dbStudent?.school_id || activeSchoolId;

    // 2. School Info
    const { data: dbSchool } = await supabase
      .from("schools")
      .select("id, name, foundation_name, address, phone, city, level, logo_url, stamp_url, principal_name, principal_nip")
      .eq("id", targetSchoolId)
      .maybeSingle();

    const refSchool =
      INITIAL_SCHOOLS.find((s) => s.id === targetSchoolId) || INITIAL_SCHOOLS[0];

    const schoolInfo = {
      id: targetSchoolId,
      name: dbSchool?.name || refSchool.name,
      foundation_name: dbSchool?.foundation_name || refSchool.foundation_name,
      address:
        dbSchool?.address ||
        "Jl. Pendidikan Cendekia No. 10, Kebayoran Baru, Jakarta Selatan",
      phone: dbSchool?.phone || "(021) 720-1234",
      city: dbSchool?.city || "Jakarta Selatan",
      level: dbSchool?.level || refSchool.level,
      logo_url: dbSchool?.logo_url || null,
      stamp_url: dbSchool?.stamp_url || null,
      principal_nip: dbSchool?.principal_nip || null,
    };

    // 3. Class Info
    const targetClassId = dbStudent?.class_id || fbStudent.class_id;
    const { data: dbClass } = targetClassId
      ? await supabase
          .from("classes")
          .select("id, name, grade_level, homeroom_teacher_id")
          .eq("id", targetClassId)
          .maybeSingle()
      : { data: null };

    const fbClass =
      FALLBACK_CLASSES.find((c) => c.id === targetClassId) || FALLBACK_CLASSES[0];
    const gradeLevel = dbClass?.grade_level || fbClass?.grade_level || 1;
    const className = dbClass?.name || fbClass?.name || "1A";

    let homeroomTeacher = FALLBACK_TEACHERS[0]?.full_name || "Wali Kelas";
    if (dbClass?.homeroom_teacher_id) {
      const { data: dbTeacher } = await supabase
        .from("teachers")
        .select("full_name")
        .eq("id", dbClass.homeroom_teacher_id)
        .maybeSingle();
      if (dbTeacher?.full_name) homeroomTeacher = dbTeacher.full_name;
    }

    // 4. Academic Year
    const { data: dbYears } = await supabase
      .from("academic_years")
      .select("id, name, semester, is_active")
      .eq("school_id", targetSchoolId)
      .order("start_date", { ascending: false });

    const yearsList = dbYears && dbYears.length > 0 ? dbYears : FALLBACK_ACADEMIC_YEARS;
    const activeYear =
      (yearId ? yearsList.find((y: any) => y.id === yearId) : null) ||
      yearsList.find((y: any) => y.is_active) ||
      yearsList[0];

    // 5. Subjects
    const { data: dbSubjects } = await supabase
      .from("subjects")
      .select("id, name")
      .eq("school_id", targetSchoolId)
      .eq("is_active", true)
      .order("name", { ascending: true });

    const subjectsList =
      dbSubjects && dbSubjects.length > 0 ? dbSubjects : FALLBACK_SUBJECTS;

    // 6. Report Card & Scores
    const { data: dbCard } = await supabase
      .from("student_report_cards")
      .select("id, status, homeroom_note")
      .eq("school_id", targetSchoolId)
      .eq("student_id", studentId)
      .eq("academic_year_id", activeYear.id)
      .maybeSingle();

    let dbScores: any[] = [];
    if (dbCard?.id) {
      const { data: sRows } = await supabase
        .from("student_report_scores")
        .select("subject_id, score, predicate, description")
        .eq("report_card_id", dbCard.id);
      dbScores = sRows || [];
    }

    const scoreMap = new Map(dbScores.map((s) => [s.subject_id, s]));
    const scores: RaporPrintScoreRow[] = subjectsList.map((subj: any) => {
      const row = scoreMap.get(subj.id);
      const numScore = row ? Number(row.score) : 0;
      return {
        subject_id: subj.id,
        subject_name: subj.name,
        score: numScore,
        predicate: row?.predicate || calcPredicate(numScore),
        description:
          row?.description ||
          (numScore > 0
            ? "Menunjukkan penguasaan kompetensi dasar mata pelajaran dengan baik."
            : "-"),
      };
    });

    // 7. Attendance Summary (S, I, A)
    const { data: attRows } = await supabase
      .from("student_attendances")
      .select("status")
      .eq("student_id", studentId);

    let sick = 0;
    let permit = 0;
    let absent = 0;
    for (const a of (attRows || []) as any[]) {
      if (a.status === "S") sick += 1;
      else if (a.status === "I") permit += 1;
      else if (a.status === "A") absent += 1;
    }

    // 8. Principal & Digital Signature
    let principalName = dbSchool?.principal_name || "Umar Rahayu, M.Pd.";
    if (!dbSchool?.principal_name) {
      const { data: principalRow } = await supabase
        .from("school_staff_users")
        .select("full_name")
        .eq("school_id", targetSchoolId)
        .ilike("role_name", "%Kepala Sekolah%")
        .limit(1)
        .maybeSingle();
      if (principalRow?.full_name) {
        principalName = principalRow.full_name;
      }
    }

    let signatureDataUrl: string | null = null;
    let autoStampSignature = false;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("signature_data_url, auto_stamp_signature")
        .eq("id", user.id)
        .maybeSingle();
      if (prof?.auto_stamp_signature && prof?.signature_data_url) {
        signatureDataUrl = prof.signature_data_url;
        autoStampSignature = true;
      }
    }
    if (!autoStampSignature) {
      const { data: anyStamp } = await supabase
        .from("profiles")
        .select("signature_data_url, auto_stamp_signature")
        .eq("auto_stamp_signature", true)
        .not("signature_data_url", "is", null)
        .limit(1)
        .maybeSingle();
      if (anyStamp?.signature_data_url) {
        signatureDataUrl = anyStamp.signature_data_url;
        autoStampSignature = true;
      }
    }

    const layoutSettings = await getRaporLayoutSettings(targetSchoolId);

    return {
      school: schoolInfo,
      academicYear: {
        id: activeYear.id,
        name: activeYear.name,
        semester: activeYear.semester || "Ganjil",
      },
      student: {
        id: dbStudent?.id || fbStudent.id,
        full_name: dbStudent?.full_name || fbStudent.full_name,
        nis: dbStudent?.nis || fbStudent.nis,
        nisn: dbStudent?.nisn || "-",
        class_name: className,
        grade_level: gradeLevel,
        fase: getKurikulumMerdekaFase(gradeLevel),
        homeroom_teacher: homeroomTeacher,
      },
      scores,
      attendance: { sick, permit, absent },
      homeroomNote:
        dbCard?.homeroom_note ||
        "Ananda menunjukkan perkembangan sikap, kedisiplinan, dan capaian belajar yang baik selama semester ini.",
      status: dbCard?.status || "Draf",
      principalName,
      signatureDataUrl,
      autoStampSignature,
      printedDateLabel,
      layoutSettings,
    };
  } catch {
    return null;
  }
}
