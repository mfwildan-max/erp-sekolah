import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getUpgradedExamsContext } from "@/lib/cbt/actions";
import { ExamsClient } from "@/components/cbt/exams-client";

export const metadata = {
  title: "Paket Ujian CBT - Edupiere",
  description: "Manajemen paket ujian online, kode token, dan web link siswa",
};


async function ExamsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getUpgradedExamsContext(schoolId);

  return (
    <ExamsClient
      schoolId={schoolId}
      subjects={data.subjects}
      exams={data.exams}
    />
  );
}

export default function CbtExamsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-56 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
        </div>
      }
    >
      <ExamsContent />
    </Suspense>
  );
}
