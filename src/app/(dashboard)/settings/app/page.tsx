import React, { Suspense } from "react";
import { connection } from "next/server";
import { getAllTenantSchools, getAppSettings } from "@/lib/settings/app-actions";
import { AppSettingsClient } from "@/components/settings/app-settings-client";

export const metadata = {
  title: "Pengaturan Aplikasi (Platform) - Edupiere",
  description: "Pengaturan white-label aplikasi dan manajemen tenant sekolah",
};


async function AppSettingsContent() {
  await connection();
  const [appSettings, schools] = await Promise.all([
    getAppSettings(),
    getAllTenantSchools(),
  ]);

  return <AppSettingsClient initialSettings={appSettings} initialSchools={schools} />;
}

export default function AppSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-5xl animate-pulse">
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl w-64" />
          <div className="h-96 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800" />
        </div>
      }
    >
      <AppSettingsContent />
    </Suspense>
  );
}
