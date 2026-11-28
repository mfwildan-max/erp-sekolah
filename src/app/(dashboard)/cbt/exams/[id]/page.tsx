import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getExamManageContext } from "@/lib/cbt/actions";
import { ExamManageClient } from "@/components/cbt/exam-manage-client";

export const metadata = {
  title: "Kelola Paket Ujian - Edupiere",
};


async function ExamManageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const { id } = await params;
  const data = await getExamManageContext(id, schoolId);

  if (!data.exam) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Paket ujian tidak ditemukan.
      </div>
    );
  }

  return (
    <ExamManageClient
      exam={data.exam}
      allQuestions={data.allQuestions}
      initialSelectedIds={data.selectedQuestionIds}
      attempts={data.attempts}
      answersByAttempt={data.answersByAttempt}
    />
  );
}

export default function ExamManagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-72 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <ExamManageContent params={params} />
    </Suspense>
  );
}
