import React, { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { GraduationCap, ChevronRight, BookCheck } from "lucide-react";
import { TeachingAssignmentsClient } from "@/components/academic/teaching-assignments-client";
import { getTeachingAssignmentsData } from "@/lib/academic/actions";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

export const metadata = {
  title: "Penugasan Mengajar - Edupiere",
  description: "Matriks Penugasan Guru Pengampu dan Monitoring Beban Jam Pelajaran",
};

export const instant = false;

interface PageProps {
  searchParams: Promise<{ classId?: string }>;
}

async function AssignmentsContent({
  schoolId,
  classId,
}: {
  schoolId: string;
  classId?: string;
}) {
  const data = await getTeachingAssignmentsData(schoolId, classId);

  return (
    <TeachingAssignmentsClient
      classes={data.classes}
      subjects={data.subjects}
      teachers={data.teachers}
      initialAssignments={data.assignments}
      teacherJpLoads={data.teacherJpLoads}
      selectedClass={data.selectedClass}
      activeAcademicYear={data.activeAcademicYear}
    />
  );
}

function AssignmentsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 h-96 bg-white rounded-2xl border border-slate-200" />
        <div className="lg:col-span-4 h-96 bg-white rounded-2xl border border-slate-200" />
      </div>
    </div>
  );
}

export default async function TeachingAssignmentsPage({
  searchParams,
}: PageProps) {
  const resolvedSearchParams = await searchParams;
  const cookieStore = await cookies();
  const activeSchoolId =
    cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/dashboard" className="hover:text-slate-800 transition-colors">
          Dashboard
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Struktur Kelas Akademik</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-800 font-semibold flex items-center gap-1">
          <BookCheck className="w-3.5 h-3.5 text-blue-600" /> Penugasan Mengajar
        </span>
      </nav>

      <Suspense fallback={<AssignmentsSkeleton />}>
        <AssignmentsContent
          schoolId={activeSchoolId}
          classId={resolvedSearchParams?.classId}
        />
      </Suspense>
    </div>
  );
}
