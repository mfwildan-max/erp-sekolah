import React, { Suspense } from "react";
import { connection } from "next/server";
import { getPublicLmsCourse } from "@/lib/lms/portal-actions";
import { StudentLmsPortal } from "@/components/lms/student-lms-portal";

export const metadata = {
  title: "Portal Belajar Siswa (LMS) - Edupiere",
  description: "Akses materi belajar digital, video pembelajaran, dan modul PDF",
};


async function PortalLmsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const data = await getPublicLmsCourse(id);

  if (!data.course) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Kursus Tidak Ditemukan
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pastikan tautan pembelajaran yang Anda buka sudah benar atau kursus telah diterbitkan oleh guru.
          </p>
        </div>
      </div>
    );
  }

  return (
    <StudentLmsPortal
      course={data.course}
      lessons={data.lessons}
      schoolName={data.schoolName}
    />
  );
}

export default function PortalLmsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 animate-pulse">
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="h-12 bg-slate-200 dark:bg-slate-800 rounded-xl w-64" />
            <div className="h-96 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
          </div>
        </div>
      }
    >
      <PortalLmsContent params={params} />
    </Suspense>
  );
}
