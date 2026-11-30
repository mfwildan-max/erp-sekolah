"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Bell,
  Sun,
  Moon,
  HelpCircle,
  ChevronDown,
  LogOut,
  User,
  Settings,
  X,
  GraduationCap,
  Menu,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { SchoolContextSwitcher } from "./school-context-switcher";
import { createClient } from "@/lib/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return "US";
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

interface DashboardHeaderProps {
  onOpenMobileMenu?: () => void;
}

export function DashboardHeader({ onOpenMobileMenu }: DashboardHeaderProps) {
  const router = useRouter();
  const [userName, setUserName] = useState("Pengguna");
  const [userEmail, setUserEmail] = useState("Memuat akun...");
  const [isDark, setIsDark] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const syncUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const email = user.email || "";
          const metaName = (user.user_metadata?.full_name as string) || "";
          setUserName(metaName || email.split("@")[0] || "Pengguna");
          setUserEmail(email);
        }
      } catch {
        // Ignore
      }
    };

    syncUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const email = session.user.email || "";
        const metaName = (session.user.user_metadata?.full_name as string) || "";
        setUserName(metaName || email.split("@")[0] || "Pengguna");
        setUserEmail(email);
      }
    });

    // Restore theme preference
    try {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
        setIsDark(true);
      }
    } catch {
      // Ignore
    }

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleToggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore
    }
    document.cookie = "active_school_id=; path=/; max-age=0";
    localStorage.removeItem("active_school");
    router.push("/login");
    router.refresh();
  };

  const initials = getInitials(userName);

  return (
    <>
      <header className="sticky top-0 z-30 h-16 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2 transition-colors">
        {/* 1. Hamburger (Mobile) + Global Search Bar */}
        <div className="flex items-center gap-2 flex-1 min-w-0 max-w-md">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
            aria-label="Buka Menu Navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative w-full flex items-center min-w-0">
            <Search className="absolute left-3 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari..."
              className="w-full h-9 pl-9 pr-3 md:pr-12 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all shadow-2xs"
            />
            <kbd className="hidden md:inline-flex absolute right-3 items-center gap-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
              ⌘ K
            </kbd>
          </div>
        </div>

        {/* 2. Right Actions: Context Switcher + Utility Icons + Profile */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Context Switcher Unit Sekolah */}
          <SchoolContextSwitcher />

          {/* Separator */}
          <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
            title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
          >
            {isDark ? <Moon className="w-4 h-4 text-indigo-600" /> : <Sun className="w-4 h-4" />}
          </button>

          {/* Notification Bell -> /settings/notifications */}
          <Link
            href="/settings/notifications"
            className="relative w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
            title="Riwayat Notifikasi WhatsApp"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
          </Link>

          {/* Help Circle */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs hidden sm:flex"
            title="Bantuan & Panduan Sistem"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* User Profile Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 font-bold text-xs shrink-0 shadow-2xs">
                  {initials}
                </div>
                <div className="hidden xl:flex flex-col text-left">
                  <span className="text-xs font-semibold text-slate-800 leading-tight max-w-[160px] truncate">
                    {userName}
                  </span>
                  <span className="text-[10px] text-slate-400 leading-tight max-w-[160px] truncate">
                    {userEmail}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-64 p-1.5 shadow-lg border-slate-200" align="end">
              <DropdownMenuLabel className="px-2 py-1.5">
                <p className="text-xs font-semibold text-slate-900 truncate">{userName}</p>
                <p className="text-[11px] text-slate-500 truncate">{userEmail}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => router.push("/settings/profile")}
                className="flex items-center gap-2 text-xs py-2 cursor-pointer"
              >
                <User className="w-4 h-4 text-slate-500" />
                <span>Profil Pengguna</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push("/settings/account")}
                className="flex items-center gap-2 text-xs py-2 cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-500" />
                <span>Pengaturan Akun</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="flex items-center gap-2 text-xs py-2 text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Keluar / Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Quick Logout Button */}
          <button
            type="button"
            onClick={handleLogout}
            className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 hover:text-rose-700 flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
            title="Keluar dari Akun"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Panduan Sistem Edupiere</h3>
                  <p className="text-[11px] text-slate-400">Versi 1.0.0 • Multi-Tenant ERP</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-600 leading-relaxed">
              <p>
                <strong className="text-slate-900">1. Context Switcher Unit Sekolah:</strong>{" "}
                Gunakan pemilih unit sekolah di pojok kanan atas untuk berpindah antar unit (SD/SMP/SMA) tanpa logout.
              </p>
              <p>
                <strong className="text-slate-900">2. Modul Operasional:</strong>{" "}
                Akses Absensi Siswa, Absensi Guru, PPDB, CBT, Keuangan, Tahfidz, dan Academic Studio AI melalui sidebar kiri.
              </p>
              <p>
                <strong className="text-slate-900">3. Notifikasi WhatsApp:</strong>{" "}
                Setiap pencatatan absensi siswa dan pelunasan tagihan SPP otomatis tercatat di menu Notifikasi WhatsApp.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
