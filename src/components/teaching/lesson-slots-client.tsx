"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Clock, Plus, Pencil, Trash2, X, Loader2, Coffee, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DAYS_OF_WEEK } from "@/lib/fase7/fallback-data";
import { LessonSlot } from "@/lib/fase7/types";
import { deleteLessonSlot, saveLessonSlot } from "@/lib/fase7/actions";

interface LessonSlotsClientProps {
  schoolId: string;
  initialSlots: LessonSlot[];
}

export function LessonSlotsClient({ schoolId, initialSlots }: LessonSlotsClientProps) {
  const router = useRouter();
  const [activeDay, setActiveDay] = useState("Senin");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LessonSlot | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [slotOrder, setSlotOrder] = useState(1);
  const [label, setLabel] = useState("Jam ke-1");
  const [slotType, setSlotType] = useState<"Pelajaran" | "Istirahat">("Pelajaran");
  const [startTime, setStartTime] = useState("07:15");
  const [endTime, setEndTime] = useState("07:50");
  const [duration, setDuration] = useState(35);
  const [isSaving, setIsSaving] = useState(false);

  const daySlots = useMemo(
    () =>
      initialSlots
        .filter((s) => s.day_of_week === activeDay)
        .sort((a, b) => a.slot_order - b.slot_order),
    [initialSlots, activeDay]
  );

  const openModal = (slot: LessonSlot | null) => {
    if (slot) {
      setEditing(slot);
      setSlotOrder(slot.slot_order);
      setLabel(slot.label);
      setSlotType((slot.slot_type as "Pelajaran" | "Istirahat") || "Pelajaran");
      setStartTime(slot.start_time);
      setEndTime(slot.end_time);
      setDuration(slot.duration_minutes);
    } else {
      const nextOrder = daySlots.length > 0 ? daySlots[daySlots.length - 1].slot_order + 1 : 1;
      setEditing(null);
      setSlotOrder(nextOrder);
      setLabel(`Jam ke-${nextOrder}`);
      setSlotType("Pelajaran");
      setStartTime("07:15");
      setEndTime("07:50");
      setDuration(35);
    }
    setModalOpen(true);
  };

  const handleTimeChange = (nextStart: string, nextEnd: string) => {
    setStartTime(nextStart);
    setEndTime(nextEnd);
    const [sh, sm] = nextStart.split(":").map(Number);
    const [eh, em] = nextEnd.split(":").map(Number);
    if (!Number.isNaN(sh) && !Number.isNaN(eh)) {
      const diff = eh * 60 + em - (sh * 60 + sm);
      if (diff > 0) setDuration(diff);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await saveLessonSlot({
      id: editing?.id,
      school_id: schoolId,
      day_of_week: activeDay,
      slot_order: slotOrder,
      label,
      slot_type: slotType,
      start_time: startTime,
      end_time: endTime,
      duration_minutes: duration,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan slot jam");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  const handleDelete = async (slot: LessonSlot) => {
    if (!confirm(`Hapus slot "${slot.label}" hari ${activeDay}?`)) return;
    setBusyId(slot.id);
    await deleteLessonSlot(slot.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Pengaturan Jam Pelajaran
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Atur urutan slot jam belajar dan istirahat untuk setiap hari (Senin–Sabtu).
          </p>
        </div>

        <Button
          type="button"
          onClick={() => openModal(null)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Slot Jam
        </Button>
      </div>

      {/* Day Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-xl w-fit">
        {DAYS_OF_WEEK.map((day) => {
          const count = initialSlots.filter((s) => s.day_of_week === day).length;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setActiveDay(day)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeDay === day
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-100"
              }`}
            >
              {day} ({count})
            </button>
          );
        })}
      </div>

      {/* Slots Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
        <div className="w-full overflow-x-auto"><table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-3.5 px-5 w-20">Urutan</th>
              <th className="py-3.5 px-4">Label Slot</th>
              <th className="py-3.5 px-4">Jenis</th>
              <th className="py-3.5 px-4">Waktu</th>
              <th className="py-3.5 px-4">Durasi</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {daySlots.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  Belum ada slot jam pelajaran untuk hari {activeDay}. Klik &ldquo;+ Tambah Slot Jam&rdquo;.
                </td>
              </tr>
            ) : (
              daySlots.map((slot) => {
                const isBreak = slot.slot_type === "Istirahat";
                return (
                  <tr
                    key={slot.id}
                    className={isBreak ? "bg-amber-50/40" : "hover:bg-slate-50/70"}
                  >
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-700 dark:text-slate-300">
                      #{slot.slot_order}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        {isBreak ? (
                          <Coffee className="w-4 h-4 text-amber-500" />
                        ) : (
                          <BookOpen className="w-4 h-4 text-blue-500" />
                        )}
                        <span>{slot.label}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        variant="outline"
                        className={
                          isBreak
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }
                      >
                        {slot.slot_type}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {slot.start_time} - {slot.end_time}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {slot.duration_minutes} menit
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openModal(slot)}
                          className="h-8 px-2.5 text-xs"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busyId === slot.id}
                          onClick={() => handleDelete(slot)}
                          className="h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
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
        </table></div>
      </div>

      {/* Modal Tambah/Edit Slot */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {editing ? `Edit Slot (${activeDay})` : `Tambah Slot Jam (${activeDay})`}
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Urutan
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={slotOrder}
                    onChange={(e) => setSlotOrder(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Jenis Slot
                  </label>
                  <select
                    value={slotType}
                    onChange={(e) =>
                      setSlotType(e.target.value as "Pelajaran" | "Istirahat")
                    }
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-xs"
                  >
                    <option value="Pelajaran">Pelajaran</option>
                    <option value="Istirahat">Istirahat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Label Slot *
                </label>
                <Input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Contoh: Jam ke-1 atau Istirahat Pagi"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Jam Mulai
                  </label>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => handleTimeChange(e.target.value, endTime)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Jam Selesai
                  </label>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => handleTimeChange(startTime, e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Durasi (Mnt)
                  </label>
                  <Input
                    type="number"
                    min={5}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    required
                  />
                </div>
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
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Slot"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
