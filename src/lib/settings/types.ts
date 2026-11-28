export interface SchoolProfileData {
  id: string;
  name: string;
  slug: string;
  code: string;
  level: string;
  foundation_name?: string | null;
  npsn?: string | null;
  city?: string | null;
  website?: string | null;
  principal_name?: string | null;
  principal_nip?: string | null;
  logo_url?: string | null;
  stamp_url?: string | null;
  is_active?: boolean;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  custom_domain?: string | null;
  nis_pattern?: string | null;
  max_students: number;
  max_teachers: number;
  check_in_time?: string | null;
  late_tolerance_minutes?: number | null;
  check_out_time?: string | null;
  gps_radius_meters?: number | null;
}

export interface SchoolMenuItem {
  id: string;
  school_id: string;
  menu_key: string;
  menu_label: string;
  group_name: string;
  href: string;
  is_enabled: boolean;
  sort_order: number;
}

export interface GradeLevelItem {
  id: string;
  school_id: string;
  level_number: number;
  name: string;
  description?: string | null;
  is_active: boolean;
}

export interface DashboardSummaryData {
  schoolName: string;
  totalStudents: number;
  totalTeachers: number;
  totalClasses: number;
  attendancePercent: number;
  presentToday: number;
  totalAttendanceRecordsToday: number;
}
