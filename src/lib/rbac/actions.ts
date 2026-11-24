"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  INITIAL_ROLES,
  INITIAL_PERMISSIONS,
  DEFAULT_ROLE_PERMISSIONS,
  INITIAL_SCHOOLS,
  Role,
  Permission,
} from "./permissions-data";

export interface RolePermissionsData {
  roles: Role[];
  permissions: Permission[];
  rolePermissions: Record<string, string[]>;
  isSupabaseConnected: boolean;
  isSupabaseEmpty: boolean;
}

export async function getRolesAndPermissions(schoolId?: string): Promise<RolePermissionsData> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isPlaceholder = !supabaseUrl || supabaseUrl.includes("your-project.supabase.co");

  // Tentukan unit sekolah target dari argumen atau cookie
  let targetSchoolId = schoolId;
  if (!targetSchoolId) {
    try {
      const cookieStore = await cookies();
      targetSchoolId = cookieStore.get("active_school_id")?.value;
    } catch {
      // Abaikan jika dipanggil di luar konteks request
    }
  }
  if (!targetSchoolId) {
    targetSchoolId = INITIAL_SCHOOLS[0].id;
  }

  if (isPlaceholder) {
    return {
      roles: INITIAL_ROLES,
      permissions: INITIAL_PERMISSIONS,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      isSupabaseConnected: false,
      isSupabaseEmpty: false,
    };
  }

  try {
    const supabase = await createClient();

    // 1. Ambil data roles dari Supabase
    // Filter agar hanya peran milik unit sekolah yang dipilih ATAU peran Super Admin Yayasan (school_id is null)
    let rolesQuery = supabase
      .from("roles")
      .select("*")
      .order("level", { ascending: false });

    if (targetSchoolId) {
      rolesQuery = rolesQuery.or(`school_id.eq.${targetSchoolId},school_id.is.null`);
    }

    const { data: dbRolesRaw, error: rolesError } = await rolesQuery;

    // 2. Ambil data permissions dari Supabase
    const { data: dbPermissions, error: permsError } = await supabase
      .from("permissions")
      .select("*")
      .order("module", { ascending: true });

    if (rolesError || permsError) {
      console.warn("Supabase query error:", {
        rolesError,
        permsError,
      });
      return {
        roles: INITIAL_ROLES,
        permissions: INITIAL_PERMISSIONS,
        rolePermissions: DEFAULT_ROLE_PERMISSIONS,
        isSupabaseConnected: false,
        isSupabaseEmpty: false,
      };
    }

    // Jika tabel ada tapi belum ada baris data (masih 0 rows)
    if (!dbRolesRaw || dbRolesRaw.length === 0) {
      return {
        roles: [],
        permissions: [],
        rolePermissions: {},
        isSupabaseConnected: true,
        isSupabaseEmpty: true,
      };
    }

    // Filter presisi: Peran milik unit sekolah aktif DITAMBAH Super Admin Yayasan (school_id IS NULL)
    const filteredRolesRaw = dbRolesRaw.filter((r: any) => {
      if (r.school_id === targetSchoolId) return true;
      if (!r.school_id) {
        // Hanya Super Admin Yayasan (Level 100 / superadmin)
        return r.level === 100 || r.name?.toLowerCase().includes("superadmin");
      }
      return false;
    });

    const mapping: Record<string, string[]> = {};
    const formattedRoles: Role[] = filteredRolesRaw.map((r: any) => {
      mapping[r.id] = [];
      return {
        id: r.id,
        name: r.name,
        display_name: r.display_name || r.name,
        level: r.level || 0,
        description: r.description || "",
        is_system: r.is_system || false,
      };
    });

    // 3. Ambil data role_permissions untuk roles yang sudah difilter
    const activeRoleIds = formattedRoles.map((r) => r.id);
    if (activeRoleIds.length > 0) {
      const { data: dbRolePerms } = await supabase
        .from("role_permissions")
        .select("role_id, permission_id")
        .in("role_id", activeRoleIds);

      if (dbRolePerms) {
        dbRolePerms.forEach((rp: any) => {
          if (!mapping[rp.role_id]) mapping[rp.role_id] = [];
          mapping[rp.role_id].push(rp.permission_id);
        });
      }
    }

    return {
      roles: formattedRoles,
      permissions: (dbPermissions as Permission[]) || [],
      rolePermissions: mapping,
      isSupabaseConnected: true,
      isSupabaseEmpty: false,
    };
  } catch (err) {
    console.error("Error reading roles & permissions from Supabase:", err);
    return {
      roles: INITIAL_ROLES,
      permissions: INITIAL_PERMISSIONS,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      isSupabaseConnected: false,
      isSupabaseEmpty: false,
    };
  }
}

export async function saveRolePermissions(
  roleId: string,
  permissionIds: string[]
): Promise<{ success: boolean; message: string; isSupabaseConnected: boolean }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isPlaceholder = !supabaseUrl || supabaseUrl.includes("your-project.supabase.co");

  if (isPlaceholder) {
    return {
      success: true,
      message: "Izin berhasil diperbarui (Disimpan dalam mode demo / sesi aktif)",
      isSupabaseConnected: false,
    };
  }

  try {
    const supabase = await createClient();

    // 1. Hapus izin lama peran ini langsung di Supabase
    const { error: deleteError } = await supabase
      .from("role_permissions")
      .delete()
      .eq("role_id", roleId);

    if (deleteError) {
      throw deleteError;
    }

    // 2. Masukkan izin baru langsung ke Supabase
    if (permissionIds.length > 0) {
      const rows = permissionIds.map((pId) => ({
        role_id: roleId,
        permission_id: pId,
      }));

      const { error: insertError } = await supabase
        .from("role_permissions")
        .insert(rows);

      if (insertError) {
        throw insertError;
      }
    }

    return {
      success: true,
      message: "Izin berhasil disimpan langsung ke database Supabase (tabel role_permissions)",
      isSupabaseConnected: true,
    };
  } catch (err: any) {
    console.error("Gagal menyimpan izin ke Supabase:", err);
    let msg = err.message || "Gagal memperbarui izin ke Supabase";
    if (msg.includes("violates row-level security policy")) {
      msg = "Penyimpanan ditolak oleh Row Level Security (RLS) Supabase. Pastikan kebijakan RLS pada tabel role_permissions telah diaktifkan.";
    }
    return {
      success: false,
      message: msg,
      isSupabaseConnected: true,
    };
  }
}
