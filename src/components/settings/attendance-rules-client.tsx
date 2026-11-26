"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Save, Loader2, CheckCircle2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SchoolProfileData } from "@/lib/settings/types";
import { updateAttendanceRules } from "@/lib/settings/actions";

interface AttendanceRulesClientProps {
  initialProfile: SchoolProfileData;
}

export function AttendanceRulesClient({ initialProfile }: AttendanceRulesClientProps) {
  const router = useRouter();
  const [checkInTime, setCheckInTime] = useState(initialProfile.check_in_time || "07:15");
  const [lateTolerance, setLateTolerance] = useState(
    initialProfile.late_tolerance_minutes ?? 15
  );
  const [checkOutTime, setCheckOutTime] = useState(initialProfile.check_out_time || "15:00");
  const [gpsRadius, setGpsRadius] = useState(initialProfile.gps_radius_meters ?? 150);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    const res = await updateAttendanceRules({
      id: initialProfile.id,
      check_in_time: checkInTime,
      late_tolerance_minutes: lateTolerance,
      check_out_time: checkOutTime,
      gps_radius_meters: gpsRadius,
    });

    setIsSaving(false);
    if (!res.success) {
      setFeedback({ type: "error", text: res.error || "Gagal menyimpan aturan absensi." });
      return;
    }

    setFeedback({
      type: "success",
      text: "Aturan jam masuk, toleransi keterlambatan, dan jam pulang berhasil disimpan.",
    });
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Aturan Absensi Sekolah
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Konfigurasi jam masuk, batas toleransi keterlambatan, jam pulang, dan radius GPS untuk{" "}
          <span className="font-semibold text-slate-800">{initialProfile.name}</span>.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Jadwal & Toleransi Kehadiran</h2>
            <p className="text-xs text-slate-400">
              Berlaku untuk validasi status Tepat Waktu / Terlambat pada Absensi Guru & Siswa
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jam Masuk Standar (WIB)
            </label>
            <Input
              type="time"
              value={checkInTime}
              onChange={(e) => setCheckInTime(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jam Pulang Standar (WIB)
            </label>
            <Input
              type="time"
              value={checkOutTime}
              onChange={(e) => setCheckOutTime(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Batas Toleransi Terlambat (Menit)
            </label>
            <Input
              type="number"
              min={0}
              max={120}
              value={lateTolerance}
              onChange={(e) => setLateTolerance(Number(e.target.value))}
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Check-in melewati jam masuk + {lateTolerance} menit akan tercatat Terlambat.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              Radius Validasi GPS (Meter)
            </label>
            <Input
              type="number"
              min={10}
              max={5000}
              value={gpsRadius}
              onChange={(e) => setGpsRadius(Number(e.target.value))}
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Jarak maksimal dari titik koordinat sekolah saat Check-In.
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Simpan Aturan Absensi
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
