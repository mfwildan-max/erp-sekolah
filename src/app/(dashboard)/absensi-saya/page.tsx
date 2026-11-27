import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getTeacherSelfAttendanceContext } from "@/lib/attendance/actions";
import { TeacherSelfAttendanceClient } from "@/components/attendance/teacher-self-attendance-client";

export const metadata = {
  title: "Absensi Saya & Persetujuan Izin - Edupiere",
  description: "Absensi mandiri guru dan manajemen persetujuan izin guru maupun siswa",
};

export const instant = false;

async function TeacherSelfAttendanceContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const data = await getTeacherSelfAttendanceContext(schoolId);

  return (
    <TeacherSelfAttendanceClient
      schoolId={schoolId}
      teachers={data.teachers}
      students={data.students}
      teacherAttendances={data.teacherAttendances}
      leaveRequests={data.leaveRequests}
    />
  );
}

function SelfAttendanceSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl w-72" />
      <div className="h-10 bg-slate-200 rounded-xl w-80" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="h-96 bg-white rounded-2xl border border-slate-200" />
        <div className="lg:col-span-2 h-96 bg-white rounded-2xl border border-slate-200" />
      </div>
    </div>
  );
}

export default function TeacherSelfAttendancePage() {
  return (
    <Suspense fallback={<SelfAttendanceSkeleton />}>
      <TeacherSelfAttendanceContent />
    </Suspense>
  );
}
