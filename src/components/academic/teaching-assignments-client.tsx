"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  Copy,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { CopyAssignmentsDialog } from "./copy-assignments-dialog";
import { TeacherLoadPanel } from "./teacher-load-panel";
import {
  ClassItem,
  Subject,
  Teacher,
  TeachingAssignment,
  TeacherJpLoad,
  AcademicYear,
} from "@/lib/academic/types";
import { saveTeachingAssignments } from "@/lib/academic/actions";

interface Props {
  classes: ClassItem[];
  subjects: Subject[];
  teachers: Teacher[];
  initialAssignments: TeachingAssignment[];
  teacherJpLoads: TeacherJpLoad[];
  selectedClass: ClassItem | null;
  activeAcademicYear: AcademicYear | null;
}

export function TeachingAssignmentsClient({
  classes,
  subjects,
  teachers,
  initialAssignments,
  teacherJpLoads,
  selectedClass,
  activeAcademicYear,
}: Props) {
  const router = useRouter();
  const [currentClassId, setCurrentClassId] = useState<string>(
    selectedClass?.id || classes[0]?.id || ""
  );

  // Local state untuk assignment pada kelas aktif
  const [assignmentsState, setAssignmentsState] = useState<
    { subject_id: string; teacher_id: string; jp_per_week: number }[]
  >(
    initialAssignments.map((a) => ({
      subject_id: a.subject_id,
      teacher_id: a.teacher_id,
      jp_per_week: a.jp_per_week || 2,
    }))
  );

  const [isCopyDialogOpen, setIsCopyDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const currentClass = classes.find((c) => c.id === currentClassId) || classes[0];

  const handleClassChange = (newClassId: string) => {
    setCurrentClassId(newClassId);
    setFeedback(null);
    router.push(`/teaching-assignments?classId=${newClassId}`);
  };

  const handleAssignmentChange = (
    index: number,
    field: "subject_id" | "teacher_id" | "jp_per_week",
    value: any
  ) => {
    setAssignmentsState((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddSubjectRow = () => {
    // Cari subject pertama yang belum ada di kelas ini
    const existingSubjectIds = new Set(assignmentsState.map((a) => a.subject_id));
    const availableSubject = subjects.find((s) => !existingSubjectIds.has(s.id)) || subjects[0];

    if (!availableSubject) return;

    setAssignmentsState((prev) => [
      ...prev,
      {
        subject_id: availableSubject.id,
        teacher_id: teachers[0]?.id || "",
        jp_per_week: availableSubject.default_jp || 2,
      },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    setAssignmentsState((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = () => {
    if (!currentClass || !activeAcademicYear) return;

    startTransition(async () => {
      try {
        await saveTeachingAssignments(
          currentClass.id,
          activeAcademicYear.id,
          assignmentsState
        );
        setFeedback({
          type: "success",
          text: `Penugasan mengajar untuk ${currentClass.name} berhasil disimpan.`,
        });
        router.refresh();
      } catch (err: any) {
        setFeedback({
          type: "error",
          text: err.message || "Gagal menyimpan penugasan mengajar.",
        });
      }
    });
  };

  const totalClassJp = assignmentsState.reduce((sum, a) => sum + (Number(a.jp_per_week) || 0), 0);

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Penugasan Mengajar
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Petakan Guru Pengampu dan alokasi Jam Pelajaran (JP) per mata pelajaran pada setiap kelas.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsCopyDialogOpen(true)}
            className="text-xs rounded-xl gap-1.5 h-9"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Salin dari Kelas Lain...</span>
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={handleSave}
            className="text-xs rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-9 shadow-xs"
          >
            {isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Simpan Penugasan</span>
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2.5 transition-all ${
            feedback.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 2. Grid 2 Kolom: Kolom Kiri Matriks Penugasan, Kolom Kanan Panel Beban JP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================
            KOLOM KIRI: MATRIKS PENUGASAN KELAS (8 COLS)
            ======================================================== */}
        <div className="lg:col-span-8 space-y-4">
          {/* Controls Bar: Tahun Ajaran & Pemilihan Kelas */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Tahun Ajaran: {activeAcademicYear?.name || "2026/2027"}</span>
              </div>

              {/* Dropdown Pemilihan Kelas */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-medium">Kelas:</span>
                <select
                  value={currentClassId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer shadow-2xs"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} (Tingkat {cls.grade_level})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <span className="text-xs text-slate-500 font-medium">
                Total JP Mingguan:
              </span>
              <span className="font-extrabold text-blue-600 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-lg text-xs">
                {totalClassJp} JP
              </span>
            </div>
          </div>

          {/* Tabel Penugasan Mapel pada Kelas Terpilih */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-xs">
                  Daftar Guru Pengampu: {currentClass?.name || "Kelas"}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Wali Kelas: {currentClass?.homeroom_teacher?.full_name || "Belum ada"}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddSubjectRow}
                className="text-xs rounded-xl gap-1.5 h-8 bg-slate-50 hover:bg-slate-100"
              >
                <Plus className="w-3.5 h-3.5 text-blue-600" />
                <span>Tambah Mapel ke Kelas Ini</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-semibold w-56">Mata Pelajaran</th>
                    <th className="py-3 px-4 font-semibold w-24 text-center">Beban JP</th>
                    <th className="py-3 px-4 font-semibold">Guru Pengampu</th>
                    <th className="py-3 px-4 font-semibold text-right w-16">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assignmentsState.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-12 text-center text-slate-400">
                        Belum ada mata pelajaran yang ditugaskan pada kelas ini.
                      </td>
                    </tr>
                  ) : (
                    assignmentsState.map((row, idx) => {
                      const subjectObj = subjects.find((s) => s.id === row.subject_id);

                      return (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                          {/* Mata Pelajaran */}
                          <td className="py-2.5 px-4">
                            <select
                              value={row.subject_id}
                              onChange={(e) =>
                                handleAssignmentChange(idx, "subject_id", e.target.value)
                              }
                              className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            >
                              {subjects.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.code} - {s.name} ({s.category})
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Bobot JP */}
                          <td className="py-2.5 px-4 text-center">
                            <Input
                              type="number"
                              min={1}
                              max={10}
                              value={row.jp_per_week}
                              onChange={(e) =>
                                handleAssignmentChange(
                                  idx,
                                  "jp_per_week",
                                  Number(e.target.value)
                                )
                              }
                              className="w-16 h-9 text-center text-xs font-bold mx-auto"
                            />
                          </td>

                          {/* Guru Pengampu */}
                          <td className="py-2.5 px-4">
                            <select
                              value={row.teacher_id}
                              onChange={(e) =>
                                handleAssignmentChange(idx, "teacher_id", e.target.value)
                              }
                              className="w-full h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            >
                              <option value="">-- Pilih Guru Pengampu --</option>
                              {teachers.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.full_name} ({t.employee_number})
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Tombol Hapus */}
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(idx)}
                              className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer ml-auto"
                              title="Hapus Penugasan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Table */}
            <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Menampilkan {assignmentsState.length} mata pelajaran.
              </span>
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={handleSave}
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-xl gap-1.5"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Simpan Penugasan {currentClass?.name}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* ========================================================
            KOLOM KANAN: PANEL BEBAN MENGAJAR GURU (4 COLS)
            ======================================================== */}
        <div className="lg:col-span-4">
          <TeacherLoadPanel loads={teacherJpLoads} />
        </div>
      </div>

      {/* Dialog Salin Penugasan */}
      <CopyAssignmentsDialog
        isOpen={isCopyDialogOpen}
        onClose={() => setIsCopyDialogOpen(false)}
        targetClass={currentClass}
        allClasses={classes}
        academicYearId={activeAcademicYear?.id || ""}
        onSuccess={() => router.refresh()}
      />
    </div>
  );
}
