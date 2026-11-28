"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Save,
  Loader2,
  CheckCircle2,
  Upload,
  Trash2,
  Stamp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SchoolProfileData } from "@/lib/settings/types";
import { updateSchoolProfile } from "@/lib/settings/actions";

interface SchoolSettingsClientProps {
  initialProfile: SchoolProfileData;
}

export function SchoolSettingsClient({ initialProfile }: SchoolSettingsClientProps) {
  const router = useRouter();
  const [foundationName, setFoundationName] = useState(
    initialProfile.foundation_name || "Yayasan Pendidikan Cendekia Mulia"
  );
  const [name, setName] = useState(initialProfile.name);
  const [npsn, setNpsn] = useState(initialProfile.npsn || "");
  const [level, setLevel] = useState(initialProfile.level || "SD");
  const [address, setAddress] = useState(initialProfile.address || "");
  const [city, setCity] = useState(initialProfile.city || "Jakarta Selatan");
  const [phone, setPhone] = useState(initialProfile.phone || "");
  const [email, setEmail] = useState(initialProfile.email || "");
  const [website, setWebsite] = useState(initialProfile.website || "");
  const [principalName, setPrincipalName] = useState(
    initialProfile.principal_name || "Umar Rahayu, M.Pd."
  );
  const [principalNip, setPrincipalNip] = useState(initialProfile.principal_nip || "");
  const [logoUrl, setLogoUrl] = useState<string | null>(initialProfile.logo_url || null);
  const [stampUrl, setStampUrl] = useState<string | null>(initialProfile.stamp_url || null);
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

  const handleImageFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setFeedback({ type: "error", text: "Ukuran gambar maksimal 1 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setter(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    const res = await updateSchoolProfile({
      id: initialProfile.id,
      foundation_name: foundationName,
      name,
      npsn,
      level,
      address,
      city,
      phone,
      email,
      website,
      principal_name: principalName,
      principal_nip: principalNip,
      logo_url: logoUrl,
      stamp_url: stampUrl,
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
      text: "Profil, logo, dan kop surat sekolah berhasil diperbarui.",
    });
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Pengaturan Profil & Kop Sekolah
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Identitas sekolah, logo resmi, stempel, dan data kepala sekolah digunakan otomatis pada Sidebar, Kop Surat, dan Rapor Digital.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-2xs"
      >
        {/* Logo & Stempel */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pb-6 border-b border-slate-100 dark:border-slate-800">
          {/* Logo Sekolah */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Logo Resmi Sekolah
            </label>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUrl} alt="Logo Sekolah" className="w-full h-full object-contain p-1.5" />
                ) : (
                  <Building2 className="w-7 h-7 text-slate-400" />
                )}
              </div>
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold cursor-pointer hover:bg-blue-100">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageFile(e, setLogoUrl)}
                      className="hidden"
                    />
                  </label>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  )}
                </div>
                <Input
                  value={logoUrl?.startsWith("data:") ? "" : logoUrl || ""}
                  onChange={(e) => setLogoUrl(e.target.value || null)}
                  placeholder="Atau tempel URL logo (https://...)"
                  className="h-8 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Stempel Sekolah */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Stempel Sekolah (Opsional)
            </label>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
                {stampUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={stampUrl} alt="Stempel Sekolah" className="w-full h-full object-contain p-1.5" />
                ) : (
                  <Stamp className="w-7 h-7 text-slate-400" />
                )}
              </div>
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-200">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Stempel
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageFile(e, setStampUrl)}
                      className="hidden"
                    />
                  </label>
                  {stampUrl && (
                    <button
                      type="button"
                      onClick={() => setStampUrl(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  )}
                </div>
                <Input
                  value={stampUrl?.startsWith("data:") ? "" : stampUrl || ""}
                  onChange={(e) => setStampUrl(e.target.value || null)}
                  placeholder="Atau tempel URL stempel PNG transparan"
                  className="h-8 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Identitas Sekolah & Yayasan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nama Yayasan / Penyelenggara
            </label>
            <Input value={foundationName} onChange={(e) => setFoundationName(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nama Sekolah *
            </label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              NPSN
            </label>
            <Input value={npsn} onChange={(e) => setNpsn(e.target.value)} placeholder="2010xxxx" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Jenjang Pendidikan
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-800 dark:text-slate-100"
            >
              <option value="TK">TK / PAUD</option>
              <option value="SD">SD / MI</option>
              <option value="SMP">SMP / MTs</option>
              <option value="SMA">SMA / MA / SMK</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Kota / Kabupaten (Tanggal Rapor)
            </label>
            <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Jakarta Selatan" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Alamat Lengkap Sekolah
          </label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs text-slate-800 dark:text-slate-100"
            placeholder="Jl. Pendidikan No. 10..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nomor Telepon
            </label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email Resmi
            </label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Website Sekolah
            </label>
            <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://sekolah.sch.id" />
          </div>
        </div>

        {/* Kepala Sekolah */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nama Kepala Sekolah
            </label>
            <Input
              value={principalName}
              onChange={(e) => setPrincipalName(e.target.value)}
              placeholder="Umar Rahayu, M.Pd."
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              NIP / NIY Kepala Sekolah
            </label>
            <Input
              value={principalNip}
              onChange={(e) => setPrincipalNip(e.target.value)}
              placeholder="19820512..."
            />
          </div>
        </div>

        {/* Pola NIS & Kuota */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Pola Penomoran NIS
            </label>
            <Input value={nisPattern} onChange={(e) => setNisPattern(e.target.value)} className="font-mono text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Kuota Maks. Siswa
            </label>
            <Input
              type="number"
              value={maxStudents}
              onChange={(e) => setMaxStudents(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Kuota Maks. Guru
            </label>
            <Input
              type="number"
              value={maxTeachers}
              onChange={(e) => setMaxTeachers(Number(e.target.value))}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Custom Domain Portal Sekolah (Opsional)
          </label>
          <Input
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            placeholder="portal.cendekiamulia.sch.id"
          />
        </div>

        <div className="pt-3 flex justify-end">
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-2 px-6"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </div>
  );
}
