"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

export interface AppSettingsData {
  id: string;
  app_name: string;
  app_tagline: string;
  app_logo_url?: string | null;
  primary_color: string;
  footer_copyright: string;
}

export interface TenantSchoolRow {
  id: string;
  name: string;
  slug: string;
  code: string;
  level: string;
  foundation_name?: string | null;
  city?: string | null;
  max_students: number;
  max_teachers: number;
  is_active: boolean;
}

const DEFAULT_APP_SETTINGS: AppSettingsData = {
  id: "00000000-0000-0000-0000-000000000001",
  app_name: "Edupiere",
  app_tagline: "Sistem Manajemen Sekolah Modern",
  app_logo_url: null,
  primary_color: "#2563eb",
  footer_copyright: "© 2026 Edupiere. All rights reserved.",
};

export async function getAppSettings(): Promise<AppSettingsData> {
  await connection();
  const supabase = await createClient();

  try {
    const { data } = await supabase
      .from("app_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (data) {
      return {
        id: data.id,
        app_name: data.app_name || DEFAULT_APP_SETTINGS.app_name,
        app_tagline: data.app_tagline || DEFAULT_APP_SETTINGS.app_tagline,
        app_logo_url: data.app_logo_url || null,
        primary_color: data.primary_color || DEFAULT_APP_SETTINGS.primary_color,
        footer_copyright: data.footer_copyright || DEFAULT_APP_SETTINGS.footer_copyright,
      };
    }
  } catch {
    // fallback
  }
  return DEFAULT_APP_SETTINGS;
}

export async function saveAppSettings(payload: {
  id?: string;
  app_name: string;
  app_tagline: string;
  app_logo_url?: string | null;
  primary_color: string;
  footer_copyright: string;
}): Promise<{ success: boolean; error?: string }> {
  await connection();
  const supabase = await createClient();
  const targetId = payload.id || DEFAULT_APP_SETTINGS.id;

  const { error } = await supabase.from("app_settings").upsert(
    {
      id: targetId,
      app_name: payload.app_name.trim() || "Edupiere",
      app_tagline: payload.app_tagline.trim() || "Sistem Manajemen Sekolah Modern",
      app_logo_url: payload.app_logo_url || null,
      primary_color: payload.primary_color || "#2563eb",
      footer_copyright: payload.footer_copyright.trim() || "© 2026 Edupiere. All rights reserved.",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/settings/app");
  revalidatePath("/login");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function getAllTenantSchools(): Promise<TenantSchoolRow[]> {
  await connection();
  const supabase = await createClient();

  try {
    const { data } = await supabase
      .from("schools")
      .select("id, name, slug, code, level, foundation_name, city, max_students, max_teachers, is_active")
      .order("created_at", { ascending: true });

    if (data && data.length > 0) {
      return data.map((s: any) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        code: s.code,
        level: s.level || "SD",
        foundation_name: s.foundation_name || "Yayasan Pendidikan Cendekia Mulia",
        city: s.city || "Jakarta Selatan",
        max_students: Number(s.max_students) || 500,
        max_teachers: Number(s.max_teachers) || 100,
        is_active: s.is_active ?? true,
      }));
    }
  } catch {
    // fallback
  }

  return INITIAL_SCHOOLS.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    code: s.code,
    level: s.level,
    foundation_name: s.foundation_name,
    city: "Jakarta Selatan",
    max_students: 500,
    max_teachers: 100,
    is_active: true,
  }));
}

export async function createTenantSchool(payload: {
  name: string;
  code: string;
  slug: string;
  level: string;
  foundation_name?: string;
  city?: string;
  max_students: number;
  max_teachers: number;
}): Promise<{ success: boolean; error?: string }> {
  await connection();
  const supabase = await createClient();

  const cleanSlug = payload.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!payload.name.trim() || !cleanSlug || !payload.code.trim()) {
    return { success: false, error: "Nama sekolah, kode unit, dan slug wajib diisi." };
  }

  const { error } = await supabase.from("schools").insert({
    name: payload.name.trim(),
    code: payload.code.trim().toUpperCase(),
    slug: cleanSlug,
    level: payload.level || "SD",
    foundation_name: payload.foundation_name?.trim() || "Yayasan Pendidikan Cendekia Mulia",
    city: payload.city?.trim() || "Jakarta Selatan",
    max_students: Number(payload.max_students) || 500,
    max_teachers: Number(payload.max_teachers) || 100,
    is_active: true,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/settings/app");
  return { success: true };
}

export async function updateTenantSchool(payload: {
  id: string;
  is_active: boolean;
  max_students: number;
  max_teachers: number;
}): Promise<{ success: boolean; error?: string }> {
  await connection();
  const supabase = await createClient();

  const { error } = await supabase
    .from("schools")
    .update({
      is_active: payload.is_active,
      max_students: Number(payload.max_students) || 500,
      max_teachers: Number(payload.max_teachers) || 100,
    })
    .eq("id", payload.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/settings/app");
  return { success: true };
}
