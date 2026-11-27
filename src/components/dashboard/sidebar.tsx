"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GraduationCap,
  Building2,
  Settings,
  Calendar,
  Layers,
  LayoutDashboard,
  ClipboardCheck,
  Laptop,
  Wallet,
  BookOpen,
  FileText,
  Users,
  BookMarked,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  UserCheck,
  Menu,
  CalendarCheck,
  Clock,
} from "lucide-react";
import { INITIAL_SCHOOLS, School } from "@/lib/rbac/permissions-data";

export function DashboardSidebar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [activeSchool, setActiveSchool] = useState<School>(INITIAL_SCHOOLS[0]);

  // Accordion toggle states
  const [openSections, setOpenSections] = useState({
    platformFoundation: true,
    academicCalendar: false,
    academicStructure: true,
    perangkatAjar: false,
  });

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem("active_school");
      if (saved) {
        const parsed = JSON.parse(saved);
        const match = INITIAL_SCHOOLS.find((s) => s.id === parsed.id);
        if (match) setActiveSchool(match);
      }
    } catch {
      // Ignore
    }
  }, []);

  const currentPath = mounted ? pathname : "";

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  return (
    <aside className="w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen sticky top-0 overflow-y-auto select-none transition-colors">
      {/* 1. Header Logo Edupiere */}
      <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-2.5 shrink-0">
        <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
          <GraduationCap className="w-5 h-5" />
        </div>
        <span className="text-xl font-bold tracking-tight text-slate-900">Edupiere</span>
      </div>

      {/* 2. Active School Badge Box (Screenshot 2026-10-27 124141.png) */}
      <div className="p-3 border-b border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-slate-900 truncate">
              {activeSchool.name}
            </h4>
            <p className="text-[10px] text-slate-400 truncate">
              {activeSchool.foundation_name}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Navigation List */}
      <div className="flex-1 px-3 py-4 space-y-6 text-xs font-medium">
        {/* ========================================================
            GRUP 1: SETUP TENANT
            ======================================================== */}
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            SETUP TENANT
          </p>

          {/* Pondasi Platform (Collapsible) */}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => toggleSection("platformFoundation")}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-blue-600" />
                <span className="font-semibold text-slate-800">Pondasi Platform</span>
              </div>
              {openSections.platformFoundation ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            {openSections.platformFoundation && (
              <div className="pl-9 pr-1 space-y-0.5 pt-0.5">
                <Link
                  href="/settings/school"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/settings/school"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Pengaturan Sekolah
                </Link>
                <Link
                  href="/settings/attendance-rules"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/settings/attendance-rules"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Aturan Absensi
                </Link>
                <Link
                  href="/setup-tenant/roles"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/setup-tenant/roles"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Peran & Akses
                </Link>
                <Link
                  href="/settings/menus"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/settings/menus"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Kelola Menu
                </Link>
                <Link
                  href="/settings/notifications"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/settings/notifications"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Notifikasi WhatsApp
                </Link>
              </div>
            )}
          </div>

          {/* Kalender Akademik (Collapsible) */}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => toggleSection("academicCalendar")}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span>Kalender Akademik</span>
              </div>
              {openSections.academicCalendar ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
            {openSections.academicCalendar && (
              <div className="pl-9 pr-1 space-y-0.5 pt-0.5">
                <Link
                  href="/academic-years"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${
                    currentPath === "/academic-years"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  Tahun Ajaran
                </Link>
              </div>
            )}
          </div>

          {/* Struktur Kelas Akademik (Collapsible) */}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => toggleSection("academicStructure")}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-4 h-4 text-slate-500" />
                <span>Struktur Kelas Akademik</span>
              </div>
              {openSections.academicStructure ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
            {openSections.academicStructure && (
              <div className="pl-9 pr-1 space-y-0.5 pt-0.5">
                <Link
                  href="/cohorts"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${
                    currentPath === "/cohorts"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  Angkatan (Batch)
                </Link>
                <Link
                  href="/grade-levels"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${
                    currentPath === "/grade-levels"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  Tingkatan Kelas
                </Link>
                <Link
                  href="/classes"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/classes"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Kelas & Rombel
                </Link>
                <Link
                  href="/subjects"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/subjects"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Mata Pelajaran
                </Link>
                <Link
                  href="/teaching-assignments"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/teaching-assignments"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Penugasan Mengajar
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================
            GRUP 2: OPERASIONAL HARIAN
            ======================================================== */}
        <div className="space-y-1 pt-2">
          <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            OPERASIONAL HARIAN
          </p>

          <Link
            href="/dashboard"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/dashboard"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <LayoutDashboard className="w-4 h-4 text-slate-500" />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/attendance"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/attendance"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <CalendarCheck className="w-4 h-4 text-slate-500" />
            <span>Absensi Siswa</span>
          </Link>

          <Link
            href="/absensi-saya"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/absensi-saya"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <Clock className="w-4 h-4 text-slate-500" />
            <span>Absensi Saya & Izin</span>
          </Link>

          <Link
            href="/ppdb"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/ppdb"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <ClipboardCheck className="w-4 h-4 text-slate-500" />
            <span>PPDB</span>
          </Link>

          <Link
            href="/cbt/exams"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath.startsWith("/cbt")
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <Laptop className="w-4 h-4 text-slate-500" />
            <span>CBT</span>
          </Link>

          <Link
            href="/finance"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/finance"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <Wallet className="w-4 h-4 text-slate-500" />
            <span>Keuangan</span>
          </Link>

          <Link
            href="/teaching-assignments"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${
              currentPath === "/teaching-assignments"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            <BookOpen className="w-4 h-4 text-slate-500" />
            <span>Pembelajaran</span>
          </Link>

          <Link
            href="/academic-studio"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/academic-studio"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Academic Studio</span>
          </Link>

          <Link
            href="/tahfidz"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/tahfidz"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <BookMarked className="w-4 h-4 text-slate-500" />
            <span>Halaqoh & Tahfidz</span>
          </Link>
        </div>

        {/* ========================================================
            GRUP 3: ADMINISTRASI
            ======================================================== */}
        <div className="space-y-1 pt-2">
          <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            ADMINISTRASI
          </p>

          <Link
            href="/teachers"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/teachers"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <UserCheck className="w-4 h-4 text-slate-500" />
            <span>Data Pegawai & Guru</span>
          </Link>

          <Link
            href="/students"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/students"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <Users className="w-4 h-4 text-slate-500" />
            <span>Data Siswa & Wali</span>
          </Link>

          <Link
            href="/settings/school"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Profil & Surat Sekolah</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
