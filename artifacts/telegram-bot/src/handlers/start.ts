/**
 * /start Command Handler
 * Greets the user when they first interact with the bot.
 */

import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";

export async function handleStart(ctx: CommandContext<BotContext>): Promise<void> {
  const firstName = ctx.from?.first_name ?? "مستخدم";

  await ctx.reply(
    `👋 أهلاً ${firstName}!\n\n` +
      `أنا بوت متطور وقابل للتوسعة.\n` +
      `استخدم /help لعرض الأوامر المتاحة.`,
    { parse_mode: "HTML" }
  );
}
