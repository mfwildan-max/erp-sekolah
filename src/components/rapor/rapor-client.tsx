"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileCheck,
  Users,
  Clock,
  Lock,
  Printer,
  Edit3,
  X,
  Loader2,
  Save,
  AlertCircle,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { RaporContextData, StudentReportCard } from "@/lib/fase7/types";
import { saveRaporScores } from "@/lib/fase7/actions";

interface RaporClientProps {
  schoolId: string;
  initialData: RaporContextData;
}

const STATUS_BADGE: Record<string, string> = {
  "Belum Diisi": "bg-slate-100 text-slate-600 border-slate-200 dark:border-slate-800",
  Draf: "bg-amber-50 text-amber-700 border-amber-200",
  Final: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

function calcPred(val: number) {
  if (val >= 90) return "A";
  if (val >= 80) return "B";
  if (val >= 70) return "C";
  return "D";
}

export function RaporClient({ schoolId, initialData }: RaporClientProps) {
  const router = useRouter();
  const [activeCard, setActiveCard] = useState<StudentReportCard | null>(null);
  const [scoreMap, setScoreMap] = useState<
    Record<string, { score: number; description: string }>
  >({});
  const [homeroomNote, setHomeroomNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleFilterChange = (yearId: string, classId: string) => {
    const params = new URLSearchParams();
    if (yearId) params.set("yearId", yearId);
    if (classId) params.set("classId", classId);
    router.push(`/rapor?${params.toString()}`);
  };

  const openRaporModal = (card: StudentReportCard) => {
    setActiveCard(card);
    setHomeroomNote(card.homeroom_note || "");
    const nextMap: Record<string, { score: number; description: string }> = {};
    for (const subj of initialData.subjects) {
      const existing = card.scores.find((s) => s.subject_id === subj.id);
      nextMap[subj.id] = {
        score: existing ? existing.score : 0,
        description: existing?.description || "",
      };
    }
    setScoreMap(nextMap);
  };

  const handleSave = async (finalize: boolean) => {
    if (!activeCard) return;
    if (
      finalize &&
      !confirm(
        `Finalisasi dan kunci rapor untuk "${activeCard.student?.full_name}"? Nilai yang sudah Final tidak dapat diubah lagi.`
      )
    ) {
      return;
    }

    setIsSaving(true);
    const scoresPayload = initialData.subjects.map((subj) => ({
      subject_id: subj.id,
      score: scoreMap[subj.id]?.score || 0,
      description: scoreMap[subj.id]?.description || "",
    }));

    const res = await saveRaporScores({
      school_id: schoolId,
      academic_year_id: initialData.selectedAcademicYearId,
      class_id: initialData.selectedClassId,
      student_id: activeCard.student_id,
      homeroom_note: homeroomNote,
      scores: scoresPayload,
      finalize,
    });
    setIsSaving(false);

    if (!res.success) {
      alert(res.error || "Gagal menyimpan rapor");
      return;
    }

    setActiveCard(null);
    router.refresh();
  };

  const isLocked = activeCard?.status === "Final";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Rapor Digital Siswa
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Input nilai akhir & deskripsi capaian per mata pelajaran, finalisasi kunci rapor, serta cetak lembar rapor.
          </p>
        </div>

        <Link
          href="/rapor/settings"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
          Pengaturan Tata Letak
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-2xs print:hidden">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
            Tahun Ajaran & Semester
          </label>
          <select
            value={initialData.selectedAcademicYearId}
            onChange={(e) =>
              handleFilterChange(e.target.value, initialData.selectedClassId)
            }
            className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
          >
            {initialData.academicYears.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name} — {y.semester} {y.is_active ? "(Aktif)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
            Pilih Rombel / Kelas
          </label>
          <select
            value={initialData.selectedClassId}
            onChange={(e) =>
              handleFilterChange(initialData.selectedAcademicYearId, e.target.value)
            }
            className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
          >
            {initialData.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (Tingkat {c.grade_level})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Siswa Kelas</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {initialData.kpi.totalStudents}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Belum Diisi</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {initialData.kpi.notFilledCount}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Progres Draf</p>
            <p className="text-2xl font-bold text-amber-700">
              {initialData.kpi.draftCount}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Final & Terkunci</p>
            <p className="text-2xl font-bold text-emerald-700">
              {initialData.kpi.finalCount}
            </p>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-5">Nama Siswa & NIS</th>
                <th className="py-3.5 px-4">Progres Mapel</th>
                <th className="py-3.5 px-4">Status Rapor</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {initialData.reportCards.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400">
                    Belum ada siswa aktif pada kelas terpilih.
                  </td>
                </tr>
              ) : (
                initialData.reportCards.map((card) => {
                  const pct =
                    card.total_subjects > 0
                      ? Math.round((card.filled_count / card.total_subjects) * 100)
                      : 0;
                  return (
                    <tr key={card.student_id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-slate-900 dark:text-slate-100">
                          {card.student?.full_name || "Siswa"}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">
                          NIS: {card.student?.nis || "-"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5 max-w-[200px]">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                            {card.filled_count}/{card.total_subjects}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          className={
                            STATUS_BADGE[card.status] || STATUS_BADGE["Belum Diisi"]
                          }
                        >
                          {card.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              window.open(
                                `/rapor/cetak/${card.student_id}?yearId=${encodeURIComponent(initialData.selectedAcademicYearId || "")}`,
                                "_blank",
                                "noopener,noreferrer"
                              )
                            }
                            className="h-8 text-xs gap-1.5"
                            title="Cetak Rapor Resmi (A4 / F4)"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Cetak
                          </Button>
                          <Button
                            type="button"
                            variant={card.status === "Final" ? "outline" : "default"}
                            size="sm"
                            onClick={() => openRaporModal(card)}
                            className={
                              card.status === "Final"
                                ? "h-8 text-xs gap-1.5"
                                : "h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
                            }
                          >
                            {card.status === "Final" ? (
                              <>
                                <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                                Lihat Nilai
                              </>
                            ) : (
                              <>
                                <Edit3 className="w-3.5 h-3.5" />
                                Lihat & Isi Rapor
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Lihat & Isi Rapor (Print-Friendly) */}
      {activeCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto print:static print:bg-white dark:bg-slate-900 print:p-0">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-3xl overflow-hidden my-8 print:shadow-none print:border-0 print:my-0">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 print:bg-white dark:bg-slate-900">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Laporan Hasil Belajar (Rapor Digital)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeCard.student?.full_name} • NIS: {activeCard.student?.nis} •{" "}
                  Status: <span className="font-bold">{activeCard.status}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCard(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer print:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto print:max-h-none">
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600">
                      <th className="py-2.5 px-3">Mata Pelajaran</th>
                      <th className="py-2.5 px-3 w-24">Nilai (0-100)</th>
                      <th className="py-2.5 px-3 w-20 text-center">Predikat</th>
                      <th className="py-2.5 px-3">Deskripsi Capaian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {initialData.subjects.map((subj) => {
                      const val = scoreMap[subj.id]?.score || 0;
                      const desc = scoreMap[subj.id]?.description || "";
                      return (
                        <tr key={subj.id}>
                          <td className="py-2.5 px-3 font-semibold text-slate-800">
                            {subj.name}
                          </td>
                          <td className="py-2.5 px-3">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              disabled={isLocked}
                              value={val}
                              onChange={(e) =>
                                setScoreMap((prev) => ({
                                  ...prev,
                                  [subj.id]: {
                                    score: Number(e.target.value),
                                    description: prev[subj.id]?.description || "",
                                  },
                                }))
                              }
                              className="h-8 text-xs font-mono text-center"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-blue-700">
                            {val > 0 ? calcPred(val) : "-"}
                          </td>
                          <td className="py-2.5 px-3">
                            <Input
                              disabled={isLocked}
                              value={desc}
                              onChange={(e) =>
                                setScoreMap((prev) => ({
                                  ...prev,
                                  [subj.id]: {
                                    score: prev[subj.id]?.score || 0,
                                    description: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Catatan capaian kompetensi..."
                              className="h-8 text-xs"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Catatan Wali Kelas
                </label>
                <textarea
                  disabled={isLocked}
                  value={homeroomNote}
                  onChange={(e) => setHomeroomNote(e.target.value)}
                  rows={2}
                  placeholder="Tuliskan catatan perkembangan sikap dan motivasi belajar..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 print:hidden">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  window.open(
                    `/rapor/cetak/${activeCard.student_id}?yearId=${encodeURIComponent(initialData.selectedAcademicYearId || "")}`,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                className="gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Cetak Rapor
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveCard(null)}
                >
                  Tutup
                </Button>
                {!isLocked && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isSaving}
                      onClick={() => handleSave(false)}
                      className="gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Simpan Draf
                    </Button>
                    <Button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSave(true)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    >
                      {isSaving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      Finalisasi & Kunci
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
