import React, { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { GraduationCap, ChevronRight } from "lucide-react";
import { ClassesClient } from "@/components/academic/classes-client";
import { getClassesWithOccupancy } from "@/lib/academic/actions";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

export const metadata = {
  title: "Kelola Kelas & Rombel - Edupiere",
  description: "Master Rombongan Belajar, Kapasitas Bangku, dan Roster Siswa",
};

export const instant = false;

async function ClassesContent({ schoolId }: { schoolId: string }) {
  const data = await getClassesWithOccupancy(schoolId);

  return (
    <ClassesClient
      initialClasses={data.classes}
      academicYears={data.academicYears}
      teachers={data.teachers}
      cohorts={data.cohorts}
      activeAcademicYear={data.activeAcademicYear}
      summary={data.summary}
    />
  );
}

function ClassesSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
      <div className="h-14 bg-white rounded-2xl border border-slate-200" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-56 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
    </div>
  );
}

export default async function ClassesPage() {
  const cookieStore = await cookies();
  const activeSchoolId =
    cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;

  return (
    <div className="space-y-6">
      {/* Breadcrumb Nav */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/dashboard" className="hover:text-slate-800 transition-colors">
          Dashboard
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Struktur Kelas Akademik</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-800 font-semibold flex items-center gap-1">
          <GraduationCap className="w-3.5 h-3.5 text-blue-600" /> Kelas & Rombel
        </span>
      </nav>

      {/* Main Content wrapped in Suspense */}
      <Suspense fallback={<ClassesSkeleton />}>
        <ClassesContent schoolId={activeSchoolId} />
      </Suspense>
    </div>
  );
}
