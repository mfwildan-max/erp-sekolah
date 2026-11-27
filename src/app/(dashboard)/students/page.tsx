import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getStudentsData } from "@/lib/attendance/actions";
import { StudentsClient } from "@/components/master/students-client";

export const metadata = {
  title: "Data Siswa - Edupiere",
  description: "Manajemen data induk siswa dan penempatan rombongan belajar",
};

export const instant = false;

async function StudentsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getStudentsData(schoolId);

  return (
    <StudentsClient
      initialStudents={data.students}
      classes={data.classes}
      cohorts={data.cohorts}
      schoolId={schoolId}
    />
  );
}

function StudentsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-white rounded-2xl border border-slate-200" />
        ))}
      </div>
      <div className="h-16 bg-white rounded-2xl border border-slate-200" />
      <div className="h-96 bg-white rounded-2xl border border-slate-200" />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={<StudentsSkeleton />}>
      <StudentsContent />
    </Suspense>
  );
}
