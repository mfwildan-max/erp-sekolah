import React, { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";
import { getSchoolMenus } from "@/lib/settings/actions";
import { MenusClient } from "@/components/settings/menus-client";

export const metadata = {
  title: "Kelola Menu - Edupiere",
  description: "Pengaturan aktivasi menu navigasi per unit sekolah",
};

export const instant = false;

async function MenusContent() {
  await connection();
  const cookieStore = await cookies();
  const schoolId = cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;
  const menus = await getSchoolMenus(schoolId);

  return <MenusClient initialMenus={menus} />;
}

export default function SettingsMenusPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 max-w-4xl animate-pulse">
          <div className="h-10 bg-slate-200 rounded-xl w-64" />
          <div className="h-96 bg-white rounded-2xl border border-slate-200" />
        </div>
      }
    >
      <MenusContent />
    </Suspense>
  );
}
