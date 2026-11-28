import React, { Suspense } from "react";
import { connection } from "next/server";
import { getPublicExamByCode } from "@/lib/cbt/actions";
import { StudentExamPortal } from "@/components/cbt/student-exam-portal";

export const metadata = {
  title: "Ruang Ujian CBT Siswa - Edupiere",
};


async function ExamPortalContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await connection();
  const { code } = await params;
  const data = await getPublicExamByCode(code);

  if (!data.exam) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center space-y-2 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Link Ujian Tidak Ditemukan</h1>
          <p className="text-xs text-slate-500">
            Kode ujian <span className="font-mono font-bold">{code}</span> tidak valid atau sudah dihapus.
          </p>
        </div>
      </main>
    );
  }

  return <StudentExamPortal exam={data.exam} questions={data.questions} />;
}

export default function PublicStudentExamPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="w-64 h-12 bg-slate-200 rounded-xl animate-pulse" />
        </div>
      }
    >
      <ExamPortalContent params={params} />
    </Suspense>
  );
}
