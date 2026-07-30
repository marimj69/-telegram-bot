/**
 * Admin Menu — Main control panel sent in private chat.
 */

import { CommandContext, InlineKeyboard } from "grammy";
import { BotContext } from "../../types/context.js";

export function buildMainMenu(): InlineKeyboard {
  return new InlineKeyboard()
    .text("📋 عرض الردود", "admin:rules:list").row()
    .text("➕ إضافة رد جديد", "admin:rules:add").row()
    .text("👥 إدارة المجموعات", "admin:groups").row()
    .text("⏰ الرسائل الدورية", "admin:periodic:view").row()
    .text("📊 إحصائيات", "admin:stats");
}

export async function handleAdmin(ctx: CommandContext<BotContext>): Promise<void> {
  if (ctx.chat.type !== "private") {
    await ctx.reply("🔒 يُستخدم هذا الأمر في الخاص فقط.");
    return;
  }

  await ctx.reply(
    "🛠️ <b>لوحة التحكم</b>\n\nاختر ما تريد:",
    { parse_mode: "HTML", reply_markup: buildMainMenu() }
  );
}
