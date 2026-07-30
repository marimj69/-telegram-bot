/**
 * /mute  — Restricts a user (reply to their message, admin only in-group).
 * /unmute — Removes restriction (reply to their message, admin only in-group).
 *
 * Restriction = cannot send messages.
 * Duration selected via inline keyboard: 10 / 20 / 30 / 40 min / 1 hour.
 */

import { CommandContext, InlineKeyboard } from "grammy";
import { BotContext } from "../types/context.js";
import { isAdmin } from "../middlewares/adminAuth.js";
import { isGroupAuthorized } from "../services/groupSettings.js";

// ─── Duration Options ──────────────────────────────────────────

const DURATIONS = [
  { label: "10 دقائق", minutes: 10 },
  { label: "20 دقيقة", minutes: 20 },
  { label: "30 دقيقة", minutes: 30 },
  { label: "40 دقيقة", minutes: 40 },
  { label: "⏰ ساعة كاملة", minutes: 60 },
];

// ─── /mute ─────────────────────────────────────────────────────

export async function handleMute(ctx: CommandContext<BotContext>): Promise<void> {
  const chatType = ctx.chat.type;
  if (chatType !== "group" && chatType !== "supergroup") return;

  const adminId = ctx.from?.id;
  if (!adminId || !isAdmin(adminId)) {
    const msg = await ctx.reply("🚫 هذا الأمر للمشرفين فقط.");
    setTimeout(() => ctx.api.deleteMessage(ctx.chat.id, msg.message_id).catch(() => {}), 4000);
    return;
  }

  if (!isGroupAuthorized(ctx.chat.id)) return;

  const msg = ctx.message!;
  const target = msg.reply_to_message?.from;
  if (!target) {
    const notice = await ctx.reply("↩️ يجب الرد على رسالة المستخدم المراد تقييده.");
    setTimeout(() => ctx.api.deleteMessage(ctx.chat.id, notice.message_id).catch(() => {}), 4000);
    return;
  }

  if (target.id === adminId) {
    await ctx.reply("🤔 لا يمكنك تقييد نفسك.");
    return;
  }

  const chatId = ctx.chat.id;
  const userId = target.id;
  const name = target.first_name;

  const keyboard = new InlineKeyboard();
  DURATIONS.forEach((d, i) => {
    keyboard.text(d.label, `mute:${userId}:${chatId}:${d.minutes}`);
    if (i % 2 === 1) keyboard.row();
  });
  keyboard.row().text("❌ إلغاء", `mute_cancel:${msg.message_id}`);

  await ctx.reply(
    `🔇 تقييد <b>${name}</b> — اختر مدة التقييد:`,
    { parse_mode: "HTML", reply_markup: keyboard }
  );

  ctx.api.deleteMessage(chatId, msg.message_id).catch(() => {});
}

// ─── /unmute ───────────────────────────────────────────────────

export async function handleUnmute(ctx: CommandContext<BotContext>): Promise<void> {
  const chatType = ctx.chat.type;
  if (chatType !== "group" && chatType !== "supergroup") return;

  const adminId = ctx.from?.id;
  if (!adminId || !isAdmin(adminId)) return;
  if (!isGroupAuthorized(ctx.chat.id)) return;

  const msg = ctx.message!;
  const target = msg.reply_to_message?.from;
  if (!target) {
    const notice = await ctx.reply("↩️ يجب الرد على رسالة المستخدم المراد رفع تقييده.");
    setTimeout(() => ctx.api.deleteMessage(ctx.chat.id, notice.message_id).catch(() => {}), 4000);
    return;
  }

  const chatId = ctx.chat.id;

  try {
    await ctx.api.restrictChatMember(chatId, target.id, {
      can_send_messages: true,
      can_send_audios: true,
      can_send_documents: true,
      can_send_photos: true,
      can_send_videos: true,
      can_send_video_notes: true,
      can_send_voice_notes: true,
      can_send_polls: true,
      can_send_other_messages: true,
      can_add_web_page_previews: true,
      can_change_info: false,
      can_invite_users: true,
      can_pin_messages: false,
    });

    const notice = await ctx.reply(
      `✅ تم رفع التقييد عن <b>${target.first_name}</b>. يمكنه التحدث الآن.`,
      { parse_mode: "HTML" }
    );
    ctx.api.deleteMessage(chatId, msg.message_id).catch(() => {});
    setTimeout(() => ctx.api.deleteMessage(chatId, notice.message_id).catch(() => {}), 6000);
  } catch (err) {
    console.error("[Unmute] Failed:", err);
    await ctx.reply("❌ فشل رفع التقييد. تحقق من صلاحيات البوت.");
  }
}

// ─── Apply mute (called from callback handler) ─────────────────

export async function applyMute(
  chatId: number,
  userId: number,
  minutes: number,
  api: BotContext["api"]
): Promise<void> {
  const untilDate = Math.floor(Date.now() / 1000) + minutes * 60;

  await api.restrictChatMember(
    chatId,
    userId,
    {
      can_send_messages: false,
      can_send_audios: false,
      can_send_documents: false,
      can_send_photos: false,
      can_send_videos: false,
      can_send_video_notes: false,
      can_send_voice_notes: false,
      can_send_polls: false,
      can_send_other_messages: false,
      can_add_web_page_previews: false,
      can_change_info: false,
      can_invite_users: false,
      can_pin_messages: false,
    },
    { until_date: untilDate }
  );
}
