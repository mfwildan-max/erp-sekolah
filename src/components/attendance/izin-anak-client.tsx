"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  Plus,
  Search,
  CalendarDays,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  LeaveRequestRecord,
  LeaveType,
  StudentWithClass,
} from "@/lib/attendance/types";
import { reviewLeaveRequest, submitLeaveRequest } from "@/lib/attendance/actions";

interface IzinAnakClientProps {
  schoolId: string;
  students: StudentWithClass[];
  leaveRequests: LeaveRequestRecord[];
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu", className: "bg-amber-50 text-amber-700 border-amber-200" },
  approved: { label: "Disetujui", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Ditolak", className: "bg-rose-50 text-rose-700 border-rose-200" },
};

export function IzinAnakClient({
  schoolId,
  students,
  leaveRequests,
}: IzinAnakClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [studentId, setStudentId] = useState(students[0]?.id || "");
  const [leaveType, setLeaveType] = useState<LeaveType>("I");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const studentLeaves = useMemo(() => {
    const q = search.toLowerCase().trim();
    return leaveRequests
      .filter((r) => r.applicant_type === "student")
      .filter((r) => {
        const name = r.student?.full_name?.toLowerCase() || "";
        const matchSearch = !q || name.includes(q) || r.reason.toLowerCase().includes(q);
        const matchStatus = statusFilter === "all" || r.status === statusFilter;
        return matchSearch && matchStatus;
      });
  }, [leaveRequests, search, statusFilter]);

  const handleReview = async (id: string, decision: "approved" | "rejected") => {
    setBusyId(id);
    await reviewLeaveRequest({ id, decision });
    setBusyId(null);
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !reason.trim()) return;
    setIsSaving(true);
    const res = await submitLeaveRequest({
      school_id: schoolId,
      applicant_type: "student",
      student_id: studentId,
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      reason,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal mengirim pengajuan izin siswa");
      return;
    }
    setReason("");
    setModalOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Perizinan Siswa (Izin Anak)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pengajuan izin/sakit siswa dan persetujuan yang otomatis menyinkronkan absensi harian kelas.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Ajukan Izin Siswa
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa atau keterangan izin..."
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
        >
          <option value="all">Semua Status</option>
          <option value="pending">Menunggu</option>
          <option value="approved">Disetujui</option>
          <option value="rejected">Ditolak</option>
        </select>
      </div>

      {/* List */}
      <div className="space-y-3">
        {studentLeaves.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-12 text-center text-xs text-slate-400">
            Belum ada pengajuan izin siswa pada filter ini.
          </div>
        ) : (
          studentLeaves.map((req) => {
            const badge = STATUS_BADGE[req.status] || STATUS_BADGE.pending;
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
                  <h4 className="text-sm font-bold text-slate-900">
                    {req.student?.full_name || "Siswa"}
                  </h4>
                  <p className="text-xs text-slate-600">{req.reason}</p>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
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
                      disabled={busyId === req.id}
                      onClick={() => handleReview(req.id, "rejected")}
                      className="text-rose-600 border-rose-200 hover:bg-rose-50 gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Tolak
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === req.id}
                      onClick={() => handleReview(req.id, "approved")}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Setujui
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Modal Ajukan Izin Siswa */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-blue-600" />
                Pengajuan Izin / Sakit Siswa
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Pilih Siswa *
                  </label>
                  <select
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis
                  </label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="I">Izin (I)</option>
                    <option value="S">Sakit (S)</option>
                  </select>
                </div>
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
                  Alasan / Keterangan *
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs"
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
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Kirim Pengajuan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
