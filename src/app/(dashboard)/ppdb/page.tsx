import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getPpdbContext } from "@/lib/fase5/actions";
import { PpdbClient } from "@/components/ppdb/ppdb-client";

export const metadata = {
  title: "PPDB Online - Edupiere",
  description: "Setup gelombang pendaftaran dan verifikasi calon peserta didik baru",
};


async function PpdbContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const schoolSlug =
    INITIAL_SCHOOLS.find((s) => s.id === schoolId)?.slug || INITIAL_SCHOOLS[0].slug;
  const data = await getPpdbContext(schoolId);

  return <PpdbClient schoolId={schoolId} schoolSlug={schoolSlug} initialData={data} />;
}

function PpdbSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
      <div className="h-96 bg-white rounded-2xl border border-slate-200" />
    </div>
  );
}

export default function PpdbPage() {
  return (
    <Suspense fallback={<PpdbSkeleton />}>
      <PpdbContent />
    </Suspense>
  );
}
