import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getLessonSlots } from "@/lib/fase7/actions";
import { LessonSlotsClient } from "@/components/teaching/lesson-slots-client";

export const metadata = {
  title: "Jam Pelajaran - Edupiere",
  description: "Pengaturan slot jam pelajaran dan istirahat Senin hingga Sabtu",
};


async function LessonSlotsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const slots = await getLessonSlots(schoolId);

  return <LessonSlotsClient schoolId={schoolId} initialSlots={slots} />;
}

export default function LessonSlotsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-4xl animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-64" />
          <div className="h-64 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      }
    >
      <LessonSlotsContent />
    </Suspense>
  );
}
