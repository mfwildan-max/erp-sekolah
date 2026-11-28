"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ChevronDown,
  Check,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { INITIAL_SCHOOLS, School } from "@/lib/rbac/permissions-data";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const [selectedSchool, setSelectedSchool] = useState<School>(INITIAL_SCHOOLS[0]);
  const [username, setUsername] = useState("admin@cendekiamulia.sch.id");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    if (!username.trim() || !password) {
      setErrorMessage("Email dan kata sandi wajib diisi.");
      setIsLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: username.trim(),
        password,
      });

      if (error) {
        setErrorMessage(
          error.message === "Invalid login credentials"
            ? "Email atau kata sandi salah. Pastikan akun sudah dibuat di Supabase Auth."
            : error.message
        );
        setIsLoading(false);
        return;
      }

      // Simpan preferensi unit sekolah aktif ke cookie dan localStorage
      document.cookie = `active_school_id=${selectedSchool.id}; path=/; max-age=2592000`;
      localStorage.setItem("active_school", JSON.stringify(selectedSchool));

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Terjadi kesalahan saat masuk ke akun."
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleLogin} className="space-y-4">
        {errorMessage && (
          <div className="p-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg">
            {errorMessage}
          </div>
        )}

        {/* 1. Pemilihan Unit Sekolah */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Sekolah
          </label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="w-full flex items-center justify-between px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-normal text-slate-800 dark:text-white hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors cursor-pointer text-left shadow-xs"
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Building2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  <span className="truncate">{selectedSchool.name}</span>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[360px] p-1.5 shadow-lg border-slate-200 dark:border-slate-800 dark:bg-slate-900" align="start">
              {INITIAL_SCHOOLS.map((school) => (
                <DropdownMenuItem
                  key={school.id}
                  onClick={() => setSelectedSchool(school)}
                  className="flex items-center justify-between py-2.5 px-3 rounded-lg text-sm cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{school.name}</p>
                      <p className="text-xs text-slate-400">{school.code} · Tingkat {school.level}</p>
                    </div>
                  </div>
                  {selectedSchool.id === school.id && (
                    <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 ml-2" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* 2. Username Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Username
          </label>
          <div className="relative flex items-center">
            <User className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="yayasan@cendekia-mulia.edupiere.id"
              className="w-full pl-10 pr-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors shadow-xs"
            />
          </div>
          <p className="text-[11px] text-slate-400 font-normal">
            NIS siswa · No. Guru · No. HP wali
          </p>
        </div>

        {/* 3. Password Input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Kata Sandi
            </label>
            <a
              href="#lupa-kata-sandi"
              onClick={(e) => e.preventDefault()}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              Lupa kata sandi?
            </a>
          </div>
          <div className="relative flex items-center">
            <Lock className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors shadow-xs"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* 4. Tombol Submit */}
        <div className="pt-2">
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 group cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memproses Masuk...</span>
              </>
            ) : (
              <>
                <span>Masuk ke Dashboard</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </Button>
        </div>

        {/* 5. Kotak Aktivasi Akun Wali (Dashed Border) */}
        <div className="mt-6 p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Orang tua/wali dan belum punya akun?
          </p>
          <Link
            href="/activate-parent"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline mt-1"
          >
            <span>Aktifkan akun wali</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 6. Legal / Privacy Notice */}
        <p className="text-[11px] leading-relaxed text-slate-400 text-center pt-2">
          Dengan masuk, Anda menyetujui{" "}
          <span className="text-slate-600 dark:text-slate-300 underline cursor-pointer">Syarat & Ketentuan</span> dan{" "}
          <span className="text-slate-600 dark:text-slate-300 underline cursor-pointer">Kebijakan Privasi</span>.
        </p>
      </form>
    </div>
  );
}
