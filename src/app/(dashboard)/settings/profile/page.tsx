import React, { Suspense } from "react";
import { ProfileClient } from "@/components/settings/profile-client";

export const metadata = {
  title: "Profil Pengguna - Edupiere",
  description: "Kelola nama dan email akun pengguna yang sedang login",
};

export const instant = false;

export default function SettingsProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-2xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-48" />
          <div className="h-72 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <ProfileClient />
    </Suspense>
  );
}
