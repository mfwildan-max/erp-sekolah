"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Loader2,
  LogOut,
  PlayCircle,
  Video,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LmsCourse, LmsLesson } from "@/lib/fase8/types";
import { StudentWithClass } from "@/lib/attendance/types";
import {
  markLmsLessonComplete,
  verifyStudentForLmsPortal,
} from "@/lib/lms/portal-actions";

interface StudentLmsPortalProps {
  course: LmsCourse;
  lessons: LmsLesson[];
  schoolName: string;
}

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      const id = u.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith("/embed/")) return url;
    }
  } catch {
    return null;
  }
  return null;
}

export function StudentLmsPortal({
  course,
  lessons,
  schoolName,
}: StudentLmsPortalProps) {
  const [nis, setNis] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [authError, setAuthError] = useState("");
  const [student, setStudent] = useState<StudentWithClass | null>(null);

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [activeLessonId, setActiveLessonId] = useState<string>(lessons[0]?.id || "");
  const [isMarking, setIsMarking] = useState(false);

  const chapters = useMemo(() => {
    const map = new Map<string, LmsLesson[]>();
    for (const l of lessons) {
      const key = l.chapter_title || "Bab 1";
      const arr = map.get(key) || [];
      arr.push(l);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [lessons]);

  const activeIndex = lessons.findIndex((l) => l.id === activeLessonId);
  const activeLesson = activeIndex >= 0 ? lessons[activeIndex] : lessons[0] || null;
  const nextLesson = activeIndex >= 0 && activeIndex + 1 < lessons.length ? lessons[activeIndex + 1] : null;

  const progressPercentage =
    lessons.length > 0
      ? Math.min(100, Math.round((completedIds.length / lessons.length) * 100))
      : 0;

  const handleStartLearning = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setIsVerifying(true);
    const res = await verifyStudentForLmsPortal(course.id, course.school_id, nis);
    setIsVerifying(false);
    if (!res.success || !res.student) {
      setAuthError(res.error || "Gagal masuk ke portal belajar.");
      return;
    }
    setStudent(res.student);
    setCompletedIds(res.completedLessonIds || []);
    if (lessons.length > 0) {
      const firstUnfinished = lessons.find(
        (l) => !(res.completedLessonIds || []).includes(l.id)
      );
      setActiveLessonId(firstUnfinished?.id || lessons[0].id);
    }
  };

  const handleCompleteAndNext = async () => {
    if (!student || !activeLesson) return;
    setIsMarking(true);
    const res = await markLmsLessonComplete(course.id, activeLesson.id, student.id);
    setIsMarking(false);

    if (res.success) {
      setCompletedIds((prev) =>
        prev.includes(activeLesson.id) ? prev : [...prev, activeLesson.id]
      );
      if (nextLesson) {
        setActiveLessonId(nextLesson.id);
      }
    }
  };

  // Gerbang Masuk Siswa (Input NIS)
  if (!student) {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-50 via-blue-50/40 to-indigo-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-7 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-md">
              <GraduationCap className="w-6 h-6" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Portal Belajar Digital • {schoolName}
            </p>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {course.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {course.description || "Masukkan Nomor Induk Siswa (NIS) untuk memulai belajar."}
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 rounded-xl py-2.5 px-4 border border-slate-100 dark:border-slate-800">
            <span>{chapters.length} Bab</span>
            <span>•</span>
            <span>{lessons.length} Materi</span>
            <span>•</span>
            <span>Kelas {course.grade_level}</span>
          </div>

          <form onSubmit={handleStartLearning} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nomor Induk Siswa (NIS)
              </label>
              <Input
                required
                value={nis}
                onChange={(e) => setNis(e.target.value)}
                placeholder="Contoh: 2025001"
                className="h-11"
              />
            </div>

            {authError && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
                {authError}
              </div>
            )}

            <Button
              type="submit"
              disabled={isVerifying}
              className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl gap-2"
            >
              {isVerifying ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <PlayCircle className="w-4 h-4" />
              )}
              Mulai Belajar Sekarang
            </Button>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>Demo NIS uji coba:</span>
            <button
              type="button"
              onClick={() => setNis("2025001")}
              className="font-mono font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Gunakan 2025001
            </button>
          </div>
        </div>
      </div>
    );
  }

  const embedUrl = activeLesson ? getYouTubeEmbedUrl(activeLesson.video_url) : null;
  const isCurrentDone = activeLesson ? completedIds.includes(activeLesson.id) : false;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Top Bar */}
      <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              {course.title}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {schoolName} • {student.full_name} ({student.nis})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5">
            <div className="w-32 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {progressPercentage}%
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setStudent(null)}
            className="gap-1.5 text-xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </Button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 sm:p-6">
        {/* Sidebar Daftar Bab & Materi */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-2xs sticky top-22">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Daftar Materi
              </h2>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {completedIds.length}/{lessons.length} Selesai
              </span>
            </div>

            <div className="space-y-4 max-h-[68vh] overflow-y-auto pr-1">
              {chapters.map(([chapterName, items]) => (
                <div key={chapterName} className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 px-1">
                    {chapterName}
                  </p>
                  <div className="space-y-1">
                    {items.map((item) => {
                      const isActive = activeLesson?.id === item.id;
                      const isDone = completedIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveLessonId(item.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                            isActive
                              ? "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-100 font-semibold"
                              : "bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300"
                          }`}
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 leading-snug">{item.lesson_title}</p>
                            <span className="text-[10px] text-slate-400 mt-0.5 inline-block">
                              {item.content_type} • {item.duration_minutes || 10} mnt
                            </span>
                          </div>
                          {isActive && <ChevronRight className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Area Baca / Video / PDF */}
        <main className="lg:col-span-8 xl:col-span-9">
          {!activeLesson ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-sm text-slate-400">
              Belum ada materi pada kursus ini.
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
              {/* Lesson Header */}
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {activeLesson.chapter_title}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={
                      activeLesson.content_type === "Video"
                        ? "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 gap-1"
                        : activeLesson.content_type === "Dokumen"
                        ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 gap-1"
                        : "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 gap-1"
                    }
                  >
                    {activeLesson.content_type === "Video" ? (
                      <Video className="w-3 h-3" />
                    ) : activeLesson.content_type === "Dokumen" ? (
                      <FileSpreadsheet className="w-3 h-3" />
                    ) : (
                      <FileText className="w-3 h-3" />
                    )}
                    {activeLesson.content_type}
                  </Badge>
                  {isCurrentDone && (
                    <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">
                      Selesai Dipelajari
                    </Badge>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {activeLesson.lesson_title}
                </h2>
              </div>

              {/* Lesson Content */}
              <div className="p-6 space-y-6">
                {/* Video Embed */}
                {embedUrl && (
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200 dark:border-slate-800">
                    <iframe
                      src={embedUrl}
                      title={activeLesson.lesson_title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                {!embedUrl && activeLesson.video_url && (
                  <a
                    href={activeLesson.video_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 text-xs font-semibold hover:underline"
                  >
                    Buka Video Pembelajaran
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {/* PDF Link / Preview */}
                {activeLesson.pdf_url && (
                  <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                        <FileSpreadsheet className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          Dokumen Modul PDF Tersedia
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-md">
                          {activeLesson.pdf_url}
                        </p>
                      </div>
                    </div>
                    <a
                      href={activeLesson.pdf_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0"
                    >
                      Buka / Unduh PDF
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {/* Teks Bacaan */}
                {activeLesson.content_body && (
                  <div className="prose prose-sm dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {activeLesson.content_body}
                  </div>
                )}
              </div>

              {/* Footer Action */}
              <div className="px-6 py-4 bg-slate-50/70 dark:bg-slate-950/60 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Materi {activeIndex + 1} dari {lessons.length}
                </p>

                <Button
                  type="button"
                  disabled={isMarking}
                  onClick={handleCompleteAndNext}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 rounded-xl"
                >
                  {isMarking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  {nextLesson
                    ? "Tandai Selesai & Lanjut"
                    : isCurrentDone
                    ? "Semua Materi Selesai"
                    : "Tandai Selesai"}
                  {nextLesson && <ArrowRight className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
