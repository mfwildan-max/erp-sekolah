"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  UserCheck,
  Users,
  Clock,
  Search,
  Plus,
  Pencil,
  Trash2,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Teacher } from "@/lib/academic/types";
import { deleteTeacher } from "@/lib/attendance/actions";
import { TeacherModal } from "./teacher-modal";

interface TeachersClientProps {
  initialTeachers: Teacher[];
  schoolId: string;
}

export function TeachersClient({ initialTeachers, schoolId }: TeachersClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialTeachers.filter((t) => {
      const matchSearch =
        !q ||
        t.full_name.toLowerCase().includes(q) ||
        t.employee_number.toLowerCase().includes(q) ||
        (t.phone && t.phone.toLowerCase().includes(q));
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? t.is_active : !t.is_active);
      return matchSearch && matchStatus;
    });
  }, [initialTeachers, search, statusFilter]);

  const metrics = useMemo(() => {
    const total = initialTeachers.length;
    const active = initialTeachers.filter((t) => t.is_active).length;
    const avgJp =
      total > 0
        ? Math.round(
            initialTeachers.reduce((acc, t) => acc + (t.max_jp_weekly || 24), 0) / total
          )
        : 24;
    return { total, active, avgJp };
  }, [initialTeachers]);

  const handleDelete = async (t: Teacher) => {
    if (!confirm(`Hapus data guru "${t.full_name}"?`)) return;
    setDeletingId(t.id);
    const res = await deleteTeacher(t.id);
    setDeletingId(null);
    if (!res.success) {
      alert(res.error || "Gagal menghapus data guru");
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
            Data Pegawai & Guru
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Daftar tenaga pendidik, nomor pegawai (NIP/NUPTK), kontak, dan batas beban JP mingguan.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTeacher(null);
            setModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Guru
        </Button>
      </div>

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Guru Terdaftar</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.total}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Guru Aktif Mengajar</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.active}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Rata-rata Maks. JP</p>
            <p className="text-2xl font-bold text-slate-900">{metrics.avgJp} JP</p>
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
            placeholder="Cari nama guru, NIP/NUPTK, atau nomor HP..."
            className="pl-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif Mengajar</option>
          <option value="inactive">Nonaktif</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Nama Guru</th>
                <th className="py-3.5 px-4">NIP / No. Pegawai</th>
                <th className="py-3.5 px-4">Kontak</th>
                <th className="py-3.5 px-4">Batas JP/Minggu</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada data guru yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((teacher) => {
                  const initials = teacher.full_name
                    .split(" ")
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase();

                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{teacher.full_name}</p>
                            <p className="text-[11px] text-slate-400">Tenaga Pendidik</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700 font-medium">
                        {teacher.employee_number}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{teacher.phone || "-"}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          className="bg-slate-50 text-slate-700 border-slate-200 font-semibold"
                        >
                          {teacher.max_jp_weekly || 24} JP
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        {teacher.is_active ? (
                          <Badge
                            variant="outline"
                            className="bg-emerald-50 text-emerald-700 border-emerald-200"
                          >
                            Aktif
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-slate-100 text-slate-600 border-slate-200"
                          >
                            Nonaktif
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingTeacher(teacher);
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
                            disabled={deletingId === teacher.id}
                            onClick={() => handleDelete(teacher)}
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

      <TeacherModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => router.refresh()}
        teacher={editingTeacher}
        schoolId={schoolId}
      />
    </div>
  );
}
