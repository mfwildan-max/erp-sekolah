import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getReportsSummary } from "@/lib/fase8/actions";
import { ReportsClient } from "@/components/reports/reports-client";

export const metadata = {
  title: "Pusat Laporan Operasional - Edupiere",
};


async function ReportsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getReportsSummary(schoolId);

  return <ReportsClient data={data} />;
}

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-72 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <ReportsContent />
    </Suspense>
  );
}
