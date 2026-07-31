import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";
import { analyzeFootballMatch } from "../services/gemini.js";

export async function handleAnalyze(ctx: CommandContext<BotContext>): Promise<void> {
  const match = ctx.match?.trim();
  if (!match) {
    await ctx.reply("⚽ أرسل المباراة بهذا الشكل:\n/analyze ريال مدريد ضد غلطة سراي");
    return;
  }

  const waiting = await ctx.reply("⏳ جارٍ إعداد التحليل من Gemini...");
  try {
    const analysis = await analyzeFootballMatch(match);
    await ctx.api.editMessageText(ctx.chat.id, waiting.message_id, analysis);
  } catch (error) {
    if (error instanceof Error && error.message === "GEMINI_API_KEY_MISSING") {
      await ctx.api.editMessageText(
        ctx.chat.id,
        waiting.message_id,
        "⚠️ ميزة تحليل المباريات غير مفعّلة حالياً.\nيرجى إضافة GEMINI_API_KEY في إعدادات المشروع."
      );
      return;
    }
    console.error("[FootballAI] Gemini request failed:", error);
    await ctx.api.editMessageText(
      ctx.chat.id,
      waiting.message_id,
      "❌ تعذر إنشاء التحليل حالياً. حاول مرة أخرى لاحقاً."
    );
  }
}