export interface School {
  id: string;
  name: string;
  slug: string;
  code: string;
  level: string;
  foundation_name: string;
}

export interface Role {
  id: string;
  name: string;
  display_name: string;
  level: number;
  description: string;
  is_system: boolean;
}

export interface Permission {
  id: string;
  code: string;
  module: "tenant" | "rbac" | "academic" | "attendance" | "tahfidz" | "finance";
  name: string;
  description: string;
}

export const INITIAL_SCHOOLS: School[] = [
  {
    id: "11111111-1111-1111-1111-111111111101",
    name: "SD IT Cendekia Mulia",
    slug: "sdit-cendekia",
    code: "SDIT-01",
    level: "SD",
    foundation_name: "Yayasan Pendidikan Cendekia Mulia",
  },
  {
    id: "11111111-1111-1111-1111-111111111102",
    name: "SMP IT Cendekia Mulia",
    slug: "smpit-cendekia",
    code: "SMPIT-01",
    level: "SMP",
    foundation_name: "Yayasan Pendidikan Cendekia Mulia",
  },
  {
    id: "11111111-1111-1111-1111-111111111103",
    name: "SMA IT Cendekia Mulia",
    slug: "smait-cendekia",
    code: "SMAIT-01",
    level: "SMA",
    foundation_name: "Yayasan Pendidikan Cendekia Mulia",
  },
];

export const INITIAL_ROLES: Role[] = [
  {
    id: "22222222-2222-2222-2222-222222222201",
    name: "superadmin",
    display_name: "Super Admin Yayasan",
    level: 100,
    description: "Akses penuh lintas seluruh unit sekolah di bawah yayasan.",
    is_system: true,
  },
  {
    id: "22222222-2222-2222-2222-222222222202",
    name: "school_admin",
    display_name: "Admin Sekolah",
    level: 50,
    description: "Pengaturan penuh unit sekolah, RBAC, kelola menu, dan data master.",
    is_system: true,
  },
  {
    id: "22222222-2222-2222-2222-222222222203",
    name: "principal",
    display_name: "Kepala Sekolah",
    level: 40,
    description: "Monitoring operasional, persetujuan modul ajar/RPP, dan laporan eksekutif.",
    is_system: true,
  },
  {
    id: "22222222-2222-2222-2222-222222222204",
    name: "head_of_admin",
    display_name: "Kepala TU",
    level: 35,
    description: "Administrasi siswa/guru, surat-menyurat, dan pengelolaan struktur kelas.",
    is_system: true,
  },
  {
    id: "22222222-2222-2222-2222-222222222205",
    name: "treasurer",
    display_name: "Bendahara",
    level: 30,
    description: "Tagihan SPP, pembayaran, kas, dan laporan keuangan sekolah.",
    is_system: true,
  },
  {
    id: "22222222-2222-2222-2222-222222222206",
    name: "student_affairs",
    display_name: "Waka Kesiswaan",
    level: 20,
    description: "Absensi siswa, perizinan, pelanggaran/prestasi, dan pembinaan.",
    is_system: true,
  },
  {
    id: "22222222-2222-2222-2222-222222222207",
    name: "teacher",
    display_name: "Guru",
    level: 10,
    description: "Input absensi, penugasan mengajar, Tahfidz/Tahsin, CBT, dan Academic Studio.",
    is_system: true,
  },
  {
    id: "22222222-2222-2222-2222-222222222208",
    name: "guardian_student",
    display_name: "Wali Murid / Siswa",
    level: 0,
    description: "Portal pemantauan kehadiran, progres Tahfidz, tagihan, dan rapor.",
    is_system: true,
  },
];

export const INITIAL_PERMISSIONS: Permission[] = [
  // Tenant Settings
  {
    id: "p-01",
    code: "tenant.settings.view",
    module: "tenant",
    name: "Lihat Profil & Tenant",
    description: "Melihat profil dan informasi unit sekolah.",
  },
  {
    id: "p-02",
    code: "tenant.settings.manage",
    module: "tenant",
    name: "Kelola Pengaturan Tenant",
    description: "Mengubah profil, domain, kuota, dan branding unit sekolah.",
  },
  {
    id: "p-03",
    code: "tenant.rules.manage",
    module: "tenant",
    name: "Kelola Aturan Sekolah",
    description: "Mengatur aturan absensi dan tata tertib.",
  },

  // RBAC
  {
    id: "p-04",
    code: "rbac.roles.view",
    module: "rbac",
    name: "Lihat Peran & Izin",
    description: "Melihat daftar peran dan matriks izin RBAC.",
  },
  {
    id: "p-05",
    code: "rbac.roles.manage",
    module: "rbac",
    name: "Kelola Peran & Izin",
    description: "Menambah, mengubah, dan menetapkan izin ke peran.",
  },
  {
    id: "p-06",
    code: "rbac.users.assign",
    module: "rbac",
    name: "Tetapkan Peran Pengguna",
    description: "Menetapkan peran kepada staf, guru, atau pengguna.",
  },

  // Academic
  {
    id: "p-07",
    code: "academic.years.manage",
    module: "academic",
    name: "Kelola Tahun Ajaran",
    description: "Mengaktifkan atau mengubah tahun ajaran & semester.",
  },
  {
    id: "p-08",
    code: "academic.classes.view",
    module: "academic",
    name: "Lihat Rombongan Belajar",
    description: "Melihat daftar rombel dan rasio keterisian bangku.",
  },
  {
    id: "p-09",
    code: "academic.classes.manage",
    module: "academic",
    name: "Kelola Kelas & Kuota Bangku",
    description: "Membuat, mengubah kelas, wali kelas, dan kuota bangku.",
  },
  {
    id: "p-10",
    code: "academic.subjects.manage",
    module: "academic",
    name: "Kelola Mata Pelajaran",
    description: "Mengatur daftar mata pelajaran dan KKM.",
  },
  {
    id: "p-11",
    code: "academic.assignments.manage",
    module: "academic",
    name: "Kelola Penugasan Mengajar",
    description: "Menugaskan guru ke mapel & kelas beserta JP mingguan.",
  },

  // Attendance
  {
    id: "p-12",
    code: "attendance.teacher.verify",
    module: "attendance",
    name: "Verifikasi Presensi Guru",
    description: "Melihat dan menyetujui absensi swafoto & radius GPS guru.",
  },
  {
    id: "p-13",
    code: "attendance.student.manage",
    module: "attendance",
    name: "Kelola Presensi Siswa",
    description: "Input presensi harian siswa dan approval perizinan.",
  },
  {
    id: "p-14",
    code: "attendance.reports.view",
    module: "attendance",
    name: "Lihat Laporan Presensi",
    description: "Melihat dan mengunduh rekapitulasi kehadiran.",
  },

  // Tahfidz
  {
    id: "p-15",
    code: "tahfidz.records.input",
    module: "tahfidz",
    name: "Input Setoran Tahfidz",
    description: "Mencatat setoran juz, surat, ayat, baris, dan mutu hafalan.",
  },
  {
    id: "p-16",
    code: "tahfidz.records.view",
    module: "tahfidz",
    name: "Lihat Capaian Tahfidz",
    description: "Melihat riwayat setoran hafalan dan grafik capaian siswa.",
  },
  {
    id: "p-17",
    code: "tahfidz.targets.manage",
    module: "tahfidz",
    name: "Kelola Target Capaian",
    description: "Mengatur target hafalan per tingkatan dan kelas.",
  },

  // Finance
  {
    id: "p-18",
    code: "finance.invoices.manage",
    module: "finance",
    name: "Kelola Tagihan SPP",
    description: "Menerbitkan dan mengatur tagihan SPP berkala siswa.",
  },
  {
    id: "p-19",
    code: "finance.payments.record",
    module: "finance",
    name: "Catat Pembayaran & Kuitansi",
    description: "Mencatat penerimaan pembayaran tunai dan konfirmasi transfer.",
  },
  {
    id: "p-20",
    code: "finance.reports.view",
    module: "finance",
    name: "Laporan Keuangan & Kas",
    description: "Melihat laporan arus kas dan rekap pembayaran spp.",
  },
];

// Mapping default permissions per role id
export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
  // Super Admin (all permissions)
  "22222222-2222-2222-2222-222222222201": INITIAL_PERMISSIONS.map((p) => p.id),

  // Admin Sekolah (level 50 - hampir semua di sekolahnya)
  "22222222-2222-2222-2222-222222222202": [
    "p-01", "p-02", "p-03", "p-04", "p-05", "p-06",
    "p-07", "p-08", "p-09", "p-10", "p-11",
    "p-12", "p-13", "p-14",
    "p-15", "p-16", "p-17",
    "p-18", "p-19", "p-20"
  ],

  // Kepala Sekolah (level 40)
  "22222222-2222-2222-2222-222222222203": [
    "p-01", "p-04", "p-08", "p-12", "p-14", "p-16", "p-20"
  ],

  // Kepala TU (level 35)
  "22222222-2222-2222-2222-222222222204": [
    "p-01", "p-07", "p-08", "p-09", "p-10", "p-11", "p-13", "p-14"
  ],

  // Bendahara (level 30)
  "22222222-2222-2222-2222-222222222205": [
    "p-01", "p-18", "p-19", "p-20"
  ],

  // Waka Kesiswaan (level 20)
  "22222222-2222-2222-2222-222222222206": [
    "p-01", "p-08", "p-13", "p-14", "p-16"
  ],

  // Guru (level 10)
  "22222222-2222-2222-2222-222222222207": [
    "p-08", "p-13", "p-15", "p-16"
  ],

  // Siswa / Wali (level 0)
  "22222222-2222-2222-2222-222222222208": [
    "p-14", "p-16"
  ],
};
