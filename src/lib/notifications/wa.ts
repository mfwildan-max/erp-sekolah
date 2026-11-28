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
  status: "Terkirim" | "Gagal" | "Simulasi / Token Kosong" | string;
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
 * Mengirim notifikasi WhatsApp nyata melalui konfigurasi `school_notification_settings`
 * (Fonnte via FormData atau Wablas via JSON) dan mencatat hasilnya ke tabel `wa_logs`.
 */
export async function sendWaNotification(payload: {
  school_id?: string;
  recipient_name: string;
  recipient_phone: string;
  event_type: string;
  message: string;
  provider?: "fonnte" | "wablas" | string;
}): Promise<{
  success: boolean;
  status?: string;
  errorMessage?: string | null;
  error?: string;
}> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  let provider = payload.provider || process.env.WA_PROVIDER || "fonnte";
  let webhookUrl = process.env.WA_WEBHOOK_URL || "";
  let apiToken = process.env.WA_API_TOKEN || "";
  let targetPhone = payload.recipient_phone.trim();

  try {
    const { data: cfg } = await supabase
      .from("school_notification_settings")
      .select("wa_provider, wa_webhook_url, wa_api_token, admin_wa")
      .eq("school_id", targetSchoolId)
      .maybeSingle();

    if (cfg) {
      if (cfg.wa_provider) provider = cfg.wa_provider;
      if (cfg.wa_webhook_url) webhookUrl = cfg.wa_webhook_url;
      if (cfg.wa_api_token) apiToken = cfg.wa_api_token;
      if (!targetPhone && cfg.admin_wa) targetPhone = cfg.admin_wa;
    }
  } catch {
    // Gunakan fallback env
  }

  let status: "Terkirim" | "Gagal" | "Simulasi / Token Kosong" = "Simulasi / Token Kosong";
  let errorMessage: string | null = null;

  if (!apiToken.trim()) {
    status = "Simulasi / Token Kosong";
    errorMessage = "API Token WA belum diisi di Pengaturan Gateway Sekolah.";
  } else if (!targetPhone) {
    status = "Gagal";
    errorMessage = "Nomor WhatsApp tujuan kosong.";
  } else if (provider.toLowerCase() === "fonnte") {
    const endpoint = webhookUrl.trim() || "https://api.fonnte.com/send";
    try {
      const formData = new FormData();
      formData.append("target", targetPhone);
      formData.append("message", payload.message);

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: apiToken.trim(),
        },
        body: formData,
      });

      const json = await res.json().catch(() => null);
      if (res.ok && json && json.status === true) {
        status = "Terkirim";
        errorMessage = null;
      } else {
        status = "Gagal";
        errorMessage =
          json?.reason ||
          json?.detail ||
          json?.message ||
          `HTTP ${res.status} dari Fonnte`;
      }
    } catch (err: unknown) {
      status = "Gagal";
      errorMessage = err instanceof Error ? err.message : "Gagal menghubungi API Fonnte";
    }
  } else {
    const endpoint = webhookUrl.trim() || "https://solo.wablas.com/api/send-message";
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: apiToken.trim(),
        },
        body: JSON.stringify({
          phone: targetPhone,
          target: targetPhone,
          message: payload.message,
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && (!json || json.status !== false)) {
        status = "Terkirim";
        errorMessage = null;
      } else {
        status = "Gagal";
        errorMessage =
          json?.message || json?.reason || `HTTP ${res.status} dari gateway ${provider}`;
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
      recipient_phone: targetPhone || "-",
      event_type: payload.event_type,
      message: payload.message,
      provider,
      status,
      error_message: errorMessage,
    });
    revalidatePath("/settings/notifications");
    return { success: status === "Terkirim", status, errorMessage };
  } catch (err: unknown) {
    return {
      success: false,
      status,
      errorMessage,
      error: err instanceof Error ? err.message : "Gagal mencatat log WA",
    };
  }
}

/**
 * Mengirim email tes nyata via Brevo SMTP API (`https://api.brevo.com/v3/smtp/email`)
 * menggunakan konfigurasi `school_notification_settings` sekolah aktif.
 */
export async function sendTestEmailNotification(payload: {
  school_id?: string;
  to_email?: string;
  subject?: string;
  message?: string;
}): Promise<{ success: boolean; message: string }> {
  await connection();
  const targetSchoolId = await getTargetSchoolId(payload.school_id);
  const supabase = await createClient();

  let apiKey = process.env.BREVO_API_KEY || "";
  let senderEmail = process.env.BREVO_SENDER_EMAIL || "";
  let adminEmail = "";

  try {
    const { data: cfg } = await supabase
      .from("school_notification_settings")
      .select("admin_email, brevo_api_key, brevo_sender_email")
      .eq("school_id", targetSchoolId)
      .maybeSingle();

    if (cfg) {
      if (cfg.brevo_api_key) apiKey = cfg.brevo_api_key;
      if (cfg.brevo_sender_email) senderEmail = cfg.brevo_sender_email;
      if (cfg.admin_email) adminEmail = cfg.admin_email;
    }
  } catch {
    // ignore
  }

  const targetEmail = (payload.to_email || adminEmail).trim();
  if (!apiKey.trim()) {
    return {
      success: false,
      message: "Brevo API Key belum diisi pada form Konfigurasi Email Kustom (Brevo).",
    };
  }
  if (!senderEmail.trim()) {
    return {
      success: false,
      message: "Email Pengirim (Sender Email) Brevo wajib diisi dan terverifikasi di Brevo.",
    };
  }
  if (!targetEmail) {
    return {
      success: false,
      message: "Email tujuan (Admin Email) belum diisi.",
    };
  }

  const subject = payload.subject?.trim() || "Tes Notifikasi Email ERP Sekolah";
  const bodyText =
    payload.message?.trim() ||
    "Ini adalah email uji coba dari sistem notifikasi sekolah menggunakan Brevo API.";

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey.trim(),
      },
      body: JSON.stringify({
        sender: { email: senderEmail.trim() },
        to: [{ email: targetEmail }],
        subject,
        htmlContent: `<div style="font-family:sans-serif;line-height:1.6"><h3>${subject}</h3><p>${bodyText}</p><hr/><small>Dikirim otomatis oleh Sistem Notifikasi Sekolah</small></div>`,
      }),
    });

    const json = await res.json().catch(() => null);
    if (res.ok) {
      return {
        success: true,
        message: `Email berhasil dikirim ke ${targetEmail} (Message ID: ${json?.messageId || "OK"}).`,
      };
    }

    return {
      success: false,
      message: json?.message || json?.code || `Brevo menolak permintaan (HTTP ${res.status}).`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : "Gagal menghubungi Brevo API.",
    };
  }
}
