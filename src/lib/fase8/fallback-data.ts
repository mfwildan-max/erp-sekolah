import { LmsCourse, LmsLesson, TahsinRecord, TeachingJournal } from "./types";
import { FALLBACK_CLASSES, FALLBACK_SUBJECTS, FALLBACK_TEACHERS } from "@/lib/academic/fallback-data";
import { FALLBACK_STUDENTS } from "@/lib/attendance/fallback-data";

const todayIso = () => new Date().toISOString().split("T")[0];

export const FALLBACK_LMS_COURSES: LmsCourse[] = [
  {
    id: "50505050-0000-0000-0000-000000000001",
    school_id: "11111111-1111-1111-1111-111111111101",
    subject_id: FALLBACK_SUBJECTS[1].id,
    teacher_id: FALLBACK_TEACHERS[0].id,
    title: "Matematika Dasar — Berhitung & Geometri",
    description: "Kursus interaktif pengenalan angka, penjumlahan, dan bangun datar.",
    grade_level: 1,
    status: "published",
    subject: FALLBACK_SUBJECTS[1],
    teacher: FALLBACK_TEACHERS[0],
    enrolled_count: 2,
    lesson_count: 2,
  },
  {
    id: "50505050-0000-0000-0000-000000000002",
    school_id: "11111111-1111-1111-1111-111111111101",
    subject_id: FALLBACK_SUBJECTS[3].id,
    teacher_id: FALLBACK_TEACHERS[2].id,
    title: "IPA Kelas 4 — Energi & Perubahan Wujud",
    description: "Eksperimen sains sederhana dan video pembelajaran interaktif.",
    grade_level: 4,
    status: "draft",
    subject: FALLBACK_SUBJECTS[3],
    teacher: FALLBACK_TEACHERS[2],
    enrolled_count: 0,
    lesson_count: 0,
  },
];

export const FALLBACK_LMS_LESSONS: LmsLesson[] = [
  {
    id: "50505051-0000-0000-0000-000000000001",
    course_id: "50505050-0000-0000-0000-000000000001",
    chapter_title: "Bab 1: Bilangan Cacah",
    lesson_title: "Mengenal Angka 1 sampai 20",
    content_type: "Teks",
    content_body: "Pelajari cara membaca dan menulis bilangan 1 hingga 20 dengan benda konkret di sekitar kelas.",
    video_url: null,
    sort_order: 1,
  },
  {
    id: "50505051-0000-0000-0000-000000000002",
    course_id: "50505050-0000-0000-0000-000000000001",
    chapter_title: "Bab 1: Bilangan Cacah",
    lesson_title: "Video Penjumlahan Mudah",
    content_type: "Video",
    content_body: "Tonton video penjelasan penjumlahan menggunakan metode jari.",
    video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    sort_order: 2,
  },
];

export const FALLBACK_TAHSIN_RECORDS: TahsinRecord[] = [
  {
    id: "60606060-0000-0000-0000-000000000001",
    school_id: "11111111-1111-1111-1111-111111111101",
    student_id: FALLBACK_STUDENTS[0].id,
    teacher_id: FALLBACK_TEACHERS[3].id,
    record_date: todayIso(),
    book_level: "Iqro 4",
    page_number: 18,
    fluency: "Lancar",
    notes: "Makhraj huruf ain sudah tepat",
    student: FALLBACK_STUDENTS[0],
    teacher: FALLBACK_TEACHERS[3],
  },
  {
    id: "60606060-0000-0000-0000-000000000002",
    school_id: "11111111-1111-1111-1111-111111111101",
    student_id: FALLBACK_STUDENTS[1].id,
    teacher_id: FALLBACK_TEACHERS[6].id,
    record_date: todayIso(),
    book_level: "Al-Qur'an",
    page_number: 12,
    fluency: "Lancar",
    notes: "Tajwid mad thabi'i baik",
    student: FALLBACK_STUDENTS[1],
    teacher: FALLBACK_TEACHERS[6],
  },
  {
    id: "60606060-0000-0000-0000-000000000003",
    school_id: "11111111-1111-1111-1111-111111111101",
    student_id: FALLBACK_STUDENTS[2].id,
    teacher_id: FALLBACK_TEACHERS[3].id,
    record_date: todayIso(),
    book_level: "Iqro 2",
    page_number: 24,
    fluency: "Perlu Bimbingan",
    notes: "Latih perbedaan huruf dzal dan zay",
    student: FALLBACK_STUDENTS[2],
    teacher: FALLBACK_TEACHERS[3],
  },
];

export const FALLBACK_TEACHING_JOURNALS: TeachingJournal[] = [
  {
    id: "70707070-0000-0000-0000-000000000001",
    school_id: "11111111-1111-1111-1111-111111111101",
    teacher_id: FALLBACK_TEACHERS[0].id,
    class_id: FALLBACK_CLASSES[0].id,
    subject_id: FALLBACK_SUBJECTS[1].id,
    journal_date: todayIso(),
    topic: "Penjumlahan Bilangan 1 s/d 20",
    notes: "Seluruh siswa aktif mengerjakan latihan soal di papan tulis.",
    teacher: FALLBACK_TEACHERS[0],
    class_item: FALLBACK_CLASSES[0],
    subject: FALLBACK_SUBJECTS[1],
  },
];
