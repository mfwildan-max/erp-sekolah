"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  FileEdit,
  Users,
  Plus,
  ArrowRight,
  X,
  Loader2,
  Send,
  Archive,
  Check,
  ExternalLink,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Subject, Teacher } from "@/lib/academic/types";
import { LmsCourse } from "@/lib/fase8/types";
import { saveLmsCourse, toggleLmsCourseStatus } from "@/lib/fase8/actions";
import { LmsGuideStatus } from "@/lib/lms/portal-actions";

interface LmsClientProps {
  schoolId: string;
  courses: LmsCourse[];
  subjects: Subject[];
  teachers: Teacher[];
  kpi: {
    totalCourses: number;
    publishedCourses: number;
    draftCourses: number;
    totalEnrolledStudents: number;
  };
  guideStatus: LmsGuideStatus;
}

export function LmsClient({
  schoolId,
  courses,
  subjects,
  teachers,
  kpi,
  guideStatus,
}: LmsClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || "");
  const [gradeLevel, setGradeLevel] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const guideSteps = [
    {
      num: 1,
      title: "Buat Kursus",
      desc: "Tentukan judul, mapel, dan tingkat.",
      done: guideStatus.hasCourse || courses.length > 0,
    },
    {
      num: 2,
      title: "Susun Bab & Materi",
      desc: "Isi teks, video YouTube, atau PDF.",
      done: guideStatus.hasLessons,
    },
    {
      num: 3,
      title: "Daftarkan Siswa",
      desc: "Masukkan siswa per kelas atau individu.",
      done: guideStatus.hasEnrollments,
    },
    {
      num: 4,
      title: "Terbitkan Kursus",
      desc: "Ubah status Draft menjadi Terbit.",
      done: guideStatus.hasPublished || kpi.publishedCourses > 0,
    },
    {
      num: 5,
      title: "Pantau & Koreksi",
      desc: "Pantau progres belajar siswa real-time.",
      done: guideStatus.hasProgress,
    },
  ];
  const completedGuideCount = guideSteps.filter((s) => s.done).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setIsSaving(true);
    const res = await saveLmsCourse({
      school_id: schoolId,
      subject_id: subjectId || null,
      teacher_id: teacherId || null,
      title,
      description,
      grade_level: gradeLevel,
      status: "draft",
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal membuat kursus");
      return;
    }
    setTitle("");
    setDescription("");
    setModalOpen(false);
    router.refresh();
  };

  const handleToggle = async (c: LmsCourse) => {
    setBusyId(c.id);
    await toggleLmsCourseStatus(
      c.id,
      c.status === "published" ? "draft" : "published"
    );
    setBusyId(null);
    router.refresh();
  };

  const handleCopyPortalLink = (courseId: string) => {
    const url = `${window.location.origin}/portal/lms/${courseId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(courseId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Pembelajaran Digital (LMS)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola kursus, bab materi teks/video/PDF, pendaftaran rombel, dan portal belajar siswa.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Kursus
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Kursus</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{kpi.totalCourses}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Terbit</p>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{kpi.publishedCourses}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <FileEdit className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Draft</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{kpi.draftCourses}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Siswa Ikut Kursus</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{kpi.totalEnrolledStudents}</p>
          </div>
        </div>
      </div>

      {/* Panduan Membuat Pembelajaran (5 Langkah) */}
      <div className="bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/60 rounded-2xl p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Panduan Membuat Pembelajaran
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ikuti 5 langkah berikut untuk menyiapkan kelas digital siap akses bagi siswa.
            </p>
          </div>
          <Badge variant="outline" className="bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800 w-fit">
            Progres: {completedGuideCount}/5 Langkah
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {guideSteps.map((g) => (
            <div
              key={g.num}
              className={`rounded-xl p-3 border transition-colors ${
                g.done
                  ? "bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-900"
                  : "bg-white/80 dark:bg-slate-900/70 border-blue-100 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 mb-1">
                <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400">
                  Langkah {g.num}
                </span>
                {g.done ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </span>
                ) : (
                  <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center text-[10px] font-bold">
                    {g.num}
                  </span>
                )}
              </div>
              <p className="font-bold text-slate-900 dark:text-slate-100">{g.title}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{g.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Course Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((course) => {
          const isPub = course.status === "published";
          return (
            <div
              key={course.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between gap-4 shadow-2xs"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline" className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800">
                    {course.subject?.name || "Umum"} • Kelas {course.grade_level}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={
                      isPub
                        ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                    }
                  >
                    {isPub ? "Terbit" : "Draft"}
                  </Badge>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{course.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {course.description || "Tidak ada deskripsi."}
                </p>

                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  <span>{course.lesson_count || 0} Materi</span>
                  <span>•</span>
                  <span>{course.enrolled_count || 0} Siswa</span>
                  <span>•</span>
                  <span className="truncate">{course.teacher?.full_name || "Guru"}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === course.id}
                    onClick={() => handleToggle(course)}
                    className="h-8 text-xs gap-1"
                  >
                    {isPub ? (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        Draft
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 text-emerald-600" />
                        Terbitkan
                      </>
                    )}
                  </Button>

                  <Link
                    href={`/lms/${course.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Kelola Kursus
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyPortalLink(course.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedId === course.id ? "Link Disalin!" : "Salin Link Siswa"}
                  </button>
                  <Link
                    href={`/portal/lms/${course.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Portal Siswa
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Buat Kursus */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Buat Kursus LMS Baru</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Kursus
                </label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Bahasa Arab Kelas 3"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Mata Pelajaran
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tingkat Kelas
                  </label>
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(Number(e.target.value))}
                    className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                      <option key={g} value={g}>
                        Kelas {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Guru Pengampu
                </label>
                <select
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs text-slate-900 dark:text-slate-100"
                  placeholder="Ringkasan capaian belajar..."
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Simpan Kursus
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
