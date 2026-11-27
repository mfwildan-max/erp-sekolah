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
} from "lucide-react";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getDashboardSummary } from "@/lib/settings/actions";

export const metadata = {
  title: "Dashboard Operasional - Edupiere",
  description: "Ringkasan KPI sekolah aktif dan pintasan cepat modul ERP",
};

export const instant = false;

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

async function DashboardContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const summary = await getDashboardSummary(schoolId);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Operasional
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ringkasan KPI real-time untuk unit{" "}
            <span className="font-semibold text-slate-800">{summary.schoolName}</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/settings/school"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
          >
            <Building2 className="w-4 h-4 text-slate-500" />
            <span>Profil Sekolah</span>
          </Link>
          <Link
            href="/setup-tenant/roles"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Peran & Akses</span>
          </Link>
        </div>
      </div>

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
    </div>
  );
}

export default function DashboardPage() {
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
