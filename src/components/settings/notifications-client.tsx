"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  CheckCircle2,
  XCircle,
  Search,
  Send,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { WaLogItem, sendWaNotification } from "@/lib/notifications/wa";

interface NotificationsClientProps {
  schoolId: string;
  initialLogs: WaLogItem[];
}

const EVENT_LABELS: Record<string, string> = {
  attendance_daily: "Absensi Harian",
  finance_payment: "Pembayaran Keuangan",
  test_manual: "Tes Gateway",
};

export function NotificationsClient({ schoolId, initialLogs }: NotificationsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [testOpen, setTestOpen] = useState(false);
  const [testName, setTestName] = useState("Wali Murid Uji Coba");
  const [testPhone, setTestPhone] = useState("081234567890");
  const [testMsg, setTestMsg] = useState(
    "[Edupiere] Ini adalah pesan uji coba integrasi notifikasi WhatsApp."
  );
  const [isSending, setIsSending] = useState(false);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialLogs.filter((l) => {
      const matchSearch =
        !q ||
        l.recipient_name.toLowerCase().includes(q) ||
        l.recipient_phone.toLowerCase().includes(q) ||
        l.message.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || l.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [initialLogs, search, statusFilter]);

  const stats = useMemo(() => {
    const total = initialLogs.length;
    const sent = initialLogs.filter((l) => l.status === "Terkirim").length;
    const failed = initialLogs.filter((l) => l.status === "Gagal").length;
    return { total, sent, failed };
  }, [initialLogs]);

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSending(true);
    await sendWaNotification({
      school_id: schoolId,
      recipient_name: testName,
      recipient_phone: testPhone,
      event_type: "test_manual",
      message: testMsg,
      provider: "fonnte",
    });
    setIsSending(false);
    setTestOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Riwayat Notifikasi WhatsApp
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Log pengiriman pesan otomatis (Absensi & Pembayaran) siap dihubungkan dengan Fonnte / Wablas.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setTestOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl shrink-0"
        >
          <Send className="w-4 h-4" />
          Kirim Tes WA
        </Button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Log Pengiriman</p>
            <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Terkirim</p>
            <p className="text-2xl font-bold text-emerald-700">{stats.sent}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Gagal</p>
            <p className="text-2xl font-bold text-rose-700">{stats.failed}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari penerima, nomor WA, atau isi pesan..."
            className="pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
        >
          <option value="all">Semua Status</option>
          <option value="Terkirim">Terkirim</option>
          <option value="Gagal">Gagal</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Penerima & No. WA</th>
                <th className="py-3.5 px-4">Pemicu / Event</th>
                <th className="py-3.5 px-4">Isi Pesan</th>
                <th className="py-3.5 px-4">Gateway</th>
                <th className="py-3.5 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Belum ada riwayat notifikasi WhatsApp.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-slate-900">{log.recipient_name}</p>
                      <p className="text-[11px] font-mono text-slate-400">{log.recipient_phone}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                        {EVENT_LABELS[log.event_type] || log.event_type}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <p className="text-slate-700">{log.message}</p>
                      {log.error_message && (
                        <p className="text-[11px] text-rose-600 mt-0.5">{log.error_message}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 uppercase font-mono text-[11px] text-slate-500">
                      {log.provider}
                    </td>
                    <td className="py-3.5 px-5">
                      {log.status === "Terkirim" ? (
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200"
                        >
                          Terkirim
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-rose-50 text-rose-700 border-rose-200"
                        >
                          Gagal
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {testOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">Kirim Tes Notifikasi WA</h3>
              <button
                type="button"
                onClick={() => setTestOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSendTest} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nama Penerima
                </label>
                <Input value={testName} onChange={(e) => setTestName(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nomor WhatsApp
                </label>
                <Input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Isi Pesan
                </label>
                <textarea
                  value={testMsg}
                  onChange={(e) => setTestMsg(e.target.value)}
                  rows={3}
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setTestOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSending}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Kirim Sekarang"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
