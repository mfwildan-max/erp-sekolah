"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  BookMarked,
  Users,
  Sparkles,
  Target,
  Search,
  Plus,
  LayoutGrid,
  Table2,
  Pencil,
  Trash2,
  CalendarDays,
  Award,
  Printer,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { TahfidzContextData, TahfidzRecord } from "@/lib/fase4/types";
import { deleteTahfidzRecord } from "@/lib/fase4/actions";
import { TahfidzModal } from "./tahfidz-modal";

interface TahfidzClientProps {
  schoolId: string;
  initialData: TahfidzContextData;
}

const QUALITY_BADGE: Record<string, string> = {
  Mumtaz: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Jayyid Jiddan": "bg-teal-50 text-teal-700 border-teal-200",
  Jayyid: "bg-sky-50 text-sky-700 border-sky-200",
  "Perlu Bimbingan": "bg-amber-50 text-amber-700 border-amber-200",
};

const TARGET_BADGE: Record<string, string> = {
  Tercapai: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Proses: "bg-blue-50 text-blue-700 border-blue-200",
  "Perlu Pengulangan": "bg-rose-50 text-rose-700 border-rose-200",
};

export function TahfidzClient({ schoolId, initialData }: TahfidzClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("all");
  const [halaqohFilter, setHalaqohFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [activeTab, setActiveTab] = useState<"riwayat" | "rekap" | "sertifikat">("riwayat");
  const [certStudentId, setCertStudentId] = useState(initialData.students[0]?.id || "");
  const [certJuz, setCertJuz] = useState(30);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TahfidzRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredRecords = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialData.records.filter((r) => {
      const studentName = r.student?.full_name?.toLowerCase() || "";
      const studentNis = r.student?.nis?.toLowerCase() || "";
      const matchSearch =
        !q ||
        studentName.includes(q) ||
        studentNis.includes(q) ||
        r.surah_name.toLowerCase().includes(q);
      const matchYear = yearFilter === "all" || r.academic_year_id === yearFilter;
      const matchHalaqoh = halaqohFilter === "all" || r.halaqoh_id === halaqohFilter;
      const matchStatus = statusFilter === "all" || r.target_status === statusFilter;
      return matchSearch && matchYear && matchHalaqoh && matchStatus;
    });
  }, [initialData.records, search, yearFilter, halaqohFilter, statusFilter]);

  const progressSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        studentId: string;
        name: string;
        nis: string;
        totalDeposits: number;
        totalLines: number;
        achievedCount: number;
        latestSurah: string;
        latestJuz: number;
      }
    >();
    for (const r of initialData.records) {
      const existing = map.get(r.student_id) || {
        studentId: r.student_id,
        name: r.student?.full_name || "Santri",
        nis: r.student?.nis || "-",
        totalDeposits: 0,
        totalLines: 0,
        achievedCount: 0,
        latestSurah: r.surah_name,
        latestJuz: r.juz,
      };
      existing.totalDeposits += 1;
      existing.totalLines += r.line_count || 0;
      if (r.target_status === "Tercapai") existing.achievedCount += 1;
      map.set(r.student_id, existing);
    }
    return Array.from(map.values());
  }, [initialData.records]);

  const selectedCertStudent = useMemo(
    () => initialData.students.find((s) => s.id === certStudentId) || initialData.students[0],
    [initialData.students, certStudentId]
  );

  const handleDelete = async (rec: TahfidzRecord) => {
    if (!confirm(`Hapus catatan setoran "${rec.surah_name}"?`)) return;
    setDeletingId(rec.id);
    const res = await deleteTahfidzRecord(rec.id);
    setDeletingId(null);
    if (!res.success) {
      alert(res.error || "Gagal menghapus catatan.");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Halaqoh & Setoran Tahfidz
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau capaian hafalan Al-Qur&apos;an santri, kualitas tajwid, dan target halaqoh harian.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingRecord(null);
            setModalOpen(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Input Setoran Baru
        </Button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Santri Aktif</p>
            <p className="text-2xl font-bold text-slate-900">
              {initialData.kpi.totalActiveStudents}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <BookMarked className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Setoran Hari Ini</p>
            <p className="text-2xl font-bold text-slate-900">
              {initialData.kpi.todayDeposits}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Rata-rata Kualitas</p>
            <p className="text-xl font-bold text-slate-900">
              {initialData.kpi.averageQualityLabel}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Capaian Target Sesi</p>
            <p className="text-2xl font-bold text-slate-900">
              {initialData.kpi.targetAchievementPercent}%
            </p>
          </div>
        </div>
      </div>

      {/* Tabs: Riwayat Setoran | Rekap Progress | Sertifikat */}
      <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1 print:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("riwayat")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === "riwayat"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BookMarked className="w-3.5 h-3.5 text-emerald-600" />
          Riwayat Setoran
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rekap")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === "rekap"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
          Rekap Progress
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("sertifikat")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
            activeTab === "sertifikat"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Award className="w-3.5 h-3.5 text-amber-600" />
          Sertifikat
        </button>
      </div>

      {activeTab === "riwayat" && (
        <>

      {/* Filter & View Toggle Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri, NIS, atau surat..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Tahun Ajaran</option>
            {initialData.academicYears.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name} ({y.semester})
              </option>
            ))}
          </select>

          <select
            value={halaqohFilter}
            onChange={(e) => setHalaqohFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Halaqoh</option>
            {initialData.halaqohGroups.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Target</option>
            <option value="Tercapai">Tercapai</option>
            <option value="Proses">Proses</option>
            <option value="Perlu Pengulangan">Perlu Pengulangan</option>
          </select>

          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === "card"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kartu
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                viewMode === "table"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Tabel
            </button>
          </div>
        </div>
      </div>

      {/* Content View */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 py-14 text-center text-xs text-slate-400">
          Belum ada riwayat setoran tahfidz yang sesuai dengan filter.
        </div>
      ) : viewMode === "card" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecords.map((rec) => (
            <div
              key={rec.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-emerald-200 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {rec.student?.full_name || "Santri"}
                    </h4>
                    <p className="text-[11px] text-slate-400 font-mono">
                      NIS: {rec.student?.nis || "-"} • {rec.halaqoh?.name || "Halaqoh Umum"}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      QUALITY_BADGE[rec.quality] ||
                      "bg-slate-50 text-slate-700 border-slate-200"
                    }
                  >
                    {rec.quality}
                  </Badge>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      Juz {rec.juz} • QS. {rec.surah_name}
                    </span>
                    <span className="text-slate-500 font-mono">
                      {rec.line_count} baris
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Ayat {rec.ayah_start} s/d {rec.ayah_end}
                  </p>
                </div>

                {rec.notes && (
                  <p className="text-xs text-slate-600 italic">&ldquo;{rec.notes}&rdquo;</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={
                      TARGET_BADGE[rec.target_status] ||
                      "bg-slate-50 text-slate-600 border-slate-200"
                    }
                  >
                    {rec.target_status}
                  </Badge>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <CalendarDays className="w-3 h-3" />
                    {rec.record_date}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRecord(rec);
                      setModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === rec.id}
                    onClick={() => handleDelete(rec)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Hapus"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Tanggal</th>
                  <th className="py-3.5 px-4">Santri & Halaqoh</th>
                  <th className="py-3.5 px-4">Capaian Hafalan</th>
                  <th className="py-3.5 px-4">Kualitas</th>
                  <th className="py-3.5 px-4">Target</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-slate-600">
                      {rec.record_date}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">
                        {rec.student?.full_name || "Santri"}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {rec.halaqoh?.name || "-"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">
                        Juz {rec.juz} • {rec.surah_name} ({rec.ayah_start}-{rec.ayah_end})
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {rec.line_count} baris {rec.notes ? `• ${rec.notes}` : ""}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        variant="outline"
                        className={QUALITY_BADGE[rec.quality] || ""}
                      >
                        {rec.quality}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge
                        variant="outline"
                        className={TARGET_BADGE[rec.target_status] || ""}
                      >
                        {rec.target_status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingRecord(rec);
                            setModalOpen(true);
                          }}
                          className="h-8 px-2.5 text-xs gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={deletingId === rec.id}
                          onClick={() => handleDelete(rec)}
                          className="h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </>
      )}

      {activeTab === "rekap" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Nama Santri & NIS</th>
                  <th className="py-3.5 px-4">Total Setoran</th>
                  <th className="py-3.5 px-4">Total Baris</th>
                  <th className="py-3.5 px-4">Target Tercapai</th>
                  <th className="py-3.5 px-5">Capaian Terakhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {progressSummary.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      Belum ada data progress santri.
                    </td>
                  </tr>
                ) : (
                  progressSummary.map((p) => (
                    <tr key={p.studentId} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-slate-900">{p.name}</p>
                        <p className="text-[11px] font-mono text-slate-400">NIS: {p.nis}</p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{p.totalDeposits}x</td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">{p.totalLines} baris</td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                          {p.achievedCount} / {p.totalDeposits} Tercapai
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800">
                        Juz {p.latestJuz} • QS. {p.latestSurah}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "sertifikat" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-end gap-3 print:hidden">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">
                Pilih Santri
              </label>
              <select
                value={certStudentId}
                onChange={(e) => setCertStudentId(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold"
              >
                {initialData.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.nis})
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full sm:w-40">
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">
                Lulus Juz Ke-
              </label>
              <Input
                type="number"
                min={1}
                max={30}
                value={certJuz}
                onChange={(e) => setCertJuz(Number(e.target.value))}
              />
            </div>
            <Button
              type="button"
              onClick={() => window.print()}
              className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5 rounded-xl"
            >
              <Printer className="w-4 h-4" />
              Cetak Sertifikat
            </Button>
          </div>

          <div className="bg-white rounded-2xl border-4 border-double border-amber-400 p-10 text-center space-y-4 shadow-sm max-w-2xl mx-auto">
            <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <p className="text-xs font-bold tracking-widest uppercase text-amber-700">
              Syahadah Kelulusan Tahfidzul Qur&apos;an
            </p>
            <h2 className="text-2xl font-extrabold text-slate-900">
              SERTIFIKAT HAFALAN JUZ {certJuz}
            </h2>
            <p className="text-xs text-slate-500">Diberikan kepada ananda:</p>
            <p className="text-xl font-bold text-blue-700 underline underline-offset-4">
              {selectedCertStudent?.full_name || "Santri Teladan"}
            </p>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Telah menyelesaikan setoran hafalan dan ujian tasmi&apos;{" "}
              <strong>Juz {certJuz} Al-Qur&apos;anul Karim</strong> dengan predikat{" "}
              <strong>Mumtaz</strong>. Semoga menjadi generasi Qur&apos;ani yang berakhlak mulia.
            </p>
            <div className="pt-6 flex justify-between text-xs text-slate-500 max-w-sm mx-auto">
              <div>
                <p>Koordinator Tahfidz</p>
                <p className="font-bold text-slate-800 mt-8">Ust. Umar Rahayu</p>
              </div>
              <div>
                <p>Kepala Sekolah</p>
                <p className="font-bold text-slate-800 mt-8">Pimpinan Unit</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <TahfidzModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => router.refresh()}
        record={editingRecord}
        schoolId={schoolId}
        academicYears={initialData.academicYears}
        halaqohGroups={initialData.halaqohGroups}
        students={initialData.students}
        teachers={initialData.teachers}
      />
    </div>
  );
}
