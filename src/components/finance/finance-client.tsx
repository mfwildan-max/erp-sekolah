"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Wallet,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  CreditCard,
  Trash2,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FinanceContextData, FinanceInvoice } from "@/lib/fase5/types";
import {
  createFinanceInvoice,
  deleteFinanceInvoice,
  recordInvoicePayment,
} from "@/lib/fase5/actions";

interface FinanceClientProps {
  schoolId: string;
  initialData: FinanceContextData;
}

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function FinanceClient({ schoolId, initialData }: FinanceClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Payment modal
  const [payModalInvoice, setPayModalInvoice] = useState<FinanceInvoice | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"Tunai" | "Transfer Bank" | "QRIS">(
    "Tunai"
  );
  const [paymentNotes, setPaymentNotes] = useState("");
  const [isRecordingPay, setIsRecordingPay] = useState(false);

  // Create invoice modal
  const [createOpen, setCreateOpen] = useState(false);
  const [studentId, setStudentId] = useState(initialData.students[0]?.id || "");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("SPP");
  const [amount, setAmount] = useState(450000);
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [isCreating, setIsCreating] = useState(false);

  const filteredInvoices = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialData.invoices.filter((inv) => {
      const studentName = inv.student?.full_name?.toLowerCase() || "";
      const matchSearch =
        !q ||
        inv.title.toLowerCase().includes(q) ||
        inv.invoice_number.toLowerCase().includes(q) ||
        studentName.includes(q);
      const matchCat = categoryFilter === "all" || inv.category === categoryFilter;
      const matchStatus = statusFilter === "all" || inv.status === statusFilter;
      return matchSearch && matchCat && matchStatus;
    });
  }, [initialData.invoices, search, categoryFilter, statusFilter]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalInvoice) return;
    setIsRecordingPay(true);
    const res = await recordInvoicePayment({
      id: payModalInvoice.id,
      payment_method: paymentMethod,
      notes: paymentNotes,
    });
    setIsRecordingPay(false);
    if (!res.success) {
      alert(res.error || "Gagal mencatat pembayaran");
      return;
    }
    setPayModalInvoice(null);
    setPaymentNotes("");
    router.refresh();
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !title.trim()) return;
    setIsCreating(true);
    const res = await createFinanceInvoice({
      school_id: schoolId,
      student_id: studentId,
      title,
      category,
      amount,
      due_date: dueDate,
    });
    setIsCreating(false);
    if (!res.success) {
      alert(res.error || "Gagal membuat tagihan");
      return;
    }
    setTitle("");
    setCreateOpen(false);
    router.refresh();
  };

  const handleDelete = async (inv: FinanceInvoice) => {
    if (!confirm(`Hapus tagihan "${inv.invoice_number}"?`)) return;
    setBusyId(inv.id);
    await deleteFinanceInvoice(inv.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Keuangan & Tagihan Siswa
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Pantau tagihan SPP, Daftar Ulang, PPDB, dan pencatatan pembayaran tunai atau transfer.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Tagihan
        </Button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Tagihan Bulan Ini</p>
            <p className="text-2xl font-bold text-slate-900">
              {formatRupiah(initialData.kpi.totalAmount)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Sudah Dibayar</p>
            <p className="text-2xl font-bold text-emerald-700">
              {formatRupiah(initialData.kpi.paidAmount)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Tunggakan</p>
            <p className="text-2xl font-bold text-rose-700">
              {formatRupiah(initialData.kpi.unpaidAmount)}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama siswa, nomor invoice, atau judul tagihan..."
            className="pl-9"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
        >
          <option value="all">Semua Kategori</option>
          <option value="SPP">SPP</option>
          <option value="Daftar Ulang">Daftar Ulang</option>
          <option value="PPDB">PPDB</option>
          <option value="Seragam">Seragam</option>
          <option value="Lainnya">Lainnya</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
        >
          <option value="all">Semua Status</option>
          <option value="unpaid">Belum Lunas</option>
          <option value="paid">Lunas</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">No. Invoice & Siswa</th>
                <th className="py-3.5 px-4">Tagihan</th>
                <th className="py-3.5 px-4">Nominal</th>
                <th className="py-3.5 px-4">Jatuh Tempo</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Tidak ada tagihan yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const isPaid = inv.status === "paid";
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-slate-900">
                          {inv.student?.full_name || "Siswa"}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {inv.invoice_number}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{inv.title}</p>
                        <Badge
                          variant="outline"
                          className="mt-0.5 bg-slate-50 text-slate-600 border-slate-200 text-[10px]"
                        >
                          {inv.category}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {formatRupiah(inv.amount)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">{inv.due_date}</td>
                      <td className="py-3.5 px-4">
                        {isPaid ? (
                          <div className="space-y-0.5">
                            <Badge
                              variant="outline"
                              className="bg-emerald-50 text-emerald-700 border-emerald-200"
                            >
                              Lunas
                            </Badge>
                            {inv.payment_method && (
                              <p className="text-[10px] text-slate-400">{inv.payment_method}</p>
                            )}
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="bg-rose-50 text-rose-700 border-rose-200"
                          >
                            Belum Lunas
                          </Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {!isPaid && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setPayModalInvoice(inv);
                                setPaymentMethod("Tunai");
                                setPaymentNotes("");
                              }}
                              className="h-8 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Catat Pembayaran
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyId === inv.id}
                            onClick={() => handleDelete(inv)}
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
          </table>
        </div>
      </div>

      {/* Modal Catat Pembayaran */}
      {payModalInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Catat Pembayaran</h3>
              <button
                type="button"
                onClick={() => setPayModalInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1 text-xs">
                <p className="font-bold text-slate-900">
                  {payModalInvoice.student?.full_name || "Siswa"}
                </p>
                <p className="text-slate-600">
                  {payModalInvoice.title} ({payModalInvoice.invoice_number})
                </p>
                <p className="text-base font-bold text-emerald-700 pt-1">
                  {formatRupiah(payModalInvoice.amount)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Metode Pembayaran
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(
                      e.target.value as "Tunai" | "Transfer Bank" | "QRIS"
                    )
                  }
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold"
                >
                  <option value="Tunai">Tunai (Loket TU)</option>
                  <option value="Transfer Bank">Transfer Bank / VA</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan Kuitansi (Opsional)
                </label>
                <Input
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Misal: Diterima oleh Bendahara"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPayModalInvoice(null)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isRecordingPay}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isRecordingPay ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Konfirmasi Lunas"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Buat Tagihan */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Buat Tagihan Siswa</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Siswa *
                </label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  required
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                >
                  {initialData.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.nis})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Tagihan *
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: SPP Bulan Desember 2026"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
                  >
                    <option value="SPP">SPP</option>
                    <option value="Daftar Ulang">Daftar Ulang</option>
                    <option value="PPDB">PPDB</option>
                    <option value="Seragam">Seragam</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nominal (Rp)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jatuh Tempo
                </label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Terbitkan Tagihan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
