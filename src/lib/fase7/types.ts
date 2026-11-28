import {
  AcademicYear,
  ClassItem,
  Subject,
  Teacher,
  TeachingAssignment,
} from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";

export interface PromotionClassCard extends ClassItem {
  active_student_count: number;
}

export interface PromotionContextData {
  academicYears: AcademicYear[];
  classes: PromotionClassCard[];
  students: StudentWithClass[];
  kpi: {
    totalActiveStudents: number;
    readyToPromoteCount: number;
    finalGradeCount: number;
  };
}

export interface LessonSlot {
  id: string;
  school_id: string;
  day_of_week: string;
  slot_order: number;
  label: string;
  slot_type: "Pelajaran" | "Istirahat" | string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
}

export interface ClassScheduleCell {
  id?: string;
  school_id: string;
  academic_year_id: string;
  class_id: string;
  day_of_week: string;
  slot_order: number;
  subject_id?: string | null;
  teacher_id?: string | null;
  subject?: Subject | null;
  teacher?: Teacher | null;
}

export interface ScheduleContextData {
  academicYears: AcademicYear[];
  classes: ClassItem[];
  subjects: Subject[];
  teachers: Teacher[];
  assignments: TeachingAssignment[];
  lessonSlots: LessonSlot[];
  schedules: ClassScheduleCell[];
}

export interface ReportScoreItem {
  id?: string;
  report_card_id?: string;
  subject_id: string;
  score: number;
  predicate: string;
  description: string;
}

export interface StudentReportCard {
  id?: string;
  school_id: string;
  academic_year_id: string;
  class_id: string;
  student_id: string;
  status: "Belum Diisi" | "Draf" | "Final" | string;
  homeroom_note?: string | null;
  finalized_at?: string | null;
  student?: StudentWithClass;
  scores: ReportScoreItem[];
  filled_count: number;
  total_subjects: number;
}

export interface RaporContextData {
  academicYears: AcademicYear[];
  classes: ClassItem[];
  subjects: Subject[];
  selectedAcademicYearId: string;
  selectedClassId: string;
  reportCards: StudentReportCard[];
  kpi: {
    totalStudents: number;
    notFilledCount: number;
    draftCount: number;
    finalCount: number;
  };
}
