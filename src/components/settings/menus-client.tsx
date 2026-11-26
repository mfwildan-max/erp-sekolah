"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SchoolMenuItem } from "@/lib/settings/types";
import { toggleSchoolMenu } from "@/lib/settings/actions";

interface MenusClientProps {
  initialMenus: SchoolMenuItem[];
}

export function MenusClient({ initialMenus }: MenusClientProps) {
  const router = useRouter();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const handleToggle = async (item: SchoolMenuItem) => {
    setBusyKey(item.menu_key);
    const res = await toggleSchoolMenu({
      ...item,
      is_enabled: !item.is_enabled,
    });
    setBusyKey(null);
    if (!res.success) {
      alert(res.error || "Gagal memperbarui status menu");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Kelola Menu Navigasi Sekolah
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Aktifkan atau nonaktifkan modul yang tampil pada sidebar unit sekolah aktif (`school_menus`).
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Urutan</th>
                <th className="py-3.5 px-4">Nama Menu</th>
                <th className="py-3.5 px-4">Grup</th>
                <th className="py-3.5 px-4">Rute</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Toggle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {initialMenus.map((item) => (
                <tr key={item.menu_key} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-mono text-slate-400">#{item.sort_order}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2 font-semibold text-slate-900">
                      <Menu className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.menu_label}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200">
                      {item.group_name}
                    </Badge>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500">{item.href}</td>
                  <td className="py-3.5 px-4">
                    {item.is_enabled ? (
                      <Badge
                        variant="outline"
                        className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Aktif
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-slate-100 text-slate-500 border-slate-200 gap-1"
                      >
                        <XCircle className="w-3 h-3" />
                        Nonaktif
                      </Badge>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      disabled={busyKey === item.menu_key}
                      onClick={() => handleToggle(item)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        item.is_enabled ? "bg-blue-600" : "bg-slate-300"
                      }`}
                    >
                      {busyKey === item.menu_key ? (
                        <Loader2 className="w-3.5 h-3.5 text-white animate-spin mx-auto" />
                      ) : (
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            item.is_enabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
