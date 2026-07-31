/**
 * /help Command Handler
 * Displays available commands to the user.
 */

import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";

export async function handleHelp(ctx: CommandContext<BotContext>): Promise<void> {
  await ctx.reply(
    `📋 <b>الأوامر المتاحة:</b>\n\n` +
      `/start — بدء التفاعل مع البوت\n` +
      `/help  — عرض قائمة الأوامر\n` +
      `/ping  — التحقق من أن البوت يعمل\n` +
      `/analyze — تحليل مباراة بالذكاء الاصطناعي\n\n` +
      `<i>سيتم إضافة المزيد من الميزات قريباً.</i>`,
    { parse_mode: "HTML" }
  );
}
