"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { INITIAL_SCHOOLS } from "@/lib/rbac/permissions-data";

export interface WaLogItem {
  id: string;
  school_id: string;
  recipient_name: string;
  recipient_phone: string;
  event_type: string;
  message: string;
  provider: string;
  status: "Terkirim" | "Gagal" | string;
  error_message?: string | null;
  created_at: string;
}

const FALLBACK_WA_LOGS = (schoolId: string): WaLogItem[] => [
  {
    id: "20202020-0000-0000-0000-000000000001",
    school_id: schoolId,
    recipient_name: "Wali Ahmad Fauzan Pratama",
    recipient_phone: "081234560001",
    event_type: "attendance_daily",
    message:
      "[Edupiere] Assalamu'alaikum, ananda Ahmad Fauzan Pratama tercatat HADIR hari ini di Kelas 1A.",
    provider: "fonnte",
    status: "Terkirim",
    error_message: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "20202020-0000-0000-0000-000000000002",
    school_id: schoolId,
    recipient_name: "Wali Aisyah Putri Azzahra",
    recipient_phone: "081234560002",
    event_type: "finance_payment",
    message:
      "[Edupiere] Terima kasih, pembayaran SPP Bulan November 2026 sebesar Rp 450.000 telah kami terima (LUNAS).",
    provider: "fonnte",
    status: "Terkirim",
    error_message: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "20202020-0000-0000-0000-000000000003",
    school_id: schoolId,
    recipient_name: "Wali Bilal Ramadhan Hakim",
    recipient_phone: "081200009999",
    event_type: "attendance_daily",
    message:
      "[Edupiere] Informasi kehadiran: ananda Bilal Ramadhan Hakim tercatat TERLAMBAT 10 menit hari ini.",
    provider: "wablas",
    status: "Gagal",
    error_message: "Nomor WhatsApp tidak terdaftar atau token webhook belum dikonfigurasi",
    created_at: new Date().toISOString(),
  },
];

async function getTargetSchoolId(schoolId?: string): Promise<string> {
  if (schoolId) return schoolId;
  try {
    const cookieStore = await cookies();
    const val = cookieStore.get("active_school_id")?.value;
    if (val) return val;
  } catch {
    // Ignore
  }
  return INITIAL_SCHOOLS[0].id;
}

export async function getWaLogs(schoolId?: string): Promise<WaLogItem[]> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(schoolId);
  const supabase = await createClient();

  try {
    const { data } = await supabase
      .from("wa_logs")
      .select("*")
      .eq("school_id", targetSchoolId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (data && data.length > 0) return data as WaLogItem[];
  } catch {
    // Fallback
  }
  return targetSchoolId === INITIAL_SCHOOLS[0].id ? FALLBACK_WA_LOGS(targetSchoolId) : [];
}

/**
 * Mengirim notifikasi WA (siap dihubungkan ke webhook Fonnte / Wablas via WA_WEBHOOK_URL & WA_API_TOKEN)
 * serta mencatat hasilnya ke tabel public.wa_logs.
 */
export async function sendWaNotification(payload: {
  school_id?: string;
  recipient_name: string;
  recipient_phone: string;
  event_type: string;
  message: string;
  provider?: "fonnte" | "wablas";
}) {
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();
  const provider = payload.provider || (process.env.WA_PROVIDER as "fonnte" | "wablas") || "fonnte";
  const webhookUrl = process.env.WA_WEBHOOK_URL;
  const apiToken = process.env.WA_API_TOKEN;

  let status: "Terkirim" | "Gagal" = "Terkirim";
  let errorMessage: string | null = null;

  if (webhookUrl && apiToken) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: apiToken,
        },
        body: JSON.stringify({
          target: payload.recipient_phone,
          phone: payload.recipient_phone,
          message: payload.message,
        }),
      });
      if (!res.ok) {
        status = "Gagal";
        errorMessage = `HTTP ${res.status} dari gateway ${provider}`;
      }
    } catch (err: unknown) {
      status = "Gagal";
      errorMessage = err instanceof Error ? err.message : "Gagal menghubungi webhook WA";
    }
  }

  try {
    await supabase.from("wa_logs").insert({
      school_id: targetSchoolId,
      recipient_name: payload.recipient_name,
      recipient_phone: payload.recipient_phone,
      event_type: payload.event_type,
      message: payload.message,
      provider,
      status,
      error_message: errorMessage,
    });
    revalidatePath("/settings/notifications");
    return { success: true, status };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mencatat log WA",
    };
  }
}
