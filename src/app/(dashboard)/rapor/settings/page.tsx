import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getRaporLayoutSettings } from "@/lib/rapor/settings-actions";
import { getSchoolProfile } from "@/lib/settings/actions";
import { RaporSettingsClient } from "@/components/rapor/rapor-settings-client";

export const metadata = {
  title: "Pengaturan Tata Letak Rapor - Edupiere",
  description: "Kustomisasi ukuran kertas, margin, kop surat, dan komponen cetak rapor",
};


async function RaporSettingsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;

  const [layoutSettings, schoolProfile] = await Promise.all([
    getRaporLayoutSettings(schoolId),
    getSchoolProfile(schoolId),
  ]);

  return (
    <RaporSettingsClient
      initialSettings={layoutSettings}
      schoolLogoUrl={schoolProfile.logo_url || null}
      schoolStampUrl={schoolProfile.stamp_url || null}
      schoolPhone={schoolProfile.phone || "(021) 720-1234"}
      principalName={schoolProfile.principal_name || "Umar Rahayu, M.Pd."}
      principalNip={schoolProfile.principal_nip || null}
    />
  );
}

export default function RaporSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-72" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-[600px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
            <div className="h-[600px] bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          </div>
        </div>
      }
    >
      <RaporSettingsContent />
    </Suspense>
  );
}
