/**
 * State Handler
 * Processes text messages when the admin is mid-way through a multi-step flow.
 * Returns true if the message was consumed, false to pass to normal routing.
 */

import { InlineKeyboard } from "grammy";
import { BotContext } from "../../types/context.js";
import { getState, setState, clearState } from "../../services/userState.js";
import { loadPeriodic, savePeriodic } from "../../services/dataLoader.js";
import { saveNewRule } from "./rules.js";
import { buildMainMenu } from "./menu.js";

export async function handleStateInput(ctx: BotContext): Promise<boolean> {
  const userId = ctx.from?.id;
  const text = ctx.message?.text;
  if (!userId || !text) return false;

  const state = getState(userId);
  if (!state) return false;

  const cancelKeyboard = new InlineKeyboard().text("❌ إلغاء", "admin:cancel");

  // ── Add Rule: Step 1 — waiting for rule ID ────────────────────
  if (state.action === "add_rule:awaiting_id") {
    const id = text.trim().replace(/\s+/g, "_").toLowerCase();
    if (!id || !/^[a-z0-9_]+$/.test(id)) {
      await ctx.reply(
        "⚠️ المعرّف يجب أن يحتوي على حروف إنجليزية وأرقام وشرطات سفلية فقط.\nمثال: <code>download_link</code>",
        { parse_mode: "HTML", reply_markup: cancelKeyboard }
      );
      return true;
    }
    setState(userId, { action: "add_rule:awaiting_keywords", data: { id } });
    await ctx.reply(
      `✅ المعرّف: <code>${id}</code>\n\n` +
        `<b>الخطوة 2/3</b> — أرسل الكلمات المفتاحية مفصولة بفاصلة:\n` +
        `مثال: <code>تحميل، حمل، برنامج</code>`,
      { parse_mode: "HTML", reply_markup: cancelKeyboard }
    );
    return true;
  }

  // ── Add Rule: Step 2 — waiting for keywords ───────────────────
  if (state.action === "add_rule:awaiting_keywords") {
    const keywords = text
      .split(/[,،\n]+/)
      .map((k) => k.trim())
      .filter(Boolean);
    if (keywords.length === 0) {
      await ctx.reply("⚠️ أرسل كلمة مفتاحية واحدة على الأقل:", {
        reply_markup: cancelKeyboard,
      });
      return true;
    }
    setState(userId, {
      action: "add_rule:awaiting_text",
      data: { ...state.data, keywords: keywords.join("||") },
    });
    await ctx.reply(
      `✅ الكلمات: <code>${keywords.join("، ")}</code>\n\n` +
        `<b>الخطوة 3/3</b> — أرسل نص الرد الذي سيظهر للمستخدمين:`,
      { parse_mode: "HTML", reply_markup: cancelKeyboard }
    );
    return true;
  }

  // ── Add Rule: Step 3 — waiting for reply text ─────────────────
  if (state.action === "add_rule:awaiting_text") {
    const id = state.data["id"]!;
    const keywords = state.data["keywords"]!.split("||");
    await saveNewRule({ id, keywords, reply: text, enabled: true });
    clearState(userId);
    await ctx.reply(
      `✅ <b>تم حفظ الرد بنجاح!</b>\n\n` +
        `🆔 المعرّف: <code>${id}</code>\n` +
        `🔑 الكلمات: ${keywords.join("، ")}\n` +
        `💬 الرد:\n${text}`,
      { parse_mode: "HTML", reply_markup: buildMainMenu() }
    );
    return true;
  }

  // ── Edit Periodic: interval ───────────────────────────────────
  if (state.action === "edit_periodic:awaiting_interval") {
    const minutes = parseInt(text.trim(), 10);
    if (isNaN(minutes) || minutes < 1 || minutes > 10080) {
      await ctx.reply(
        "⚠️ أرسل رقماً صحيحاً بين 1 و10080 دقيقة (أسبوع):",
        { reply_markup: cancelKeyboard }
      );
      return true;
    }
    const config = loadPeriodic();
    config.intervalMinutes = minutes;
    savePeriodic(config);
    clearState(userId);
    await ctx.reply(
      `✅ تم تغيير المدة إلى <b>${minutes} دقيقة</b>.\n⚠️ سيُطبّق في الدورة القادمة.`,
      { parse_mode: "HTML", reply_markup: buildMainMenu() }
    );
    return true;
  }

  // ── Edit Periodic: message text ───────────────────────────────
  if (state.action === "edit_periodic:awaiting_message") {
    const config = loadPeriodic();
    config.message = text;
    savePeriodic(config);
    clearState(userId);
    await ctx.reply(
      `✅ <b>تم حفظ نص الرسالة الدورية.</b>\n\nالنص الجديد:\n${text}`,
      { parse_mode: "HTML", reply_markup: buildMainMenu() }
    );
    return true;
  }

  return false;
}
