import { NextResponse } from "next/server";

const MODEL = "gemini-3.5-flash-lite";

export async function POST(req: Request) {
  try {
    const { prompt, system, temperature } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({ error: "API Key Gemini belum diatur di Vercel." }, { status: 500 });
    }
    if (typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({ error: "Perintah (prompt) kosong." }, { status: 400 });
    }

    const body: Record<string, unknown> = {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      // JSON murni dan suhu sedang: rapi, tapi soalnya tetap bervariasi.
      generationConfig: {
        temperature: typeof temperature === "number" ? Math.min(Math.max(temperature, 0), 1.5) : 0.9,
        responseMimeType: "application/json",
      },
    };
    if (typeof system === "string" && system.trim()) {
      body.systemInstruction = { parts: [{ text: system }] };
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent?key=" + apiKey,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || "Gagal menghubungi Gemini");

    const parts: Array<{ text?: string }> = data?.candidates?.[0]?.content?.parts ?? [];
    const aiText = parts.map((p) => p.text ?? "").join("");
    if (!aiText) throw new Error("AI tidak memberi jawaban. Coba lagi dengan materi yang lebih pendek.");

    return NextResponse.json({ text: aiText });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
