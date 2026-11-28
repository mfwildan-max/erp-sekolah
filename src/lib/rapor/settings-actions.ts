"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

export interface RaporLayoutSettings {
  school_id: string;
  paper_size: "A4" | "F4";
  margin_top: number;
  margin_bottom: number;
  margin_left: number;
  margin_right: number;
  show_logo: boolean;
  logo_size: number;
  kop_foundation: string;
  kop_school_name: string;
  kop_address: string;
  report_title: string;
  show_predicate: boolean;
  show_description: boolean;
  show_attendance: boolean;
  show_homeroom_note: boolean;
  show_digital_signature: boolean;
  signer_parent_label: string;
  signer_homeroom_label: string;
  signer_principal_label: string;
  print_city: string;
  print_date_text: string;
}

export async function getRaporLayoutSettings(
  schoolId?: string
): Promise<RaporLayoutSettings> {
  await connection();
  let targetSchoolId = schoolId;
  if (!targetSchoolId) {
    try {
      const cookieStore = await cookies();
      targetSchoolId = cookieStore.get("active_school_id")?.value;
    } catch {
      // ignore
    }
  }
  if (!targetSchoolId) targetSchoolId = INITIAL_SCHOOLS[0].id;

  const refSchool =
    INITIAL_SCHOOLS.find((s) => s.id === targetSchoolId) || INITIAL_SCHOOLS[0];

  const todayFormatted = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const supabase = await createClient();

  let schoolFoundation = refSchool.foundation_name;
  let schoolName = refSchool.name;
  let schoolAddress = "Jl. Pendidikan Cendekia No. 12, Kebayoran Baru, Jakarta Selatan";
  let schoolCity = "Jakarta Selatan";

  try {
    const { data: schoolRow } = await supabase
      .from("schools")
      .select("name, foundation_name, address, city")
      .eq("id", targetSchoolId)
      .maybeSingle();

    if (schoolRow) {
      schoolName = schoolRow.name || schoolName;
      schoolFoundation = schoolRow.foundation_name || schoolFoundation;
      schoolAddress = schoolRow.address || schoolAddress;
      schoolCity = schoolRow.city || schoolCity;
    }

    const { data: row } = await supabase
      .from("rapor_settings")
      .select("*")
      .eq("school_id", targetSchoolId)
      .maybeSingle();

    if (row) {
      return {
        school_id: targetSchoolId,
        paper_size: row.paper_size === "F4" ? "F4" : "A4",
        margin_top: Number(row.margin_top ?? 15),
        margin_bottom: Number(row.margin_bottom ?? 15),
        margin_left: Number(row.margin_left ?? 15),
        margin_right: Number(row.margin_right ?? 15),
        show_logo: row.show_logo ?? true,
        logo_size: Number(row.logo_size ?? 64),
        kop_foundation: row.kop_foundation || schoolFoundation,
        kop_school_name: row.kop_school_name || schoolName,
        kop_address: row.kop_address || schoolAddress,
        report_title: row.report_title || "LAPORAN HASIL BELAJAR (RAPOR)",
        show_predicate: row.show_predicate ?? true,
        show_description: row.show_description ?? true,
        show_attendance: row.show_attendance ?? true,
        show_homeroom_note: row.show_homeroom_note ?? true,
        show_digital_signature: row.show_digital_signature ?? true,
        signer_parent_label: row.signer_parent_label || "Orang Tua / Wali",
        signer_homeroom_label: row.signer_homeroom_label || "Wali Kelas",
        signer_principal_label: row.signer_principal_label || "Kepala Sekolah",
        print_city: row.print_city || schoolCity,
        print_date_text: row.print_date_text || todayFormatted,
      };
    }
  } catch {
    // fallback below
  }

  return {
    school_id: targetSchoolId,
    paper_size: "A4",
    margin_top: 15,
    margin_bottom: 15,
    margin_left: 15,
    margin_right: 15,
    show_logo: true,
    logo_size: 64,
    kop_foundation: schoolFoundation,
    kop_school_name: schoolName,
    kop_address: schoolAddress,
    report_title: "LAPORAN HASIL BELAJAR (RAPOR)",
    show_predicate: true,
    show_description: true,
    show_attendance: true,
    show_homeroom_note: true,
    show_digital_signature: true,
    signer_parent_label: "Orang Tua / Wali",
    signer_homeroom_label: "Wali Kelas",
    signer_principal_label: "Kepala Sekolah",
    print_city: schoolCity,
    print_date_text: todayFormatted,
  };
}

export async function saveRaporLayoutSettings(
  payload: RaporLayoutSettings
): Promise<{ success: boolean; error?: string }> {
  await connection();
  const supabase = await createClient();

  const { error } = await supabase.from("rapor_settings").upsert(
    {
      school_id: payload.school_id,
      paper_size: payload.paper_size,
      margin_top: Number(payload.margin_top) || 15,
      margin_bottom: Number(payload.margin_bottom) || 15,
      margin_left: Number(payload.margin_left) || 15,
      margin_right: Number(payload.margin_right) || 15,
      show_logo: Boolean(payload.show_logo),
      logo_size: Number(payload.logo_size) || 64,
      kop_foundation: payload.kop_foundation.trim() || null,
      kop_school_name: payload.kop_school_name.trim() || null,
      kop_address: payload.kop_address.trim() || null,
      report_title: payload.report_title.trim() || "LAPORAN HASIL BELAJAR (RAPOR)",
      show_predicate: Boolean(payload.show_predicate),
      show_description: Boolean(payload.show_description),
      show_attendance: Boolean(payload.show_attendance),
      show_homeroom_note: Boolean(payload.show_homeroom_note),
      show_digital_signature: Boolean(payload.show_digital_signature),
      signer_parent_label: payload.signer_parent_label.trim() || "Orang Tua / Wali",
      signer_homeroom_label: payload.signer_homeroom_label.trim() || "Wali Kelas",
      signer_principal_label: payload.signer_principal_label.trim() || "Kepala Sekolah",
      print_city: payload.print_city.trim() || "Jakarta Selatan",
      print_date_text: payload.print_date_text.trim() || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "school_id" }
  );

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/rapor");
  revalidatePath("/rapor/settings");
  return { success: true };
}
