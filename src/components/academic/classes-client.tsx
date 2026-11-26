"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Users,
  Copy,
  LayoutGrid,
  Search,
  Building2,
  Calendar,
  CheckCircle2,
  DoorOpen,
  ArrowUpDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClassCard } from "./class-card";
import { ClassModal } from "./class-modal";
import { RosterDialog } from "./roster-dialog";
import { ClassItem, AcademicYear, Teacher, Cohort } from "@/lib/academic/types";

interface Props {
  initialClasses: ClassItem[];
  academicYears: AcademicYear[];
  teachers: Teacher[];
  cohorts: Cohort[];
  activeAcademicYear: AcademicYear | null;
  summary: {
    totalClasses: number;
    totalCapacity: number;
    totalOccupied: number;
    occupancyPercent: number;
    homeroomAssignedCount: number;
    roomsAssignedCount: number;
  };
}

export function ClassesClient({
  initialClasses,
  academicYears,
  teachers,
  cohorts,
  activeAcademicYear,
  summary,
}: Props) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"master" | "promotion">("master");
  const [selectedGrade, setSelectedGrade] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"grade" | "name" | "occupancy">("grade");

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ClassItem | null>(null);
  const [rosterClass, setRosterClass] = useState<ClassItem | null>(null);

  // Filter & Search
  const filteredClasses = initialClasses
    .filter((cls) => {
      if (selectedGrade !== "all" && cls.grade_level !== Number(selectedGrade)) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = cls.name.toLowerCase().includes(query);
        const matchTeacher = cls.homeroom_teacher?.full_name
          .toLowerCase()
          .includes(query);
        const matchRoom = cls.room_name?.toLowerCase().includes(query);
        return matchName || matchTeacher || matchRoom;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "grade") {
        if (a.grade_level !== b.grade_level) return a.grade_level - b.grade_level;
        return a.name.localeCompare(b.name);
      }
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "occupancy") {
        const occA = (a.student_count || 0) / (a.seat_quota || 30);
        const occB = (b.student_count || 0) / (b.seat_quota || 30);
        return occB - occA;
      }
      return 0;
    });

  const handleOpenCreate = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: ClassItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleViewRoster = (item: ClassItem) => {
    setRosterClass(item);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Sub-Nav Tabs & Unit Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("master")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "master"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Master Kelas & Rombel</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("promotion")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "promotion"
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Kenaikan Kelas</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-blue-600 font-semibold bg-blue-50 px-3 py-1.5 rounded-xl border border-blue-200/60 self-start sm:self-auto">
          <Building2 className="w-3.5 h-3.5" />
          <span>SD IT Cendekia Mulia</span>
        </div>
      </div>

      {/* 2. Page Title & Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <p className="text-[11px] text-slate-400 font-medium">
            Struktur Akademik › Daftar Rombel Kelas
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-0.5">
            Kelola Kelas & Rombongan Belajar
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Atur kapasitas bangku, penugasan wali kelas, ruang, serta roster siswa per kelas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => alert("Daftar penetapan wali kelas dapat dilihat dan diubah langsung pada setiap kartu kelas.")}
            className="text-xs rounded-xl gap-1.5 h-9"
          >
            <Users className="w-3.5 h-3.5 text-slate-600" />
            <span>Wali Kelas</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => alert("Fitur salin kelas dari tahun ajaran sebelumnya siap digunakan.")}
            className="text-xs rounded-xl gap-1.5 h-9"
          >
            <Copy className="w-3.5 h-3.5 text-slate-600" />
            <span>Salin dari Tahun Lain</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleOpenCreate}
            className="text-xs rounded-xl bg-blue-600 hover:bg-blue-700 text-white gap-1.5 h-9 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Kelas Baru</span>
          </Button>
        </div>
      </div>

      {/* 3. 4 Summary Metric Cards (Screenshot 3 & 4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Rombel Aktif */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              TOTAL ROMBEL AKTIF
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-extrabold text-blue-600">
                {summary.totalClasses}
              </span>
              <span className="text-xs font-semibold text-slate-500">Kelas</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">6 tingkatan (1A – 6B)</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200/60 flex items-center justify-center text-blue-600 shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Kapasitas Bangku */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              KAPASITAS BANGKU
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-extrabold text-blue-600">
                {summary.totalCapacity}
              </span>
              <span className="text-xs font-semibold text-slate-500">Kursi</span>
            </div>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">
              Terisi {summary.totalOccupied} siswa ({summary.occupancyPercent}%)
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200/60 flex items-center justify-center text-indigo-600 shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Wali Kelas Ditetapkan */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              WALI KELAS DITETAPKAN
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-extrabold text-emerald-600">
                {summary.homeroomAssignedCount}/{summary.totalClasses}
              </span>
            </div>
            <p className="text-[11px] text-emerald-600 font-medium mt-1">
              {summary.homeroomAssignedCount === summary.totalClasses
                ? "Semua kelas punya wali"
                : `${summary.totalClasses - summary.homeroomAssignedCount} belum ditetapkan`}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/60 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Ruang Kelas Terpakai */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              RUANG KELAS TERPAKAI
            </p>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-extrabold text-amber-600">
                {summary.roomsAssignedCount}
              </span>
              <span className="text-xs font-semibold text-slate-500">Ruangan</span>
            </div>
            <p className="text-[11px] text-amber-600 font-medium mt-1">
              {summary.totalClasses - summary.roomsAssignedCount} kelas belum diberi ruang
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200/60 flex items-center justify-center text-amber-600 shrink-0">
            <DoorOpen className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 4. Filter Bar (Screenshot 3 & 4) */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filter Tahun Ajaran */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{activeAcademicYear?.name || "2026/2027"} (Aktif)</span>
          </div>

          {/* Filter Tingkatan */}
          <select
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
            className="h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
          >
            <option value="all">Semua tingkatan</option>
            <option value="1">Kelas 1</option>
            <option value="2">Kelas 2</option>
            <option value="3">Kelas 3</option>
            <option value="4">Kelas 4</option>
            <option value="5">Kelas 5</option>
            <option value="6">Kelas 6</option>
          </select>

          {/* Search Box */}
          <div className="relative min-w-[260px]">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari nama kelas, wali kelas, atau ruang..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-10 pr-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-2 self-end md:self-auto text-xs">
          <span className="text-slate-400">Urutkan:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
          >
            <option value="grade">Tingkatan</option>
            <option value="name">Nama Kelas</option>
            <option value="occupancy">Keterisian Tertinggi</option>
          </select>
        </div>
      </div>

      {/* 5. Class Cards Grid */}
      {filteredClasses.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 p-8">
          <p className="text-sm font-semibold text-slate-700">
            Tidak ada rombongan belajar yang sesuai.
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Ubah filter pencarian atau tambahkan kelas baru.
          </p>
          <Button
            type="button"
            size="sm"
            onClick={handleOpenCreate}
            className="mt-4 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
          >
            Tambah Kelas Baru
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredClasses.map((item) => (
            <ClassCard
              key={item.id}
              item={item}
              onViewRoster={handleViewRoster}
              onEdit={handleOpenEdit}
            />
          ))}
        </div>
      )}

      {/* 6. Modal Dialogs */}
      <ClassModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingItem={editingItem}
        teachers={teachers}
        activeAcademicYear={activeAcademicYear}
        onSuccess={() => router.refresh()}
      />

      <RosterDialog
        isOpen={!!rosterClass}
        onClose={() => setRosterClass(null)}
        classItem={rosterClass}
      />
    </div>
  );
}
