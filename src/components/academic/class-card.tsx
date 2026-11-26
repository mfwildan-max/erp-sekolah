"use client";

import React from "react";
import { MoreVertical, Users, Edit, BookOpen, User } from "lucide-react";
import { ClassItem } from "@/lib/academic/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ClassCardProps {
  item: ClassItem;
  onViewRoster: (item: ClassItem) => void;
  onEdit: (item: ClassItem) => void;
}

// Warna avatar berdasarkan tingkat kelas (Screenshot 3 & 4)
const GRADE_COLORS: Record<number, string> = {
  1: "bg-blue-600 text-white",
  2: "bg-blue-600 text-white",
  3: "bg-emerald-600 text-white",
  4: "bg-amber-600 text-white",
  5: "bg-rose-600 text-white",
  6: "bg-purple-600 text-white",
};

export function ClassCard({ item, onViewRoster, onEdit }: ClassCardProps) {
  const shortCode = item.name.replace("Kelas ", "").trim();
  const quota = item.seat_quota || 30;
  const count = item.student_count || 0;
  const percent = Math.min(100, Math.round((count / quota) * 100));
  const available = Math.max(0, quota - count);
  const colorClass = GRADE_COLORS[item.grade_level] || "bg-blue-600 text-white";

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between overflow-hidden">
      {/* 1. Header Kartu */}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Avatar Badge Kelas */}
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-xs ${colorClass}`}
            >
              {shortCode}
            </div>

            {/* Nama & Tingkat */}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">{item.name}</h3>
                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 border border-blue-200/60 px-2 py-0.2 rounded-md">
                  Kelas {item.grade_level}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-1">
                <BookOpen className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className={item.room_name ? "text-slate-700 font-medium" : "text-amber-700"}>
                  {item.room_name || "Ruang belum diatur"}
                </span>
                <span>·</span>
                <span>{item.cohort_name || "Angkatan 2026"}</span>
              </p>
            </div>
          </div>

          {/* Opsi Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 text-xs">
              <DropdownMenuItem onClick={() => onEdit(item)} className="cursor-pointer">
                Edit Detail Kelas
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onViewRoster(item)} className="cursor-pointer">
                Lihat Roster Siswa
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* 2. Baris Wali Kelas */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 text-[10px] font-bold shrink-0">
              {item.homeroom_teacher
                ? item.homeroom_teacher.full_name.substring(0, 2).toUpperCase()
                : "NO"}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                WALI KELAS
              </p>
              <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">
                {item.homeroom_teacher?.full_name || "Belum ditentukan"}
              </p>
            </div>
          </div>
          <div className="text-slate-400 hover:text-blue-600 transition-colors">
            <User className="w-4 h-4 text-emerald-600" />
          </div>
        </div>

        {/* 3. Baris Okupansi Bangku */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium">Okupansi bangku</span>
            <span className="text-slate-900 font-bold">
              <span className="text-blue-600">{count}</span> / {quota} siswa{" "}
              <span className="text-slate-400 font-normal">({percent}%)</span>
            </span>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-500"
              style={{ width: `${percent}%` }}
            />
          </div>

          <p className="text-[10px] text-slate-400 text-right">
            Tersedia {available} kursi kosong
          </p>
        </div>
      </div>

      {/* 4. Footer Aksi */}
      <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => onViewRoster(item)}
          className="flex-1 h-8.5 rounded-xl text-xs font-semibold text-blue-600 hover:text-blue-700 bg-white hover:bg-blue-50/50 border-slate-200 gap-1.5 cursor-pointer shadow-2xs"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Lihat Roster Siswa</span>
        </Button>
        <button
          type="button"
          onClick={() => onEdit(item)}
          className="w-8.5 h-8.5 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
          title="Ubah Detail Kelas"
        >
          <Edit className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
