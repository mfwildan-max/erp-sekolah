"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, UserPlus, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClassItem, Cohort } from "@/lib/academic/types";
import { StudentWithClass } from "@/lib/attendance/types";
import { saveStudent } from "@/lib/attendance/actions";

interface StudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  student: StudentWithClass | null;
  classes: ClassItem[];
  cohorts: Cohort[];
  schoolId: string;
}

export function StudentModal({
  isOpen,
  onClose,
  onSuccess,
  student,
  classes,
  cohorts,
  schoolId,
}: StudentModalProps) {
  const [fullName, setFullName] = useState("");
  const [nis, setNis] = useState("");
  const [nisn, setNisn] = useState("");
  const [gender, setGender] = useState<"L" | "P">("L");
  const [classId, setClassId] = useState("");
  const [cohortId, setCohortId] = useState("");
  const [status, setStatus] = useState<"active" | "graduated" | "transferred" | "inactive">("active");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (student) {
      setFullName(student.full_name || "");
      setNis(student.nis || "");
      setNisn(student.nisn || "");
      setGender(student.gender || "L");
      setClassId(student.class_id || "");
      setCohortId(student.cohort_id || cohorts[0]?.id || "");
      setStatus(student.status || "active");
    } else {
      setFullName("");
      setNis("");
      setNisn("");
      setGender("L");
      setClassId(classes[0]?.id || "");
      setCohortId(cohorts[0]?.id || "");
      setStatus("active");
    }
    setError(null);
  }, [student, isOpen, classes, cohorts]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !nis.trim()) {
      setError("Nama lengkap dan NIS wajib diisi.");
      return;
    }

    setIsSaving(true);
    setError(null);
    const res = await saveStudent({
      id: student?.id,
      school_id: schoolId,
      full_name: fullName,
      nis,
      nisn,
      gender,
      class_id: classId || null,
      cohort_id: cohortId || null,
      status,
    });
    setIsSaving(false);

    if (!res.success) {
      setError(res.error || "Terjadi kesalahan saat menyimpan.");
      return;
    }

    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {student ? "Edit Data Siswa" : "Tambah Siswa Baru"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Lengkapi biodata dan penempatan rombel siswa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Lengkap Siswa <span className="text-rose-500">*</span>
            </label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Ahmad Fauzan Pratama"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                NIS <span className="text-rose-500">*</span>
              </label>
              <Input
                value={nis}
                onChange={(e) => setNis(e.target.value)}
                placeholder="202601001"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                NISN
              </label>
              <Input
                value={nisn}
                onChange={(e) => setNisn(e.target.value)}
                placeholder="0164829101"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Kelamin
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "L" | "P")}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status Siswa
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "active" | "graduated" | "transferred" | "inactive")
                }
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Aktif</option>
                <option value="graduated">Lulus</option>
                <option value="transferred">Pindah / Mutasi</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Penempatan Rombel / Kelas
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Belum Ditempatkan --</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} (Tingkat {cls.grade_level})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Angkatan (Cohort)
              </label>
              <select
                value={cohortId}
                onChange={(e) => setCohortId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Pilih Angkatan --</option>
                {cohorts.map((coh) => (
                  <option key={coh.id} value={coh.id}>
                    {coh.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Simpan Siswa
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
