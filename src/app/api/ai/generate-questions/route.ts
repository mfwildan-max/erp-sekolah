import { NextRequest, NextResponse } from "next/server";

interface GeneratedQuestion {
  question_type: "PG" | "BS" | "ISIAN" | "ESAI";
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  short_answer: string;
  difficulty: "Mudah" | "Sedang" | "Sulit";
  points: number;
  is_rtl: boolean;
}

function buildFallbackQuestions(
  subjectName: string,
  topic: string,
  count: number,
  qType: "PG" | "BS" | "ISIAN" | "ESAI"
): GeneratedQuestion[] {
  const results: GeneratedQuestion[] = [];
  for (let i = 1; i <= count; i++) {
    if (qType === "BS") {
      results.push({
        question_type: "BS",
        question_text: `(${subjectName} - ${topic}) Pernyataan ke-${i}: Pemahaman konsep dasar ${topic} membantu siswa menyelesaikan soal secara sistematis.`,
        option_a: "Benar",
        option_b: "Salah",
        option_c: "-",
        option_d: "-",
        correct_answer: "Benar",
        short_answer: "",
        difficulty: "Mudah",
        points: 10,
        is_rtl: false,
      });
    } else if (qType === "ISIAN") {
      results.push({
        question_type: "ISIAN",
        question_text: `(${subjectName}) Sebutkan istilah utama yang dipelajari pada topik ${topic} (Soal ${i}): ...`,
        option_a: "-",
        option_b: "-",
        option_c: "-",
        option_d: "-",
        correct_answer: topic,
        short_answer: topic,
        difficulty: "Sedang",
        points: 15,
        is_rtl: false,
      });
    } else if (qType === "ESAI") {
      results.push({
        question_type: "ESAI",
        question_text: `(${subjectName}) Jelaskan dengan kalimat Anda sendiri penerapan ${topic} dalam kehidupan sehari-hari! (Soal ${i})`,
        option_a: "-",
        option_b: "-",
        option_c: "-",
        option_d: "-",
        correct_answer: "Menunggu koreksi guru",
        short_answer: "",
        difficulty: "Sulit",
        points: 20,
        is_rtl: false,
      });
    } else {
      results.push({
        question_type: "PG",
        question_text: `(${subjectName}) Manakah pernyataan yang paling tepat mengenai ${topic} pada bagian ke-${i}?`,
        option_a: `Konsep utama ${topic} diterapkan secara terstruktur`,
        option_b: `Tidak ada hubungan dengan materi ${subjectName}`,
        option_c: `Hanya berlaku tanpa aturan dasar`,
        option_d: `Semua pernyataan di atas keliru`,
        correct_answer: "A",
        short_answer: "",
        difficulty: "Sedang",
        points: 10,
        is_rtl: false,
      });
    }
  }
  return results;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const subjectName = String(body.subjectName || "Umum").trim();
    const topic = String(body.topic || "Materi Pembelajaran").trim();
    const count = Math.min(20, Math.max(1, Number(body.count) || 5));
    const questionType = (["PG", "BS", "ISIAN", "ESAI"].includes(body.questionType)
      ? body.questionType
      : "PG") as "PG" | "BS" | "ISIAN" | "ESAI";

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        questions: buildFallbackQuestions(subjectName, topic, count, questionType),
        source: "template",
      });
    }

    const prompt = `Buatlah ${count} soal ujian sekolah mata pelajaran "${subjectName}" dengan topik "${topic}" bertipe "${questionType}" dalam Bahasa Indonesia yang baik dan sesuai kurikulum sekolah.
Kembalikan HANYA JSON array valid tanpa markdown code block, di mana setiap item memiliki field persis berikut:
{
  "question_type": "${questionType}",
  "question_text": "teks pertanyaan",
  "option_a": "opsi A (atau 'Benar' untuk BS, '-' untuk ISIAN/ESAI)",
  "option_b": "opsi B (atau 'Salah' untuk BS, '-' untuk ISIAN/ESAI)",
  "option_c": "opsi C (atau '-' untuk BS/ISIAN/ESAI)",
  "option_d": "opsi D (atau '-' untuk BS/ISIAN/ESAI)",
  "correct_answer": "A/B/C/D untuk PG, 'Benar'/'Salah' untuk BS, jawaban singkat untuk ISIAN, atau rubrik singkat untuk ESAI",
  "short_answer": "isi jawaban singkat jika tipe ISIAN, selain itu kosong ''",
  "difficulty": "Mudah" | "Sedang" | "Sulit",
  "points": 10,
  "is_rtl": false
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5 },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({
        questions: buildFallbackQuestions(subjectName, topic, count, questionType),
        source: "template",
      });
    }

    const json = await res.json();
    const rawText: string =
      json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error("Format respons AI tidak valid");
    }

    return NextResponse.json({ questions: parsed, source: "gemini" });
  } catch {
    return NextResponse.json(
      {
        questions: buildFallbackQuestions("Umum", "Evaluasi Materi", 3, "PG"),
        source: "template",
      },
      { status: 200 }
    );
  }
}
