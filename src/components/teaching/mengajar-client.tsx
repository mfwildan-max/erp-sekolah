"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  BookOpen,
  FilePlus2,
  X,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ClassItem, Subject, Teacher } from "@/lib/academic/types";
import { ClassScheduleCell } from "@/lib/fase7/types";
import { TeachingJournal } from "@/lib/fase8/types";
import { saveTeachingJournal } from "@/lib/fase8/actions";

interface MengajarClientProps {
  schoolId: string;
  teachers: Teacher[];
  classes: ClassItem[];
  subjects: Subject[];
  schedules: ClassScheduleCell[];
  journals: TeachingJournal[];
}

export function MengajarClient({
  schoolId,
  teachers,
  classes,
  subjects,
  schedules,
  journals,
}: MengajarClientProps) {
  const router = useRouter();
  const [selectedTeacherId, setSelectedTeacherId] = useState(teachers[0]?.id || "");
  const [modalOpen, setModalOpen] = useState(false);
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id || "");
  const [journalDate, setJournalDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const teacherSchedules = useMemo(() => {
    const clsMap = new Map(classes.map((c) => [c.id, c]));
    return schedules
      .filter((s) => !selectedTeacherId || s.teacher_id === selectedTeacherId)
      .map((s) => ({
        ...s,
        class_name: clsMap.get(s.class_id)?.name || "Kelas",
      }));
  }, [schedules, classes, selectedTeacherId]);

  const teacherJournals = useMemo(
    () => journals.filter((j) => !selectedTeacherId || j.teacher_id === selectedTeacherId),
    [journals, selectedTeacherId]
  );

  const openJournalModal = (preClassId?: string, preSubjectId?: string | null) => {
    if (preClassId) setClassId(preClassId);
    if (preSubjectId) setSubjectId(preSubjectId);
    setTopic("");
    setNotes("");
    setModalOpen(true);
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !selectedTeacherId) return;
    setIsSaving(true);
    const res = await saveTeachingJournal({
      school_id: schoolId,
      teacher_id: selectedTeacherId,
      class_id: classId,
      subject_id: subjectId,
      journal_date: journalDate,
      topic,
      notes,
    });
    setIsSaving(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan jurnal");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Jadwal Mengajar & Jurnal Guru
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Lihat jadwal mengajar mingguan dan catat jurnal materi pertemuan kelas.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => openJournalModal()}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          Catat Jurnal Mengajar
        </Button>
      </div>

      {/* Teacher selector */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3 shadow-2xs">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Profil Guru:
        </span>
        <select
          value={selectedTeacherId}
          onChange={(e) => setSelectedTeacherId(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 max-w-sm"
        >
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.full_name} ({t.employee_number})
            </option>
          ))}
        </select>
      </div>

      {/* Schedule Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Jadwal Mengajar Mingguan</h2>
        {teacherSchedules.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 py-10 text-center text-xs text-slate-400">
            Belum ada jadwal mengajar yang terplot untuk guru ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teacherSchedules.map((item, idx) => (
              <div
                key={item.id || idx}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3 shadow-2xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 gap-1">
                      <CalendarDays className="w-3 h-3" />
                      {item.day_of_week} • Jam ke-{item.slot_order}
                    </Badge>
                    <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                      {item.class_name}
                    </Badge>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    <span>{item.subject?.name || "Mata Pelajaran"}</span>
                  </h4>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openJournalModal(item.class_id, item.subject_id)}
                  className="h-8 text-xs gap-1.5 w-full"
                >
                  <FilePlus2 className="w-3.5 h-3.5 text-blue-600" />
                  Catat Jurnal Pertemuan
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Teaching Journals History */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Riwayat Jurnal Mengajar</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-5">Tanggal</th>
                <th className="py-3 px-4">Kelas & Mapel</th>
                <th className="py-3 px-4">Topik Materi</th>
                <th className="py-3 px-5">Catatan Pertemuan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {teacherJournals.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-slate-400">
                    Belum ada jurnal mengajar yang dicatat.
                  </td>
                </tr>
              ) : (
                teacherJournals.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-mono text-slate-600">{j.journal_date}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{j.subject?.name || "-"}</p>
                      <p className="text-[11px] text-slate-400">{j.class_item?.name || "-"}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        {j.topic}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-slate-500">{j.notes || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Jurnal Mengajar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Catat Jurnal Mengajar</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveJournal} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kelas</label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Mapel</label>
                  <select
                    value={subjectId}
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tanggal</label>
                <Input
                  type="date"
                  value={journalDate}
                  onChange={(e) => setJournalDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Topik / Materi Pertemuan *
                </label>
                <Input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Penjumlahan Bilangan 1 s/d 20"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan Pertemuan
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs"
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
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Jurnal"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
