import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getSchoolProfile } from "@/lib/settings/actions";
import { SchoolSettingsClient } from "@/components/settings/school-settings-client";

export const metadata = {
  title: "Pengaturan Sekolah - Edupiere",
  description: "Edit profil unit sekolah, pola NIS, dan kuota kapasitas",
};

export const instant = false;

async function SchoolSettingsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const profile = await getSchoolProfile(schoolId);

  return <SchoolSettingsClient initialProfile={profile} />;
}

export default function SettingsSchoolPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-3xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-96 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <SchoolSettingsContent />
    </Suspense>
  );
}
