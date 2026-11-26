"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Save,
  Loader2,
  Users,
  CheckCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AcademicYear, ClassItem } from "@/lib/academic/types";
import { AttendanceStatusCode, StudentWithClass } from "@/lib/attendance/types";
import { saveStudentAttendancesBatch } from "@/lib/attendance/actions";

interface StudentAttendanceClientProps {
  schoolId: string;
  academicYears: AcademicYear[];
  activeAcademicYear: AcademicYear | null;
  classes: ClassItem[];
  selectedClassId: string;
  date: string;
  students: StudentWithClass[];
  initialAttendances: Record<string, { status: AttendanceStatusCode; note: string }>;
}

const STATUS_OPTIONS: {
  code: AttendanceStatusCode;
  label: string;
  activeClass: string;
}[] = [
  {
    code: "H",
    label: "Hadir",
    activeClass: "bg-emerald-600 text-white border-emerald-600 shadow-xs",
  },
  {
    code: "S",
    label: "Sakit",
    activeClass: "bg-sky-600 text-white border-sky-600 shadow-xs",
  },
  {
    code: "I",
    label: "Izin",
    activeClass: "bg-amber-500 text-white border-amber-500 shadow-xs",
  },
  {
    code: "A",
    label: "Alpa",
    activeClass: "bg-rose-600 text-white border-rose-600 shadow-xs",
  },
  {
    code: "T",
    label: "Terlambat",
    activeClass: "bg-orange-500 text-white border-orange-500 shadow-xs",
  },
];

export function StudentAttendanceClient({
  schoolId,
  academicYears,
  activeAcademicYear,
  classes,
  selectedClassId,
  date,
  students,
  initialAttendances,
}: StudentAttendanceClientProps) {
  const router = useRouter();
  const [selectedYearId, setSelectedYearId] = useState(activeAcademicYear?.id || "");
  const [rows, setRows] = useState<
    Record<string, { status: AttendanceStatusCode; note: string }>
  >({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Sync state when class/date props change
  useEffect(() => {
    const next: Record<string, { status: AttendanceStatusCode; note: string }> = {};
    for (const s of students) {
      next[s.id] = initialAttendances[s.id] || { status: "H", note: "" };
    }
    setRows(next);
    setSaveMessage(null);
  }, [students, initialAttendances, selectedClassId, date]);

  const counts = useMemo(() => {
    const res = { H: 0, S: 0, I: 0, A: 0, T: 0 };
    for (const s of students) {
      const st = rows[s.id]?.status || "H";
      res[st] = (res[st] || 0) + 1;
    }
    return res;
  }, [students, rows]);

  const handleFilterChange = (nextClassId: string, nextDate: string) => {
    const params = new URLSearchParams();
    if (nextClassId) params.set("classId", nextClassId);
    if (nextDate) params.set("date", nextDate);
    router.push(`/attendance?${params.toString()}`);
  };

  const setStudentStatus = (studentId: string, status: AttendanceStatusCode) => {
    setRows((prev) => ({
      ...prev,
      [studentId]: {
        status,
        note: prev[studentId]?.note || "",
      },
    }));
  };

  const setStudentNote = (studentId: string, note: string) => {
    setRows((prev) => ({
      ...prev,
      [studentId]: {
        status: prev[studentId]?.status || "H",
        note,
      },
    }));
  };

  const handleMarkAllPresent = () => {
    setRows((prev) => {
      const next = { ...prev };
      for (const s of students) {
        next[s.id] = { status: "H", note: next[s.id]?.note || "" };
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedClassId || students.length === 0) return;
    setIsSaving(true);
    setSaveMessage(null);

    const payloadRows = students.map((s) => ({
      student_id: s.id,
      status: rows[s.id]?.status || "H",
      note: rows[s.id]?.note || "",
    }));

    const res = await saveStudentAttendancesBatch({
      school_id: schoolId,
      academic_year_id: selectedYearId || null,
      class_id: selectedClassId,
      date,
      rows: payloadRows,
    });

    setIsSaving(false);

    if (!res.success) {
      setSaveMessage({
        type: "error",
        text: res.error || "Gagal menyimpan absensi siswa.",
      });
      return;
    }

    setSaveMessage({
      type: "success",
      text: `Absensi untuk ${students.length} siswa pada tanggal ${date} berhasil disimpan.`,
    });
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Absensi Harian Siswa
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Catat kehadiran siswa per rombel dengan status cepat Hadir (H), Sakit (S), Izin (I), Alpa (A), atau Terlambat (T).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleMarkAllPresent}
            disabled={students.length === 0}
            className="gap-1.5 rounded-xl"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            Tandai Semua Hadir
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isSaving || students.length === 0}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shadow-sm"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Simpan Absensi
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-2xs">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            Tanggal Absensi
          </label>
          <div className="relative">
            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="date"
              value={date}
              onChange={(e) => handleFilterChange(selectedClassId, e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            Tahun Ajaran
          </label>
          <select
            value={selectedYearId}
            onChange={(e) => setSelectedYearId(e.target.value)}
            className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {academicYears.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name} — {y.semester} {y.is_active ? "(Aktif)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            Pilih Rombel / Kelas
          </label>
          <select
            value={selectedClassId}
            onChange={(e) => handleFilterChange(e.target.value, date)}
            className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} (Tingkat {c.grade_level})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Feedback Banner */}
      {saveMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            saveMessage.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveMessage.text}</span>
        </div>
      )}

      {/* Status Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            Total
          </span>
          <span className="text-base font-bold text-slate-900">{students.length}</span>
        </div>
        <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-3 flex items-center justify-between">
          <span className="text-xs text-emerald-700 font-semibold">Hadir (H)</span>
          <span className="text-base font-bold text-emerald-800">{counts.H}</span>
        </div>
        <div className="bg-sky-50/70 rounded-xl border border-sky-200 p-3 flex items-center justify-between">
          <span className="text-xs text-sky-700 font-semibold">Sakit (S)</span>
          <span className="text-base font-bold text-sky-800">{counts.S}</span>
        </div>
        <div className="bg-amber-50/70 rounded-xl border border-amber-200 p-3 flex items-center justify-between">
          <span className="text-xs text-amber-700 font-semibold">Izin (I)</span>
          <span className="text-base font-bold text-amber-800">{counts.I}</span>
        </div>
        <div className="bg-rose-50/70 rounded-xl border border-rose-200 p-3 flex items-center justify-between">
          <span className="text-xs text-rose-700 font-semibold">Alpa (A)</span>
          <span className="text-base font-bold text-rose-800">{counts.A}</span>
        </div>
        <div className="bg-orange-50/70 rounded-xl border border-orange-200 p-3 flex items-center justify-between">
          <span className="text-xs text-orange-700 font-semibold">Terlambat (T)</span>
          <span className="text-base font-bold text-orange-800">{counts.T}</span>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5 w-12">No</th>
                <th className="py-3.5 px-4">Nama Siswa & NIS</th>
                <th className="py-3.5 px-4">Status Kehadiran</th>
                <th className="py-3.5 px-5">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400">
                    Belum ada siswa aktif yang terdaftar pada kelas ini.
                  </td>
                </tr>
              ) : (
                students.map((student, idx) => {
                  const current = rows[student.id] || { status: "H", note: "" };

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{student.full_name}</p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          NIS: {student.nis} • {student.gender === "P" ? "P" : "L"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 flex-wrap">
                          {STATUS_OPTIONS.map((opt) => {
                            const isSelected = current.status === opt.code;
                            return (
                              <button
                                key={opt.code}
                                type="button"
                                title={opt.label}
                                onClick={() => setStudentStatus(student.id, opt.code)}
                                className={`h-8 px-2.5 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? opt.activeClass
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                }`}
                              >
                                {opt.code}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 min-w-[220px]">
                        <Input
                          value={current.note}
                          onChange={(e) => setStudentNote(student.id, e.target.value)}
                          placeholder="Catatan opsional (mis: surat dokter, terlambat 10 mnt)"
                          className="h-8 text-xs"
                        />
                      </td>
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
