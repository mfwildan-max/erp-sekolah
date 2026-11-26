"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Save, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SchoolProfileData } from "@/lib/settings/types";
import { updateSchoolProfile } from "@/lib/settings/actions";

interface SchoolSettingsClientProps {
  initialProfile: SchoolProfileData;
}

export function SchoolSettingsClient({ initialProfile }: SchoolSettingsClientProps) {
  const router = useRouter();
  const [name, setName] = useState(initialProfile.name);
  const [level, setLevel] = useState(initialProfile.level || "SD");
  const [address, setAddress] = useState(initialProfile.address || "");
  const [phone, setPhone] = useState(initialProfile.phone || "");
  const [email, setEmail] = useState(initialProfile.email || "");
  const [nisPattern, setNisPattern] = useState(
    initialProfile.nis_pattern || "{YEAR}{LEVEL}{SEQ:4}"
  );
  const [maxStudents, setMaxStudents] = useState(initialProfile.max_students || 500);
  const [maxTeachers, setMaxTeachers] = useState(initialProfile.max_teachers || 150);
  const [customDomain, setCustomDomain] = useState(initialProfile.custom_domain || "");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    const res = await updateSchoolProfile({
      id: initialProfile.id,
      name,
      level,
      address,
      phone,
      email,
      nis_pattern: nisPattern,
      max_students: maxStudents,
      max_teachers: maxTeachers,
      custom_domain: customDomain,
    });

    setIsSaving(false);
    if (!res.success) {
      setFeedback({ type: "error", text: res.error || "Gagal menyimpan profil sekolah." });
      return;
    }

    setFeedback({
      type: "success",
      text: "Profil unit sekolah berhasil diperbarui di database.",
    });
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Pengaturan Profil Sekolah
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola identitas unit sekolah aktif, format penomoran NIS otomatis, dan kuota kapasitas.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Identitas Unit Sekolah</h2>
            <p className="text-xs text-slate-400">
              Kode Unit: <span className="font-mono font-semibold">{initialProfile.code}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Sekolah *
            </label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Jenjang Pendidikan
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800"
            >
              <option value="TK">TK / PAUD</option>
              <option value="SD">SD / MI</option>
              <option value="SMP">SMP / MTs</option>
              <option value="SMA">SMA / MA</option>
              <option value="SMK">SMK</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Alamat Lengkap Sekolah
          </label>
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-200 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nomor Telepon
            </label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Resmi
            </label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Pola NIS Otomatis
            </label>
            <Input
              value={nisPattern}
              onChange={(e) => setNisPattern(e.target.value)}
              placeholder="{YEAR}{LEVEL}{SEQ:4}"
              className="font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Domain Kustom (Opsional)
            </label>
            <Input
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="sdit.cendekiamulia.sch.id"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kuota Maksimal Siswa
            </label>
            <Input
              type="number"
              min={1}
              value={maxStudents}
              onChange={(e) => setMaxStudents(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kuota Maksimal Guru
            </label>
            <Input
              type="number"
              min={1}
              value={maxTeachers}
              onChange={(e) => setMaxTeachers(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Simpan Profil Sekolah
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
