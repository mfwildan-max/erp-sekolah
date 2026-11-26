"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  FileEdit,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Search,
  Plus,
  Send,
  Check,
  RotateCcw,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AcademicDocStatus,
  AcademicDocument,
  AcademicStudioContextData,
} from "@/lib/fase4/types";
import {
  deleteAcademicDocument,
  updateAcademicDocumentStatus,
} from "@/lib/fase4/actions";
import { DocumentModal } from "./document-modal";

interface AcademicStudioClientProps {
  schoolId: string;
  initialData: AcademicStudioContextData;
}

const STATUS_BADGE: Record<
  string,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  pending_review: {
    label: "Menunggu Review",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  revision_needed: {
    label: "Perlu Revisi",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  approved: {
    label: "Disetujui & Terbit",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

const DOC_TYPE_BADGE: Record<string, string> = {
  "Modul Ajar": "bg-blue-50 text-blue-700 border-blue-200",
  RPP: "bg-indigo-50 text-indigo-700 border-indigo-200",
  LKPD: "bg-teal-50 text-teal-700 border-teal-200",
  "Bahan Ajar": "bg-purple-50 text-purple-700 border-purple-200",
};

export function AcademicStudioClient({
  schoolId,
  initialData,
}: AcademicStudioClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<AcademicDocument | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialData.documents.filter((doc) => {
      const teacherName = doc.teacher?.full_name?.toLowerCase() || "";
      const matchSearch =
        !q || doc.title.toLowerCase().includes(q) || teacherName.includes(q);
      const matchType = typeFilter === "all" || doc.doc_type === typeFilter;
      const matchSubject = subjectFilter === "all" || doc.subject_id === subjectFilter;
      const matchGrade =
        gradeFilter === "all" || String(doc.grade_level) === gradeFilter;
      const matchStatus = statusFilter === "all" || doc.status === statusFilter;
      return matchSearch && matchType && matchSubject && matchGrade && matchStatus;
    });
  }, [initialData.documents, search, typeFilter, subjectFilter, gradeFilter, statusFilter]);

  const handleStatusChange = async (
    doc: AcademicDocument,
    nextStatus: AcademicDocStatus
  ) => {
    let reviewerNote: string | undefined;
    if (nextStatus === "revision_needed") {
      const noteInput = prompt(
        `Masukkan catatan revisi untuk "${doc.title}":`,
        doc.reviewer_note || "Mohon lengkapi bagian asesmen."
      );
      if (noteInput === null) return;
      reviewerNote = noteInput;
    } else if (nextStatus === "approved") {
      reviewerNote = "Disetujui untuk digunakan pada pembelajaran.";
    }

    setBusyId(doc.id);
    const res = await updateAcademicDocumentStatus({
      id: doc.id,
      status: nextStatus,
      reviewer_note: reviewerNote,
    });
    setBusyId(null);

    if (!res.success) {
      alert(res.error || "Gagal memperbarui status");
      return;
    }
    router.refresh();
  };

  const handleDelete = async (doc: AcademicDocument) => {
    if (!confirm(`Hapus perangkat ajar "${doc.title}"?`)) return;
    setBusyId(doc.id);
    const res = await deleteAcademicDocument(doc.id);
    setBusyId(null);
    if (!res.success) {
      alert(res.error || "Gagal menghapus perangkat ajar");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Academic Studio & Perangkat Ajar
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kelola Modul Ajar, RPP, LKPD, dan Bahan Ajar lengkap dengan alur review Kepala Sekolah.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingDoc(null);
            setModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5 rounded-xl shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Perangkat
        </Button>
      </div>

      {/* 5 Summary Status Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Total Perangkat</p>
            <p className="text-xl font-bold text-slate-900">{initialData.summary.total}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <FileEdit className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Draft</p>
            <p className="text-xl font-bold text-slate-900">{initialData.summary.draft}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Menunggu Review</p>
            <p className="text-xl font-bold text-slate-900">
              {initialData.summary.pending_review}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Perlu Revisi</p>
            <p className="text-xl font-bold text-slate-900">
              {initialData.summary.revision_needed}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-2xs col-span-2 sm:col-span-1">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Disetujui & Terbit</p>
            <p className="text-xl font-bold text-slate-900">
              {initialData.summary.approved}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul perangkat ajar atau nama guru penyusun..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Jenis</option>
            <option value="Modul Ajar">Modul Ajar</option>
            <option value="RPP">RPP</option>
            <option value="LKPD">LKPD</option>
            <option value="Bahan Ajar">Bahan Ajar</option>
          </select>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Mapel</option>
            {initialData.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Tingkat</option>
            {[1, 2, 3, 4, 5, 6].map((g) => (
              <option key={g} value={String(g)}>
                Tingkat {g}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700"
          >
            <option value="all">Semua Status</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Menunggu Review</option>
            <option value="revision_needed">Perlu Revisi</option>
            <option value="approved">Disetujui & Terbit</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-5">Perangkat Ajar</th>
                <th className="py-3.5 px-4">Jenis & Mapel</th>
                <th className="py-3.5 px-4">Tingkat</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Alur & Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Tidak ada perangkat ajar yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => {
                  const statusBadge = STATUS_BADGE[doc.status] || STATUS_BADGE.draft;
                  const typeClass =
                    DOC_TYPE_BADGE[doc.doc_type] ||
                    "bg-slate-50 text-slate-700 border-slate-200";

                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 max-w-md">
                        <p className="font-bold text-slate-900">{doc.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Penyusun: {doc.teacher?.full_name || "Guru"} • Semester {doc.semester}
                        </p>
                        {doc.reviewer_note && (
                          <p className="text-[11px] text-slate-500 italic mt-1 bg-slate-50 px-2 py-1 rounded-md border border-slate-100">
                            Catatan Review: {doc.reviewer_note}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <Badge variant="outline" className={typeClass}>
                            {doc.doc_type}
                          </Badge>
                          <p className="text-[11px] font-medium text-slate-600">
                            {doc.subject?.name || "Umum"}
                          </p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        Tingkat {doc.grade_level}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline" className={statusBadge.className}>
                          {statusBadge.label}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                          {(doc.status === "draft" || doc.status === "revision_needed") && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busyId === doc.id}
                              onClick={() => handleStatusChange(doc, "pending_review")}
                              className="h-8 px-2.5 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1"
                            >
                              <Send className="w-3 h-3" />
                              Ajukan
                            </Button>
                          )}

                          {doc.status === "pending_review" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={busyId === doc.id}
                                onClick={() => handleStatusChange(doc, "approved")}
                                className="h-8 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                              >
                                <Check className="w-3 h-3" />
                                Setujui
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={busyId === doc.id}
                                onClick={() => handleStatusChange(doc, "revision_needed")}
                                className="h-8 px-2.5 text-xs text-amber-700 border-amber-200 hover:bg-amber-50 gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Revisi
                              </Button>
                            </>
                          )}

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingDoc(doc);
                              setModalOpen(true);
                            }}
                            className="h-8 px-2.5 text-xs"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyId === doc.id}
                            onClick={() => handleDelete(doc)}
                            className="h-8 px-2.5 text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <DocumentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => router.refresh()}
        document={editingDoc}
        schoolId={schoolId}
        academicYears={initialData.academicYears}
        subjects={initialData.subjects}
        teachers={initialData.teachers}
      />
    </div>
  );
}
