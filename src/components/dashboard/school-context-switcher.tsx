"use client";

import * as React from "react";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Building2, ChevronDown, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { INITIAL_SCHOOLS, School } from "@/lib/rbac/permissions-data";

export function SchoolContextSwitcher() {
  const router = useRouter();
  const [currentSchool, setCurrentSchool] = useState<School>(INITIAL_SCHOOLS[0]);

  useEffect(() => {
    // Baca school dari localStorage atau cookies
    try {
      const saved = localStorage.getItem("active_school");
      if (saved) {
        const parsed = JSON.parse(saved);
        const match = INITIAL_SCHOOLS.find((s) => s.id === parsed.id);
        if (match) setCurrentSchool(match);
      }
    } catch {
      // Ignore fallback
    }
  }, []);

  const handleSwitchSchool = (school: School) => {
    setCurrentSchool(school);
    document.cookie = `active_school_id=${school.id}; path=/; max-age=2592000`;
    localStorage.setItem("active_school", JSON.stringify(school));
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer text-left shadow-xs"
        >
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div className="flex flex-col pr-0.5 sm:pr-1">
            <span className="hidden md:block text-[10px] font-bold tracking-wider text-slate-400 uppercase leading-none">
              KONTEKS
            </span>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[95px] sm:max-w-[140px] truncate leading-tight md:mt-0.5">
              {currentSchool.name}
            </span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-auto" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64 p-1.5 shadow-lg border-slate-200" align="end">
        <DropdownMenuLabel className="text-xs text-slate-500 font-semibold px-2 py-1.5">
          Ganti Unit Sekolah Aktif
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {INITIAL_SCHOOLS.map((school) => {
          const isActive = currentSchool.id === school.id;
          return (
            <DropdownMenuItem
              key={school.id}
              onClick={() => handleSwitchSchool(school)}
              className="flex items-center justify-between py-2 px-2.5 rounded-lg text-xs cursor-pointer"
            >
              <div className="flex items-center gap-2.5 truncate">
                <div
                  className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                </div>
                <div className="truncate">
                  <p className={`font-medium ${isActive ? "text-blue-700 font-semibold" : "text-slate-800"}`}>
                    {school.name}
                  </p>
                  <p className="text-[10px] text-slate-400">{school.code} · Tingkat {school.level}</p>
                </div>
              </div>
              {isActive && <Check className="w-4 h-4 text-blue-600 shrink-0 ml-2" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
