import React, { Suspense } from "react";
import { connection } from "next/server";
import { getRaporPrintData } from "@/lib/rapor/print-actions";
import { RaporPrintClient } from "@/components/rapor/rapor-print-client";

export const metadata = {
  title: "Cetak Rapor Resmi - Edupiere",
  description: "Lembar cetak rapor resmi Kurikulum Merdeka (A4 / F4)",
};


async function RaporPrintContent({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ yearId?: string }>;
}) {
  await connection();
  const { studentId } = await params;
  const { yearId } = await searchParams;
  const data = await getRaporPrintData(studentId, yearId);

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-md w-full space-y-2">
          <h1 className="text-base font-bold text-slate-900">Data Rapor Tidak Ditemukan</h1>
          <p className="text-xs text-slate-500">
            Pastikan ID siswa valid dan data tahun ajaran tersedia.
          </p>
        </div>
      </div>
    );
  }

  return <RaporPrintClient data={data} />;
}

export default function RaporPrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ yearId?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 p-8 animate-pulse">
          <div className="max-w-[210mm] mx-auto h-[297mm] bg-white rounded-xl" />
        </div>
      }
    >
      <RaporPrintContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
