"use client";

import React, { useState } from "react";
import { Users, Search, AlertTriangle, ChevronDown, ChevronUp, Clock, BookOpen } from "lucide-react";
import { TeacherJpLoad } from "@/lib/academic/types";
import { Badge } from "@/components/ui/badge";

interface Props {
  loads: TeacherJpLoad[];
}

export function TeacherLoadPanel({ loads }: Props) {
  const [search, setSearch] = useState("");
  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);

  const filteredLoads = loads.filter((l) =>
    l.teacher.full_name.toLowerCase().includes(search.toLowerCase())
  );

  const toggleExpand = (id: string) => {
    setExpandedTeacherId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200/60 flex items-center justify-center text-blue-600">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-xs">
              Beban Mengajar Guru
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Akumulasi Jam Pelajaran (JP/minggu)
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="text-[10px]">
          {loads.length} Guru
        </Badge>
      </div>

      {/* Search Input */}
      <div className="p-3 border-b border-slate-100">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari nama guru..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-8 pl-8 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {/* Teacher Load List */}
      <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
        {filteredLoads.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Tidak ada guru ditemukan.
          </div>
        ) : (
          filteredLoads.map((load) => {
            const isExpanded = expandedTeacherId === load.teacher.id;
            const isHigh = load.percentage >= 85 && !load.is_overload;
            const progressColor = load.is_overload
              ? "bg-red-500"
              : isHigh
              ? "bg-amber-500"
              : "bg-blue-600";

            return (
              <div key={load.teacher.id} className="p-3.5 hover:bg-slate-50/60 transition-colors">
                <div
                  onClick={() => toggleExpand(load.teacher.id)}
                  className="cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-xs text-slate-900 truncate">
                        {load.teacher.full_name}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        NIP: {load.teacher.employee_number}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-bold text-slate-800">
                        <span className={load.is_overload ? "text-red-600 font-extrabold" : "text-blue-600"}>
                          {load.total_jp}
                        </span>{" "}
                        <span className="text-[11px] font-normal text-slate-400">/ {load.max_jp} JP</span>
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2 space-y-1">
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${progressColor} rounded-full transition-all duration-300`}
                        style={{ width: `${Math.min(100, load.percentage)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">Keterisian JP</span>
                      <span
                        className={`font-semibold ${
                          load.is_overload
                            ? "text-red-600"
                            : isHigh
                            ? "text-amber-600"
                            : "text-slate-600"
                        }`}
                      >
                        {load.percentage}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expanded Details: Roster Mata Pelajaran yang Diajar */}
                {isExpanded && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5 text-[11px]">
                    <p className="font-semibold text-slate-600 text-[10px] uppercase tracking-wider">
                      Mata Pelajaran & Kelas ({load.assignments.length} penugasan):
                    </p>
                    {load.assignments.length === 0 ? (
                      <p className="text-slate-400 italic text-[10px]">
                        Belum ada jadwal mengajar pada tahun ajaran ini.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {load.assignments.map((as, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 text-[11px]"
                          >
                            <span className="font-medium text-slate-800">
                              {as.class_name} · {as.subject_name}
                            </span>
                            <span className="font-bold text-blue-600 bg-white px-1.5 py-0.2 rounded border border-slate-200 text-[10px]">
                              {as.jp_per_week} JP
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
