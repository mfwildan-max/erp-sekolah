import React, { Suspense } from "react";
import {
  Building2,
  ShieldCheck,
  Zap,
  BarChart3,
  GraduationCap,
} from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { LoginThemeToggle } from "@/components/auth/login-theme-toggle";
import { getAppSettings } from "@/lib/settings/app-actions";

export const metadata = {
  title: "Login - Edupiere ERP Sekolah Modern",
  description: "Sistem Manajemen Sekolah Digital Multi-Tenant Modern",
};


async function LoginContent() {
  const appSettings = await getAppSettings();

  return (
    <main className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 font-sans transition-colors">
      {/* KOLOM KIRI: HERO PANEL SHOWCASE */}
      <section className="relative flex-1 bg-gradient-to-br from-[#060a17] via-[#09122c] to-[#040814] text-white p-8 lg:p-14 flex flex-col justify-between overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          {appSettings.app_logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={appSettings.app_logo_url}
              alt={appSettings.app_name}
              className="w-10 h-10 rounded-xl object-contain bg-white/10 p-1"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-400 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
          )}
          <span className="text-2xl font-bold tracking-tight text-white">
            {appSettings.app_name}
          </span>
        </div>

        {/* Main Hero Content */}
        <div className="relative z-10 max-w-xl my-12 lg:my-0 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 backdrop-blur-sm text-xs font-medium text-slate-300">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span>ERP SEKOLAH DIGITAL MODERN</span>
          </div>

          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15]">
            {appSettings.app_tagline}
          </h1>

          <p className="text-sm lg:text-base text-slate-400 leading-relaxed">
            Satu platform untuk mengelola PPDB, CBT, keuangan, pembelajaran,
            kehadiran, hingga tahsin & tahfidz sekolah secara terintegrasi.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4">
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 backdrop-blur-sm flex items-start gap-3.5 hover:border-slate-700/80 transition-colors">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Multi Sekolah</h4>
                <p className="text-xs text-slate-400 mt-0.5">Satu yayasan, banyak sekolah</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 backdrop-blur-sm flex items-start gap-3.5 hover:border-slate-700/80 transition-colors">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Akses Berbasis Peran</h4>
                <p className="text-xs text-slate-400 mt-0.5">Sesuai tugas tiap pengguna</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 backdrop-blur-sm flex items-start gap-3.5 hover:border-slate-700/80 transition-colors">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Real-time</h4>
                <p className="text-xs text-slate-400 mt-0.5">Update instan</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800/80 backdrop-blur-sm flex items-start gap-3.5 hover:border-slate-700/80 transition-colors">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Laporan Lengkap</h4>
                <p className="text-xs text-slate-400 mt-0.5">Analitik mendalam</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Copyright */}
        <div className="relative z-10 text-xs text-slate-500">
          {appSettings.footer_copyright}
        </div>
      </section>

      {/* KOLOM KANAN: FORM PANEL */}
      <section className="relative flex-1 flex flex-col justify-center items-center p-6 lg:p-12 bg-slate-50/70 dark:bg-slate-950 transition-colors">
        <div className="absolute top-6 right-6">
          <LoginThemeToggle />
        </div>

        <div className="w-full max-w-[430px] bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200/80 dark:border-slate-800 shadow-sm transition-colors">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Selamat Datang Kembali
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Masuk ke akun {appSettings.app_name} Anda untuk mengakses dashboard manajemen sekolah.
            </p>
          </div>

          <LoginForm />
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
