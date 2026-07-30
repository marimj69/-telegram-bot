/**
 * Admin — Periodic Messages Settings
 */

import { Filter, InlineKeyboard } from "grammy";
import { BotContext } from "../../types/context.js";

type CbCtx = Filter<BotContext, "callback_query:data">;
import { loadPeriodic, savePeriodic } from "../../services/dataLoader.js";
import { setState } from "../../services/userState.js";

function buildPeriodicKeyboard(enabled: boolean): InlineKeyboard {
  return new InlineKeyboard()
    .text(enabled ? "🔴 إيقاف الإرسال" : "🟢 تفعيل الإرسال", "admin:periodic:toggle")
    .row()
    .text("✏️ تعديل المدة", "admin:periodic:edit_interval")
    .row()
    .text("📝 تعديل نص الرسالة", "admin:periodic:edit_message")
    .row()
    .text("🔙 رجوع", "admin:back");
}

export async function showPeriodicSettings(ctx: CbCtx): Promise<void> {
  await ctx.answerCallbackQuery();
  const config = loadPeriodic();
  const status = config.enabled ? "🟢 مفعّل" : "🔴 متوقف";

  await ctx.editMessageText(
    `⏰ <b>إعدادات الرسائل الدورية</b>\n\n` +
    `الحالة: ${status}\n` +
    `المدة: كل <b>${config.intervalMinutes}</b> دقيقة\n` +
    `عدد المجموعات: <b>${config.groups.length}</b>\n\n` +
    `📝 <b>نص الرسالة:</b>\n${config.message}`,
    {
      parse_mode: "HTML",
      reply_markup: buildPeriodicKeyboard(config.enabled),
    }
  );
}

export async function togglePeriodic(ctx: CbCtx): Promise<void> {
  const config = loadPeriodic();
  config.enabled = !config.enabled;
  savePeriodic(config);

  await ctx.answerCallbackQuery({
    text: config.enabled ? "🟢 تم التفعيل" : "🔴 تم الإيقاف",
    show_alert: true,
  });

  await showPeriodicSettings(ctx);
}

export async function startEditInterval(ctx: CbCtx): Promise<void> {
  await ctx.answerCallbackQuery();
  setState(ctx.from.id, { action: "edit_periodic:awaiting_interval", data: {} });

  await ctx.editMessageText(
    "✏️ <b>تعديل مدة الإرسال</b>\n\nأرسل عدد الدقائق (مثال: <code>60</code>):",
    {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard().text("❌ إلغاء", "admin:periodic:view"),
    }
  );
}

export async function startEditMessage(ctx: CbCtx): Promise<void> {
  await ctx.answerCallbackQuery();
  setState(ctx.from.id, { action: "edit_periodic:awaiting_message", data: {} });

  const { message } = loadPeriodic();
  await ctx.editMessageText(
    `📝 <b>تعديل نص الرسالة الدورية</b>\n\nالنص الحالي:\n<code>${message}</code>\n\nأرسل النص الجديد:`,
    {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard().text("❌ إلغاء", "admin:periodic:view"),
    }
  );
}
