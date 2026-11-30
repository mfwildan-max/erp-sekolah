"use client";

import React, { useState, useEffect } from "react";
import { X, Users, Search, Loader2 } from "lucide-react";
import { Student, ClassItem } from "@/lib/academic/types";
import { getClassRoster } from "@/lib/academic/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface RosterDialogProps {
  isOpen: boolean;
  onClose: () => void;
  classItem: ClassItem | null;
}

export function RosterDialog({ isOpen, onClose, classItem }: RosterDialogProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && classItem) {
      setIsLoading(true);
      getClassRoster(classItem.id)
        .then((res) => setStudents(res))
        .finally(() => setIsLoading(false));
    }
  }, [isOpen, classItem]);

  if (!isOpen || !classItem) return null;

  const filteredStudents = students.filter(
    (s) =>
      s.full_name.toLowerCase().includes(search.toLowerCase()) ||
      s.nis.includes(search)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in-0 zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Roster Siswa — {classItem.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Wali Kelas: {classItem.homeroom_teacher?.full_name || "-"} · Total: {students.length} Siswa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari siswa berdasarkan nama atau NIS..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Tabel Siswa */}
        <div className="flex-1 overflow-y-auto p-4">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <p className="text-xs">Memuat daftar siswa...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              Tidak ada siswa yang cocok dengan pencarian.
            </div>
          ) : (
            <div className="overflow-hidden border border-slate-200 rounded-xl">
              <div className="w-full overflow-x-auto"><table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold w-12 text-center">No</th>
                    <th className="py-2.5 px-3 font-semibold">NIS / NISN</th>
                    <th className="py-2.5 px-3 font-semibold">Nama Lengkap</th>
                    <th className="py-2.5 px-3 font-semibold text-center w-16">Gender</th>
                    <th className="py-2.5 px-3 font-semibold text-center w-24">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((st, idx) => (
                    <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-3 text-center text-slate-400">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-700">
                        {st.nis}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{st.full_name}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            st.gender === "L"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-pink-50 text-pink-700"
                          }`}
                        >
                          {st.gender === "L" ? "Laki-laki" : "Perempuan"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <Badge variant="success" className="text-[10px]">
                          Aktif
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs rounded-xl"
          >
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
