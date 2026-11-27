import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getTeachersData } from "@/lib/attendance/actions";
import { TeachersClient } from "@/components/master/teachers-client";

export const metadata = {
  title: "Data Pegawai & Guru - Edupiere",
  description: "Manajemen data induk guru dan tenaga kependidikan",
};

export const instant = false;

async function TeachersContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getTeachersData(schoolId);

  return <TeachersClient initialTeachers={data.teachers} schoolId={schoolId} />;
}

function TeachersSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
      <div className="h-16 bg-white rounded-2xl border border-slate-200" />
      <div className="h-96 bg-white rounded-2xl border border-slate-200" />
    </div>
  );
}

export default function TeachersPage() {
  return (
    <Suspense fallback={<TeachersSkeleton />}>
      <TeachersContent />
    </Suspense>
  );
}
