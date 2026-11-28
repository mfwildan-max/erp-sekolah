"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Save,
  Loader2,
  CheckCircle2,
  Mail,
  PenTool,
  Trash2,
  Upload,
  Eraser,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

export function ProfileClient() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Digital Signature states
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [autoStamp, setAutoStamp] = useState(false);
  const [isSavingSig, setIsSavingSig] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUserId(user.id);
          setEmail(user.email || "");
          setFullName(
            (user.user_metadata?.full_name as string) ||
              user.email?.split("@")[0] ||
              ""
          );

          const { data: profileRow } = await supabase
            .from("profiles")
            .select("signature_data_url, auto_stamp_signature")
            .eq("id", user.id)
            .single();

          if (profileRow?.signature_data_url) {
            setSignatureDataUrl(profileRow.signature_data_url);
          }
          if (typeof profileRow?.auto_stamp_signature === "boolean") {
            setAutoStamp(profileRow.auto_stamp_signature);
          }
        }
      } catch {
        // Fallback localStorage
      } finally {
        try {
          const savedSig = localStorage.getItem("digital_signature");
          const savedStamp = localStorage.getItem("auto_stamp_signature");
          if (savedSig) setSignatureDataUrl((prev) => prev || savedSig);
          if (savedStamp === "true") setAutoStamp(true);
        } catch {
          // Ignore
        }
        setIsLoading(false);
      }
    };
    loadUser();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        email: email.trim(),
        data: { full_name: fullName.trim() },
      });

      if (error) {
        setFeedback({ type: "error", text: error.message });
        setIsSaving(false);
        return;
      }

      if (userId) {
        await supabase
          .from("profiles")
          .upsert({ id: userId, full_name: fullName.trim(), email: email.trim() });
      }

      setFeedback({
        type: "success",
        text: "Profil pengguna berhasil diperbarui. Jika mengubah email, silakan cek kotak masuk untuk konfirmasi.",
      });
      router.refresh();
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memperbarui profil.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Canvas drawing helpers
  const getCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const startDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0f172a";
    setIsDrawing(true);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (canvasRef.current) {
      setSignatureDataUrl(canvasRef.current.toDataURL("image/png"));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureDataUrl(null);
  };

  const handleUploadSignature = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSignatureDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSignature = async (deleteMode = false) => {
    setIsSavingSig(true);
    setFeedback(null);
    const nextUrl = deleteMode ? null : signatureDataUrl;

    try {
      if (deleteMode) {
        clearCanvas();
      }
      localStorage.setItem("digital_signature", nextUrl || "");
      localStorage.setItem("auto_stamp_signature", String(autoStamp));

      if (userId) {
        const supabase = createClient();
        await supabase.from("profiles").upsert({
          id: userId,
          full_name: fullName.trim() || "Pengguna",
          email: email.trim() || null,
          signature_data_url: nextUrl,
          auto_stamp_signature: autoStamp,
        });
      }

      setFeedback({
        type: "success",
        text: deleteMode
          ? "Tanda tangan digital berhasil dihapus."
          : "Tanda tangan digital & pengaturan pembubuhan otomatis berhasil disimpan.",
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan tanda tangan.",
      });
    } finally {
      setIsSavingSig(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Profil Pengguna & Tanda Tangan Digital
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Kelola identitas akun serta tanda tangan digital untuk dokumen rapor dan sertifikat.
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

      {/* Profil Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs"
      >
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Informasi Akun Aktif</h2>
            <p className="text-xs text-slate-400">
              {isLoading ? "Memuat data akun..." : `User ID: ${userId || "-"}`}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Nama Lengkap *
          </label>
          <Input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Contoh: Admin Yayasan"
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            Alamat Email
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <Button
            type="submit"
            disabled={isSaving || isLoading}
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
                Simpan Profil
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Tanda Tangan Digital */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-2xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Tanda Tangan Digital</h2>
              <p className="text-xs text-slate-400">
                Coret langsung di kanvas atau unggah gambar tanda tangan (PNG/JPG).
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Unggah Gambar</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleUploadSignature}
              className="hidden"
            />
          </label>
        </div>

        {/* HTML5 Canvas */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Kanvas Coretan</span>
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              Bersihkan Kanvas
            </button>
          </div>
          <canvas
            ref={canvasRef}
            width={560}
            height={160}
            onMouseDown={startDraw}
            onMouseMove={draw}
            onMouseUp={stopDraw}
            onMouseLeave={stopDraw}
            onTouchStart={startDraw}
            onTouchMove={draw}
            onTouchEnd={stopDraw}
            className="w-full h-40 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 cursor-crosshair touch-none"
          />
        </div>

        {/* Preview Tersimpan */}
        {signatureDataUrl && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-slate-500">
                Pratinjau Tanda Tangan Aktif:
              </p>
              <img
                src={signatureDataUrl}
                alt="Tanda tangan digital"
                className="h-14 object-contain bg-white rounded-lg border border-slate-200 px-2"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSavingSig}
              onClick={() => handleSaveSignature(true)}
              className="text-rose-600 border-rose-200 hover:bg-rose-50 gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus
            </Button>
          </div>
        )}

        {/* Auto-stamp Toggle */}
        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={autoStamp}
            onChange={(e) => setAutoStamp(e.target.checked)}
            className="rounded border-slate-300 text-blue-600"
          />
          <span>
            Bubuhkan otomatis pada dokumen resmi (Rapor Digital & Sertifikat Tahfidz)
          </span>
        </label>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <Button
            type="button"
            disabled={isSavingSig}
            onClick={() => handleSaveSignature(false)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 rounded-xl"
          >
            {isSavingSig ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Simpan Tanda Tangan
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
