"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  UserCheck,
  GraduationCap,
  Search,
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ClassItem, Cohort } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";
import { deleteStudent } from "@/lib/attendance/actions";
import { StudentModal } from "./student-modal";

interface StudentsClientProps {
  initialStudents: StudentWithClass[];
  classes: ClassItem[];
  cohorts: Cohort[];
  schoolId: string;
}

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  active: { label: "Aktif", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  graduated: { label: "Lulus", className: "bg-blue-50 text-blue-700 border-blue-200" },
  transferred: { label: "Mutasi", className: "bg-amber-50 text-amber-700 border-amber-200" },
  inactive: { label: "Nonaktif", className: "bg-slate-100 text-slate-600 border-slate-200" },
};

export function StudentsClient({
  initialStudents,
  classes,
  cohorts,
  schoolId,
}: StudentsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentWithClass | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialStudents.filter((s) => {
      const matchSearch =
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        (s.nisn && s.nisn.toLowerCase().includes(q));
      const matchClass =
        classFilter === "all" ||
        (classFilter === "unassigned" ? !s.class_id : s.class_id === classFilter);
      const matchStatus = statusFilter === "all" || s.status === statusFilter;
      return matchSearch && matchClass && matchStatus;
    });
  }, [initialStudents, search, classFilter, statusFilter]);

  const metrics = useMemo(() => {
    const total = initialStudents.length;
    const active = initialStudents.filter((s) => s.status === "active").length;
    const placed = initialStudents.filter((s) => !!s.class_id).length;
    const unplaced = total - placed;
    return { total, active, placed, unplaced };
  }, [initialStudents]);

  const handleDelete = async (s: StudentWithClass) => {
    if (!confirm(`Hapus data siswa "${s.full_name}" (NIS: ${s.nis})?`)) return;
    setDeletingId(s.id);
    const res = await deleteStudent(s.id);
    setDeletingId(null);
    if (!res.success) {
      alert(res.error || "Gagal menghapus siswa");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Data Induk Siswa & Rombel
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola biodata siswa, NIS/NISN, status keaktifan, dan penempatan rombongan belajar.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingStudent(null);
            setModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Siswa
        </Button>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Siswa</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.total}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Siswa Aktif</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.active}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Sudah Masuk Rombel</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.placed}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Belum Ditempatkan</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.unplaced}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, NIS, atau NISN..."
            className="pl-9"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Semua Rombel / Kelas</option>
          <option value="unassigned">Belum Ditempatkan</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="graduated">Lulus</option>
          <option value="transferred">Mutasi</option>
          <option value="inactive">Nonaktif</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Nama Siswa</th>
                <th className="py-3.5 px-4">NIS / NISN</th>
                <th className="py-3.5 px-4">L/P</th>
                <th className="py-3.5 px-4">Kelas / Rombel</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada data siswa yang cocok dengan filter pencarian.
                  </td>
                </tr>
              ) : (
                filtered.map((student) => {
                  const initials = student.full_name
                    .split(" ")
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase();
                  const statusBadge = STATUS_LABELS[student.status] || STATUS_LABELS.active;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                              student.gender === "P"
                                ? "bg-pink-50 text-pink-600 border border-pink-200"
                                : "bg-blue-50 text-blue-600 border border-blue-200"
                            }`}
                          >
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{student.full_name}</p>
                            <p className="text-[11px] text-slate-400">
                              {student.gender === "P" ? "Perempuan" : "Laki-laki"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-mono font-semibold text-slate-800">{student.nis}</p>
                        <p className="font-mono text-[11px] text-slate-400">
                          NISN: {student.nisn || "-"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-bold text-[11px] ${
                            student.gender === "P"
                              ? "bg-pink-50 text-pink-700"
                              : "bg-sky-50 text-sky-700"
                          }`}
                        >
                          {student.gender}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {student.class_id ? (
                          <Badge
                            variant="outline"
                            className="bg-indigo-50 text-indigo-700 border-indigo-200 font-semibold"
                          >
                            {student.class_name}
                          </Badge>
                        ) : (
                          <span className="text-slate-400 italic">Belum ditempatkan</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline" className={statusBadge.className}>
                          {statusBadge.label}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingStudent(student);
                              setModalOpen(true);
                            }}
                            className="h-8 px-2.5 text-xs gap-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={deletingId === student.id}
                            onClick={() => handleDelete(student)}
                            className="h-8 px-2.5 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 border-rose-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      <StudentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => router.refresh()}
        student={editingStudent}
        classes={classes}
        cohorts={cohorts}
        schoolId={schoolId}
      />
    </div>
  );
}
