import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getTahfidzContext } from "@/lib/fase4/actions";
import { TahfidzClient } from "@/components/tahfidz/tahfidz-client";

export const metadata = {
  title: "Halaqoh & Tahfidz - Edupiere",
  description: "Monitoring setoran hafalan Al-Qur'an dan kelompok halaqoh santri",
};

export const instant = false;

async function TahfidzContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getTahfidzContext(schoolId);

  return <TahfidzClient schoolId={schoolId} initialData={data} />;
}

function TahfidzSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
      <div className="h-16 bg-white rounded-2xl border border-slate-200" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-48 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
    </div>
  );
}

export default function TahfidzPage() {
  return (
    <Suspense fallback={<TahfidzSkeleton />}>
      <TahfidzContent />
    </Suspense>
  );
}
