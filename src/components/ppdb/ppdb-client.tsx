"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardCheck,
  Users,
  CalendarRange,
  CheckCircle2,
  XCircle,
  Search,
  Plus,
  CreditCard,
  X,
  Loader2,
  Link2,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PpdbApplicant, PpdbContextData } from "@/lib/fase5/types";
import {
  savePpdbApplicant,
  savePpdbWave,
  togglePpdbWaveActive,
  updatePpdbApplicantStatus,
} from "@/lib/fase5/actions";

interface PpdbClientProps {
  schoolId: string;
  schoolSlug?: string;
  initialData: PpdbContextData;
}

const DOC_STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending: { label: "Menunggu", className: "bg-amber-50 text-amber-700 border-amber-200" },
  verified: { label: "Terverifikasi", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { label: "Ditolak", className: "bg-rose-50 text-rose-700 border-rose-200" },
};

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function PpdbClient({ schoolId, schoolSlug = "sdit-cendekia", initialData }: PpdbClientProps) {
  const router = useRouter();
  const [copiedLink, setCopiedLink] = useState(false);
  const [search, setSearch] = useState("");
  const [waveFilter, setWaveFilter] = useState("all");
  const [docFilter, setDocFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Wave modal
  const [waveModalOpen, setWaveModalOpen] = useState(false);
  const [waveName, setWaveName] = useState("");
  const [waveStart, setWaveStart] = useState(() => new Date().toISOString().split("T")[0]);
  const [waveEnd, setWaveEnd] = useState(() => new Date().toISOString().split("T")[0]);
  const [waveFee, setWaveFee] = useState(250000);
  const [waveQuota, setWaveQuota] = useState(60);
  const [isSavingWave, setIsSavingWave] = useState(false);

  // Applicant modal
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [appName, setAppName] = useState("");
  const [appNisn, setAppNisn] = useState("");
  const [appGender, setAppGender] = useState<"L" | "P">("L");
  const [appOrigin, setAppOrigin] = useState("");
  const [appParent, setAppParent] = useState("");
  const [appPhone, setAppPhone] = useState("");
  const [appWaveId, setAppWaveId] = useState(initialData.waves[0]?.id || "");
  const [isSavingApp, setIsSavingApp] = useState(false);

  const filteredApplicants = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialData.applicants.filter((a) => {
      const matchSearch =
        !q ||
        a.full_name.toLowerCase().includes(q) ||
        a.registration_number.toLowerCase().includes(q) ||
        (a.origin_school && a.origin_school.toLowerCase().includes(q));
      const matchWave = waveFilter === "all" || a.wave_id === waveFilter;
      const matchDoc = docFilter === "all" || a.document_status === docFilter;
      return matchSearch && matchWave && matchDoc;
    });
  }, [initialData.applicants, search, waveFilter, docFilter]);

  const stats = useMemo(() => {
    const total = initialData.applicants.length;
    const verified = initialData.applicants.filter(
      (a) => a.document_status === "verified"
    ).length;
    const pending = initialData.applicants.filter(
      (a) => a.document_status === "pending"
    ).length;
    const paid = initialData.applicants.filter(
      (a) => a.payment_status === "paid"
    ).length;
    return { total, verified, pending, paid };
  }, [initialData.applicants]);

  const handleQuickVerify = async (
    app: PpdbApplicant,
    docStatus: "verified" | "rejected"
  ) => {
    setBusyId(app.id);
    await updatePpdbApplicantStatus({ id: app.id, document_status: docStatus });
    setBusyId(null);
    router.refresh();
  };

  const handleConfirmPay = async (app: PpdbApplicant) => {
    setBusyId(app.id);
    await updatePpdbApplicantStatus({ id: app.id, payment_status: "paid" });
    setBusyId(null);
    router.refresh();
  };

  const handleToggleWave = async (id: string, current: boolean) => {
    setBusyId(id);
    await togglePpdbWaveActive(id, !current);
    setBusyId(null);
    router.refresh();
  };

  const handleCreateWave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waveName.trim()) return;
    setIsSavingWave(true);
    const activeYear =
      initialData.academicYears.find((y) => y.is_active) || initialData.academicYears[0];
    const res = await savePpdbWave({
      school_id: schoolId,
      academic_year_id: activeYear?.id || null,
      name: waveName,
      start_date: waveStart,
      end_date: waveEnd,
      registration_fee: waveFee,
      quota: waveQuota,
      is_active: true,
    });
    setIsSavingWave(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan gelombang");
      return;
    }
    setWaveName("");
    setWaveModalOpen(false);
    router.refresh();
  };

  const handleCreateApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName.trim()) return;
    setIsSavingApp(true);
    const res = await savePpdbApplicant({
      school_id: schoolId,
      wave_id: appWaveId || null,
      full_name: appName,
      nisn: appNisn,
      gender: appGender,
      origin_school: appOrigin,
      parent_name: appParent,
      parent_phone: appPhone,
    });
    setIsSavingApp(false);
    if (!res.success) {
      alert(res.error || "Gagal menambah pendaftar");
      return;
    }
    setAppName("");
    setAppNisn("");
    setAppOrigin("");
    setAppParent("");
    setAppPhone("");
    setAppModalOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Penerimaan Peserta Didik Baru (PPDB)
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Kelola gelombang pendaftaran, verifikasi berkas calon siswa, dan status pembayaran formulir.
        </p>
      </div>

      {/* Link Pendaftaran Aktif */}
      <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Link Pendaftaran Aktif (Publik)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Bagikan tautan formulir PPDB online ini kepada calon orang tua/wali siswa:
            </p>
            <code className="inline-block mt-1 text-[11px] font-mono bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-blue-100 dark:border-slate-800 text-blue-700 dark:text-blue-400">
              /ppdb/register/{schoolSlug}
            </code>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const url = `${window.location.origin}/ppdb/register/${schoolSlug}`;
              navigator.clipboard.writeText(url);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 2000);
            }}
            className="gap-1.5"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? "Link Disalin!" : "Salin Link"}
          </Button>
          <Link
            href={`/ppdb/register/${schoolSlug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            Buka Formulir
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Total Pendaftar</p>
            <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Menunggu Verifikasi</p>
            <p className="text-2xl font-bold text-slate-900">{stats.pending}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Berkas Terverifikasi</p>
            <p className="text-2xl font-bold text-slate-900">{stats.verified}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Formulir Lunas</p>
            <p className="text-2xl font-bold text-slate-900">{stats.paid}</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="applicants" className="space-y-4">
        <TabsList className="bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="applicants" className="rounded-lg text-xs font-semibold gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Daftar Pendaftar
          </TabsTrigger>
          <TabsTrigger value="setup" className="rounded-lg text-xs font-semibold gap-1.5">
            <CalendarRange className="w-3.5 h-3.5" />
            Setup Gelombang PPDB
          </TabsTrigger>
        </TabsList>

        {/* ============================================================
            TAB 1: PENDAFTAR
            ============================================================ */}
        <TabsContent value="applicants" className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-2xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama calon siswa, no. pendaftaran, atau asal sekolah..."
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={waveFilter}
                onChange={(e) => setWaveFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
              >
                <option value="all">Semua Gelombang</option>
                {initialData.waves.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <select
                value={docFilter}
                onChange={(e) => setDocFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
              >
                <option value="all">Semua Status Berkas</option>
                <option value="pending">Menunggu</option>
                <option value="verified">Terverifikasi</option>
                <option value="rejected">Ditolak</option>
              </select>
              <Button
                type="button"
                onClick={() => setAppModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
              >
                <Plus className="w-4 h-4" />
                Tambah Pendaftar
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Calon Siswa</th>
                    <th className="py-3.5 px-4">Gelombang</th>
                    <th className="py-3.5 px-4">Wali & Kontak</th>
                    <th className="py-3.5 px-4">Status Berkas</th>
                    <th className="py-3.5 px-4">Pembayaran</th>
                    <th className="py-3.5 px-5 text-right">Verifikasi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredApplicants.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        Belum ada data pendaftar pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    filteredApplicants.map((app) => {
                      const docBadge =
                        DOC_STATUS_BADGE[app.document_status] || DOC_STATUS_BADGE.pending;
                      return (
                        <tr key={app.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-5">
                            <p className="font-bold text-slate-900">{app.full_name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {app.registration_number} • {app.origin_school || "-"}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 font-medium">
                            {app.wave?.name || "Umum"}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="text-slate-800 font-medium">{app.parent_name || "-"}</p>
                            <p className="text-[11px] text-slate-400">{app.parent_phone || "-"}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge variant="outline" className={docBadge.className}>
                              {docBadge.label}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4">
                            {app.payment_status === "paid" ? (
                              <Badge
                                variant="outline"
                                className="bg-emerald-50 text-emerald-700 border-emerald-200"
                              >
                                Lunas
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="bg-slate-100 text-slate-600 border-slate-200"
                              >
                                Belum Lunas
                              </Badge>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                              {app.payment_status === "unpaid" && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={busyId === app.id}
                                  onClick={() => handleConfirmPay(app)}
                                  className="h-7 px-2 text-[11px] text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                                >
                                  Konfirmasi Bayar
                                </Button>
                              )}
                              {app.document_status !== "verified" && (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={busyId === app.id}
                                  onClick={() => handleQuickVerify(app, "verified")}
                                  className="h-7 px-2 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  Verifikasi
                                </Button>
                              )}
                              {app.document_status === "pending" && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={busyId === app.id}
                                  onClick={() => handleQuickVerify(app, "rejected")}
                                  className="h-7 px-2 text-[11px] text-rose-600 border-rose-200 hover:bg-rose-50 gap-1"
                                >
                                  <XCircle className="w-3 h-3" />
                                  Tolak
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* ============================================================
            TAB 2: SETUP PPDB
            ============================================================ */}
        <TabsContent value="setup" className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => setWaveModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
            >
              <Plus className="w-4 h-4" />
              Tambah Gelombang
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {initialData.waves.map((wave) => (
              <div
                key={wave.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-bold text-slate-900">{wave.name}</h4>
                    <Badge
                      variant="outline"
                      className={
                        wave.is_active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }
                    >
                      {wave.is_active ? "Sedang Dibuka" : "Ditutup / Nonaktif"}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    Periode: <span className="font-mono font-semibold text-slate-700">{wave.start_date}</span> s/d{" "}
                    <span className="font-mono font-semibold text-slate-700">{wave.end_date}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[11px] text-slate-500">Biaya Formulir</p>
                      <p className="text-sm font-bold text-slate-900">
                        {formatRupiah(wave.registration_fee)}
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                      <p className="text-[11px] text-slate-500">Kuota Penerimaan</p>
                      <p className="text-sm font-bold text-slate-900">{wave.quota} Siswa</p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === wave.id}
                    onClick={() => handleToggleWave(wave.id, wave.is_active)}
                  >
                    {wave.is_active ? "Tutup Gelombang" : "Aktifkan Gelombang"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal Tambah Gelombang */}
      {waveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Tambah Gelombang PPDB</h3>
              <button
                type="button"
                onClick={() => setWaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateWave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Gelombang
                </label>
                <Input
                  value={waveName}
                  onChange={(e) => setWaveName(e.target.value)}
                  placeholder="Contoh: Gelombang 3 (Khusus)"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal Mulai
                  </label>
                  <Input
                    type="date"
                    value={waveStart}
                    onChange={(e) => setWaveStart(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tanggal Selesai
                  </label>
                  <Input
                    type="date"
                    value={waveEnd}
                    onChange={(e) => setWaveEnd(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Biaya Formulir (Rp)
                  </label>
                  <Input
                    type="number"
                    value={waveFee}
                    onChange={(e) => setWaveFee(Number(e.target.value))}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kuota Siswa
                  </label>
                  <Input
                    type="number"
                    value={waveQuota}
                    onChange={(e) => setWaveQuota(Number(e.target.value))}
                    required
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setWaveModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingWave}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSavingWave ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Pendaftar */}
      {appModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Input Pendaftar PPDB</h3>
              <button
                type="button"
                onClick={() => setAppModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateApplicant} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Calon Siswa *
                  </label>
                  <Input
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    placeholder="Nama lengkap"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Gelombang
                  </label>
                  <select
                    value={appWaveId}
                    onChange={(e) => setAppWaveId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    {initialData.waves.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    NISN
                  </label>
                  <Input
                    value={appNisn}
                    onChange={(e) => setAppNisn(e.target.value)}
                    placeholder="017..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Jenis Kelamin
                  </label>
                  <select
                    value={appGender}
                    onChange={(e) => setAppGender(e.target.value as "L" | "P")}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Asal Sekolah / TK
                  </label>
                  <Input
                    value={appOrigin}
                    onChange={(e) => setAppOrigin(e.target.value)}
                    placeholder="TK IT..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nama Orang Tua / Wali
                  </label>
                  <Input
                    value={appParent}
                    onChange={(e) => setAppParent(e.target.value)}
                    placeholder="Nama wali"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    No. HP / WhatsApp
                  </label>
                  <Input
                    value={appPhone}
                    onChange={(e) => setAppPhone(e.target.value)}
                    placeholder="0812..."
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setAppModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingApp}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSavingApp ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Pendaftar"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
