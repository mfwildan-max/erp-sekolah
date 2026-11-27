import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getStudentAttendanceContext } from "@/lib/attendance/actions";
import { StudentAttendanceClient } from "@/components/attendance/student-attendance-client";

export const metadata = {
  title: "Absensi Siswa - Edupiere",
  description: "Pencatatan kehadiran harian siswa per rombel",
};

export const instant = false;

async function StudentAttendanceContent({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; date?: string }>;
}) {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const params = await searchParams;
  const data = await getStudentAttendanceContext(schoolId, params.classId, params.date);

  return (
    <StudentAttendanceClient
      schoolId={schoolId}
      academicYears={data.academicYears}
      activeAcademicYear={data.activeAcademicYear}
      classes={data.classes}
      selectedClassId={data.selectedClassId}
      date={data.date}
      students={data.students}
      initialAttendances={data.attendances}
    />
  );
}

function AttendanceSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-64" />
      <div className="h-24 bg-white rounded-2xl border border-slate-200" />
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-12 bg-white rounded-xl border border-slate-200" />
        ))}
      </div>
      <div className="h-96 bg-white rounded-2xl border border-slate-200" />
    </div>
  );
}

export default function StudentAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ classId?: string; date?: string }>;
}) {
  return (
    <Suspense fallback={<AttendanceSkeleton />}>
      <StudentAttendanceContent searchParams={searchParams} />
    </Suspense>
  );
}
