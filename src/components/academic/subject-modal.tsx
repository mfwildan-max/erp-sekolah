"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Subject } from "@/lib/academic/types";
import { createSubject, updateSubject } from "@/lib/academic/actions";

interface SubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: Subject | null;
  onSuccess: () => void;
}

export function SubjectModal({
  isOpen,
  onClose,
  editingItem,
  onSuccess,
}: SubjectModalProps) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<"Wajib" | "Muatan Lokal" | "Diniyah / Tahfidz">("Wajib");
  const [defaultJp, setDefaultJp] = useState(2);
  const [kkm, setKkm] = useState(75);
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (editingItem) {
      setCode(editingItem.code);
      setName(editingItem.name);
      setCategory(editingItem.category);
      setDefaultJp(editingItem.default_jp || 2);
      setKkm(editingItem.kkm || 75);
      setIsActive(editingItem.is_active !== undefined ? editingItem.is_active : true);
    } else {
      setCode("");
      setName("");
      setCategory("Wajib");
      setDefaultJp(2);
      setKkm(75);
      setIsActive(true);
    }
    setErrorMsg("");
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setErrorMsg("Kode dan Nama Mata Pelajaran wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      if (editingItem) {
        await updateSubject(editingItem.id, {
          code: code.trim(),
          name: name.trim(),
          category,
          default_jp: Number(defaultJp),
          kkm: Number(kkm),
          is_active: isActive,
        });
      } else {
        await createSubject({
          code: code.trim(),
          name: name.trim(),
          category,
          default_jp: Number(defaultJp),
          kkm: Number(kkm),
          is_active: isActive,
        });
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal menyimpan mata pelajaran.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden animate-in fade-in-0 zoom-in-95">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              {editingItem ? "Edit Mata Pelajaran" : "Tambah Mata Pelajaran Baru"}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Kurikulum standar unit sekolah aktif.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs bg-red-50 text-red-600 rounded-lg border border-red-200">
              {errorMsg}
            </div>
          )}

          {/* Kode Mapel */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Kode Mapel</label>
            <Input
              type="text"
              required
              placeholder="Contoh: MAT-01"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="font-mono text-xs uppercase"
            />
          </div>

          {/* Nama Mapel */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Nama Mata Pelajaran</label>
            <Input
              type="text"
              required
              placeholder="Contoh: Matematika"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-xs"
            />
          </div>

          {/* Kategori */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Kategori Kurikulum</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="Wajib">Wajib (Nasional)</option>
              <option value="Muatan Lokal">Muatan Lokal</option>
              <option value="Diniyah / Tahfidz">Diniyah / Tahfidz</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Default JP */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Default JP / Minggu</label>
              <Input
                type="number"
                min={1}
                max={10}
                required
                value={defaultJp}
                onChange={(e) => setDefaultJp(Number(e.target.value))}
                className="text-xs"
              />
            </div>

            {/* KKM */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Nilai KKM Standar</label>
              <Input
                type="number"
                min={0}
                max={100}
                required
                value={kkm}
                onChange={(e) => setKkm(Number(e.target.value))}
                className="text-xs"
              />
            </div>
          </div>

          {/* Status Aktif */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isActiveCheck"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="isActiveCheck" className="text-xs text-slate-700 cursor-pointer">
              Mata Pelajaran Aktif untuk Penugasan
            </label>
          </div>

          {/* Tombol Aksi */}
          <div className="pt-3 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-xs rounded-xl"
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-xl gap-1.5"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{editingItem ? "Simpan Perubahan" : "Tambah Mapel"}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
