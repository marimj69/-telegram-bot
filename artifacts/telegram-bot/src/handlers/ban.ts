/**
 * /ban — Ban a member by replying to their message.
 * Only users registered in data/config.json as bot admins can use it.
 */

import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";
import { isAdmin } from "../middlewares/adminAuth.js";
import { isGroupAuthorized } from "../services/groupSettings.js";

export async function handleBan(ctx: CommandContext<BotContext>): Promise<void> {
  if (ctx.chat.type !== "group" && ctx.chat.type !== "supergroup") return;

  const adminId = ctx.from?.id;
  if (!adminId || !isAdmin(adminId) || !isGroupAuthorized(ctx.chat.id)) {
    await ctx.reply("🚫 هذا الأمر للمشرفين المصرّح لهم فقط.");
    return;
  }

  const target = ctx.message?.reply_to_message?.from;
  if (!target) {
    await ctx.reply("↩️ يجب الرد على رسالة الشخص المراد حظره ثم إرسال /ban.");
    return;
  }

  if (target.id === adminId || target.is_bot) {
    await ctx.reply("⚠️ لا يمكن حظر هذا المستخدم.");
    return;
  }

  try {
    await ctx.api.banChatMember(ctx.chat.id, target.id);
    await ctx.api.deleteMessage(ctx.chat.id, ctx.message!.message_id).catch(() => {});
    const notice = await ctx.reply(
      `🚫 تم حظر <b>${target.first_name}</b> من المجموعة.`,
      { parse_mode: "HTML" },
    );
    setTimeout(
      () => ctx.api.deleteMessage(ctx.chat.id, notice.message_id).catch(() => {}),
      6000,
    );
  } catch (error) {
    console.error("[Ban] Failed:", error);
    await ctx.reply("❌ فشل الحظر. تأكد أن البوت مشرف ولديه صلاحية حظر الأعضاء.");
  }
}