"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  LogIn,
  LogOut,
  MapPin,
  CheckCircle2,
  XCircle,
  FileCheck2,
  Plus,
  Loader2,
  X,
  CalendarDays,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Teacher } from "@/lib/academic/types";
import {
  LeaveRequestRecord,
  LeaveType,
  StudentWithClass,
  TeacherAttendanceRecord,
} from "@/lib/attendance/types";
import {
  checkInTeacher,
  checkOutTeacher,
  reviewLeaveRequest,
  submitLeaveRequest,
} from "@/lib/attendance/actions";

interface TeacherSelfAttendanceClientProps {
  schoolId: string;
  teachers: Teacher[];
  students: StudentWithClass[];
  teacherAttendances: TeacherAttendanceRecord[];
  leaveRequests: LeaveRequestRecord[];
}

const TEACHER_STATUS_BADGE: Record<
  string,
  { label: string; className: string }
> = {
  on_time: {
    label: "Tepat Waktu",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  late: {
    label: "Terlambat",
    className: "bg-orange-50 text-orange-700 border-orange-200",
  },
  permit: {
    label: "Izin",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  sick: {
    label: "Sakit",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  absent: {
    label: "Alpa",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

const LEAVE_STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Menunggu Persetujuan",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  approved: {
    label: "Disetujui",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  rejected: {
    label: "Ditolak",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

function formatTime(iso?: string | null) {
  if (!iso) return "--:--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function TeacherSelfAttendanceClient({
  schoolId,
  teachers,
  students,
  teacherAttendances,
  leaveRequests,
}: TeacherSelfAttendanceClientProps) {
  const router = useRouter();
  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id || "");
  const [nowTime, setNowTime] = useState<string>("");
  const [todayLabel, setTodayLabel] = useState<string>("");
  const [note, setNote] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Leave request states
  const [leaveFilter, setLeaveFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);

  // Leave form
  const [applicantType, setApplicantType] = useState<"teacher" | "student">("teacher");
  const [leaveTeacherId, setLeaveTeacherId] = useState(teachers[0]?.id || "");
  const [leaveStudentId, setLeaveStudentId] = useState(students[0]?.id || "");
  const [leaveType, setLeaveType] = useState<LeaveType>("I");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [leaveReason, setLeaveReason] = useState("");
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setNowTime(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
      setTodayLabel(
        now.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const todayIso = useMemo(() => new Date().toISOString().split("T")[0], []);

  const todayRecord = useMemo(() => {
    return teacherAttendances.find(
      (r) => r.teacher_id === selectedTeacherId && r.date === todayIso
    );
  }, [teacherAttendances, selectedTeacherId, todayIso]);

  const filteredLeaves = useMemo(() => {
    if (leaveFilter === "all") return leaveRequests;
    return leaveRequests.filter((l) => l.status === leaveFilter);
  }, [leaveRequests, leaveFilter]);

  const pendingCount = useMemo(
    () => leaveRequests.filter((l) => l.status === "pending").length,
    [leaveRequests]
  );

  const handleCheckIn = async () => {
    if (!selectedTeacherId) return;
    setIsProcessing(true);
    setFeedback(null);

    let lat: number | null = null;
    let lng: number | null = null;
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 3000 })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch {
        // GPS tidak tersedia/ditolak, tetap izinkan check-in
      }
    }

    const res = await checkInTeacher({
      school_id: schoolId,
      teacher_id: selectedTeacherId,
      latitude: lat,
      longitude: lng,
      note,
    });
    setIsProcessing(false);

    if (!res.success) {
      setFeedback({ type: "error", text: res.error || "Gagal Check-In." });
      return;
    }

    setFeedback({
      type: "success",
      text: "Check-In berhasil dicatat!",
    });
    setNote("");
    router.refresh();
  };

  const handleCheckOut = async () => {
    if (!selectedTeacherId) return;
    setIsProcessing(true);
    setFeedback(null);

    const res = await checkOutTeacher({
      school_id: schoolId,
      teacher_id: selectedTeacherId,
    });
    setIsProcessing(false);

    if (!res.success) {
      setFeedback({ type: "error", text: res.error || "Gagal Check-Out." });
      return;
    }

    setFeedback({
      type: "success",
      text: "Check-Out berhasil dicatat! Terima kasih atas dedikasi Anda hari ini.",
    });
    router.refresh();
  };

  const handleReviewLeave = async (
    id: string,
    decision: "approved" | "rejected"
  ) => {
    setReviewingId(id);
    const res = await reviewLeaveRequest({ id, decision });
    setReviewingId(null);

    if (!res.success) {
      alert(res.error || "Gagal memproses persetujuan");
      return;
    }
    router.refresh();
  };

  const handleCreateLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    setIsSubmittingLeave(true);

    const res = await submitLeaveRequest({
      school_id: schoolId,
      applicant_type: applicantType,
      teacher_id: applicantType === "teacher" ? leaveTeacherId : null,
      student_id: applicantType === "student" ? leaveStudentId : null,
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason: leaveReason,
    });

    setIsSubmittingLeave(false);
    if (!res.success) {
      alert(res.error || "Gagal mengirim pengajuan izin");
      return;
    }

    setLeaveReason("");
    setLeaveModalOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Absensi Mandiri Guru & Perizinan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pencatatan Check-In / Check-Out guru serta pengelolaan persetujuan izin guru dan siswa.
          </p>
        </div>
      </div>

      <Tabs defaultValue="absensi" className="space-y-5">
        <TabsList className="bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="absensi" className="rounded-lg text-xs font-semibold gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Absensi Saya (Check-In / Out)
          </TabsTrigger>
          <TabsTrigger value="izin" className="rounded-lg text-xs font-semibold gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5" />
            Pengajuan & Persetujuan Izin
            {pendingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-amber-500 text-white font-bold">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ============================================================
            TAB 1: ABSENSI MANDIRI GURU
            ============================================================ */}
        <TabsContent value="absensi" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Check-In / Out Card */}
            <div className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-5">
              <div className="text-center pb-4 border-b border-slate-100">
                <p className="text-xs font-medium text-slate-500">{todayLabel || "Hari Ini"}</p>
                <p className="text-4xl font-bold font-mono text-slate-900 mt-1 tracking-tight">
                  {nowTime || "--:--:--"}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Batas Tepat Waktu: <span className="font-semibold text-slate-600">07:15 WIB</span>
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Profil Guru Aktif
                </label>
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name} ({t.employee_number})
                    </option>
                  ))}
                </select>
              </div>

              {/* Current Day Status Box */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Status Hari Ini</span>
                  {todayRecord ? (
                    <Badge
                      variant="outline"
                      className={
                        TEACHER_STATUS_BADGE[todayRecord.status]?.className ||
                        TEACHER_STATUS_BADGE.on_time.className
                      }
                    >
                      {TEACHER_STATUS_BADGE[todayRecord.status]?.label || todayRecord.status}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="bg-white text-slate-500 border-slate-200">
                      Belum Check-In
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="bg-white rounded-lg p-2 border border-slate-100">
                    <p className="text-[10px] text-slate-400">Jam Masuk</p>
                    <p className="font-mono font-bold text-slate-800">
                      {formatTime(todayRecord?.check_in_at)}
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-slate-100">
                    <p className="text-[10px] text-slate-400">Jam Pulang</p>
                    <p className="font-mono font-bold text-slate-800">
                      {formatTime(todayRecord?.check_out_at)}
                    </p>
                  </div>
                </div>
              </div>

              {!todayRecord?.check_in_at && (
                <div>
                  <Input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Catatan kehadiran (opsional)..."
                    className="text-xs"
                  />
                </div>
              )}

              {feedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium ${
                    feedback.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  onClick={handleCheckIn}
                  disabled={isProcessing || !!todayRecord?.check_in_at || !selectedTeacherId}
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  Check-In
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCheckOut}
                  disabled={
                    isProcessing ||
                    !todayRecord?.check_in_at ||
                    !!todayRecord?.check_out_at
                  }
                  className="gap-1.5 rounded-xl border-slate-300"
                >
                  <LogOut className="w-4 h-4" />
                  Check-Out
                </Button>
              </div>
            </div>

            {/* History Table */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Riwayat Kehadiran Guru
                  </h3>
                  <p className="text-xs text-slate-500">
                    Catatan waktu masuk, waktu pulang, dan status kedisiplinan
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">Nama Guru</th>
                      <th className="py-3 px-4">Masuk</th>
                      <th className="py-3 px-4">Pulang</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Lokasi / Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {teacherAttendances.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400">
                          Belum ada riwayat absensi guru tercatat.
                        </td>
                      </tr>
                    ) : (
                      teacherAttendances.map((item) => {
                        const badge =
                          TEACHER_STATUS_BADGE[item.status] || TEACHER_STATUS_BADGE.on_time;

                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono text-slate-600">{item.date}</td>
                            <td className="py-3 px-4 font-semibold text-slate-900">
                              {item.teacher?.full_name || "Guru"}
                            </td>
                            <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                              {formatTime(item.check_in_at)}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-600">
                              {formatTime(item.check_out_at)}
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant="outline" className={badge.className}>
                                {badge.label}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-slate-500">
                              <div className="flex items-center gap-1.5">
                                {item.latitude && (
                                  <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                )}
                                <span className="truncate max-w-[180px]">
                                  {item.note || "-"}
                                </span>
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
          </div>
        </TabsContent>

        {/* ============================================================
            TAB 2: PENGAJUAN & PERSETUJUAN IZIN
            ============================================================ */}
        <TabsContent value="izin" className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2 flex-wrap">
              {(["all", "pending", "approved", "rejected"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setLeaveFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    leaveFilter === status
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {status === "all"
                    ? "Semua"
                    : status === "pending"
                    ? "Menunggu"
                    : status === "approved"
                    ? "Disetujui"
                    : "Ditolak"}
                </button>
              ))}
            </div>

            <Button
              type="button"
              onClick={() => setLeaveModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
            >
              <Plus className="w-4 h-4" />
              Ajukan Izin Baru
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {filteredLeaves.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 py-12 text-center text-xs text-slate-400">
                Tidak ada pengajuan izin pada filter ini.
              </div>
            ) : (
              filteredLeaves.map((req) => {
                const badge = LEAVE_STATUS_BADGE[req.status] || LEAVE_STATUS_BADGE.pending;
                const applicantName =
                  req.applicant_type === "teacher"
                    ? req.teacher?.full_name || "Guru"
                    : req.student?.full_name || "Siswa";

                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className={
                            req.applicant_type === "teacher"
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                              : "bg-teal-50 text-teal-700 border-teal-200"
                          }
                        >
                          {req.applicant_type === "teacher" ? "Guru" : "Siswa"}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={
                            req.leave_type === "S"
                              ? "bg-sky-50 text-sky-700 border-sky-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }
                        >
                          {req.leave_type === "S" ? "Sakit (S)" : "Izin (I)"}
                        </Badge>
                        <Badge variant="outline" className={badge.className}>
                          {badge.label}
                        </Badge>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900">{applicantName}</h4>
                      <p className="text-xs text-slate-600">{req.reason}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-0.5">
                        <CalendarDays className="w-3.5 h-3.5" />
                        <span>
                          {req.start_date === req.end_date
                            ? req.start_date
                            : `${req.start_date} s/d ${req.end_date}`}
                        </span>
                      </p>
                    </div>

                    {req.status === "pending" && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReviewLeave(req.id, "rejected")}
                          className="text-rose-600 border-rose-200 hover:bg-rose-50 gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Tolak
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReviewLeave(req.id, "approved")}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                        >
                          {reviewingId === req.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Setujui
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal Ajukan Izin */}
      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Ajukan Izin / Sakit</h3>
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLeave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kategori Pemohon
                  </label>
                  <select
                    value={applicantType}
                    onChange={(e) =>
                      setApplicantType(e.target.value as "teacher" | "student")
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    <option value="teacher">Guru / Pegawai</option>
                    <option value="student">Siswa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis Pengajuan
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    <option value="I">Izin (I)</option>
                    <option value="S">Sakit (S)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Nama {applicantType === "teacher" ? "Guru" : "Siswa"}
                </label>
                {applicantType === "teacher" ? (
                  <select
                    value={leaveTeacherId}
                    onChange={(e) => setLeaveTeacherId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={leaveStudentId}
                    onChange={(e) => setLeaveStudentId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name} ({s.nis})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Dari Tanggal
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Sampai Tanggal
                  </label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Alasan / Keterangan <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  rows={3}
                  required
                  placeholder="Tuliskan alasan izin atau keterangan sakit..."
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLeaveModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingLeave}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSubmittingLeave ? "Mengirim..." : "Kirim Pengajuan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
