"use client";

import React, { useState } from "react";
import { Printer, X, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RaporPrintData } from "@/lib/rapor/print-actions";
import { RaporSheetDocument } from "@/components/rapor/rapor-sheet-document";

interface RaporPrintClientProps {
  data: RaporPrintData;
}

export function RaporPrintClient({ data }: RaporPrintClientProps) {
  const [paperSize, setPaperSize] = useState<"A4" | "F4">(
    data.layoutSettings.paper_size || "A4"
  );

  const pageCssSize = paperSize === "A4" ? "210mm 297mm" : "215mm 330mm";
  const layout = { ...data.layoutSettings, paper_size: paperSize };

  return (
    <div className="min-h-screen bg-slate-200 py-8 px-4 print:bg-white print:p-0 print:min-h-0">
      {/* Dynamic @page size & margin from rapor_settings */}
      <style>{`@media print { @page { size: ${pageCssSize}; margin: ${layout.margin_top}mm ${layout.margin_right}mm ${layout.margin_bottom}mm ${layout.margin_left}mm; } }`}</style>

      {/* Floating Toolbar (hidden on print) */}
      <div className="max-w-[210mm] mx-auto mb-5 bg-white rounded-2xl border border-slate-300 shadow-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">
              Pratinjau Cetak Rapor Kurikulum Merdeka
            </p>
            <p className="text-[11px] text-slate-500">
              {data.student.full_name} ({data.student.nis}) • Kelas {data.student.class_name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-600">Kertas:</span>
            <select
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value as "A4" | "F4")}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800"
            >
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="F4">F4 / Folio (215 × 330 mm)</option>
            </select>
          </div>

          <Button
            type="button"
            onClick={() => window.print()}
            className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / Simpan PDF
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => window.close()}
            className="h-8 text-xs gap-1 border-slate-300 text-slate-700 bg-white hover:bg-slate-50"
          >
            <X className="w-3.5 h-3.5" />
            Tutup
          </Button>
        </div>
      </div>

      {/* Lembar Rapor Resmi (sinkron 100% dengan rapor_settings) */}
      <RaporSheetDocument data={data} layout={layout} isPreview={false} />
    </div>
  );
}
