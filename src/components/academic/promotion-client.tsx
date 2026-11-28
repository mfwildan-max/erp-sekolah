"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Wand2,
  Rocket,
  Users,
  TrendingUp,
  GraduationCap,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PromotionContextData } from "@/lib/fase7/types";
import { executeClassPromotion } from "@/lib/fase7/actions";

interface PromotionClientProps {
  schoolId: string;
  initialData: PromotionContextData;
}

export function PromotionClient({ schoolId, initialData }: PromotionClientProps) {
  const router = useRouter();
  const [sourceYearId, setSourceYearId] = useState(
    initialData.academicYears[0]?.id || ""
  );
  const [targetYearId, setTargetYearId] = useState(
    initialData.academicYears[1]?.id || initialData.academicYears[0]?.id || ""
  );
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [isExecuting, setIsExecuting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const maxGrade = useMemo(
    () => initialData.classes.reduce((m, c) => Math.max(m, c.grade_level), 6),
    [initialData.classes]
  );

  const mappedPercent = useMemo(() => {
    if (initialData.classes.length === 0) return 0;
    const mapped = initialData.classes.filter(
      (c) => mappings[c.id] && mappings[c.id] !== "SKIP"
    ).length;
    return Math.round((mapped / initialData.classes.length) * 100);
  }, [initialData.classes, mappings]);

  const handleAutoSuggest = () => {
    const next: Record<string, string> = {};
    for (const cls of initialData.classes) {
      if (cls.grade_level >= maxGrade) {
        next[cls.id] = "ALUMNI";
      } else {
        const suffix = cls.name.replace(/^Kelas\s*\d+/i, "").trim();
        const candidate = initialData.classes.find(
          (target) =>
            target.grade_level === cls.grade_level + 1 &&
            (suffix ? target.name.endsWith(suffix) : true)
        );
        next[cls.id] = candidate ? candidate.id : "SKIP";
      }
    }
    setMappings(next);
    setFeedback({
      type: "success",
      text: "Auto-Suggest Plotting selesai! Periksa kembali pemetaan rombel tujuan sebelum eksekusi.",
    });
  };

  const handleExecute = async () => {
    const validMappings = Object.entries(mappings)
      .filter(([, target]) => target && target !== "SKIP")
      .map(([sourceClassId, targetClassId]) => ({
        sourceClassId,
        targetClassId,
      }));

    if (validMappings.length === 0) {
      setFeedback({
        type: "error",
        text: "Belum ada kelas yang dipetakan. Gunakan Auto-Suggest Plotting atau pilih rombel tujuan.",
      });
      return;
    }

    if (
      !confirm(
        `Eksekusi kenaikan kelas untuk ${validMappings.length} rombel terpilih? Status & penempatan siswa aktif akan langsung diperbarui.`
      )
    ) {
      return;
    }

    setIsExecuting(true);
    setFeedback(null);
    const res = await executeClassPromotion({
      school_id: schoolId,
      mappings: validMappings,
    });
    setIsExecuting(false);

    if (!res.success) {
      setFeedback({
        type: "error",
        text: res.error || "Gagal mengeksekusi kenaikan kelas.",
      });
      return;
    }

    setFeedback({
      type: "success",
      text: `Berhasil memproses kenaikan kelas / kelulusan untuk ${res.updatedCount} siswa!`,
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Kenaikan & Promosi Kelas
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Petakan rombel asal ke rombel tujuan atau kelulusan (alumni) pada pergantian tahun ajaran.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleAutoSuggest}
            className="gap-1.5 rounded-xl border-indigo-200 text-indigo-700 hover:bg-indigo-50"
          >
            <Wand2 className="w-4 h-4" />
            Auto-Suggest Plotting
          </Button>
          <Button
            type="button"
            onClick={handleExecute}
            disabled={isExecuting}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shadow-sm"
          >
            {isExecuting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <Rocket className="w-4 h-4" />
                Eksekusi Kenaikan Kelas
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Siswa Aktif</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {initialData.kpi.totalActiveStudents}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Siap Dinaikkan</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {initialData.kpi.readyToPromoteCount}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Tingkat Akhir / Alumni</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {initialData.kpi.finalGradeCount}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Progress Pemetaan</p>
            <p className="text-2xl font-bold text-indigo-700">{mappedPercent}%</p>
          </div>
        </div>
      </div>

      {/* Year Transition Selector */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row items-stretch md:items-center gap-4 shadow-2xs">
        <div className="flex-1">
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
            Tahun Ajaran Asal
          </label>
          <select
            value={sourceYearId}
            onChange={(e) => setSourceYearId(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
          >
            {initialData.academicYears.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name} — {y.semester}
              </option>
            ))}
          </select>
        </div>

        <div className="hidden md:flex items-center justify-center pt-5">
          <ArrowRight className="w-5 h-5 text-blue-600" />
        </div>

        <div className="flex-1">
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
            Tahun Ajaran Tujuan
          </label>
          <select
            value={targetYearId}
            onChange={(e) => setTargetYearId(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
          >
            {initialData.academicYears.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name} — {y.semester}
              </option>
            ))}
          </select>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Mapping Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {initialData.classes.map((cls) => {
          const selectedTarget = mappings[cls.id] || "SKIP";
          const isAlumni = selectedTarget === "ALUMNI";

          return (
            <div
              key={cls.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">{cls.name}</h4>
                  <p className="text-[11px] text-slate-400">
                    Tingkat {cls.grade_level} • {cls.active_student_count} siswa aktif
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={
                    isAlumni
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : selectedTarget !== "SKIP"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800"
                  }
                >
                  {isAlumni
                    ? "Lulus / Alumni"
                    : selectedTarget !== "SKIP"
                    ? "Terpetakan"
                    : "Belum Dipilih"}
                </Badge>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Target Kenaikan:
                </label>
                <select
                  value={selectedTarget}
                  onChange={(e) =>
                    setMappings((prev) => ({ ...prev, [cls.id]: e.target.value }))
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs font-medium"
                >
                  <option value="SKIP">-- Lewati / Tidak Dipindah --</option>
                  <option value="ALUMNI">Luluskan Menjadi Alumni (Graduated)</option>
                  {initialData.classes
                    .filter((t) => t.id !== cls.id)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        Naik ke {t.name} (Tingkat {t.grade_level})
                      </option>
                    ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
