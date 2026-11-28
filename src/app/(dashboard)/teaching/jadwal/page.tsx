import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getScheduleContext } from "@/lib/fase7/actions";
import { ScheduleClient } from "@/components/teaching/schedule-client";

export const metadata = {
  title: "Jadwal Pelajaran - Edupiere",
  description: "Matriks jadwal pelajaran kelas dan deteksi bentrok guru",
};


async function ScheduleContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getScheduleContext(schoolId);

  return <ScheduleClient schoolId={schoolId} initialData={data} />;
}

export default function SchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-64" />
          <div className="h-96 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      }
    >
      <ScheduleContent />
    </Suspense>
  );
}
