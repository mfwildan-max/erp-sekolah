import { LessonSlot, ClassScheduleCell } from "./types";
import { FALLBACK_CLASSES, FALLBACK_SUBJECTS, FALLBACK_TEACHERS } from "@/lib/academic/fallback-data";

export const DAYS_OF_WEEK = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const WEEKDAYS_ONLY = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];

export const FALLBACK_LESSON_SLOTS: LessonSlot[] = [
  { id: "ls-1", school_id: "11111111-1111-1111-1111-111111111101", day_of_week: "Senin", slot_order: 1, label: "Jam ke-1", slot_type: "Pelajaran", start_time: "07:15", end_time: "07:50", duration_minutes: 35 },
  { id: "ls-2", school_id: "11111111-1111-1111-1111-111111111101", day_of_week: "Senin", slot_order: 2, label: "Jam ke-2", slot_type: "Pelajaran", start_time: "07:50", end_time: "08:25", duration_minutes: 35 },
  { id: "ls-3", school_id: "11111111-1111-1111-1111-111111111101", day_of_week: "Senin", slot_order: 3, label: "Istirahat Pagi", slot_type: "Istirahat", start_time: "08:25", end_time: "08:45", duration_minutes: 20 },
  { id: "ls-4", school_id: "11111111-1111-1111-1111-111111111101", day_of_week: "Senin", slot_order: 4, label: "Jam ke-3", slot_type: "Pelajaran", start_time: "08:45", end_time: "09:20", duration_minutes: 35 },
  { id: "ls-5", school_id: "11111111-1111-1111-1111-111111111101", day_of_week: "Senin", slot_order: 5, label: "Jam ke-4", slot_type: "Pelajaran", start_time: "09:20", end_time: "09:55", duration_minutes: 35 },
];

export const FALLBACK_SCHEDULES: ClassScheduleCell[] = [
  {
    id: "sch-1",
    school_id: "11111111-1111-1111-1111-111111111101",
    academic_year_id: "44444444-4444-4444-4444-444444444401",
    class_id: FALLBACK_CLASSES[0].id,
    day_of_week: "Senin",
    slot_order: 1,
    subject_id: FALLBACK_SUBJECTS[1].id,
    teacher_id: FALLBACK_TEACHERS[0].id,
    subject: FALLBACK_SUBJECTS[1],
    teacher: FALLBACK_TEACHERS[0],
  },
  {
    id: "sch-2",
    school_id: "11111111-1111-1111-1111-111111111101",
    academic_year_id: "44444444-4444-4444-4444-444444444401",
    class_id: FALLBACK_CLASSES[0].id,
    day_of_week: "Senin",
    slot_order: 2,
    subject_id: FALLBACK_SUBJECTS[2].id,
    teacher_id: FALLBACK_TEACHERS[1].id,
    subject: FALLBACK_SUBJECTS[2],
    teacher: FALLBACK_TEACHERS[1],
  },
];
