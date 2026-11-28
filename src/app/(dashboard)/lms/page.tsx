import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getLmsContext } from "@/lib/fase8/actions";
import { getLmsGuideStatus } from "@/lib/lms/portal-actions";
import { LmsClient } from "@/components/lms/lms-client";

export const metadata = {
  title: "Pembelajaran Digital (LMS) - Edupiere",
  description: "Manajemen kursus online, bab materi, dan peserta didik",
};


async function LmsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const [data, guideStatus] = await Promise.all([
    getLmsContext(schoolId),
    getLmsGuideStatus(schoolId),
  ]);

  return (
    <LmsClient
      schoolId={schoolId}
      courses={data.courses}
      subjects={data.subjects}
      teachers={data.teachers}
      kpi={data.kpi}
      guideStatus={guideStatus}
    />
  );
}

export default function LmsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-64" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
          <div className="h-64 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      }
    >
      <LmsContent />
    </Suspense>
  );
}
