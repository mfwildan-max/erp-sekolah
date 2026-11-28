import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getMengajarContext } from "@/lib/fase8/actions";
import { MengajarClient } from "@/components/teaching/mengajar-client";

export const metadata = {
  title: "Jadwal Mengajar & Jurnal - Edupiere",
};


async function MengajarContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getMengajarContext(schoolId);

  return (
    <MengajarClient
      schoolId={schoolId}
      teachers={data.teachers}
      classes={data.classes}
      subjects={data.subjects}
      schedules={data.schedules}
      journals={data.journals}
    />
  );
}

export default function MengajarPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <MengajarContent />
    </Suspense>
  );
}
