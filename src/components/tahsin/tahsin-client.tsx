"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  Trash2,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Teacher } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";
import { TahsinRecord } from "@/lib/fase8/types";
import { deleteTahsinRecord, saveTahsinRecord } from "@/lib/fase8/actions";

interface TahsinClientProps {
  schoolId: string;
  students: StudentWithClass[];
  teachers: Teacher[];
  records: TahsinRecord[];
}

const FLUENCY_BADGE: Record<string, string> = {
  Lancar: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Cukup Lancar": "bg-sky-50 text-sky-700 border-sky-200",
  "Perlu Bimbingan": "bg-amber-50 text-amber-700 border-amber-200",
};

export function TahsinClient({
  schoolId,
  students,
  teachers,
  records,
}: TahsinClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [fluencyFilter, setFluencyFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [studentId, setStudentId] = useState(students[0]?.id || "");
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || "");
  const [recordDate, setRecordDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [bookLevel, setBookLevel] = useState("Iqro 4");
  const [pageNumber, setPageNumber] = useState(1);
  const [fluency, setFluency] = useState("Lancar");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return records.filter((r) => {
      const name = r.student?.full_name?.toLowerCase() || "";
      const nis = r.student?.nis?.toLowerCase() || "";
      const matchSearch =
        !q || name.includes(q) || nis.includes(q) || r.book_level.toLowerCase().includes(q);
      const matchFluency = fluencyFilter === "all" || r.fluency === fluencyFilter;
      return matchSearch && matchFluency;
    });
  }, [records, search, fluencyFilter]);

  const stats = useMemo(() => {
    const total = records.length;
    const smooth = records.filter((r) => r.fluency === "Lancar").length;
    const needHelp = records.filter((r) => r.fluency === "Perlu Bimbingan").length;
    return { total, smooth, needHelp };
  }, [records]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    setIsSaving(true);
    const res = await saveTahsinRecord({
      school_id: schoolId,
      student_id: studentId,
      teacher_id: teacherId || null,
      record_date: recordDate,
      book_level: bookLevel,
      page_number: pageNumber,
      fluency,
      notes,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan catatan tahsin");
      return;
    }
    setNotes("");
    setModalOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Pembinaan Tahsin & Makhraj
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pencatatan jilid Iqro/Ummi, halaman capaian, dan kelancaran bacaan Al-Qur&apos;an santri.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setModalOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Input Setoran Tahsin
        </Button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Catatan Tahsin</p>
            <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Bacaan Lancar</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.smooth}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Perlu Bimbingan</p>
            <p className="text-2xl font-bold text-amber-700">{stats.needHelp}</p>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri, NIS, atau jilid buku..."
            className="pl-9"
          />
        </div>
        <select
          value={fluencyFilter}
          onChange={(e) => setFluencyFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
        >
          <option value="all">Semua Kelancaran</option>
          <option value="Lancar">Lancar</option>
          <option value="Cukup Lancar">Cukup Lancar</option>
          <option value="Perlu Bimbingan">Perlu Bimbingan</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Tanggal</th>
                <th className="py-3.5 px-4">Santri</th>
                <th className="py-3.5 px-4">Jilid / Buku & Halaman</th>
                <th className="py-3.5 px-4">Kelancaran</th>
                <th className="py-3.5 px-4">Pembimbing & Catatan</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Belum ada catatan tahsin.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-slate-600">{rec.record_date}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{rec.student?.full_name || "Santri"}</p>
                      <p className="text-[11px] font-mono text-slate-400">NIS: {rec.student?.nis || "-"}</p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {rec.book_level} • Hal. {rec.page_number}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant="outline" className={FLUENCY_BADGE[rec.fluency] || ""}>
                        {rec.fluency}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-700">{rec.teacher?.full_name || "Musyrif"}</p>
                      <p className="text-[11px] text-slate-400">{rec.notes || "-"}</p>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteTahsinRecord(rec.id);
                          router.refresh();
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Input Tahsin */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Input Setoran Tahsin</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Santri *</label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tanggal</label>
                  <Input
                    type="date"
                    value={recordDate}
                    onChange={(e) => setRecordDate(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jilid / Buku</label>
                  <select
                    value={bookLevel}
                    onChange={(e) => setBookLevel(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                  >
                    {["Iqro 1", "Iqro 2", "Iqro 3", "Iqro 4", "Iqro 5", "Iqro 6", "Ummi", "Tilawati", "Al-Qur'an"].map(
                      (b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Halaman</label>
                  <Input
                    type="number"
                    min={1}
                    value={pageNumber}
                    onChange={(e) => setPageNumber(Number(e.target.value))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kelancaran</label>
                  <select
                    value={fluency}
                    onChange={(e) => setFluency(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                  >
                    <option value="Lancar">Lancar</option>
                    <option value="Cukup Lancar">Cukup Lancar</option>
                    <option value="Perlu Bimbingan">Perlu Bimbingan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pembimbing</label>
                <select
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Catatan</label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan makhraj & tajwid..."
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
