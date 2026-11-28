import { Subject } from "@/lib/academic/types";

export type QuestionType = "PG" | "BS" | "ISIAN" | "ESAI";

export interface UpgradedCbtQuestion {
  id: string;
  school_id: string;
  subject_id?: string | null;
  grade_level: number;
  question_type: QuestionType | string;
  points: number;
  is_rtl: boolean;
  question_text: string;
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
  correct_answer: string;
  short_answer?: string | null;
  difficulty: "Mudah" | "Sedang" | "Sulit" | string;
  subject?: Subject | null;
}

export interface UpgradedCbtExam {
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
  exam_code?: string | null;
  exam_token: string;
  target_group: "Per Kelas" | "Calon Siswa PPDB" | string;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  show_score_immediately: boolean;
  scheduled_at?: string | null;
  subject?: Subject | null;
}

export interface CbtAttemptRecord {
  id: string;
  exam_id: string;
  school_id: string;
  student_name: string;
  student_nis: string;
  status: "in_progress" | "submitted" | string;
  started_at: string;
  submitted_at?: string | null;
  auto_score: number;
  manual_score: number;
  total_score: number;
  tab_switch_count: number;
}

export interface CbtAttemptAnswer {
  id?: string;
  attempt_id: string;
  question_id: string;
  answer_text: string;
  is_flagged: boolean;
  is_correct: boolean;
  awarded_points: number;
}
