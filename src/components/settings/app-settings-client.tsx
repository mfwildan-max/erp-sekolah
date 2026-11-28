"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Palette,
  Building2,
  Save,
  Plus,
  Loader2,
  CheckCircle2,
  Upload,
  Trash2,
  X,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AppSettingsData,
  TenantSchoolRow,
  createTenantSchool,
  saveAppSettings,
  updateTenantSchool,
} from "@/lib/settings/app-actions";

interface AppSettingsClientProps {
  initialSettings: AppSettingsData;
  initialSchools: TenantSchoolRow[];
}

export function AppSettingsClient({
  initialSettings,
  initialSchools,
}: AppSettingsClientProps) {
  const router = useRouter();

  // Tab 1: Branding
  const [appName, setAppName] = useState(initialSettings.app_name);
  const [appTagline, setAppTagline] = useState(initialSettings.app_tagline);
  const [appLogoUrl, setAppLogoUrl] = useState<string | null>(
    initialSettings.app_logo_url || null
  );
  const [primaryColor, setPrimaryColor] = useState(initialSettings.primary_color || "#2563eb");
  const [footerCopyright, setFooterCopyright] = useState(initialSettings.footer_copyright);
  const [isSavingBrand, setIsSavingBrand] = useState(false);

  // Tab 2: Tenant Schools
  const [schools, setSchools] = useState<TenantSchoolRow[]>(initialSchools);
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newLevel, setNewLevel] = useState("SD");
  const [newFoundation, setNewFoundation] = useState("Yayasan Pendidikan Cendekia Mulia");
  const [newCity, setNewCity] = useState("Jakarta Selatan");
  const [newMaxStudents, setNewMaxStudents] = useState(500);
  const [newMaxTeachers, setNewMaxTeachers] = useState(100);
  const [isCreatingSchool, setIsCreatingSchool] = useState(false);
  const [busySchoolId, setBusySchoolId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setFeedback({ type: "error", text: "Ukuran logo maksimal 1 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAppLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBrand(true);
    setFeedback(null);
    const res = await saveAppSettings({
      id: initialSettings.id,
      app_name: appName,
      app_tagline: appTagline,
      app_logo_url: appLogoUrl,
      primary_color: primaryColor,
      footer_copyright: footerCopyright,
    });
    setIsSavingBrand(false);
    if (!res.success) {
      setFeedback({ type: "error", text: res.error || "Gagal menyimpan branding aplikasi." });
      return;
    }
    localStorage.setItem(
      "app_branding",
      JSON.stringify({ app_name: appName, app_logo_url: appLogoUrl, primary_color: primaryColor })
    );
    window.dispatchEvent(new Event("app-branding-updated"));
    setFeedback({
      type: "success",
      text: "Pengaturan branding aplikasi (White-Label) berhasil disimpan.",
    });
    router.refresh();
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingSchool(true);
    setFeedback(null);
    const res = await createTenantSchool({
      name: newName,
      code: newCode,
      slug: newSlug,
      level: newLevel,
      foundation_name: newFoundation,
      city: newCity,
      max_students: newMaxStudents,
      max_teachers: newMaxTeachers,
    });
    setIsCreatingSchool(false);
    if (!res.success) {
      setFeedback({ type: "error", text: res.error || "Gagal menambah sekolah baru." });
      return;
    }
    setNewName("");
    setNewCode("");
    setNewSlug("");
    setModalOpen(false);
    setFeedback({ type: "success", text: "Unit sekolah/tenant baru berhasil ditambahkan." });
    router.refresh();
  };

  const handleToggleSchool = async (s: TenantSchoolRow) => {
    setBusySchoolId(s.id);
    const nextActive = !s.is_active;
    const res = await updateTenantSchool({
      id: s.id,
      is_active: nextActive,
      max_students: s.max_students,
      max_teachers: s.max_teachers,
    });
    setBusySchoolId(null);
    if (res.success) {
      setSchools((prev) =>
        prev.map((row) => (row.id === s.id ? { ...row, is_active: nextActive } : row))
      );
      router.refresh();
    }
  };

  const handleQuotaSave = async (s: TenantSchoolRow) => {
    setBusySchoolId(s.id);
    const res = await updateTenantSchool({
      id: s.id,
      is_active: s.is_active,
      max_students: s.max_students,
      max_teachers: s.max_teachers,
    });
    setBusySchoolId(null);
    if (res.success) {
      setFeedback({ type: "success", text: `Kuota untuk ${s.name} berhasil diperbarui.` });
      router.refresh();
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Pengaturan Aplikasi (Platform SaaS)
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Kelola identitas white-label aplikasi serta manajemen multi-tenant unit sekolah/yayasan.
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

      <Tabs defaultValue="branding" className="space-y-5">
        <TabsList className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <TabsTrigger value="branding" className="gap-1.5 text-xs rounded-lg">
            <Palette className="w-3.5 h-3.5" />
            Branding Aplikasi
          </TabsTrigger>
          <TabsTrigger value="tenants" className="gap-1.5 text-xs rounded-lg">
            <Building2 className="w-3.5 h-3.5" />
            Manajemen Sekolah / Tenant ({schools.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: BRANDING APLIKASI */}
        <TabsContent value="branding">
          <form
            onSubmit={handleSaveBranding}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xs"
          >
            <div className="flex items-center gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div className="w-16 h-16 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
                {appLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={appLogoUrl} alt="Logo Aplikasi" className="w-full h-full object-contain p-1.5" />
                ) : (
                  <Sparkles className="w-6 h-6 text-blue-600" />
                )}
              </div>
              <div className="space-y-2 flex-1">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Logo Aplikasi (White-Label)
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Logo
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  {appLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setAppLogoUrl(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Aplikasi (Menggantikan teks Edupiere)
                </label>
                <Input value={appName} onChange={(e) => setAppName(e.target.value)} required />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Warna Aksen Utama
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-10 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                  <Input
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tagline Halaman Login
              </label>
              <Input value={appTagline} onChange={(e) => setAppTagline(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Teks Copyright Footer
              </label>
              <Input value={footerCopyright} onChange={(e) => setFooterCopyright(e.target.value)} />
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={isSavingBrand}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-2 px-6"
              >
                {isSavingBrand ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan Branding Aplikasi
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* TAB 2: MANAJEMEN SEKOLAH / TENANT */}
        <TabsContent value="tenants" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kelola unit sekolah yang terdaftar di platform ini beserta kuota maksimal siswa & guru.
            </p>
            <Button
              type="button"
              onClick={() => setModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 text-xs rounded-xl"
            >
              <Plus className="w-4 h-4" />
              Tambah Sekolah Baru
            </Button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="px-5 py-3 font-semibold">Sekolah & Kode</th>
                    <th className="px-4 py-3 font-semibold">Jenjang</th>
                    <th className="px-4 py-3 font-semibold">Kuota Siswa</th>
                    <th className="px-4 py-3 font-semibold">Kuota Guru</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {schools.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3">
                        <p className="font-bold text-slate-900 dark:text-slate-100">{s.name}</p>
                        <p className="text-[11px] text-slate-400 font-mono">
                          {s.code} • /{s.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">{s.level}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Input
                          type="number"
                          value={s.max_students}
                          onChange={(e) =>
                            setSchools((prev) =>
                              prev.map((r) =>
                                r.id === s.id ? { ...r, max_students: Number(e.target.value) } : r
                              )
                            )
                          }
                          className="h-8 w-24 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Input
                          type="number"
                          value={s.max_teachers}
                          onChange={(e) =>
                            setSchools((prev) =>
                              prev.map((r) =>
                                r.id === s.id ? { ...r, max_teachers: Number(e.target.value) } : r
                              )
                            )
                          }
                          className="h-8 w-24 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busySchoolId === s.id}
                          onClick={() => handleToggleSchool(s)}
                          className="cursor-pointer"
                        >
                          <Badge
                            variant="outline"
                            className={
                              s.is_active
                                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700"
                            }
                          >
                            {s.is_active ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </button>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busySchoolId === s.id}
                          onClick={() => handleQuotaSave(s)}
                          className="h-8 text-xs gap-1"
                        >
                          {busySchoolId === s.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Save className="w-3 h-3" />
                          )}
                          Simpan Kuota
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal Tambah Sekolah Baru */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-950/60">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Tambah Sekolah / Tenant Baru
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSchool} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Sekolah *
                </label>
                <Input
                  required
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (!newSlug) {
                      setNewSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, "")
                      );
                    }
                  }}
                  placeholder="Contoh: SD IT Harapan Bangsa"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kode Unit *
                  </label>
                  <Input
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="SDIT-02"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Slug URL *
                  </label>
                  <Input
                    required
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    placeholder="sdit-harapan"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jenjang
                  </label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-800 dark:text-slate-100"
                  >
                    <option value="TK">TK</option>
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA">SMA</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Yayasan
                  </label>
                  <Input value={newFoundation} onChange={(e) => setNewFoundation(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kota / Kab
                  </label>
                  <Input value={newCity} onChange={(e) => setNewCity(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kuota Maks. Siswa
                  </label>
                  <Input
                    type="number"
                    value={newMaxStudents}
                    onChange={(e) => setNewMaxStudents(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kuota Maks. Guru
                  </label>
                  <Input
                    type="number"
                    value={newMaxTeachers}
                    onChange={(e) => setNewMaxTeachers(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isCreatingSchool}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {isCreatingSchool && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
                  Buat Sekolah
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
