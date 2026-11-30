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
  X,
} from "lucide-react";
import { INITIAL_SCHOOLS, School } from "@/lib/rbac/permissions-data";
import { createClient } from "@/lib/supabase/client";

interface DashboardSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function DashboardSidebar({
  mobileOpen = false,
  onCloseMobile,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [activeSchool, setActiveSchool] = useState<School>(INITIAL_SCHOOLS[0]);
  const [schoolLogoUrl, setSchoolLogoUrl] = useState<string | null>(null);
  const [appBrand, setAppBrand] = useState<{
    app_name: string;
    app_logo_url?: string | null;
  }>({ app_name: "Edupiere", app_logo_url: null });

  // Accordion toggle states
  const [openSections, setOpenSections] = useState({
    platformFoundation: true,
    academicCalendar: false,
    academicStructure: true,
    perangkatAjar: false,
  });

  useEffect(() => {
    setMounted(true);
    let currentSchoolId = INITIAL_SCHOOLS[0].id;
    try {
      const saved = localStorage.getItem("active_school");
      if (saved) {
        const parsed = JSON.parse(saved);
        const match = INITIAL_SCHOOLS.find((s) => s.id === parsed.id);
        if (match) {
          setActiveSchool(match);
          currentSchoolId = match.id;
        }
      }
      const savedBrand = localStorage.getItem("app_branding");
      if (savedBrand) {
        const parsedBrand = JSON.parse(savedBrand);
        if (parsedBrand?.app_name) setAppBrand(parsedBrand);
      }
    } catch {
      // Ignore
    }

    const loadBranding = async () => {
      try {
        const supabase = createClient();
        const [{ data: appRow }, { data: schoolRow }] = await Promise.all([
          supabase.from("app_settings").select("app_name, app_logo_url").limit(1).maybeSingle(),
          supabase.from("schools").select("logo_url, name, foundation_name").eq("id", currentSchoolId).maybeSingle(),
        ]);
        if (appRow?.app_name) {
          setAppBrand({ app_name: appRow.app_name, app_logo_url: appRow.app_logo_url });
        }
        if (schoolRow?.logo_url) {
          setSchoolLogoUrl(schoolRow.logo_url);
        }
        if (schoolRow?.name) {
          setActiveSchool((prev) => ({
            ...prev,
            name: schoolRow.name,
            foundation_name: schoolRow.foundation_name || prev.foundation_name,
          }));
        }
      } catch {
        // Ignore
      }
    };
    loadBranding();

    const onBrandUpdate = () => {
      try {
        const savedBrand = localStorage.getItem("app_branding");
        if (savedBrand) {
          const parsedBrand = JSON.parse(savedBrand);
          if (parsedBrand?.app_name) setAppBrand(parsedBrand);
        }
      } catch {
        // Ignore
      }
    };
    window.addEventListener("app-branding-updated", onBrandUpdate);
    return () => window.removeEventListener("app-branding-updated", onBrandUpdate);
  }, []);

  const currentPath = mounted ? pathname : "";

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        onClick={(e) => {
          if (mobileOpen && (e.target as HTMLElement).closest("a")) {
            onCloseMobile?.();
          }
        }}
        className={`${
          mobileOpen
            ? "fixed inset-y-0 left-0 z-50 w-72 flex shadow-2xl"
            : "hidden lg:flex w-64"
        } shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col h-screen lg:sticky top-0 overflow-y-auto select-none transition-colors`}
      >
        {/* 1. Header Logo Aplikasi */}
        <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {appBrand.app_logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={appBrand.app_logo_url}
                alt={appBrand.app_name}
                className="w-8 h-8 rounded-xl object-contain bg-slate-50 dark:bg-slate-800 p-0.5 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
            )}
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {appBrand.app_name}
            </span>
          </div>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Tutup Menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

      {/* 2. Active School Badge Box */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 overflow-hidden">
            {schoolLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={schoolLogoUrl} alt={activeSchool.name} className="w-full h-full object-contain p-0.5" />
            ) : (
              <Building2 className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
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
                  href="/settings/users"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/settings/users"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Manajemen Pengguna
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
                  href="/classes/promotion"
                  className={`block py-1.5 px-2.5 rounded-md text-xs transition-colors ${currentPath === "/classes/promotion"
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                >
                  Kenaikan & Promosi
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
            href="/lms"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${
              currentPath.startsWith("/lms")
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            <BookOpen className="w-4 h-4 text-slate-500" />
            <span>Pembelajaran (LMS)</span>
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

          <Link
            href="/tahsin"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/tahsin"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <BookOpen className="w-4 h-4 text-slate-500" />
            <span>Pembinaan Tahsin</span>
          </Link>

          <Link
            href="/mengajar"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/mengajar"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <Calendar className="w-4 h-4 text-slate-500" />
            <span>Jadwal Mengajar</span>
          </Link>

          <Link
            href="/izin-anak"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/izin-anak"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <ClipboardCheck className="w-4 h-4 text-slate-500" />
            <span>Izin Anak</span>
          </Link>

          <Link
            href="/reports"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/reports"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Laporan Operasional</span>
          </Link>

          <Link
            href="/teaching/jam-pelajaran"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/teaching/jam-pelajaran"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <Clock className="w-4 h-4 text-slate-500" />
            <span>Jam Pelajaran</span>
          </Link>

          <Link
            href="/teaching/jadwal"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/teaching/jadwal"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <Calendar className="w-4 h-4 text-slate-500" />
            <span>Jadwal Pelajaran</span>
          </Link>

          <Link
            href="/rapor"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${currentPath === "/rapor"
                ? "bg-blue-50 text-blue-600 font-semibold"
                : "text-slate-700 hover:bg-slate-50"
              }`}
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Rapor Digital</span>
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
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Profil & Surat Sekolah</span>
          </Link>
        </div>

        {/* ========================================================
            GRUP 4: PENGATURAN APLIKASI (PLATFORM)
            ======================================================== */}
        <div className="space-y-1 pt-2">
          <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            PENGATURAN APLIKASI (PLATFORM)
          </p>

          <Link
            href="/settings/app"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg transition-colors ${
              currentPath === "/settings/app"
                ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-semibold"
                : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span>White-Label & Tenant</span>
          </Link>
        </div>
      </div>
    </aside>
    </>
  );
}
