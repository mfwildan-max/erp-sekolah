"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  MessageSquare,
  CheckCircle2,
  XCircle,
  Search,
  Send,
  Loader2,
  X,
  Mail,
  Phone,
  Webhook,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  WaLogItem,
  sendTestEmailNotification,
  sendWaNotification,
} from "@/lib/notifications/wa";
import { SchoolNotificationSettings } from "@/lib/fase9/types";
import { saveSchoolNotificationSettings } from "@/lib/fase9/actions";

interface NotificationsClientProps {
  schoolId: string;
  initialLogs: WaLogItem[];
  initialSettings: SchoolNotificationSettings;
}

const EVENT_LABELS: Record<string, string> = {
  attendance_daily: "Absensi Harian",
  finance_payment: "Pembayaran Keuangan",
  test_manual: "Tes Gateway",
};

export function NotificationsClient({
  schoolId,
  initialLogs,
  initialSettings,
}: NotificationsClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [testOpen, setTestOpen] = useState(false);
  const [testName, setTestName] = useState("Admin Sekolah");
  const [testPhone, setTestPhone] = useState(initialSettings.admin_wa || "081234567890");
  const [testMsg, setTestMsg] = useState(
    "[Edupiere] Ini adalah pesan uji coba integrasi notifikasi WhatsApp."
  );
  const [isSending, setIsSending] = useState(false);

  // Email test modal state
  const [emailTestOpen, setEmailTestOpen] = useState(false);
  const [testEmailTo, setTestEmailTo] = useState(initialSettings.admin_email || "");
  const [testEmailSubject, setTestEmailSubject] = useState("Tes Notifikasi Email Sekolah");
  const [testEmailMsg, setTestEmailMsg] = useState(
    "Ini adalah email uji coba dari modul Pengaturan & Riwayat Notifikasi menggunakan Brevo API."
  );
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Gateway & Contact settings state
  const [settings, setSettings] = useState<SchoolNotificationSettings>(initialSettings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    setSettingsSavedMsg(null);
    const res = await saveSchoolNotificationSettings({
      ...settings,
      school_id: schoolId,
    });
    setIsSavingSettings(false);
    if (!res.success) {
      alert(res.error || "Gagal menyimpan konfigurasi notifikasi");
      return;
    }
    setSettingsSavedMsg("Konfigurasi kontak, Email Brevo, dan WA Gateway berhasil disimpan.");
    router.refresh();
  };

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
    const res = await sendWaNotification({
      school_id: schoolId,
      recipient_name: testName,
      recipient_phone: testPhone,
      event_type: "test_manual",
      message: testMsg,
      provider: settings.wa_provider || "fonnte",
    });
    setIsSending(false);
    setTestOpen(false);
    if (res.status === "Terkirim") {
      toast.success(`Pesan WhatsApp berhasil dikirim ke ${testPhone}.`);
    } else if (res.status === "Simulasi / Token Kosong") {
      toast.warning(res.errorMessage || "Dicatat sebagai Simulasi / Token Kosong.");
    } else {
      toast.error(res.errorMessage || "Gagal mengirim WhatsApp. Cek tabel Riwayat Log.");
    }
    router.refresh();
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingEmail(true);
    const res = await sendTestEmailNotification({
      school_id: schoolId,
      to_email: testEmailTo,
      subject: testEmailSubject,
      message: testEmailMsg,
    });
    setIsSendingEmail(false);
    setEmailTestOpen(false);
    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Pengaturan & Riwayat Notifikasi
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Konfigurasi Email Brevo, WhatsApp Gateway (Fonnte / Wablas), dan log pengiriman nyata.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setTestEmailTo(settings.admin_email || "");
              setEmailTestOpen(true);
            }}
            className="gap-1.5 rounded-xl"
          >
            <Mail className="w-4 h-4 text-blue-600" />
            Kirim Tes Email
          </Button>
          <Button
            type="button"
            onClick={() => {
              setTestPhone(settings.admin_wa || testPhone);
              setTestOpen(true);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl"
          >
            <Send className="w-4 h-4" />
            Kirim Tes WA
          </Button>
        </div>
      </div>

      {/* 3 Configuration Cards: Kontak Penerima, Brevo, WA Gateway */}
      <form onSubmit={handleSaveSettings} className="space-y-4">
        {settingsSavedMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{settingsSavedMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card 1: Kontak Penerima Sekolah */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">Kontak Penerima Sekolah</h3>
                <p className="text-[10px] text-slate-400">Admin / Tata Usaha penerima laporan</p>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Email Admin Sekolah
              </label>
              <Input
                type="email"
                value={settings.admin_email}
                onChange={(e) => setSettings({ ...settings, admin_email: e.target.value })}
                placeholder="tu@sekolah.sch.id"
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                No. WhatsApp Admin
              </label>
              <Input
                value={settings.admin_wa}
                onChange={(e) => setSettings({ ...settings, admin_wa: e.target.value })}
                placeholder="0812..."
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Card 2: Email Kustom (Brevo) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">Email Kustom (Brevo)</h3>
                <p className="text-[10px] text-slate-400">Pengiriman email tagihan & aktivasi</p>
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Sender Email
              </label>
              <Input
                type="email"
                value={settings.brevo_sender_email}
                onChange={(e) =>
                  setSettings({ ...settings, brevo_sender_email: e.target.value })
                }
                placeholder="noreply@sekolah.sch.id"
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Brevo API Key
              </label>
              <Input
                type="password"
                value={settings.brevo_api_key}
                onChange={(e) => setSettings({ ...settings, brevo_api_key: e.target.value })}
                placeholder="xkeysib-..."
                className="h-8 text-xs font-mono"
              />
            </div>
          </div>

          {/* Card 3: WhatsApp Gateway */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-2xs">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Webhook className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900">WhatsApp Gateway</h3>
                <p className="text-[10px] text-slate-400">Webhook Fonnte / Wablas</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Provider
                </label>
                <select
                  value={settings.wa_provider}
                  onChange={(e) => setSettings({ ...settings, wa_provider: e.target.value })}
                  className="w-full h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                >
                  <option value="fonnte">Fonnte</option>
                  <option value="wablas">Wablas</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Webhook URL
                </label>
                <Input
                  value={settings.wa_webhook_url}
                  onChange={(e) => setSettings({ ...settings, wa_webhook_url: e.target.value })}
                  placeholder="https://api.fonnte.com/send"
                  className="h-8 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                API Token Gateway
              </label>
              <Input
                type="password"
                value={settings.wa_api_token}
                onChange={(e) => setSettings({ ...settings, wa_api_token: e.target.value })}
                placeholder="Token Fonnte / Wablas..."
                className="h-8 text-xs font-mono"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSavingSettings}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
          >
            {isSavingSettings ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Simpan Konfigurasi Gateway
          </Button>
        </div>
      </form>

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
                      ) : log.status === "Simulasi / Token Kosong" ? (
                        <Badge
                          variant="outline"
                          className="bg-amber-50 text-amber-700 border-amber-200"
                        >
                          Simulasi / Token Kosong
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

      {emailTestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Kirim Tes Email (Brevo)
              </h3>
              <button
                type="button"
                onClick={() => setEmailTestOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSendTestEmail} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Tujuan
                </label>
                <Input
                  type="email"
                  value={testEmailTo}
                  onChange={(e) => setTestEmailTo(e.target.value)}
                  placeholder="admin@sekolah.sch.id"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Subjek Email
                </label>
                <Input
                  value={testEmailSubject}
                  onChange={(e) => setTestEmailSubject(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Isi Pesan
                </label>
                <textarea
                  value={testEmailMsg}
                  onChange={(e) => setTestEmailMsg(e.target.value)}
                  rows={3}
                  required
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEmailTestOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSendingEmail}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isSendingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : "Kirim Email Sekarang"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
