"use client";

import React, { useState } from "react";
import { X, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClassItem } from "@/lib/academic/types";
import { copyAssignmentsFromClass } from "@/lib/academic/actions";

interface CopyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  targetClass: ClassItem | null;
  allClasses: ClassItem[];
  academicYearId: string;
  onSuccess: () => void;
}

export function CopyAssignmentsDialog({
  isOpen,
  onClose,
  targetClass,
  allClasses,
  academicYearId,
  onSuccess,
}: CopyDialogProps) {
  const [sourceClassId, setSourceClassId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen || !targetClass) return null;

  const availableSourceClasses = allClasses.filter((c) => c.id !== targetClass.id);

  const handleCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceClassId) {
      setErrorMsg("Pilih kelas sumber untuk disalin.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      await copyAssignmentsFromClass(sourceClassId, targetClass.id, academicYearId);
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal menyalin penugasan mengajar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden animate-in fade-in-0 zoom-in-95">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Copy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Salin Penugasan Mengajar
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Target: <span className="font-semibold text-slate-700">{targetClass.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCopy} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 text-xs bg-red-50 text-red-600 rounded-lg border border-red-200">
              {errorMsg}
            </div>
          )}

          <p className="text-xs text-slate-600 leading-relaxed">
            Fitur ini akan menyalin seluruh daftar mata pelajaran, guru pengampu, serta alokasi JP dari kelas paralel lain langsung ke{" "}
            <strong>{targetClass.name}</strong>.
          </p>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Pilih Kelas Sumber
            </label>
            <select
              value={sourceClassId}
              onChange={(e) => setSourceClassId(e.target.value)}
              required
              className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">-- Pilih Kelas Sumber --</option>
              {availableSourceClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} (Tingkat {cls.grade_level})
                </option>
              ))}
            </select>
          </div>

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
              <span>Salin ke {targetClass.name}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
