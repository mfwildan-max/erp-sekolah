"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS, School } from "@/lib/rbac/permissions-data";
import { PpdbWave } from "@/lib/fase5/types";

export interface PublicPpdbContext {
  school: School | null;
  waves: PpdbWave[];
}

export async function getPublicSchoolBySlug(schoolSlug: string): Promise<PublicPpdbContext> {
  await connection();
  const supabase = await createClient();

  try {
    const { data: schoolRow } = await supabase
      .from("schools")
      .select("id, name, slug, code, level, foundation_name")
      .eq("slug", schoolSlug)
      .maybeSingle();

    const matchedSchool =
      (schoolRow as School | null) ||
      INITIAL_SCHOOLS.find((s) => s.slug === schoolSlug) ||
      null;

    if (!matchedSchool) {
      return { school: null, waves: [] };
    }

    const { data: waves } = await supabase
      .from("ppdb_waves")
      .select("*")
      .eq("school_id", matchedSchool.id)
      .eq("is_active", true)
      .order("start_date", { ascending: true });

    const fallbackWaves: PpdbWave[] = [
      {
        id: "wave-demo-1",
        school_id: matchedSchool.id,
        name: "Gelombang 1 — Jalur Reguler 2026/2027",
        start_date: "2026-01-01",
        end_date: "2026-06-30",
        registration_fee: 250000,
        quota: 100,
        is_active: true,
      },
    ];

    return {
      school: matchedSchool,
      waves: waves && waves.length > 0 ? (waves as PpdbWave[]) : fallbackWaves,
    };
  } catch {
    const matchedSchool = INITIAL_SCHOOLS.find((s) => s.slug === schoolSlug) || null;
    return {
      school: matchedSchool,
      waves: matchedSchool
        ? [
            {
              id: "wave-demo-1",
              school_id: matchedSchool.id,
              name: "Gelombang 1 — Jalur Reguler 2026/2027",
              start_date: "2026-01-01",
              end_date: "2026-06-30",
              registration_fee: 250000,
              quota: 100,
              is_active: true,
            },
          ]
        : [],
    };
  }
}

export async function submitPublicPpdbRegistration(payload: {
  school_id: string;
  wave_id?: string | null;
  full_name: string;
  nisn?: string;
  gender: "L" | "P";
  birth_place?: string;
  birth_date?: string;
  origin_school?: string;
  parent_name: string;
  parent_phone: string;
  email?: string;
  address?: string;
}): Promise<{
  success: boolean;
  registrationNumber?: string;
  error?: string;
}> {
  await connection();
  const supabase = await createClient();

  if (!payload.full_name.trim() || !payload.parent_name.trim() || !payload.parent_phone.trim()) {
    return { success: false, error: "Nama lengkap calon siswa, nama wali, dan nomor WhatsApp wajib diisi." };
  }

  const now = new Date();
  const year = now.getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const registrationNumber = `PPDB-${year}-${rand}`;

  try {
    const cleanWaveId = payload.wave_id && !payload.wave_id.startsWith("wave-demo") ? payload.wave_id : null;

    const { error } = await supabase.from("ppdb_applicants").insert({
      school_id: payload.school_id,
      wave_id: cleanWaveId,
      registration_number: registrationNumber,
      full_name: payload.full_name.trim(),
      nisn: payload.nisn?.trim() || null,
      gender: payload.gender,
      birth_place: payload.birth_place?.trim() || null,
      birth_date: payload.birth_date || null,
      origin_school: payload.origin_school?.trim() || null,
      parent_name: payload.parent_name.trim(),
      parent_phone: payload.parent_phone.trim(),
      email: payload.email?.trim() || null,
      address: payload.address?.trim() || null,
      document_status: "pending",
      payment_status: "unpaid",
    });

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath("/ppdb");
    return { success: true, registrationNumber };
  } catch (err: any) {
    return { success: false, error: err?.message || "Gagal menyimpan pendaftaran." };
  }
}
