import React from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  ShieldCheck,
  GraduationCap,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "Dashboard Operasional - Edupiere",
};

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard Operasional
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ringkasan kehadiran, rombongan belajar, dan administrasi sekolah aktif.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/setup-tenant/roles"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Kelola Peran & Akses (RBAC)</span>
          </Link>
        </div>
      </div>

      {/* 4 Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Total Siswa Terdaftar
            </CardTitle>
            <Users className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">264</div>
            <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
              <span className="text-emerald-600 font-semibold flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> 73%
              </span>{" "}
              dari kuota 360 bangku
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Rombel / Kelas Aktif
            </CardTitle>
            <GraduationCap className="w-4 h-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">12 Kelas</div>
            <p className="text-[11px] text-slate-500 mt-1">
              6 tingkatan (1A – 6B)
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Presensi Siswa Hari Ini
            </CardTitle>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">98.4%</div>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">
              260 hadir · 4 izin/sakit
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90 shadow-2xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-slate-500">
              Setoran Tahfidz (Bulan Ini)
            </CardTitle>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">842 Setoran</div>
            <p className="text-[11px] text-slate-500 mt-1">
              Rata-rata 3.2 setoran/siswa
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Navigation to Phase 1 Features */}
      <Card className="rounded-2xl border-slate-200/90 p-6 shadow-2xs bg-gradient-to-r from-blue-50/50 to-indigo-50/30">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="info">Fase 1 Berjalan</Badge>
            <h3 className="text-base font-bold text-slate-900">
              Modul Setup Tenant & Peran Akses (RBAC Granular)
            </h3>
            <p className="text-xs text-slate-600 max-w-xl">
              Sistem telah mendukung multi-unit sekolah (SD IT, SMP IT, SMA IT) dengan isolasi data tenant dan kontrol izin berbasis peran (Level 0 – 100).
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/setup-tenant/school"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium transition-colors shadow-2xs"
            >
              <span>Pengaturan Sekolah</span>
            </Link>
            <Link
              href="/setup-tenant/roles"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <span>Matriks RBAC</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
