import { GoogleGenAI } from "@google/genai";

// Gemini 2.5 Flash is unavailable for this account; use the current Flash model.
const MODEL = "gemini-3-flash-preview";

function getClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  return key ? new GoogleGenAI({ apiKey: key }) : null;
}

export async function analyzeFootballMatch(match: string): Promise<string> {
  const client = getClient();
  if (!client) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const response = await client.models.generateContent({
    model: MODEL,
    contents: `حلل مباراة كرة القدم التالية تحليلاً عاماً باللغة العربية: ${match}`,
    config: {
      systemInstruction: `أنت Football AI Analyst داخل بوت Telegram.
حلل المباراة اعتماداً على المعرفة العامة للنموذج فقط، ولا تستخدم أي مواقع أو APIs أو نتائج مباشرة.
لا تخترع إصابات أو تشكيلات أو إحصائيات مؤكدة. إذا لم تكن المعلومة مؤكدة، صغها كتوقع أو تحليل عام.
أعد الإجابة بهذا الهيكل العربي EXACTLY:
⚽ المباراة:
الفريق الأول × الفريق الثاني

📊 تحليل المباراة

🔹 نقاط قوة الفريق الأول

🔹 نقاط قوة الفريق الثاني

📈 توقع مجريات المباراة

🎯 النتيجة المتوقعة

⚽ اللاعب المتوقع أن يكون مؤثراً

📋 نسبة استحواذ متوقعة

🚩 ركنيات متوقعة

🟨 بطاقات متوقعة

⭐ أفضل لاعب متوقع

📝 ملخص نهائي

اختم دائماً بعبارة: ⚠️ هذا تحليل وتوقع عام، وليس نتيجة مؤكدة.`,
      maxOutputTokens: 8192,
    },
  });

  return response.text?.trim() || "تعذر إنشاء التحليل حالياً.";
}