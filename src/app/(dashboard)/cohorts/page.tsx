import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getCohorts } from "@/lib/settings/actions";
import { CohortsClient } from "@/components/academic/cohorts-client";

export const metadata = {
  title: "Angkatan (Batch) - Edupiere",
  description: "Manajemen angkatan dan tahun masuk siswa",
};

export const instant = false;

async function CohortsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const cohorts = await getCohorts(schoolId);

  return <CohortsClient schoolId={schoolId} initialCohorts={cohorts} />;
}

export default function CohortsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-3xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <CohortsContent />
    </Suspense>
  );
}
