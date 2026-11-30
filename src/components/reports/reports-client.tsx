"use client";

import React from "react";
import { Download, CalendarCheck, Wallet, BookMarked } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReportsSummaryData } from "@/lib/fase8/types";

interface ReportsClientProps {
  data: ReportsSummaryData;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? "").replace(/"/g, '""');
    return `"${s}"`;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join(
    "\n"
  );
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function ReportsClient({ data }: ReportsClientProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Pusat Laporan Operasional
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ringkasan eksekutif rekap absensi, keuangan/tunggakan, serta capaian tahfidz dengan dukungan Export CSV.
        </p>
      </div>

      <Tabs defaultValue="attendance" className="space-y-4">
        <TabsList className="bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="attendance" className="rounded-lg text-xs font-semibold gap-1.5">
            <CalendarCheck className="w-3.5 h-3.5" />
            Rekap Absensi ({data.attendanceRows.length})
          </TabsTrigger>
          <TabsTrigger value="finance" className="rounded-lg text-xs font-semibold gap-1.5">
            <Wallet className="w-3.5 h-3.5" />
            Rekap Keuangan ({data.financeRows.length})
          </TabsTrigger>
          <TabsTrigger value="tahfidz" className="rounded-lg text-xs font-semibold gap-1.5">
            <BookMarked className="w-3.5 h-3.5" />
            Rekap Tahfidz ({data.tahfidzRows.length})
          </TabsTrigger>
        </TabsList>

        {/* 1. REKAP ABSENSI */}
        <TabsContent value="attendance" className="space-y-3">
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() =>
                downloadCsv(
                  "rekap-absensi-siswa.csv",
                  ["Tanggal", "Nama Siswa", "NIS", "Kelas", "Status", "Catatan"],
                  data.attendanceRows.map((r) => [
                    r.date,
                    r.student_name,
                    r.nis,
                    r.class_name,
                    r.status,
                    r.note,
                  ])
                )
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl"
            >
              <Download className="w-4 h-4" />
              Export CSV Absensi
            </Button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="w-full overflow-x-auto"><table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Siswa & NIS</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.attendanceRows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-600">{r.date}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {r.student_name} <span className="text-slate-400 font-mono">({r.nis})</span>
                    </td>
                    <td className="py-3 px-4">{r.class_name}</td>
                    <td className="py-3 px-4">
                      <Badge variant="outline">{r.status}</Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{r.note || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        </TabsContent>

        {/* 2. REKAP KEUANGAN */}
        <TabsContent value="finance" className="space-y-3">
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() =>
                downloadCsv(
                  "rekap-keuangan-spp.csv",
                  ["No Invoice", "Siswa", "Tagihan", "Kategori", "Nominal", "Status", "Metode"],
                  data.financeRows.map((r) => [
                    r.invoice_number,
                    r.student_name,
                    r.title,
                    r.category,
                    r.amount,
                    r.status,
                    r.payment_method,
                  ])
                )
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl"
            >
              <Download className="w-4 h-4" />
              Export CSV Keuangan
            </Button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="w-full overflow-x-auto"><table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">No. Invoice</th>
                  <th className="py-3 px-4">Siswa</th>
                  <th className="py-3 px-4">Tagihan</th>
                  <th className="py-3 px-4">Nominal</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.financeRows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-600">{r.invoice_number}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{r.student_name}</td>
                    <td className="py-3 px-4">
                      {r.title} ({r.category})
                    </td>
                    <td className="py-3 px-4 font-bold">{formatRupiah(r.amount)}</td>
                    <td className="py-3 px-4">
                      <Badge
                        variant="outline"
                        className={
                          r.status === "Lunas"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        </TabsContent>

        {/* 3. REKAP TAHFIDZ */}
        <TabsContent value="tahfidz" className="space-y-3">
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() =>
                downloadCsv(
                  "rekap-tahfidz-santri.csv",
                  ["Tanggal", "Santri", "NIS", "Juz", "Surat", "Ayat", "Kualitas", "Target"],
                  data.tahfidzRows.map((r) => [
                    r.record_date,
                    r.student_name,
                    r.nis,
                    r.juz,
                    r.surah_name,
                    r.ayah_range,
                    r.quality,
                    r.target_status,
                  ])
                )
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 rounded-xl"
            >
              <Download className="w-4 h-4" />
              Export CSV Tahfidz
            </Button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="w-full overflow-x-auto"><table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Santri & NIS</th>
                  <th className="py-3 px-4">Hafalan</th>
                  <th className="py-3 px-4">Kualitas</th>
                  <th className="py-3 px-4">Status Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.tahfidzRows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-600">{r.record_date}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {r.student_name} <span className="text-slate-400 font-mono">({r.nis})</span>
                    </td>
                    <td className="py-3 px-4">
                      Juz {r.juz} • {r.surah_name} ({r.ayah_range})
                    </td>
                    <td className="py-3 px-4">{r.quality}</td>
                    <td className="py-3 px-4">
                      <Badge variant="outline">{r.target_status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
