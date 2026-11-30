"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Layers, Plus, Pencil, Trash2, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Cohort } from "@/lib/academic/types";
import { deleteCohort, saveCohort } from "@/lib/settings/actions";

interface CohortsClientProps {
  schoolId: string;
  initialCohorts: Cohort[];
}

export function CohortsClient({ schoolId, initialCohorts }: CohortsClientProps) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Cohort | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [entryYear, setEntryYear] = useState(2026);
  const [isSaving, setIsSaving] = useState(false);

  const openModal = (c: Cohort | null) => {
    if (c) {
      setEditing(c);
      setName(c.name);
      setEntryYear(c.entry_year);
    } else {
      setEditing(null);
      setName("Angkatan 2026");
      setEntryYear(2026);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await saveCohort({
      id: editing?.id,
      school_id: schoolId,
      name,
      entry_year: entryYear,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan angkatan");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  const handleDelete = async (c: Cohort) => {
    if (!confirm(`Hapus angkatan "${c.name}"?`)) return;
    setBusyId(c.id);
    await deleteCohort(c.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Angkatan (Batch Siswa)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pengelompokan siswa berdasarkan tahun masuk untuk pelacakan alumni dan kelulusan.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => openModal(null)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Angkatan
        </Button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="w-full overflow-x-auto"><table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-5">Nama Angkatan</th>
              <th className="py-3.5 px-4">Tahun Masuk</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {initialCohorts.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-10 text-center text-slate-400">
                  Belum ada data angkatan.
                </td>
              </tr>
            ) : (
              initialCohorts.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-bold text-slate-900 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-500" />
                    <span>{c.name}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-700">{c.entry_year}</td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openModal(c)}
                        className="h-8 px-2.5 text-xs"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyId === c.id}
                        onClick={() => handleDelete(c)}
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
                {editing ? "Edit Angkatan" : "Tambah Angkatan Baru"}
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
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Angkatan *
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Angkatan 2026"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tahun Masuk *
                </label>
                <Input
                  type="number"
                  min={2000}
                  max={2100}
                  value={entryYear}
                  onChange={(e) => setEntryYear(Number(e.target.value))}
                  required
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
