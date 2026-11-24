import React, { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { ShieldCheck, ChevronRight, Users, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RolePermissionMatrix } from "@/components/rbac/role-permission-matrix";
import { getRolesAndPermissions } from "@/lib/rbac/actions";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

export const metadata = {
  title: "Peran & Akses (RBAC) - Edupiere",
  description: "Matriks Peran dan Izin Akses Granular Multi-Tenant",
};

// Mencegah warning blocking route pada prerendering Next.js 16
export const instant = false;

async function RolesContent({ schoolId }: { schoolId: string }) {
  const { roles, permissions, rolePermissions, isSupabaseConnected, isSupabaseEmpty } =
    await getRolesAndPermissions(schoolId);

  return (
    <RolePermissionMatrix
      initialRoles={roles}
      initialPermissions={permissions}
      initialRolePermissions={rolePermissions}
      isSupabaseConnected={isSupabaseConnected}
      isSupabaseEmpty={isSupabaseEmpty}
      currentSchoolId={schoolId}
    />
  );
}

function RolesLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-20 bg-white rounded-2xl border border-slate-200 flex items-center px-6 gap-3">
        <div className="w-9 h-9 rounded-xl bg-slate-200" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-slate-200 rounded w-1/3" />
          <div className="h-3 bg-slate-100 rounded w-1/2" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 h-96 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="h-5 bg-slate-200 rounded w-1/2 mb-4" />
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-xl" />
          ))}
        </div>
        <div className="lg:col-span-8 h-96 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="h-6 bg-slate-200 rounded w-1/3" />
          <div className="h-32 bg-slate-50 rounded-xl" />
          <div className="h-32 bg-slate-50 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default async function RolesPage() {
  const cookieStore = await cookies();
  const activeSchoolId =
    cookieStore.get("active_school_id")?.value || INITIAL_SCHOOLS[0].id;

  return (
    <div className="space-y-6">
      {/* 1. Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/dashboard" className="hover:text-slate-800 transition-colors">
          Dashboard
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Setup Tenant</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-800 font-semibold flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600" /> Peran & Akses (RBAC)
        </span>
      </nav>

      {/* 2. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Peran & Akses (RBAC)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Mengambil dan mengelola izin akses granular per peran langsung dari tabel Supabase.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs gap-1.5 rounded-xl cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Penugasan Pengguna</span>
          </Button>
        </div>
      </div>

      {/* 3. Role & Permission Matrix Component wrapped in Suspense */}
      <Suspense fallback={<RolesLoadingSkeleton />}>
        <RolesContent schoolId={activeSchoolId} />
      </Suspense>
    </div>
  );
}
