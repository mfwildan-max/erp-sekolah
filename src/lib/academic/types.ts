export interface AcademicYear {
  id: string;
  school_id: string;
  name: string;
  semester: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export interface Cohort {
  id: string;
  school_id: string;
  name: string;
  entry_year: number;
}

export interface Teacher {
  id: string;
  school_id: string;
  full_name: string;
  employee_number: string;
  phone: string;
  max_jp_weekly: number;
  is_active: boolean;
}

export interface ClassItem {
  id: string;
  school_id: string;
  academic_year_id: string;
  cohort_id?: string;
  name: string;
  grade_level: number;
  room_name?: string | null;
  homeroom_teacher_id?: string | null;
  seat_quota: number;
  student_count?: number;
  cohort_name?: string;
  homeroom_teacher?: {
    id: string;
    full_name: string;
    employee_number: string;
  } | null;
}

export interface Subject {
  id: string;
  school_id: string;
  code: string;
  name: string;
  category: "Wajib" | "Muatan Lokal" | "Diniyah / Tahfidz";
  default_jp: number;
  kkm: number;
  is_active: boolean;
}

export interface TeachingAssignment {
  id: string;
  school_id: string;
  academic_year_id: string;
  class_id: string;
  subject_id: string;
  teacher_id: string;
  jp_per_week: number;
  subject?: Subject;
  teacher?: Teacher;
  class_item?: ClassItem;
}

export interface Student {
  id: string;
  school_id: string;
  class_id?: string;
  cohort_id?: string;
  full_name: string;
  nis: string;
  nisn?: string;
  gender: "L" | "P";
  status: "active" | "graduated" | "transferred" | "inactive";
}

export interface TeacherJpLoad {
  teacher: Teacher;
  total_jp: number;
  max_jp: number;
  percentage: number;
  is_overload: boolean;
  assignments: {
    class_name: string;
    subject_name: string;
    jp_per_week: number;
  }[];
}
