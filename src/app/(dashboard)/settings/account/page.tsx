import React, { Suspense } from "react";
import { AccountClient } from "@/components/settings/account-client";

export const metadata = {
  title: "Pengaturan Akun - Edupiere",
  description: "Ganti kata sandi dan keamanan akun pengguna",
};

export const instant = false;

export default function SettingsAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-48" />
          <div className="h-72 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <AccountClient />
    </Suspense>
  );
}
