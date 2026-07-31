/**
 * /activate — Authorizes the current group (admin only, in-group command).
 * /deactivate — Removes authorization and bot leaves the group.
 */

import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";
import { isAdmin } from "../middlewares/adminAuth.js";
import { setGroupAuthorized, isGroupAuthorized } from "../services/groupSettings.js";

export async function handleActivate(ctx: CommandContext<BotContext>): Promise<void> {
  const chatType = ctx.chat.type;
  if (chatType !== "group" && chatType !== "supergroup") {
    await ctx.reply("⚠️ هذا الأمر يُستخدم داخل المجموعة فقط.");
    return;
  }

  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) {
    try {
      await ctx.reply("🚫 هذا الأمر للمشرف فقط.");
    } catch {
      console.warn("[Activate] Could not reply because the bot is no longer in this group.");
    }
    return;
  }

  const chatId = ctx.chat.id;
  const chatTitle = ctx.chat.title ?? String(chatId);

  if (isGroupAuthorized(chatId)) {
    await ctx.reply("✅ المجموعة مفعّلة بالفعل.");
    return;
  }

  setGroupAuthorized(chatId, chatTitle, true);
  await ctx.reply(
    `✅ <b>تم تفعيل المجموعة بنجاح!</b>\n\n` +
    `المجموعة: <b>${chatTitle}</b>\n` +
    `ID: <code>${chatId}</code>\n\n` +
    `يمكنك الآن إدارة الإعدادات من /admin في الخاص.`,
    { parse_mode: "HTML" }
  );
  console.log(`[Activate] Group authorized: ${chatTitle} (${chatId}) by admin ${userId}`);
}

export async function handleDeactivate(ctx: CommandContext<BotContext>): Promise<void> {
  const chatType = ctx.chat.type;
  if (chatType !== "group" && chatType !== "supergroup") {
    await ctx.reply("⚠️ هذا الأمر يُستخدم داخل المجموعة فقط.");
    return;
  }

  const userId = ctx.from?.id;
  if (!userId || !isAdmin(userId)) {
    await ctx.reply("🚫 هذا الأمر للمشرف فقط.");
    return;
  }

  const chatId = ctx.chat.id;
  const chatTitle = ctx.chat.title ?? String(chatId);

  setGroupAuthorized(chatId, chatTitle, false);
  await ctx.reply("⛔ تم إلغاء تفعيل المجموعة. سأغادر الآن.");
  await ctx.api.leaveChat(chatId);
  console.log(`[Deactivate] Group deauthorized: ${chatTitle} (${chatId}) by admin ${userId}`);
}
