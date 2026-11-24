"use client";

import * as React from "react";
import { Search, Bell, Sun, HelpCircle, ChevronDown, LogOut, User, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { SchoolContextSwitcher } from "./school-context-switcher";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function DashboardHeader() {
  const router = useRouter();

  const handleLogout = () => {
    document.cookie = "active_school_id=; path=/; max-age=0";
    localStorage.removeItem("active_school");
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md px-6 flex items-center justify-between">
      {/* 1. Global Search Bar */}
      <div className="flex items-center gap-2 w-full max-w-md">
        <div className="relative w-full flex items-center">
          <Search className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari siswa, guru, kelas..."
            className="w-full h-9 pl-10 pr-12 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 focus:bg-white transition-all shadow-2xs"
          />
          <kbd className="absolute right-3 inline-flex items-center gap-0.5 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
            ⌘ K
          </kbd>
        </div>
      </div>

      {/* 2. Right Actions: Context Switcher + Utility Icons + Profile */}
      <div className="flex items-center gap-3">
        {/* Context Switcher Unit Sekolah */}
        <SchoolContextSwitcher />

        {/* Separator */}
        <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

        {/* Theme Toggle */}
        <button
          type="button"
          className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
          title="Ubah Tema"
        >
          <Sun className="w-4 h-4" />
        </button>

        {/* Notification Bell */}
        <button
          type="button"
          className="relative w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
          title="Notifikasi"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
        </button>

        {/* Help Circle */}
        <button
          type="button"
          className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs hidden sm:flex"
          title="Bantuan & Dokumentasi"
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
                AM
              </div>
              <div className="hidden xl:flex flex-col text-left">
                <span className="text-xs font-semibold text-slate-800 leading-tight">
                  Admin Yayasan Pendidikan Cendekia Mulia
                </span>
                <span className="text-[10px] text-slate-400 leading-tight">
                  Yayasan Pendidikan Cendekia Mulia
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64 p-1.5 shadow-lg border-slate-200" align="end">
            <DropdownMenuLabel className="px-2 py-1.5">
              <p className="text-xs font-semibold text-slate-900">Admin Yayasan</p>
              <p className="text-[11px] text-slate-500">yayasan@cendekia-mulia.edupiere.id</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="flex items-center gap-2 text-xs py-2 cursor-pointer">
              <User className="w-4 h-4 text-slate-500" />
              <span>Profil Pengguna</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="flex items-center gap-2 text-xs py-2 cursor-pointer">
              <Settings className="w-4 h-4 text-slate-500" />
              <span>Pengaturan Akun</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="flex items-center gap-2 text-xs py-2 text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-red-500" />
              <span>Keluar dari Akun</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
