export interface SchoolStaffUser {
  id: string;
  school_id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  role_name: string;
  is_active: boolean;
  created_at?: string;
}

export interface SchoolNotificationSettings {
  id?: string;
  school_id: string;
  admin_email: string;
  admin_wa: string;
  brevo_api_key: string;
  brevo_sender_email: string;
  wa_provider: "fonnte" | "wablas" | string;
  wa_webhook_url: string;
  wa_api_token: string;
}

export interface FoundationSchoolMetric {
  school_id: string;
  school_name: string;
  code: string;
  level: string;
  total_students: number;
  total_teachers: number;
  attendance_percent: number;
  unpaid_amount: number;
}
