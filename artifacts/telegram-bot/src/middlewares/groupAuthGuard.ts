/**
 * Group Auth Guard
 * When the bot joins a group, checks if it's authorized.
 * If not → sends a message and leaves immediately.
 */

import { MiddlewareFn } from "grammy";
import { BotContext } from "../types/context.js";
import { isGroupAuthorized, setGroupAuthorized } from "../services/groupSettings.js";

export const groupAuthGuard: MiddlewareFn<BotContext> = async (ctx, next) => {
  // Detect when the bot itself is added to a group
  if (ctx.myChatMember) {
    const newStatus = ctx.myChatMember.new_chat_member.status;
    const oldStatus = ctx.myChatMember.old_chat_member.status;
    const chatId = ctx.myChatMember.chat.id;
    const chatType = ctx.myChatMember.chat.type;
    const chatTitle = ctx.myChatMember.chat.title ?? String(chatId);

    const justAdded =
      (chatType === "group" || chatType === "supergroup") &&
      (newStatus === "member" || newStatus === "administrator") &&
      (oldStatus === "left" || oldStatus === "kicked");

    if (justAdded) {
      if (!isGroupAuthorized(chatId)) {
        console.log(`[GroupGuard] Bot added to unauthorized group: ${chatTitle} (${chatId})`);
        try {
          await ctx.api.sendMessage(
            chatId,
            "🔒 هذه المجموعة غير مفعّلة.\n\nيرجى التواصل مع مالك البوت لتفعيلها.",
          );
          await ctx.api.leaveChat(chatId);
        } catch {
          // ignore errors on leave
        }
        return;
      }
      // Update group name in case it changed
      setGroupAuthorized(chatId, chatTitle, true);
    }
  }

  await next();
};
