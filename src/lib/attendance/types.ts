import { Student, Teacher, ClassItem } from "@/lib/academic/types";

export type AttendanceStatusCode = "H" | "S" | "I" | "A" | "T";
export type TeacherAttendanceStatus = "on_time" | "late" | "permit" | "sick" | "absent";
export type LeaveRequestStatus = "pending" | "approved" | "rejected";
export type LeaveType = "S" | "I";

export interface StudentWithClass extends Student {
  class_name?: string;
  grade_level?: number;
}

export interface StudentAttendanceRecord {
  id?: string;
  school_id: string;
  academic_year_id?: string | null;
  class_id: string;
  student_id: string;
  date: string;
  status: AttendanceStatusCode;
  note?: string | null;
  student?: StudentWithClass;
}

export interface TeacherAttendanceRecord {
  id: string;
  school_id: string;
  teacher_id: string;
  date: string;
  check_in_at?: string | null;
  check_out_at?: string | null;
  status: TeacherAttendanceStatus;
  latitude?: number | null;
  longitude?: number | null;
  note?: string | null;
  teacher?: Teacher;
}

export interface LeaveRequestRecord {
  id: string;
  school_id: string;
  applicant_type: "teacher" | "student";
  teacher_id?: string | null;
  student_id?: string | null;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  status: LeaveRequestStatus;
  review_note?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  teacher?: Teacher | null;
  student?: StudentWithClass | null;
}

export interface StudentAttendanceRowInput {
  student_id: string;
  status: AttendanceStatusCode;
  note?: string | null;
}

export interface AttendancePageContext {
  classes: ClassItem[];
  teachers: Teacher[];
  students: StudentWithClass[];
}
