import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getTahsinContext } from "@/lib/fase8/actions";
import { TahsinClient } from "@/components/tahsin/tahsin-client";

export const metadata = {
  title: "Pembinaan Tahsin - Edupiere",
  description: "Pencatatan jilid, halaman, dan kelancaran bacaan Al-Qur'an santri",
};


async function TahsinContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getTahsinContext(schoolId);

  return (
    <TahsinClient
      schoolId={schoolId}
      students={data.students}
      teachers={data.teachers}
      records={data.records}
    />
  );
}

export default function TahsinPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <TahsinContent />
    </Suspense>
  );
}
