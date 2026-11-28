import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getRaporContext } from "@/lib/fase7/actions";
import { RaporClient } from "@/components/rapor/rapor-client";

export const metadata = {
  title: "Rapor Digital - Edupiere",
  description: "Pengisian nilai rapor digital, finalisasi, dan cetak rapor siswa",
};


async function RaporContent({
  searchParams,
}: {
  searchParams: Promise<{ yearId?: string; classId?: string }>;
}) {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const params = await searchParams;
  const data = await getRaporContext(schoolId, params.yearId, params.classId);

  return <RaporClient schoolId={schoolId} initialData={data} />;
}

export default function RaporPage({
  searchParams,
}: {
  searchParams: Promise<{ yearId?: string; classId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-64" />
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
            ))}
          </div>
          <div className="h-80 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      }
    >
      <RaporContent searchParams={searchParams} />
    </Suspense>
  );
}
