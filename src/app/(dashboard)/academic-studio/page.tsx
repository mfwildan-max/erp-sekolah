import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getAcademicStudioContext } from "@/lib/fase4/actions";
import { AcademicStudioClient } from "@/components/academic-studio/academic-studio-client";

export const metadata = {
  title: "Academic Studio - Edupiere",
  description: "Manajemen perangkat ajar, modul ajar, RPP, LKPD, dan alur review Kepala Sekolah",
};

export const instant = false;

async function AcademicStudioContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getAcademicStudioContext(schoolId);

  return <AcademicStudioClient schoolId={schoolId} initialData={data} />;
}

function AcademicStudioSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
      <div className="h-16 bg-white rounded-2xl border border-slate-200" />
      <div className="h-96 bg-white rounded-2xl border border-slate-200" />
    </div>
  );
}

export default function AcademicStudioPage() {
  return (
    <Suspense fallback={<AcademicStudioSkeleton />}>
      <AcademicStudioContent />
    </Suspense>
  );
}
