import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getGradeLevels } from "@/lib/settings/actions";
import { GradeLevelsClient } from "@/components/academic/grade-levels-client";

export const metadata = {
  title: "Tingkatan Kelas - Edupiere",
  description: "Manajemen tingkatan kelas unit sekolah",
};

export const instant = false;

async function GradeLevelsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const levels = await getGradeLevels(schoolId);

  return <GradeLevelsClient schoolId={schoolId} initialLevels={levels} />;
}

export default function GradeLevelsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-4xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <GradeLevelsContent />
    </Suspense>
  );
}
