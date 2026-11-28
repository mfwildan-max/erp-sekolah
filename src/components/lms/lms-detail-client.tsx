"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Video,
  FileText,
  FileSpreadsheet,
  Trash2,
  UserPlus,
  Users,
  Send,
  Archive,
  X,
  Loader2,
  ExternalLink,
  Copy,
  Check,
  BarChart3,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClassItem } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";
import { LmsCourse, LmsEnrollment, LmsLesson } from "@/lib/fase8/types";
import {
  deleteLmsLesson,
  enrollStudentInCourse,
  toggleLmsCourseStatus,
} from "@/lib/fase8/actions";
import {
  enrollClassInCourse,
  LmsStudentProgressRow,
  saveLmsLessonWithPdf,
} from "@/lib/lms/portal-actions";

interface LmsDetailClientProps {
  course: LmsCourse;
  lessons: LmsLesson[];
  enrollments: LmsEnrollment[];
  students: StudentWithClass[];
  classes: ClassItem[];
  progressRows: LmsStudentProgressRow[];
}

export function LmsDetailClient({
  course,
  lessons,
  enrollments,
  students,
  classes,
  progressRows,
}: LmsDetailClientProps) {
  const router = useRouter();
  const [lessonModal, setLessonModal] = useState(false);
  const [chapterTitle, setChapterTitle] = useState("Bab 1");
  const [lessonTitle, setLessonTitle] = useState("");
  const [contentType, setContentType] = useState<"Teks" | "Video" | "Dokumen">("Teks");
  const [contentBody, setContentBody] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [isSavingLesson, setIsSavingLesson] = useState(false);

  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || "");
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || "");
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isEnrollingClass, setIsEnrollingClass] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState("");
  const [isToggling, setIsToggling] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isPublished = course.status === "published";

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle.trim()) return;
    setIsSavingLesson(true);
    const res = await saveLmsLessonWithPdf({
      course_id: course.id,
      chapter_title: chapterTitle,
      lesson_title: lessonTitle,
      content_type: contentType,
      content_body: contentBody,
      video_url: contentType === "Video" ? videoUrl : undefined,
      pdf_url: contentType === "Dokumen" ? pdfUrl : undefined,
      duration_minutes: durationMinutes,
      sort_order: lessons.length + 1,
    });
    setIsSavingLesson(false);
    if (!res.success) {
      alert(res.error || "Gagal menambah materi.");
      return;
    }
    setLessonTitle("");
    setContentBody("");
    setVideoUrl("");
    setPdfUrl("");
    setLessonModal(false);
    router.refresh();
  };

  const handleEnroll = async () => {
    if (!selectedStudentId) return;
    setIsEnrolling(true);
    setEnrollMessage("");
    await enrollStudentInCourse(course.id, selectedStudentId);
    setIsEnrolling(false);
    setEnrollMessage("Siswa berhasil didaftarkan.");
    router.refresh();
  };

  const handleEnrollClass = async () => {
    if (!selectedClassId) return;
    setIsEnrollingClass(true);
    setEnrollMessage("");
    const res = await enrollClassInCourse(course.id, selectedClassId);
    setIsEnrollingClass(false);
    if (res.success) {
      setEnrollMessage(`${res.addedCount} siswa dari kelas terpilih berhasil didaftarkan.`);
      router.refresh();
    } else {
      setEnrollMessage(res.error || "Gagal mendaftarkan kelas.");
    }
  };

  const handleToggleStatus = async () => {
    setIsToggling(true);
    await toggleLmsCourseStatus(course.id, isPublished ? "draft" : "published");
    setIsToggling(false);
    router.refresh();
  };

  const handleCopyPortalLink = () => {
    const url = `${window.location.origin}/portal/lms/${course.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/lms"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Daftar Kursus
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {course.title}
            </h1>
            <Badge
              variant="outline"
              className={
                isPublished
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
              }
            >
              {isPublished ? "Terbit" : "Draft"}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{course.description}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={handleCopyPortalLink}
            className="gap-1.5"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            {copiedLink ? "Link Disalin" : "Salin Link Belajar Siswa"}
          </Button>
          <Button
            type="button"
            onClick={handleToggleStatus}
            disabled={isToggling}
            className={
              isPublished
                ? "bg-slate-700 hover:bg-slate-800 text-white gap-1.5"
                : "bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
            }
          >
            {isPublished ? (
              <>
                <Archive className="w-4 h-4" />
                Tarik ke Draft
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Terbitkan Kursus
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 3 Tabs: Materi, Peserta, Progres */}
      <Tabs defaultValue="materi" className="space-y-4">
        <TabsList className="bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
          <TabsTrigger value="materi" className="gap-1.5 text-xs rounded-lg">
            <BookOpen className="w-3.5 h-3.5" />
            Materi ({lessons.length})
          </TabsTrigger>
          <TabsTrigger value="peserta" className="gap-1.5 text-xs rounded-lg">
            <Users className="w-3.5 h-3.5" />
            Peserta ({enrollments.length})
          </TabsTrigger>
          <TabsTrigger value="progres" className="gap-1.5 text-xs rounded-lg">
            <BarChart3 className="w-3.5 h-3.5" />
            Progres Belajar
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: MATERI */}
        <TabsContent value="materi" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Bab & Sub-Materi Pembelajaran ({lessons.length})
            </h2>
            <Button
              type="button"
              size="sm"
              onClick={() => setLessonModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Materi
            </Button>
          </div>

          <div className="space-y-3">
            {lessons.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 py-10 text-center text-xs text-slate-400">
                Belum ada materi yang ditambahkan.
              </div>
            ) : (
              lessons.map((l) => (
                <div
                  key={l.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-start justify-between gap-4 shadow-2xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700">
                        {l.chapter_title}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={
                          l.content_type === "Video"
                            ? "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800 gap-1"
                            : l.content_type === "Dokumen"
                            ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 gap-1"
                            : "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 gap-1"
                        }
                      >
                        {l.content_type === "Video" ? (
                          <Video className="w-3 h-3" />
                        ) : l.content_type === "Dokumen" ? (
                          <FileSpreadsheet className="w-3 h-3" />
                        ) : (
                          <FileText className="w-3 h-3" />
                        )}
                        {l.content_type}
                      </Badge>
                      {l.duration_minutes ? (
                        <span className="text-[11px] text-slate-400">{l.duration_minutes} mnt</span>
                      ) : null}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{l.lesson_title}</h4>
                    {l.content_body && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">{l.content_body}</p>
                    )}
                    <div className="flex items-center gap-4 flex-wrap">
                      {l.video_url && (
                        <a
                          href={l.video_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-1"
                        >
                          Tautan Video YouTube
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {l.pdf_url && (
                        <a
                          href={l.pdf_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline pt-1"
                        >
                          Tautan File PDF
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await deleteLmsLesson(l.id, course.id);
                      router.refresh();
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        {/* TAB 2: PESERTA */}
        <TabsContent value="peserta" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Enroll Per Kelas / Rombel */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-2xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Daftarkan Per Kelas / Rombel (Massal)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tambahkan seluruh siswa aktif di satu kelas sekaligus ke kursus ini.
              </p>
              <div className="flex gap-2">
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Kelas {c.name} (Tingkat {c.grade_level})
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  disabled={isEnrollingClass || !selectedClassId}
                  onClick={handleEnrollClass}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1 shrink-0"
                >
                  {isEnrollingClass ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Users className="w-3.5 h-3.5" />
                  )}
                  Daftarkan Kelas
                </Button>
              </div>
            </div>

            {/* Enroll Individu */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-2xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Daftarkan Siswa Per Individu
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih satu siswa tertentu untuk diikutsertakan dalam kursus.
              </p>
              <div className="flex gap-2">
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="flex-1 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.nis})
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  size="sm"
                  disabled={isEnrolling || !selectedStudentId}
                  onClick={handleEnroll}
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-1 shrink-0"
                >
                  {isEnrolling ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  Tambah
                </Button>
              </div>
            </div>
          </div>

          {enrollMessage && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {enrollMessage}
            </div>
          )}

          {/* List Peserta */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Daftar Peserta Terdaftar ({enrollments.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {enrollments.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">Belum ada siswa terdaftar.</p>
              ) : (
                enrollments.map((e) => (
                  <div
                    key={e.id}
                    className="px-5 py-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {e.student?.full_name || "Siswa"}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        NIS: {e.student?.nis || "-"} • Kelas {e.student?.class_name || "-"}
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800">
                      Terdaftar
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: PROGRES */}
        <TabsContent value="progres" className="space-y-4">
          <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Link Portal Belajar Siswa
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Bagikan tautan berikut agar siswa dapat membuka materi kursus menggunakan NIS mereka.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={handleCopyPortalLink} className="gap-1.5">
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? "Tersalin!" : "Salin Link Belajar Siswa"}
              </Button>
              <Link
                href={`/portal/lms/${course.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                Buka Portal
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3 font-semibold">Nama Siswa</th>
                    <th className="px-4 py-3 font-semibold">NIS</th>
                    <th className="px-4 py-3 font-semibold">Kelas</th>
                    <th className="px-4 py-3 font-semibold">Materi Selesai</th>
                    <th className="px-5 py-3 font-semibold w-56">Persentase Penyelesaian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {progressRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                        Belum ada peserta terdaftar pada kursus ini.
                      </td>
                    </tr>
                  ) : (
                    progressRows.map((row) => (
                      <tr key={row.student_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3 font-semibold text-slate-900 dark:text-slate-100">
                          {row.student_name}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-mono">{row.nis}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{row.class_name}</td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {row.completed_count} / {row.total_lessons} materi
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full transition-all"
                                style={{ width: `${row.percentage}%` }}
                              />
                            </div>
                            <span className="font-bold text-slate-700 dark:text-slate-200 w-10 text-right">
                              {row.percentage}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal Tambah Materi */}
      {lessonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Tambah Bab / Sub-Materi</h3>
              <button
                type="button"
                onClick={() => setLessonModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddLesson} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Bab
                  </label>
                  <Input
                    required
                    value={chapterTitle}
                    onChange={(e) => setChapterTitle(e.target.value)}
                    placeholder="Bab 1: Pengenalan"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Materi
                  </label>
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value as "Teks" | "Video" | "Dokumen")}
                    className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="Teks">Teks Bacaan</option>
                    <option value="Video">Embed Video YouTube</option>
                    <option value="Dokumen">Link File PDF</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Judul Sub-Materi
                  </label>
                  <Input
                    required
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    placeholder="Contoh: Mengenal Huruf Hijaiyah"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Durasi (menit)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>
              </div>

              {contentType === "Video" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Link Video YouTube
                  </label>
                  <Input
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>
              )}

              {contentType === "Dokumen" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Link File PDF
                  </label>
                  <Input
                    value={pdfUrl}
                    onChange={(e) => setPdfUrl(e.target.value)}
                    placeholder="https://.../modul-materi.pdf"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Isi Bacaan / Catatan Materi
                </label>
                <textarea
                  rows={4}
                  value={contentBody}
                  onChange={(e) => setContentBody(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs text-slate-900 dark:text-slate-100"
                  placeholder="Tuliskan ringkasan atau instruksi belajar untuk siswa..."
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setLessonModal(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingLesson}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSavingLesson && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Simpan Materi
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
