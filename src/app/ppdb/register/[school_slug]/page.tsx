import React, { Suspense } from "react";
import { connection } from "next/server";
import { getPublicSchoolBySlug } from "@/lib/ppdb/public-actions";
import { PublicPpdbForm } from "@/components/ppdb/public-ppdb-form";

export const metadata = {
  title: "Pendaftaran PPDB Online - Edupiere",
  description: "Formulir pendaftaran calon peserta didik baru secara daring",
};


async function PublicPpdbContent({
  params,
}: {
  params: Promise<{ school_slug: string }>;
}) {
  await connection();
  const { school_slug } = await params;
  const data = await getPublicSchoolBySlug(school_slug);

  if (!data.school) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Unit Sekolah Tidak Ditemukan
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Link pendaftaran PPDB untuk unit sekolah <span className="font-mono">{school_slug}</span> tidak tersedia.
          </p>
        </div>
      </div>
    );
  }

  return <PublicPpdbForm school={data.school} waves={data.waves} />;
}

export default function PublicPpdbRegisterPage({
  params,
}: {
  params: Promise<{ school_slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 animate-pulse">
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="h-24 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
            <div className="h-96 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
          </div>
        </div>
      }
    >
      <PublicPpdbContent params={params} />
    </Suspense>
  );
}
