"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  MessageSquare,
  KeyRound,
  Phone,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyAndActivateParent } from "@/lib/fase9/actions";

export default function ActivateParentPage() {
  const [phone, setPhone] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successName, setSuccessName] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }

    setIsLoading(true);
    const res = await verifyAndActivateParent({
      phone,
      invite_token: inviteToken,
      password,
    });
    setIsLoading(false);

    if (!res.success) {
      setError(res.error || "Aktivasi gagal.");
      return;
    }

    setSuccessName(res.parentName || "Wali Murid");
  };

  return (
    <main className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-50 font-sans">
      {/* Left Hero Panel */}
      <section className="relative flex-1 bg-gradient-to-br from-[#060a17] via-[#09122c] to-[#040814] text-white p-8 lg:p-14 flex flex-col justify-between overflow-hidden">
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-blue-400 flex items-center justify-center shadow-lg">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight">Edupiere</span>
        </div>

        <div className="relative z-10 max-w-lg my-10 lg:my-0 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs font-medium text-emerald-300">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>AKTIVASI PORTAL ORANG TUA / WALI</span>
          </div>

          <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
            Pantau Kehadiran, Tahfidz & Tagihan Anak dalam Satu Portal
          </h1>

          <div className="space-y-3 pt-2">
            {[
              {
                step: "1. Terima Undangan WhatsApp",
                desc: "TU / Admin Sekolah mengirimkan tautan & kode token undangan (contoh: WALI-2026) ke nomor WA Anda.",
              },
              {
                step: "2. Verifikasi Nomor HP & Token",
                desc: "Masukkan nomor HP yang terdaftar di sekolah beserta kode token undangan.",
              },
              {
                step: "3. Buat Kata Sandi Portal",
                desc: "Setelah aktif, Anda dapat langsung masuk melalui halaman Login.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs"
              >
                <p className="font-bold text-white">{item.step}</p>
                <p className="text-slate-400 mt-0.5">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-500">
          © 2026 Edupiere. Portal Wali Murid Terintegrasi.
        </div>
      </section>

      {/* Right Activation Card */}
      <section className="flex-1 flex flex-col justify-center items-center p-6 lg:p-12">
        <div className="w-full max-w-[430px] bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-5">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Login
          </Link>

          <div>
            <h2 className="text-2xl font-bold text-slate-900">Aktivasi Akun Wali</h2>
            <p className="text-xs text-slate-500 mt-1">
              Masukkan nomor HP terdaftar dan kode undangan WhatsApp dari sekolah.
            </p>
          </div>

          {successName ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="text-sm font-bold text-emerald-900">
                Akun Berhasil Diaktifkan!
              </h3>
              <p className="text-xs text-emerald-700">
                Selamat datang, <strong>{successName}</strong>. Akun wali Anda kini aktif dan siap digunakan.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-1.5 w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <span>Masuk ke Portal Sekarang</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nomor HP / WhatsApp Terdaftar *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234560001"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode / Token Undangan *
                </label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                    placeholder="Contoh: WALI-2026"
                    className="pl-9 font-mono uppercase"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Buat Kata Sandi Baru *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Memverifikasi...
                  </>
                ) : (
                  <>
                    <span>Aktifkan Akun Wali</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
