import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === "") {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY belum diisi di .env.local. Silakan tambahkan API key Google Gemini untuk mengaktifkan generator AI.",
        },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { title, doc_type, subject_name, grade_level, semester } = body as {
      title?: string;
      doc_type?: string;
      subject_name?: string;
      grade_level?: number;
      semester?: string;
    };

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Anda adalah asisten kurikulum sekolah Indonesia (Kurikulum Merdeka).
Buatkan draf perangkat ajar bertipe "${doc_type || "Modul Ajar"}" untuk:
- Judul: ${title || "Materi Pembelajaran"}
- Mata Pelajaran: ${subject_name || "Umum"}
- Tingkat Kelas: Kelas ${grade_level || 1}
- Semester: ${semester || "Ganjil"}

Kembalikan HANYA JSON valid dengan format persis seperti ini (bahasa Indonesia formal & ringkas):
{
  "learning_objectives": "2-3 kalimat tujuan pembelajaran yang terukur (ABCD/TP)",
  "content_summary": "Ringkasan langkah kegiatan inti (pembukaan, inti, penutup), media ajar, dan bentuk asesmen"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text || "{}";
    const parsed = JSON.parse(rawText);

    return NextResponse.json({
      learning_objectives: parsed.learning_objectives || "",
      content_summary: parsed.content_summary || "",
    });
  } catch (err: unknown) {
    console.error("AI Generate Modul error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal menghasilkan draf perangkat ajar dari Gemini AI.",
      },
      { status: 500 }
    );
  }
}
