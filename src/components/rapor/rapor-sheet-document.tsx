"use client";

import React from "react";
import { RaporPrintData } from "@/lib/rapor/print-actions";
import { RaporLayoutSettings } from "@/lib/rapor/settings-actions";

interface RaporSheetDocumentProps {
  data: RaporPrintData;
  layout: RaporLayoutSettings;
  isPreview?: boolean;
}

export function RaporSheetDocument({
  data,
  layout,
  isPreview = false,
}: RaporSheetDocumentProps) {
  const showLogo = layout.show_logo && Boolean(data.school.logo_url);
  const logoSizePx = Math.max(32, Math.min(110, layout.logo_size || 64));

  const padStyle: React.CSSProperties = isPreview
    ? {
        paddingTop: `${Math.max(8, layout.margin_top * 0.7)}px`,
        paddingBottom: `${Math.max(8, layout.margin_bottom * 0.7)}px`,
        paddingLeft: `${Math.max(10, layout.margin_left * 0.85)}px`,
        paddingRight: `${Math.max(10, layout.margin_right * 0.85)}px`,
        backgroundColor: "#ffffff",
        color: "#000000",
      }
    : {
        paddingTop: `${layout.margin_top}mm`,
        paddingBottom: `${layout.margin_bottom}mm`,
        paddingLeft: `${layout.margin_left}mm`,
        paddingRight: `${layout.margin_right}mm`,
        backgroundColor: "#ffffff",
        color: "#000000",
      };

  const foundationText = layout.kop_foundation || data.school.foundation_name;
  const schoolNameText = layout.kop_school_name || data.school.name;
  const addressText = layout.kop_address || data.school.address;
  const reportTitleText = layout.report_title || "LAPORAN HASIL BELAJAR (RAPOR)";
  const printCityText = layout.print_city || data.school.city;
  const printDateText = layout.print_date_text || data.printedDateLabel;

  const canStampDigital =
    layout.show_digital_signature && data.autoStampSignature && Boolean(data.signatureDataUrl);

  return (
    <article
      className={`mx-auto bg-white text-black font-serif ${
        isPreview
          ? "w-full shadow-lg border border-slate-300"
          : `shadow-xl print:shadow-none print:p-0! ${
              layout.paper_size === "F4" ? "max-w-[215mm]" : "max-w-[210mm]"
            }`
      }`}
      style={padStyle}
    >
      {/* 1. KOP SEKOLAH */}
      <header className="relative flex items-center justify-center pb-3 mb-4 border-b-4 border-double border-slate-900 min-h-[60px]">
        {showLogo && data.school.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.school.logo_url}
            alt="Logo Sekolah"
            style={{ width: `${logoSizePx}px`, height: `${logoSizePx}px` }}
            className="object-contain shrink-0 mr-4"
          />
        )}
        <div className="text-center flex-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-800">
            {foundationText}
          </p>
          <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-black mt-0.5">
            {schoolNameText}
          </h1>
          <p className="text-[10px] sm:text-[11px] text-slate-700 mt-0.5">
            {addressText}
            {data.school.phone ? ` • Telp: ${data.school.phone}` : ""}
          </p>
        </div>
      </header>

      {/* 2. JUDUL RAPOR */}
      <div className="text-center mb-4">
        <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wider underline underline-offset-4 text-black">
          {reportTitleText}
        </h2>
        <p className="text-[11px] text-slate-800 mt-1">
          Semester {data.academicYear.semester} • Tahun Ajaran {data.academicYear.name}
        </p>
      </div>

      {/* 3. IDENTITAS SISWA (2 KOLOM) */}
      <section className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px] mb-4 border border-slate-800 p-3">
        <div className="space-y-1">
          <div className="flex">
            <span className="w-28 font-semibold shrink-0">Nama Siswa</span>
            <span className="mr-1.5">:</span>
            <span className="font-bold uppercase">{data.student.full_name}</span>
          </div>
          <div className="flex">
            <span className="w-28 font-semibold shrink-0">NIS / NISN</span>
            <span className="mr-1.5">:</span>
            <span>
              {data.student.nis} / {data.student.nisn}
            </span>
          </div>
          <div className="flex">
            <span className="w-28 font-semibold shrink-0">Sekolah</span>
            <span className="mr-1.5">:</span>
            <span>{schoolNameText}</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex">
            <span className="w-24 font-semibold shrink-0">Kelas / Rombel</span>
            <span className="mr-1.5">:</span>
            <span className="font-bold">{data.student.class_name}</span>
          </div>
          <div className="flex">
            <span className="w-24 font-semibold shrink-0">Fase</span>
            <span className="mr-1.5">:</span>
            <span>{data.student.fase}</span>
          </div>
          <div className="flex">
            <span className="w-24 font-semibold shrink-0">Semester / TA</span>
            <span className="mr-1.5">:</span>
            <span>
              {data.academicYear.semester} / {data.academicYear.name}
            </span>
          </div>
        </div>
      </section>

      {/* 4. TABEL NILAI AKADEMIK */}
      <section className="mb-4">
        <h3 className="text-[11px] font-bold uppercase tracking-wide mb-1.5 text-black">
          A. Nilai Akademik & Capaian Kompetensi
        </h3>
        <table className="w-full border-collapse border border-slate-800 text-[11px]">
          <thead>
            <tr className="bg-slate-100 text-black">
              <th className="border border-slate-800 py-1.5 px-2 text-center w-8">No</th>
              <th className="border border-slate-800 py-1.5 px-2.5 text-left">
                Mata Pelajaran
              </th>
              <th className="border border-slate-800 py-1.5 px-2 text-center w-16">
                Nilai
              </th>
              {layout.show_predicate && (
                <th className="border border-slate-800 py-1.5 px-2 text-center w-16">
                  Predikat
                </th>
              )}
              {layout.show_description && (
                <th className="border border-slate-800 py-1.5 px-2.5 text-left">
                  Capaian Kompetensi
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {data.scores.map((row, idx) => (
              <tr key={row.subject_id} className="align-top">
                <td className="border border-slate-800 py-1.5 px-2 text-center">{idx + 1}</td>
                <td className="border border-slate-800 py-1.5 px-2.5 font-semibold">
                  {row.subject_name}
                </td>
                <td className="border border-slate-800 py-1.5 px-2 text-center font-bold">
                  {row.score > 0 ? row.score : "-"}
                </td>
                {layout.show_predicate && (
                  <td className="border border-slate-800 py-1.5 px-2 text-center font-bold">
                    {row.predicate}
                  </td>
                )}
                {layout.show_description && (
                  <td className="border border-slate-800 py-1.5 px-2.5 leading-snug">
                    {row.description}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* 5. REKAP KETIDAKHADIRAN & CATATAN WALI KELAS */}
      {(layout.show_attendance || layout.show_homeroom_note) && (
        <section className="grid grid-cols-12 gap-3 mb-6">
          {layout.show_attendance && (
            <div className={layout.show_homeroom_note ? "col-span-5" : "col-span-12"}>
              <h3 className="text-[11px] font-bold uppercase tracking-wide mb-1.5 text-black">
                B. Ketidakhadiran
              </h3>
              <table className="w-full border-collapse border border-slate-800 text-[11px]">
                <tbody>
                  <tr>
                    <td className="border border-slate-800 py-1 px-2.5">Sakit</td>
                    <td className="border border-slate-800 py-1 px-2.5 text-right font-semibold w-20">
                      {data.attendance.sick} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-800 py-1 px-2.5">Izin</td>
                    <td className="border border-slate-800 py-1 px-2.5 text-right font-semibold">
                      {data.attendance.permit} hari
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-800 py-1 px-2.5">Tanpa Keterangan</td>
                    <td className="border border-slate-800 py-1 px-2.5 text-right font-semibold">
                      {data.attendance.absent} hari
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {layout.show_homeroom_note && (
            <div className={`${layout.show_attendance ? "col-span-7" : "col-span-12"} flex flex-col`}>
              <h3 className="text-[11px] font-bold uppercase tracking-wide mb-1.5 text-black">
                {layout.show_attendance ? "C." : "B."} Catatan Wali Kelas
              </h3>
              <div className="flex-1 border border-slate-800 p-2.5 text-[11px] leading-relaxed">
                {data.homeroomNote}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 6. BLOK TANDA TANGAN (3 PIHAK) */}
      <section className="grid grid-cols-3 gap-4 text-[11px] text-center pt-2 break-inside-avoid">
        {/* Orang Tua / Wali */}
        <div className="flex flex-col justify-between min-h-[110px]">
          <div>
            <p className="text-transparent select-none">Tanggal</p>
            <p className="font-semibold">Mengetahui,</p>
            <p>{layout.signer_parent_label}</p>
          </div>
          <div className="pt-12">
            <p className="font-bold border-b border-slate-800 inline-block min-w-[120px] pb-0.5">
              ( ............................ )
            </p>
          </div>
        </div>

        {/* Wali Kelas */}
        <div className="flex flex-col justify-between min-h-[110px]">
          <div>
            <p className="text-transparent select-none">Tanggal</p>
            <p className="font-semibold">
              {layout.signer_homeroom_label} {data.student.class_name}
            </p>
          </div>
          <div className="pt-12">
            <p className="font-bold underline underline-offset-4">
              {data.student.homeroom_teacher}
            </p>
          </div>
        </div>

        {/* Kepala Sekolah */}
        <div className="flex flex-col justify-between min-h-[110px]">
          <div>
            <p>
              {printCityText}, {printDateText}
            </p>
            <p className="font-semibold">Mengetahui,</p>
            <p>{layout.signer_principal_label}</p>
          </div>

          <div className="relative flex flex-col items-center justify-end pt-2">
            {data.school.stamp_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.school.stamp_url}
                alt="Stempel Sekolah"
                className="h-12 w-12 object-contain opacity-80 absolute left-5 bottom-4 pointer-events-none"
              />
            )}
            {canStampDigital && data.signatureDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.signatureDataUrl}
                alt="Tanda Tangan Digital"
                className="h-12 w-auto object-contain mb-1 relative z-10"
              />
            ) : (
              <div className="h-10" />
            )}
            <p className="font-bold underline underline-offset-4">
              {data.principalName}
            </p>
            {data.school.principal_nip && (
              <p className="text-[10px] text-slate-700">
                NIP. {data.school.principal_nip}
              </p>
            )}
          </div>
        </div>
      </section>
    </article>
  );
}
