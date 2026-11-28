"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  GraduationCap,
  Loader2,
  Printer,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { School } from "@/lib/rbac/permissions-data";
import { PpdbWave } from "@/lib/fase5/types";
import { submitPublicPpdbRegistration } from "@/lib/ppdb/public-actions";

interface PublicPpdbFormProps {
  school: School;
  waves: PpdbWave[];
}

export function PublicPpdbForm({ school, waves }: PublicPpdbFormProps) {
  const [waveId, setWaveId] = useState(waves[0]?.id || "");
  const [fullName, setFullName] = useState("");
  const [nisn, setNisn] = useState("");
  const [gender, setGender] = useState<"L" | "P">("L");
  const [birthPlace, setBirthPlace] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [originSchool, setOriginSchool] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState<string | null>(null);
  const [copiedReg, setCopiedReg] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);
    const res = await submitPublicPpdbRegistration({
      school_id: school.id,
      wave_id: waveId || null,
      full_name: fullName,
      nisn,
      gender,
      birth_place: birthPlace,
      birth_date: birthDate,
      origin_school: originSchool,
      parent_name: parentName,
      parent_phone: parentPhone,
      email,
      address,
    });
    setIsSubmitting(false);

    if (!res.success || !res.registrationNumber) {
      setErrorMsg(res.error || "Terjadi kesalahan saat mengirim pendaftaran.");
      return;
    }

    setRegistrationNumber(res.registrationNumber);
  };

  if (registrationNumber) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-1.5">
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-50">
              Pendaftaran Berhasil Dikirim
            </Badge>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Terima Kasih, {fullName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Data pendaftaran Anda di <strong>{school.name}</strong> telah tersimpan. Simpan nomor registrasi berikut untuk proses verifikasi berkas & daftar ulang.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Nomor Registrasi PPDB Anda
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-extrabold font-mono text-blue-600 dark:text-blue-400 tracking-wide">
                {registrationNumber}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(registrationNumber);
                  setCopiedReg(true);
                  setTimeout(() => setCopiedReg(false), 2000);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                title="Salin Nomor Registrasi"
              >
                {copiedReg ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.print()}
              className="gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Cetak Bukti Daftar
            </Button>
            <Button
              type="button"
              onClick={() => {
                setRegistrationNumber(null);
                setFullName("");
                setNisn("");
                setOriginSchool("");
                setParentName("");
                setParentPhone("");
                setAddress("");
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Daftarkan Siswa Lain
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-b from-slate-50 to-blue-50/30 dark:from-slate-950 dark:to-slate-900 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* School Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Penerimaan Peserta Didik Baru (PPDB Online)
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                {school.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {school.foundation_name} • Jenjang {school.level}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl px-3.5 py-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Formulir resmi pendaftaran online. Data langsung tercatat ke sistem panitia PPDB sekolah.</span>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-5"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
            Data Calon Peserta Didik
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Gelombang Pendaftaran
            </label>
            <select
              value={waveId}
              onChange={(e) => setWaveId(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
            >
              {waves.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.start_date} s/d {w.end_date})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nama Lengkap Calon Siswa *
              </label>
              <Input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Sesuai Akta Kelahiran / KK"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                NISN (Opsional)
              </label>
              <Input
                value={nisn}
                onChange={(e) => setNisn(e.target.value)}
                placeholder="10 digit NISN"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Jenis Kelamin *
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "L" | "P")}
                className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tempat Lahir
              </label>
              <Input
                value={birthPlace}
                onChange={(e) => setBirthPlace(e.target.value)}
                placeholder="Kota/Kabupaten"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tanggal Lahir
              </label>
              <Input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Asal Sekolah Sebelumnya (TK/SD/SMP)
            </label>
            <Input
              value={originSchool}
              onChange={(e) => setOriginSchool(e.target.value)}
              placeholder="Contoh: TK Islam Al-Azhar"
            />
          </div>

          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3 pt-2">
            Data Orang Tua / Wali
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nama Orang Tua / Wali *
              </label>
              <Input
                required
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                placeholder="Nama Ayah / Ibu / Wali"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nomor WhatsApp Aktif *
              </label>
              <Input
                required
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email (Opsional)
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@contoh.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Alamat Lengkap Domisili
            </label>
            <textarea
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-slate-100"
              placeholder="Jalan, RT/RW, Kelurahan, Kecamatan..."
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl gap-2"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Kirim Pendaftaran PPDB
          </Button>
        </form>
      </div>
    </div>
  );
}
