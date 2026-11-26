"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, UserCheck, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Teacher } from "@/lib/academic/types";
import { saveTeacher } from "@/lib/attendance/actions";

interface TeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  teacher: Teacher | null;
  schoolId: string;
}

export function TeacherModal({
  isOpen,
  onClose,
  onSuccess,
  teacher,
  schoolId,
}: TeacherModalProps) {
  const [fullName, setFullName] = useState("");
  const [employeeNumber, setEmployeeNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [maxJpWeekly, setMaxJpWeekly] = useState(24);
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (teacher) {
      setFullName(teacher.full_name || "");
      setEmployeeNumber(teacher.employee_number || "");
      setPhone(teacher.phone || "");
      setMaxJpWeekly(teacher.max_jp_weekly || 24);
      setIsActive(teacher.is_active ?? true);
    } else {
      setFullName("");
      setEmployeeNumber("");
      setPhone("");
      setMaxJpWeekly(24);
      setIsActive(true);
    }
    setError(null);
  }, [teacher, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !employeeNumber.trim()) {
      setError("Nama lengkap dan NIP/Nomor Pegawai wajib diisi.");
      return;
    }

    setIsSaving(true);
    setError(null);
    const res = await saveTeacher({
      id: teacher?.id,
      school_id: schoolId,
      full_name: fullName,
      employee_number: employeeNumber,
      phone,
      max_jp_weekly: maxJpWeekly,
      is_active: isActive,
    });
    setIsSaving(false);

    if (!res.success) {
      setError(res.error || "Gagal menyimpan data guru.");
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
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {teacher ? "Edit Data Guru / Pegawai" : "Tambah Guru Baru"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Kelola informasi kepegawaian dan batas jam mengajar mingguan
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
              Nama Lengkap & Gelar <span className="text-rose-500">*</span>
            </label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Lutfia Wulandari, S.Pd."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                NIP / Nomor Pegawai <span className="text-rose-500">*</span>
              </label>
              <Input
                value={employeeNumber}
                onChange={(e) => setEmployeeNumber(e.target.value)}
                placeholder="198801102015032001"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                No. WhatsApp / HP
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Maks. Beban Mengajar (JP/Minggu)
              </label>
              <Input
                type="number"
                min={1}
                max={48}
                value={maxJpWeekly}
                onChange={(e) => setMaxJpWeekly(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status Kepegawaian
              </label>
              <select
                value={isActive ? "active" : "inactive"}
                onChange={(e) => setIsActive(e.target.value === "active")}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Aktif Mengajar</option>
                <option value="inactive">Nonaktif / Cuti</option>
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
                  Simpan Guru
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
