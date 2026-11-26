import React, { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { BookOpen, ChevronRight } from "lucide-react";
import { SubjectsClient } from "@/components/academic/subjects-client";
import { getSubjects } from "@/lib/academic/actions";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

export const metadata = {
  title: "Mata Pelajaran - Edupiere",
  description: "Kelola Mata Pelajaran, Kurikulum, dan Beban Jam Pelajaran",
};

export const instant = false;

async function SubjectsContent({ schoolId }: { schoolId: string }) {
  const subjects = await getSubjects(schoolId);
  return <SubjectsClient initialSubjects={subjects} />;
}

function SubjectsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="h-14 bg-white rounded-2xl border border-slate-200" />
      <div className="h-96 bg-white rounded-2xl border border-slate-200" />
    </div>
  );
}

export default async function SubjectsPage() {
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
          <BookOpen className="w-3.5 h-3.5 text-blue-600" /> Mata Pelajaran
        </span>
      </nav>

      <Suspense fallback={<SubjectsSkeleton />}>
        <SubjectsContent schoolId={activeSchoolId} />
      </Suspense>
    </div>
  );
}
