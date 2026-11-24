import React from "react";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* Sidebar Kiri */}
      <DashboardSidebar />

      {/* Main Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Atas */}
        <DashboardHeader />

        {/* Konten Halaman */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
