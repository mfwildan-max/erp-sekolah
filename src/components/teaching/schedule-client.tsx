"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { WEEKDAYS_ONLY } from "@/lib/fase7/fallback-data";
import { ScheduleContextData } from "@/lib/fase7/types";
import { saveScheduleCell } from "@/lib/fase7/actions";

interface ScheduleClientProps {
  schoolId: string;
  initialData: ScheduleContextData;
}

export function ScheduleClient({ schoolId, initialData }: ScheduleClientProps) {
  const router = useRouter();
  const [selectedYearId, setSelectedYearId] = useState(
    initialData.academicYears.find((y) => y.is_active)?.id ||
      initialData.academicYears[0]?.id ||
      ""
  );
  const [selectedClassId, setSelectedClassId] = useState(
    initialData.classes[0]?.id || ""
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [alertMsg, setAlertMsg] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  // Unique slot orders across lessonSlots (preferring Senin template or union)
  const slotRows = useMemo(() => {
    const map = new Map<
      number,
      { slot_order: number; label: string; slot_type: string; time: string }
    >();
    for (const sl of initialData.lessonSlots) {
      if (!map.has(sl.slot_order)) {
        map.set(sl.slot_order, {
          slot_order: sl.slot_order,
          label: sl.label,
          slot_type: sl.slot_type,
          time: `${sl.start_time} - ${sl.end_time}`,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.slot_order - b.slot_order);
  }, [initialData.lessonSlots]);

  const classSchedules = useMemo(() => {
    const map = new Map<string, { subject_id: string; teacher_name: string }>();
    for (const sc of initialData.schedules) {
      if (sc.class_id === selectedClassId) {
        const key = `${sc.day_of_week}-${sc.slot_order}`;
        const tObj =
          sc.teacher || initialData.teachers.find((t) => t.id === sc.teacher_id);
        map.set(key, {
          subject_id: sc.subject_id || "",
          teacher_name: tObj?.full_name || "Belum ada guru",
        });
      }
    }
    return map;
  }, [initialData.schedules, initialData.teachers, selectedClassId]);

  const handleCellChange = async (
    day: string,
    slotOrder: number,
    subjectId: string
  ) => {
    if (!selectedYearId || !selectedClassId) return;
    const key = `${day}-${slotOrder}`;
    setSavingKey(key);
    setAlertMsg(null);

    // Cari guru pengampu otomatis dari Penugasan Mengajar
    const assignment = initialData.assignments.find(
      (a) =>
        a.class_id === selectedClassId &&
        a.subject_id === subjectId &&
        (!a.academic_year_id || a.academic_year_id === selectedYearId)
    );

    const res = await saveScheduleCell({
      school_id: schoolId,
      academic_year_id: selectedYearId,
      class_id: selectedClassId,
      day_of_week: day,
      slot_order: slotOrder,
      subject_id: subjectId || null,
      teacher_id: assignment?.teacher_id || null,
    });

    setSavingKey(null);
    if (!res.success) {
      setAlertMsg({
        type: "error",
        text: res.error || "Terjadi bentrok jadwal guru!",
      });
      return;
    }

    setAlertMsg({
      type: "success",
      text: `Jadwal ${day} jam ke-${slotOrder} berhasil diperbarui.`,
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Jadwal Pelajaran Kelas
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Susun matriks jadwal Senin–Jumat. Guru pengampu otomatis diambil dari Penugasan Mengajar dengan deteksi bentrok antar kelas.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-2xs">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
            Tahun Ajaran
          </label>
          <select
            value={selectedYearId}
            onChange={(e) => setSelectedYearId(e.target.value)}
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
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setAlertMsg(null);
            }}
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

      {alertMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            alertMsg.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {alertMsg.type === "error" ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{alertMsg.text}</span>
        </div>
      )}

      {/* Matrix Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4 w-36">Jam Pelajaran</th>
                {WEEKDAYS_ONLY.map((day) => (
                  <th key={day} className="py-3.5 px-3">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-blue-500" />
                      <span>{day}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {slotRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Belum ada slot jam pelajaran yang diatur.
                  </td>
                </tr>
              ) : (
                slotRows.map((slot) => {
                  if (slot.slot_type === "Istirahat") {
                    return (
                      <tr key={slot.slot_order} className="bg-amber-50/50">
                        <td className="py-2.5 px-4">
                          <p className="font-bold text-amber-800">{slot.label}</p>
                          <p className="text-[10px] font-mono text-amber-600">{slot.time}</p>
                        </td>
                        <td colSpan={5} className="py-2.5 px-4 text-center">
                          <Badge
                            variant="outline"
                            className="bg-amber-100/70 text-amber-800 border-amber-200"
                          >
                            Waktu Istirahat ({slot.time})
                          </Badge>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={slot.slot_order} className="hover:bg-slate-50/40">
                      <td className="py-3 px-4 align-top">
                        <p className="font-bold text-slate-900 dark:text-slate-100">{slot.label}</p>
                        <p className="text-[10px] font-mono text-slate-400">{slot.time}</p>
                      </td>

                      {WEEKDAYS_ONLY.map((day) => {
                        const key = `${day}-${slot.slot_order}`;
                        const cell = classSchedules.get(key);
                        const isBusy = savingKey === key;

                        return (
                          <td key={key} className="py-2.5 px-2.5 align-top">
                            <div className="space-y-1">
                              <div className="relative">
                                <select
                                  value={cell?.subject_id || ""}
                                  disabled={isBusy}
                                  onChange={(e) =>
                                    handleCellChange(day, slot.slot_order, e.target.value)
                                  }
                                  className={`w-full h-8 rounded-lg border px-2 text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                    cell?.subject_id
                                      ? "bg-blue-50/70 border-blue-200 text-slate-900 dark:text-slate-100"
                                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400"
                                  }`}
                                >
                                  <option value="">-- Kosong --</option>
                                  {initialData.subjects.map((subj) => (
                                    <option key={subj.id} value={subj.id}>
                                      {subj.name}
                                    </option>
                                  ))}
                                </select>
                                {isBusy && (
                                  <Loader2 className="w-3 h-3 animate-spin text-blue-600 absolute right-2 top-2.5" />
                                )}
                              </div>
                              {cell?.subject_id && (
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate px-1">
                                  Guru: {cell.teacher_name}
                                </p>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
