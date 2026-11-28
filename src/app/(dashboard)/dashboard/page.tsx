import React, { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import {
  Users,
  UserCheck,
  Building2,
  CalendarCheck,
  ShieldCheck,
  GraduationCap,
  BookMarked,
  FileText,
  ClipboardCheck,
  Laptop,
  Wallet,
  ArrowRight,
  Clock,
  Globe,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getDashboardSummary } from "@/lib/settings/actions";
import { getFoundationComparison } from "@/lib/fase9/actions";

export const metadata = {
  title: "Dashboard Operasional - Edupiere",
  description: "Ringkasan KPI sekolah aktif dan perbandingan antar sekolah yayasan",
};


const QUICK_LINKS = [
  {
    title: "Absensi Siswa",
    desc: "Catat kehadiran harian per rombel",
    href: "/attendance",
    icon: CalendarCheck,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Absensi Saya & Izin",
    desc: "Check-In/Out guru & persetujuan izin",
    href: "/absensi-saya",
    icon: Clock,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Kelas & Rombel",
    desc: "Okupansi bangku & roster siswa",
    href: "/classes",
    icon: GraduationCap,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    title: "Halaqoh & Tahfidz",
    desc: "Input setoran hafalan & capaian juz",
    href: "/tahfidz",
    icon: BookMarked,
    color: "bg-teal-50 text-teal-600",
  },
  {
    title: "Academic Studio",
    desc: "Modul Ajar, RPP, LKPD & review",
    href: "/academic-studio",
    icon: FileText,
    color: "bg-purple-50 text-purple-600",
  },
  {
    title: "PPDB Online",
    desc: "Gelombang & verifikasi pendaftar",
    href: "/ppdb",
    icon: ClipboardCheck,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "CBT & Ujian",
    desc: "Bank soal pilihan ganda & paket ujian",
    href: "/cbt/exams",
    icon: Laptop,
    color: "bg-sky-50 text-sky-600",
  },
  {
    title: "Keuangan & SPP",
    desc: "Tagihan siswa & pencatatan pembayaran",
    href: "/finance",
    icon: Wallet,
    color: "bg-rose-50 text-rose-600",
  },
];

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const params = await searchParams;
  const scope = params.scope === "foundation" ? "foundation" : "active";

  const [summary, foundationMetrics] = await Promise.all([
    getDashboardSummary(schoolId),
    scope === "foundation" ? getFoundationComparison() : Promise.resolve([]),
  ]);

  const foundationTotalStudents = foundationMetrics.reduce(
    (s, m) => s + m.total_students,
    0
  );
  const foundationTotalTeachers = foundationMetrics.reduce(
    (s, m) => s + m.total_teachers,
    0
  );
  const foundationTotalUnpaid = foundationMetrics.reduce(
    (s, m) => s + m.unpaid_amount,
    0
  );
  const foundationAvgAttendance =
    foundationMetrics.length > 0
      ? Math.round(
          foundationMetrics.reduce((s, m) => s + m.attendance_percent, 0) /
            foundationMetrics.length
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Operasional
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {scope === "foundation" ? (
              <>
                Ringkasan konsolidasi seluruh unit di bawah{" "}
                <span className="font-semibold text-slate-800">
                  Yayasan Pendidikan Cendekia Mulia
                </span>
                .
              </>
            ) : (
              <>
                Ringkasan KPI real-time untuk unit{" "}
                <span className="font-semibold text-slate-800">{summary.schoolName}</span>.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Scope Switcher */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
            <Link
              href="/dashboard?scope=active"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                scope === "active"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              Sekolah Aktif
            </Link>
            <Link
              href="/dashboard?scope=foundation"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                scope === "foundation"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-indigo-600" />
              Semua Sekolah (Yayasan)
            </Link>
          </div>

          <Link
            href="/setup-tenant/roles"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Peran & Akses</span>
          </Link>
        </div>
      </div>

      {scope === "foundation" ? (
        <>
          {/* Yayasan Aggregate KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Siswa Yayasan</p>
                <p className="text-2xl font-bold text-slate-900">
                  {foundationTotalStudents}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Guru Yayasan</p>
                <p className="text-2xl font-bold text-slate-900">
                  {foundationTotalTeachers}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Rata-rata Kehadiran</p>
                <p className="text-2xl font-bold text-emerald-700">
                  {foundationAvgAttendance}%
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Tunggakan</p>
                <p className="text-xl font-bold text-rose-700">
                  {formatRupiah(foundationTotalUnpaid)}
                </p>
              </div>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">
                Perbandingan Performa Antar Unit Sekolah
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Unit Sekolah</th>
                    <th className="py-3.5 px-4">Jenjang</th>
                    <th className="py-3.5 px-4">Total Siswa</th>
                    <th className="py-3.5 px-4">Total Guru</th>
                    <th className="py-3.5 px-4">Kehadiran Hari Ini</th>
                    <th className="py-3.5 px-5 text-right">Tunggakan SPP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {foundationMetrics.map((m) => (
                    <tr key={m.school_id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-bold text-slate-900">{m.school_name}</p>
                        <p className="text-[11px] font-mono text-slate-400">{m.code}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline">{m.level}</Badge>
                      </td>
                      <td className="py-3.5 px-4 font-semibold">{m.total_students}</td>
                      <td className="py-3.5 px-4 font-semibold">{m.total_teachers}</td>
                      <td className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200"
                        >
                          {m.attendance_percent}%
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right font-bold text-rose-700">
                        {formatRupiah(m.unpaid_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* 4 Overview Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Siswa Aktif</p>
                <p className="text-2xl font-bold text-slate-900">{summary.totalStudents}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Guru Aktif</p>
                <p className="text-2xl font-bold text-slate-900">{summary.totalTeachers}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Total Rombel / Kelas</p>
                <p className="text-2xl font-bold text-slate-900">{summary.totalClasses}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center gap-4 shadow-2xs">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Kehadiran Hari Ini</p>
                <p className="text-2xl font-bold text-emerald-700">
                  {summary.attendancePercent}%
                </p>
              </div>
            </div>
          </div>

          {/* Pintasan Cepat Modul Utama */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Pintasan Cepat Modul Utama</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-blue-300 hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
