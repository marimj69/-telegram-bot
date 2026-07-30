/**
 * Admin — Group Manager
 * View and manage authorized groups + per-group content restrictions.
 */

import { Filter, InlineKeyboard } from "grammy";
import { BotContext } from "../../types/context.js";
import { getAllGroups, getGroup, updateGroupSetting, setGroupAuthorized } from "../../services/groupSettings.js";

type CbCtx = Filter<BotContext, "callback_query:data">;

// ─── Groups List ───────────────────────────────────────────────

export async function showGroupsList(ctx: CbCtx): Promise<void> {
  await ctx.answerCallbackQuery();
  const groups = getAllGroups();
  const entries = Object.entries(groups);

  if (entries.length === 0) {
    await ctx.editMessageText(
      "📭 لا توجد مجموعات مسجّلة بعد.\n\nأضف البوت لمجموعة وأرسل /activate فيها.",
      { reply_markup: new InlineKeyboard().text("🔙 رجوع", "admin:back") }
    );
    return;
  }

  const keyboard = new InlineKeyboard();
  for (const [id, g] of entries) {
    const icon = g.authorized ? "✅" : "⛔";
    keyboard.text(`${icon} ${g.name ?? id}`, `admin:group:${id}`).row();
  }
  keyboard.text("🔙 رجوع", "admin:back");

  await ctx.editMessageText("👥 <b>المجموعات المسجّلة:</b>\n\nاختر مجموعة للإدارة:", {
    parse_mode: "HTML",
    reply_markup: keyboard,
  });
}

// ─── Single Group Settings ─────────────────────────────────────

function buildGroupKeyboard(chatId: string): InlineKeyboard {
  const g = getGroup(Number(chatId));

  const toggle = (val: boolean) => (val ? "🔴 إيقاف" : "🟢 تفعيل");

  return new InlineKeyboard()
    .text(
      `${g.authorized ? "✅ مفعّلة" : "⛔ معطّلة"} — ${g.authorized ? "إلغاء التفعيل" : "تفعيل"}`,
      `admin:group:auth:${chatId}`
    ).row()
    .text(`🔗 الروابط: ${g.blockLinks ? "🚫 مقفلة" : "✅ مفتوحة"} — ${toggle(g.blockLinks)}`, `admin:group:links:${chatId}`).row()
    .text(`📷 الصور: ${g.blockPhotos ? "🚫 مقفلة" : "✅ مفتوحة"} — ${toggle(g.blockPhotos)}`, `admin:group:photos:${chatId}`).row()
    .text(`🎞️ المتحركات: ${g.blockAnimations ? "🚫 مقفلة" : "✅ مفتوحة"} — ${toggle(g.blockAnimations)}`, `admin:group:anims:${chatId}`).row()
    .text(`⭐ الملصقات المميزة: ${g.blockPremiumStickers ? "🚫 مقفلة" : "✅ مفتوحة"} — ${toggle(g.blockPremiumStickers)}`, `admin:group:stickers:${chatId}`).row()
    .text("🔙 رجوع للمجموعات", "admin:groups");
}

export async function showGroupDetail(ctx: CbCtx, chatId: string): Promise<void> {
  await ctx.answerCallbackQuery();
  const g = getGroup(Number(chatId));
  const status = g.authorized ? "✅ مفعّلة" : "⛔ معطّلة";

  await ctx.editMessageText(
    `⚙️ <b>إعدادات: ${g.name ?? chatId}</b>\n` +
    `ID: <code>${chatId}</code>\n` +
    `الحالة: ${status}\n\n` +
    `اختر الإعداد للتبديل:`,
    { parse_mode: "HTML", reply_markup: buildGroupKeyboard(chatId) }
  );
}

// ─── Toggle Handlers ───────────────────────────────────────────

export async function toggleGroupAuth(ctx: CbCtx, chatId: string): Promise<void> {
  const g = getGroup(Number(chatId));
  setGroupAuthorized(Number(chatId), g.name ?? chatId, !g.authorized);
  await ctx.answerCallbackQuery({ text: g.authorized ? "⛔ تم إلغاء التفعيل" : "✅ تم التفعيل" });
  await showGroupDetail(ctx, chatId);
}

export async function toggleGroupSetting(
  ctx: CbCtx,
  chatId: string,
  setting: "blockLinks" | "blockPhotos" | "blockAnimations" | "blockPremiumStickers"
): Promise<void> {
  const g = getGroup(Number(chatId));
  const newValue = !g[setting];
  updateGroupSetting(Number(chatId), setting, newValue);

  const labels: Record<string, string> = {
    blockLinks: `🔗 الروابط ${newValue ? "مقفلة 🚫" : "مفتوحة ✅"}`,
    blockPhotos: `📷 الصور ${newValue ? "مقفلة 🚫" : "مفتوحة ✅"}`,
    blockAnimations: `🎞️ المتحركات ${newValue ? "مقفلة 🚫" : "مفتوحة ✅"}`,
    blockPremiumStickers: `⭐ الملصقات المميزة ${newValue ? "مقفلة 🚫" : "مفتوحة ✅"}`,
  };

  await ctx.answerCallbackQuery({ text: labels[setting] });
  await showGroupDetail(ctx, chatId);
}
