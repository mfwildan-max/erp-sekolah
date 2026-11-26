import { AcademicYear, Subject } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";

export interface PpdbWave {
  id: string;
  school_id: string;
  academic_year_id?: string | null;
  name: string;
  start_date: string;
  end_date: string;
  registration_fee: number;
  quota: number;
  is_active: boolean;
}

export interface PpdbApplicant {
  id: string;
  school_id: string;
  wave_id?: string | null;
  registration_number: string;
  full_name: string;
  nisn?: string | null;
  gender: "L" | "P" | string;
  origin_school?: string | null;
  parent_name?: string | null;
  parent_phone?: string | null;
  document_status: "pending" | "verified" | "rejected" | string;
  payment_status: "unpaid" | "paid" | string;
  created_at?: string;
  wave?: PpdbWave | null;
}

export interface CbtQuestion {
  id: string;
  school_id: string;
  subject_id?: string | null;
  grade_level: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: "A" | "B" | "C" | "D" | string;
  difficulty: "Mudah" | "Sedang" | "Sulit" | string;
  subject?: Subject | null;
}

export interface CbtExam {
  id: string;
  school_id: string;
  subject_id?: string | null;
  title: string;
  exam_type: string;
  grade_level: number;
  duration_minutes: number;
  total_questions: number;
  participant_count: number;
  status: "draft" | "published" | string;
  scheduled_at?: string | null;
  subject?: Subject | null;
}

export interface FinanceInvoice {
  id: string;
  school_id: string;
  student_id?: string | null;
  invoice_number: string;
  title: string;
  category: string;
  amount: number;
  due_date: string;
  status: "unpaid" | "paid" | string;
  payment_method?: string | null;
  paid_at?: string | null;
  notes?: string | null;
  student?: StudentWithClass | null;
}

export interface PpdbContextData {
  academicYears: AcademicYear[];
  waves: PpdbWave[];
  applicants: PpdbApplicant[];
}

export interface CbtQuestionsContextData {
  subjects: Subject[];
  questions: CbtQuestion[];
}

export interface CbtExamsContextData {
  subjects: Subject[];
  exams: CbtExam[];
}

export interface FinanceContextData {
  students: StudentWithClass[];
  invoices: FinanceInvoice[];
  kpi: {
    totalAmount: number;
    paidAmount: number;
    unpaidAmount: number;
  };
}
