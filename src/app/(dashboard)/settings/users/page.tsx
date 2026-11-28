import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getSchoolStaffUsers } from "@/lib/fase9/actions";
import { UsersClient } from "@/components/settings/users-client";

export const metadata = {
  title: "Manajemen Pengguna - Edupiere",
};


async function UsersContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const users = await getSchoolStaffUsers(schoolId);

  return <UsersClient schoolId={schoolId} initialUsers={users} />;
}

export default function SettingsUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}
