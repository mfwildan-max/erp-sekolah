"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Save,
  RotateCcw,
  CheckCheck,
  Database,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Role, Permission, DEFAULT_ROLE_PERMISSIONS, INITIAL_ROLES, INITIAL_PERMISSIONS } from "@/lib/rbac/permissions-data";
import { saveRolePermissions } from "@/lib/rbac/actions";

interface Props {
  initialRoles: Role[];
  initialPermissions: Permission[];
  initialRolePermissions: Record<string, string[]>;
  isSupabaseConnected: boolean;
  isSupabaseEmpty: boolean;
  currentSchoolId?: string;
}

export function RolePermissionMatrix({
  initialRoles,
  initialPermissions,
  initialRolePermissions,
  isSupabaseConnected,
  isSupabaseEmpty,
  currentSchoolId,
}: Props) {
  const router = useRouter();

  // Gunakan data aktual dari Supabase jika tersedia
  const activeRoles = initialRoles.length > 0 ? initialRoles : INITIAL_ROLES;
  const activePermissions = initialPermissions.length > 0 ? initialPermissions : INITIAL_PERMISSIONS;
  const activeRolePermissions =
    Object.keys(initialRolePermissions).length > 0
      ? initialRolePermissions
      : DEFAULT_ROLE_PERMISSIONS;

  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    activeRoles[1]?.id || activeRoles[0]?.id
  );
  const [rolePermissionsState, setRolePermissionsState] =
    useState<Record<string, string[]>>(activeRolePermissions);
  const [isPending, startTransition] = useTransition();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Update selected role jika daftar roles berubah (misalnya ganti unit sekolah)
  useEffect(() => {
    if (activeRoles.length > 0 && !activeRoles.some((r) => r.id === selectedRoleId)) {
      setSelectedRoleId(activeRoles[1]?.id || activeRoles[0]?.id);
    }
  }, [activeRoles, selectedRoleId]);

  useEffect(() => {
    setRolePermissionsState(activeRolePermissions);
  }, [initialRolePermissions]);

  const selectedRole = activeRoles.find((r) => r.id === selectedRoleId) || activeRoles[0];
  const currentPermissions = rolePermissionsState[selectedRoleId] || [];

  const moduleLabels: Record<string, { label: string; description: string; badge: string }> = {
    tenant: {
      label: "Pondasi Platform & Tenant",
      description: "Pengaturan profil sekolah, identitas yayasan, dan aturan global.",
      badge: "info",
    },
    rbac: {
      label: "Peran & Akses (RBAC)",
      description: "Pengaturan peran pengguna dan hak akses granular.",
      badge: "purple",
    },
    academic: {
      label: "Struktur Akademik & Kelas",
      description: "Tahun ajaran, rombongan belajar, kuota bangku, dan penugasan mengajar.",
      badge: "default",
    },
    attendance: {
      label: "Presensi & Kehadiran",
      description: "Presensi swafoto/radius guru dan absensi harian siswa.",
      badge: "success",
    },
    tahfidz: {
      label: "Tahfidz & Halaqoh",
      description: "Input capaian setoran juz, surat, ayat, dan penilaian mutu.",
      badge: "warning",
    },
    finance: {
      label: "Keuangan & SPP",
      description: "Penerbitan tagihan siswa, pencatatan pembayaran, dan laporan kas.",
      badge: "destructive",
    },
  };

  const groupedPermissions = activePermissions.reduce((acc, perm) => {
    if (!acc[perm.module]) acc[perm.module] = [];
    acc[perm.module].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  const handleTogglePermission = (permId: string) => {
    setRolePermissionsState((prev) => {
      const existing = prev[selectedRoleId] || [];
      const updated = existing.includes(permId)
        ? existing.filter((id) => id !== permId)
        : [...existing, permId];
      return { ...prev, [selectedRoleId]: updated };
    });
    setFeedback(null);
  };

  const handleSelectAllModule = (moduleKey: string) => {
    const modulePermIds = (groupedPermissions[moduleKey] || []).map((p) => p.id);
    setRolePermissionsState((prev) => {
      const existing = prev[selectedRoleId] || [];
      const combined = Array.from(new Set([...existing, ...modulePermIds]));
      return { ...prev, [selectedRoleId]: combined };
    });
  };

  const handleDeselectAllModule = (moduleKey: string) => {
    const modulePermIds = (groupedPermissions[moduleKey] || []).map((p) => p.id);
    setRolePermissionsState((prev) => {
      const existing = prev[selectedRoleId] || [];
      const updated = existing.filter((id) => !modulePermIds.includes(id));
      return { ...prev, [selectedRoleId]: updated };
    });
  };

  const handleResetDefault = () => {
    const defaultForRole = DEFAULT_ROLE_PERMISSIONS[selectedRoleId] || [];
    setRolePermissionsState((prev) => ({
      ...prev,
      [selectedRoleId]: defaultForRole,
    }));
    setFeedback({
      type: "success",
      text: "Izin berhasil direset ke konfigurasi bawaan.",
    });
  };

  const handleSave = () => {
    startTransition(async () => {
      const res = await saveRolePermissions(selectedRoleId, currentPermissions);
      if (res.success) {
        setFeedback({ type: "success", text: res.message });
      } else {
        setFeedback({ type: "error", text: res.message });
      }
    });
  };

  const handleReload = () => {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 800);
  };

  return (
    <div className="space-y-6">
      {/* Supabase Live Status Notification */}
      {isSupabaseEmpty && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 shadow-2xs space-y-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold">
                Database Supabase Terhubung, Tabel Masih Kosong (0 Baris)
              </h4>
              <p className="text-xs text-amber-800 leading-relaxed">
                Koneksi berhasil, namun data peran di database Anda belum diisi.
                Jalankan script <code className="bg-amber-100/80 px-1.5 py-0.5 rounded font-mono text-[11px]">supabase/migrations/002_seed_and_rls_setup.sql</code> di Supabase SQL Editor untuk mengaktifkan data & kebijakan RLS.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 pl-8">
            <Button
              type="button"
              size="sm"
              onClick={handleReload}
              disabled={isRefreshing}
              className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white rounded-lg gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>Cek Ulang Database Supabase</span>
            </Button>
          </div>
        </div>
      )}

      {/* Database Connection Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isSupabaseConnected && !isSupabaseEmpty
                ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                : "bg-blue-50 text-blue-600 border border-blue-200"
            }`}
          >
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-slate-900">
                {isSupabaseConnected
                  ? isSupabaseEmpty
                    ? "Supabase Terhubung (Tabel Siap Di-seed)"
                    : "Terhubung Langsung ke Database Supabase"
                  : "Mode Demo"}
              </h4>
              <Badge
                variant={isSupabaseConnected && !isSupabaseEmpty ? "success" : "info"}
                className="text-[10px]"
              >
                {isSupabaseConnected && !isSupabaseEmpty ? "Live Supabase Data" : "Supabase Connected"}
              </Badge>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Menampilkan {activeRoles.length} peran unit aktif & yayasan. Hak akses dibaca dan disimpan ke tabel <code className="text-blue-600 bg-blue-50 px-1 py-0.2 rounded font-mono">roles</code> dan <code className="text-blue-600 bg-blue-50 px-1 py-0.2 rounded font-mono">role_permissions</code>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefault}
            className="text-xs gap-1.5 h-8 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bawaan</span>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={handleSave}
            className="text-xs gap-1.5 h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>Simpan Perubahan</span>
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2.5 transition-all ${
            feedback.type === "success"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-red-50 border border-red-200 text-red-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Grid: Kolom Kiri Daftar Role, Kolom Kanan Matriks Izin */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ========================================================
            KOLOM KIRI: DAFTAR PERAN (ROLES DARI SUPABASE UNIT AKTIF)
            ======================================================== */}
        <div className="lg:col-span-4 space-y-3">
          <Card className="rounded-2xl border-slate-200 shadow-2xs bg-white overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-slate-900">
                  Peran Pengguna
                </CardTitle>
                <Badge variant="secondary" className="text-[10px]">
                  {activeRoles.length} Peran
                </Badge>
              </div>
              <CardDescription className="text-xs text-slate-500">
                Peran unit sekolah aktif & Super Admin Yayasan.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-2 space-y-1">
              {activeRoles.map((role) => {
                const isSelected = role.id === selectedRoleId;
                const permCount = (rolePermissionsState[role.id] || []).length;

                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => {
                      setSelectedRoleId(role.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-start justify-between cursor-pointer ${
                      isSelected
                        ? "bg-blue-50 border border-blue-200 shadow-2xs"
                        : "hover:bg-slate-50 border border-transparent"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isSelected ? "text-blue-900" : "text-slate-800"
                          }`}
                        >
                          {role.display_name}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {role.description}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge
                        variant={
                          role.level >= 50
                            ? "default"
                            : role.level >= 30
                            ? "info"
                            : "secondary"
                        }
                        className="text-[10px] px-1.5 py-0.2"
                      >
                        Lv {role.level}
                      </Badge>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {permCount} izin
                      </span>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* ========================================================
            KOLOM KANAN: MATRIKS IZIN GRANULAR (DARI SUPABASE)
            ======================================================== */}
        <div className="lg:col-span-8 space-y-5">
          {/* Active Role Header Card */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Izin: {selectedRole.display_name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tingkat Hierarki: Level {selectedRole.level} · {currentPermissions.length} dari {activePermissions.length} hak akses aktif
                  </p>
                </div>
              </div>
            </div>

            <Button
              type="button"
              disabled={isPending}
              onClick={handleSave}
              className="w-full sm:w-auto h-9 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer gap-2"
            >
              {isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Simpan Izin Peran</span>
            </Button>
          </div>

          {/* Permission Groups */}
          <div className="space-y-4">
            {Object.entries(groupedPermissions).map(([moduleKey, perms]) => {
              const meta = moduleLabels[moduleKey] || {
                label: moduleKey.toUpperCase(),
                description: "Hak akses modul sistem",
                badge: "secondary",
              };

              return (
                <Card
                  key={moduleKey}
                  className="rounded-2xl border-slate-200 shadow-2xs bg-white overflow-hidden"
                >
                  <div className="p-4 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          {meta.label}
                        </span>
                        <Badge
                          variant={meta.badge as any}
                          className="text-[10px] px-2 py-0.2"
                        >
                          {moduleKey}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {meta.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectAllModule(moduleKey)}
                        className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer hover:underline"
                      >
                        Pilih Semua
                      </button>
                      <span className="text-slate-300">·</span>
                      <button
                        type="button"
                        onClick={() => handleDeselectAllModule(moduleKey)}
                        className="text-[11px] text-slate-500 hover:text-slate-700 font-medium cursor-pointer hover:underline"
                      >
                        Hapus Semua
                      </button>
                    </div>
                  </div>

                  <CardContent className="p-0 divide-y divide-slate-100">
                    {perms.map((perm) => {
                      const isChecked = currentPermissions.includes(perm.id);

                      return (
                        <label
                          key={perm.id}
                          className={`flex items-start gap-3.5 p-3.5 transition-colors cursor-pointer select-none ${
                            isChecked
                              ? "bg-blue-50/30 hover:bg-blue-50/50"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="pt-0.5">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() =>
                                handleTogglePermission(perm.id)
                              }
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-xs font-semibold ${
                                  isChecked
                                    ? "text-slate-900"
                                    : "text-slate-700"
                                }`}
                              >
                                {perm.name}
                              </span>
                              <code className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                {perm.code}
                              </code>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                              {perm.description}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
