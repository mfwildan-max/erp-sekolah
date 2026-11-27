import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getAcademicYears } from "@/lib/settings/actions";
import { AcademicYearsClient } from "@/components/academic/academic-years-client";

export const metadata = {
  title: "Tahun Ajaran - Edupiere",
  description: "Manajemen tahun ajaran dan semester aktif",
};

export const instant = false;

async function AcademicYearsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const years = await getAcademicYears(schoolId);

  return <AcademicYearsClient schoolId={schoolId} initialYears={years} />;
}

export default function AcademicYearsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-4xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <AcademicYearsContent />
    </Suspense>
  );
}
