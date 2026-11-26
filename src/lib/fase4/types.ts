import { AcademicYear, Subject, Teacher } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";

export type TahfidzQuality = "Mumtaz" | "Jayyid Jiddan" | "Jayyid" | "Perlu Bimbingan";
export type TahfidzTargetStatus = "Tercapai" | "Proses" | "Perlu Pengulangan";

export interface HalaqohGroup {
  id: string;
  school_id: string;
  academic_year_id?: string | null;
  name: string;
  mentor_teacher_id?: string | null;
  target_juz: string;
  schedule_note?: string | null;
  is_active: boolean;
  mentor?: Teacher | null;
}

export interface TahfidzRecord {
  id: string;
  school_id: string;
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
  quality: TahfidzQuality | string;
  target_status: TahfidzTargetStatus | string;
  notes?: string | null;
  created_at?: string;
  student?: StudentWithClass | null;
  halaqoh?: HalaqohGroup | null;
  teacher?: Teacher | null;
}

export type AcademicDocType = "Modul Ajar" | "RPP" | "LKPD" | "Bahan Ajar";
export type AcademicDocStatus =
  | "draft"
  | "pending_review"
  | "revision_needed"
  | "approved";

export interface AcademicDocument {
  id: string;
  school_id: string;
  academic_year_id?: string | null;
  subject_id?: string | null;
  teacher_id?: string | null;
  title: string;
  doc_type: AcademicDocType | string;
  grade_level: number;
  semester: string;
  learning_objectives?: string | null;
  content_summary?: string | null;
  status: AcademicDocStatus | string;
  reviewer_note?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
  subject?: Subject | null;
  teacher?: Teacher | null;
}

export interface TahfidzContextData {
  academicYears: AcademicYear[];
  halaqohGroups: HalaqohGroup[];
  students: StudentWithClass[];
  teachers: Teacher[];
  records: TahfidzRecord[];
  kpi: {
    totalActiveStudents: number;
    todayDeposits: number;
    averageQualityLabel: string;
    targetAchievementPercent: number;
  };
}

export interface AcademicStudioContextData {
  academicYears: AcademicYear[];
  subjects: Subject[];
  teachers: Teacher[];
  documents: AcademicDocument[];
  summary: {
    total: number;
    draft: number;
    pending_review: number;
    revision_needed: number;
    approved: number;
  };
}
