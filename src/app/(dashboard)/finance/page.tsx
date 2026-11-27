import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getFinanceContext } from "@/lib/fase5/actions";
import { FinanceClient } from "@/components/finance/finance-client";

export const metadata = {
  title: "Keuangan & SPP - Edupiere",
  description: "Manajemen tagihan SPP, Daftar Ulang, PPDB, dan pencatatan pembayaran",
};

export const instant = false;

async function FinanceContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getFinanceContext(schoolId);

  return <FinanceClient schoolId={schoolId} initialData={data} />;
}

export default function FinancePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
          <div className="h-80 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <FinanceContent />
    </Suspense>
  );
}
