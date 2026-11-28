import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getPromotionContext } from "@/lib/fase7/actions";
import { PromotionClient } from "@/components/academic/promotion-client";

export const metadata = {
  title: "Kenaikan & Promosi Kelas - Edupiere",
  description: "Pemetaan kenaikan kelas siswa dan kelulusan alumni",
};


async function PromotionContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getPromotionContext(schoolId);

  return <PromotionClient schoolId={schoolId} initialData={data} />;
}

export default function ClassPromotionPage() {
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
          <div className="h-64 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      }
    >
      <PromotionContent />
    </Suspense>
  );
}
