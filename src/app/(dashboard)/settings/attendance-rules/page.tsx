import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getSchoolProfile } from "@/lib/settings/actions";
import { AttendanceRulesClient } from "@/components/settings/attendance-rules-client";

export const metadata = {
  title: "Aturan Absensi - Edupiere",
  description: "Pengaturan jam masuk, toleransi keterlambatan, dan jam pulang",
};

export const instant = false;

async function AttendanceRulesContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const profile = await getSchoolProfile(schoolId);

  return <AttendanceRulesClient initialProfile={profile} />;
}

export default function AttendanceRulesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-2xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-80 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <AttendanceRulesContent />
    </Suspense>
  );
}
