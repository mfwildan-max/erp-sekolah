"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, ChevronRight, Globe, Shield, Calendar, Users, Sliders } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import Link from "next/link";

export default function SchoolSettingsPage() {
  const [activeTab, setActiveTab] = useState("informasi-umum");

  return (
    <div className="space-y-6">
      {/* 1. Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/dashboard" className="hover:text-slate-800 transition-colors">
          Dashboard
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span>Pengaturan</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-800 font-semibold flex items-center gap-1">
          <Building2 className="w-3.5 h-3.5 text-blue-600" /> Sekolah
        </span>
      </nav>

      {/* 2. Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan Sekolah
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Identitas sekolah, tampilan portal, dan aturan yang berlaku lintas modul.
        </p>
      </div>

      {/* 3. Navigation Tabs (Screenshot 2026-10-27 124141.png) */}
      <div className="border-b border-slate-200">
        <div className="flex gap-2 overflow-x-auto pb-px">
          {[
            { id: "informasi-umum", label: "Informasi Umum" },
            { id: "identitas-branding", label: "Identitas & Branding" },
            { id: "kartu", label: "Kartu" },
            { id: "pembinaan", label: "Pembinaan" },
            { id: "penomoran", label: "Penomoran" },
            { id: "pejabat", label: "Pejabat" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-white text-blue-600 border-b-2 border-blue-600 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Tab Content: Informasi Umum */}
      {activeTab === "informasi-umum" && (
        <div className="space-y-6">
          {/* Card: Informasi Tenant */}
          <Card className="rounded-2xl border-slate-200 shadow-2xs bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <CardTitle className="text-base font-bold text-slate-900">
                  Informasi Tenant
                </CardTitle>
                <CardDescription className="text-xs text-slate-400 mt-0.5">
                  Konfigurasi dasar subdomain dan batasan langganan sekolah aktif.
                </CardDescription>
              </div>
              <Badge className="bg-blue-600 hover:bg-blue-600 text-white font-medium px-3 py-1 rounded-full text-xs">
                active
              </Badge>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
                <div>
                  <p className="text-xs text-slate-400 font-medium">Subdomain</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">sdit-cendekia</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Organization</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    Yayasan Pendidikan Cendekia Mulia
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Subscription Plan</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">premium</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Max Students</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">500</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Max Teachers</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">150</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Timezone</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">Asia/Jakarta</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Locale</p>
                  <p className="text-sm font-semibold text-slate-900 mt-1">id</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card: Subscription Details */}
          <Card className="rounded-2xl border-slate-200 shadow-2xs bg-white">
            <CardHeader className="pb-4 border-b border-slate-100">
              <CardTitle className="text-base font-bold text-slate-900">
                Subscription Details
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs text-slate-400 font-medium">Subscription Starts At</p>
                  <p className="text-sm font-medium text-slate-700 mt-1">-</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 font-medium">Subscription Expires At</p>
                  <p className="text-sm font-medium text-slate-700 mt-1">-</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Fallback for other tabs */}
      {activeTab !== "informasi-umum" && (
        <Card className="rounded-2xl border-slate-200 p-8 text-center bg-white shadow-2xs">
          <p className="text-xs text-slate-500">
            Pengaturan modul <span className="font-semibold text-slate-800 capitalize">{activeTab.replace("-", " ")}</span> siap dikonfigurasi pada tahap berikutnya.
          </p>
        </Card>
      )}
    </div>
  );
}
