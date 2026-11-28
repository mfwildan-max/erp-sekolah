import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getLmsCourseDetail } from "@/lib/fase8/actions";
import { getLmsCourseManageExtra } from "@/lib/lms/portal-actions";
import { LmsDetailClient } from "@/components/lms/lms-detail-client";

export const metadata = {
  title: "Detail Kursus LMS - Edupiere",
};


async function LmsDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const { id } = await params;
  const data = await getLmsCourseDetail(id, schoolId);

  if (!data.course) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Kursus tidak ditemukan.
      </div>
    );
  }

  const extra = await getLmsCourseManageExtra(
    id,
    schoolId,
    data.lessons.length,
    data.enrollments
  );

  return (
    <LmsDetailClient
      course={data.course}
      lessons={data.lessons}
      enrollments={data.enrollments}
      students={data.students}
      classes={extra.classes}
      progressRows={extra.progressRows}
    />
  );
}

export default function LmsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-64" />
          <div className="h-64 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      }
    >
      <LmsDetailContent params={params} />
    </Suspense>
  );
}
