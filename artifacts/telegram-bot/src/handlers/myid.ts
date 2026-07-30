/**
 * /myid — Shows the user their Telegram ID.
 * Used to get your ID before registering as admin.
 */

import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";
import { isAdmin } from "../middlewares/adminAuth.js";

export async function handleMyId(ctx: CommandContext<BotContext>): Promise<void> {
  const userId = ctx.from?.id;
  const username = ctx.from?.username ? `@${ctx.from.username}` : "—";
  const adminStatus = userId && isAdmin(userId) ? "✅ أنت مشرف" : "❌ لست مشرفاً بعد";

  await ctx.reply(
    `🪪 <b>معلوماتك:</b>\n\n` +
    `🔢 ID: <code>${userId}</code>\n` +
    `👤 اسم المستخدم: ${username}\n` +
    `🛡️ الصلاحية: ${adminStatus}`,
    { parse_mode: "HTML" }
  );
}
