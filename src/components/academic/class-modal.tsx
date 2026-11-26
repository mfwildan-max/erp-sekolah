"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClassItem, Teacher, AcademicYear } from "@/lib/academic/types";
import { createClass, updateClass } from "@/lib/academic/actions";

interface ClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: ClassItem | null;
  teachers: Teacher[];
  activeAcademicYear: AcademicYear | null;
  onSuccess: () => void;
}

export function ClassModal({
  isOpen,
  onClose,
  editingItem,
  teachers,
  activeAcademicYear,
  onSuccess,
}: ClassModalProps) {
  const [name, setName] = useState("");
  const [gradeLevel, setGradeLevel] = useState(1);
  const [roomName, setRoomName] = useState("");
  const [homeroomTeacherId, setHomeroomTeacherId] = useState("");
  const [seatQuota, setSeatQuota] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name);
      setGradeLevel(editingItem.grade_level || 1);
      setRoomName(editingItem.room_name || "");
      setHomeroomTeacherId(editingItem.homeroom_teacher_id || "");
      setSeatQuota(editingItem.seat_quota || 30);
    } else {
      setName("");
      setGradeLevel(1);
      setRoomName("");
      setHomeroomTeacherId("");
      setSeatQuota(30);
    }
    setErrorMsg("");
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Nama kelas wajib diisi.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      if (editingItem) {
        await updateClass(editingItem.id, {
          name,
          grade_level: Number(gradeLevel),
          room_name: roomName.trim() || null,
          homeroom_teacher_id: homeroomTeacherId || null,
          seat_quota: Number(seatQuota),
        });
      } else {
        await createClass({
          academic_year_id: activeAcademicYear?.id || "",
          name,
          grade_level: Number(gradeLevel),
          room_name: roomName.trim() || null,
          homeroom_teacher_id: homeroomTeacherId || null,
          seat_quota: Number(seatQuota),
        });
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal menyimpan data kelas.");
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
              {editingItem ? "Edit Rombongan Belajar" : "Tambah Rombongan Belajar Baru"}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tahun Ajaran: {activeAcademicYear?.name || "2026/2027"}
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

          {/* Nama Kelas */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Nama Kelas</label>
            <Input
              type="text"
              required
              placeholder="Contoh: Kelas 1A"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Tingkat Kelas */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Tingkat</label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(Number(e.target.value))}
                className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {[1, 2, 3, 4, 5, 6].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Kelas {lvl}
                  </option>
                ))}
              </select>
            </div>

            {/* Kuota Bangku */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Kuota Bangku</label>
              <Input
                type="number"
                min={1}
                max={60}
                required
                value={seatQuota}
                onChange={(e) => setSeatQuota(Number(e.target.value))}
                className="text-xs"
              />
            </div>
          </div>

          {/* Ruang Kelas */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Ruangan (Opsional)</label>
            <Input
              type="text"
              placeholder="Contoh: Ruang A / Gedung 1 Lt. 2"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="text-xs"
            />
          </div>

          {/* Wali Kelas */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Wali Kelas</label>
            <select
              value={homeroomTeacherId}
              onChange={(e) => setHomeroomTeacherId(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">-- Pilih Wali Kelas --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} ({t.employee_number})
                </option>
              ))}
            </select>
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
              <span>{editingItem ? "Simpan Perubahan" : "Buat Kelas"}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
