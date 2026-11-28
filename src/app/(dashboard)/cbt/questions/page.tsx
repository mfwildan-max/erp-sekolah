import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getUpgradedQuestionsContext } from "@/lib/cbt/actions";
import { QuestionsClient } from "@/components/cbt/questions-client";

export const metadata = {
  title: "Bank Soal CBT - Edupiere",
  description: "Manajemen bank soal PG, Benar/Salah, Isian Singkat, Esai, RTL Arab, dan Impor CSV",
};


async function QuestionsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getUpgradedQuestionsContext(schoolId);

  return (
    <QuestionsClient
      schoolId={schoolId}
      subjects={data.subjects}
      questions={data.questions}
      stats={data.stats}
    />
  );
}

export default function CbtQuestionsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <QuestionsContent />
    </Suspense>
  );
}
