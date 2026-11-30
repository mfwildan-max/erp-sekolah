"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Plus, CheckCircle2, Pencil, Trash2, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AcademicYear } from "@/lib/academic/types";
import {
  deleteAcademicYear,
  saveAcademicYear,
  setActiveAcademicYear,
} from "@/lib/settings/actions";

interface AcademicYearsClientProps {
  schoolId: string;
  initialYears: AcademicYear[];
}

export function AcademicYearsClient({ schoolId, initialYears }: AcademicYearsClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicYear | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [name, setName] = useState("2026/2027");
  const [semester, setSemester] = useState("Ganjil");
  const [startDate, setStartDate] = useState("2026-07-15");
  const [endDate, setEndDate] = useState("2026-12-20");
  const [isActive, setIsActive] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const openModal = (yr: AcademicYear | null) => {
    if (yr) {
      setEditing(yr);
      setName(yr.name);
      setSemester(yr.semester);
      setStartDate(yr.start_date);
      setEndDate(yr.end_date);
      setIsActive(yr.is_active);
    } else {
      setEditing(null);
      setName("2026/2027");
      setSemester("Genap");
      setStartDate("2027-01-04");
      setEndDate("2027-06-20");
      setIsActive(false);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await saveAcademicYear({
      id: editing?.id,
      school_id: schoolId,
      name,
      semester,
      start_date: startDate,
      end_date: endDate,
      is_active: isActive,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan tahun ajaran");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  const handleActivate = async (yr: AcademicYear) => {
    setBusyId(yr.id);
    await setActiveAcademicYear(schoolId, yr.id);
    setBusyId(null);
    router.refresh();
  };

  const handleDelete = async (yr: AcademicYear) => {
    if (!confirm(`Hapus tahun ajaran "${yr.name} (${yr.semester})"?`)) return;
    setBusyId(yr.id);
    await deleteAcademicYear(yr.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Tahun Ajaran & Semester
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola periode tahun ajaran dan tentukan semester yang sedang aktif.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => openModal(null)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Tahun Ajaran
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="w-full overflow-x-auto"><table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-5">Tahun Ajaran</th>
              <th className="py-3.5 px-4">Semester</th>
              <th className="py-3.5 px-4">Periode</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {initialYears.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 text-center text-slate-400">
                  Belum ada data tahun ajaran.
                </td>
              </tr>
            ) : (
              initialYears.map((yr) => (
                <tr key={yr.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-bold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-500" />
                    <span>{yr.name}</span>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-700">{yr.semester}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-500">
                    {yr.start_date} s/d {yr.end_date}
                  </td>
                  <td className="py-3.5 px-4">
                    {yr.is_active ? (
                      <Badge
                        variant="outline"
                        className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Aktif
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-slate-100 text-slate-500 border-slate-200"
                      >
                        Arsip
                      </Badge>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {!yr.is_active && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === yr.id}
                          onClick={() => handleActivate(yr)}
                          className="h-8 px-2.5 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                        >
                          Aktifkan
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openModal(yr)}
                        className="h-8 px-2.5 text-xs"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === yr.id}
                        onClick={() => handleDelete(yr)}
                        className="h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table></div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tahun Ajaran *
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="2026/2027"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Semester
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal Mulai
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
                    Tanggal Selesai
                  </label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Jadikan Tahun Ajaran Aktif
              </label>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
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
