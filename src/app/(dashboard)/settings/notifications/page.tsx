import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getWaLogs } from "@/lib/notifications/wa";
import { getSchoolNotificationSettings } from "@/lib/fase9/actions";
import { NotificationsClient } from "@/components/settings/notifications-client";

export const metadata = {
  title: "Pengaturan & Riwayat Notifikasi - Edupiere",
  description: "Konfigurasi Email Brevo, WhatsApp Gateway, dan log pengiriman",
};


async function NotificationsContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const [logs, settings] = await Promise.all([
    getWaLogs(schoolId),
    getSchoolNotificationSettings(schoolId),
  ]);

  return (
    <NotificationsClient
      schoolId={schoolId}
      initialLogs={logs}
      initialSettings={settings}
    />
  );
}

export default function SettingsNotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <NotificationsContent />
    </Suspense>
  );
}
