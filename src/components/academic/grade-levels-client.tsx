"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Plus, Pencil, Trash2, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { GradeLevelItem } from "@/lib/settings/types";
import { deleteGradeLevel, saveGradeLevel } from "@/lib/settings/actions";

interface GradeLevelsClientProps {
  schoolId: string;
  initialLevels: GradeLevelItem[];
}

export function GradeLevelsClient({ schoolId, initialLevels }: GradeLevelsClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GradeLevelItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [levelNumber, setLevelNumber] = useState(1);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const openModal = (lvl: GradeLevelItem | null) => {
    if (lvl) {
      setEditing(lvl);
      setLevelNumber(lvl.level_number);
      setName(lvl.name);
      setDescription(lvl.description || "");
      setIsActive(lvl.is_active);
    } else {
      setEditing(null);
      setLevelNumber(initialLevels.length + 1);
      setName(`Tingkat ${initialLevels.length + 1}`);
      setDescription("");
      setIsActive(true);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await saveGradeLevel({
      id: editing?.id,
      school_id: schoolId,
      level_number: levelNumber,
      name,
      description,
      is_active: isActive,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan tingkatan kelas");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  const handleDelete = async (lvl: GradeLevelItem) => {
    if (!confirm(`Hapus tingkatan "${lvl.name}"?`)) return;
    setBusyId(lvl.id);
    await deleteGradeLevel(lvl.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Tingkatan Kelas
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Master jenjang tingkat kelas yang digunakan untuk pengelompokan rombel dan kurikulum.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => openModal(null)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Tingkatan
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="w-full overflow-x-auto"><table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-5 w-24">Tingkat</th>
              <th className="py-3.5 px-4">Nama Tingkatan</th>
              <th className="py-3.5 px-4">Keterangan</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {initialLevels.map((lvl) => (
              <tr key={lvl.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-700 font-bold">
                    {lvl.level_number}
                  </span>
                </td>
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-slate-400" />
                    <span>{lvl.name}</span>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-slate-500">{lvl.description || "-"}</td>
                <td className="py-3.5 px-4">
                  <Badge
                    variant="outline"
                    className={
                      lvl.is_active
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    }
                  >
                    {lvl.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </td>
                <td className="py-3.5 px-5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openModal(lvl)}
                      className="h-8 px-2.5 text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === lvl.id}
                      onClick={() => handleDelete(lvl)}
                      className="h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">
                {editing ? "Edit Tingkatan Kelas" : "Tambah Tingkatan Kelas"}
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
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Angka Tingkat
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={12}
                    value={levelNumber}
                    onChange={(e) => setLevelNumber(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Tingkatan *
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Tingkat 1 (Fase A)"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Keterangan
                </label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Kelas 1 Sekolah Dasar"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Aktif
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
