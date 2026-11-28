import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getTeacherSelfAttendanceContext } from "@/lib/attendance/actions";
import { IzinAnakClient } from "@/components/attendance/izin-anak-client";

export const metadata = {
  title: "Izin Anak (Perizinan Siswa) - Edupiere",
};


async function IzinAnakContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getTeacherSelfAttendanceContext(schoolId);

  return (
    <IzinAnakClient
      schoolId={schoolId}
      students={data.students}
      leaveRequests={data.leaveRequests}
    />
  );
}

export default function IzinAnakPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <IzinAnakContent />
    </Suspense>
  );
}
