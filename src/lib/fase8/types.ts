import { ClassItem, Subject, Teacher } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";

export interface LmsCourse {
  id: string;
  school_id: string;
  subject_id?: string | null;
  teacher_id?: string | null;
  title: string;
  description?: string | null;
  grade_level: number;
  status: "draft" | "published" | string;
  created_at?: string;
  subject?: Subject | null;
  teacher?: Teacher | null;
  enrolled_count?: number;
  lesson_count?: number;
}

export interface LmsLesson {
  id: string;
  course_id: string;
  chapter_title: string;
  lesson_title: string;
  content_type: "Teks" | "Video" | "Dokumen" | string;
  content_body?: string | null;
  video_url?: string | null;
  pdf_url?: string | null;
  duration_minutes?: number;
  sort_order: number;
}

export interface LmsEnrollment {
  id: string;
  course_id: string;
  student_id: string;
  student?: StudentWithClass | null;
}

export interface TahsinRecord {
  id: string;
  school_id: string;
  student_id: string;
  teacher_id?: string | null;
  record_date: string;
  book_level: string;
  page_number: number;
  fluency: "Lancar" | "Cukup Lancar" | "Perlu Bimbingan" | string;
  notes?: string | null;
  student?: StudentWithClass | null;
  teacher?: Teacher | null;
}

export interface TeachingJournal {
  id: string;
  school_id: string;
  teacher_id?: string | null;
  class_id?: string | null;
  subject_id?: string | null;
  journal_date: string;
  topic: string;
  notes?: string | null;
  teacher?: Teacher | null;
  class_item?: ClassItem | null;
  subject?: Subject | null;
}

export interface ReportsSummaryData {
  attendanceRows: {
    date: string;
    student_name: string;
    nis: string;
    class_name: string;
    status: string;
    note: string;
  }[];
  financeRows: {
    invoice_number: string;
    student_name: string;
    title: string;
    category: string;
    amount: number;
    status: string;
    payment_method: string;
  }[];
  tahfidzRows: {
    record_date: string;
    student_name: string;
    nis: string;
    juz: number;
    surah_name: string;
    ayah_range: string;
    quality: string;
    target_status: string;
  }[];
}
