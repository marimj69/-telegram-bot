/**
 * Content Guard Middleware
 * Deletes messages in groups based on per-group restrictions:
 * links, photos, animations (GIFs), premium stickers.
 */

import { MiddlewareFn } from "grammy";
import { BotContext } from "../types/context.js";
import { getGroup, isGroupAuthorized } from "../services/groupSettings.js";

const WARN_DELETE_DELAY_MS = 5000;

async function warnAndDelete(
  ctx: BotContext,
  msgId: number,
  chatId: number,
  userId: number,
  reason: string
): Promise<void> {
  try {
    await ctx.api.deleteMessage(chatId, msgId);
    const warn = await ctx.api.sendMessage(chatId, `⚠️ <a href="tg://user?id=${userId}">المستخدم</a> — ${reason}`, {
      parse_mode: "HTML",
    });
    setTimeout(() => {
      ctx.api.deleteMessage(chatId, warn.message_id).catch(() => {});
    }, WARN_DELETE_DELAY_MS);
  } catch {
    // Bot may lack permissions — ignore silently
  }
}

export const contentGuard: MiddlewareFn<BotContext> = async (ctx, next) => {
  const msg = ctx.message;
  const chatId = ctx.chat?.id;
  const chatType = ctx.chat?.type;
  const userId = ctx.from?.id;

  if (!msg || !chatId || !userId) return await next();
  if (chatType !== "group" && chatType !== "supergroup") return await next();
  if (!isGroupAuthorized(chatId)) return await next();

  const settings = getGroup(chatId);
  const msgId = msg.message_id;

  // ── Block Links ───────────────────────────────────────────────
  if (settings.blockLinks) {
    const entities = msg.entities ?? msg.caption_entities ?? [];
    const hasLink = entities.some((e) =>
      e.type === "url" || e.type === "text_link"
    );
    const hasInlineLink = /https?:\/\/|t\.me\//i.test(msg.text ?? msg.caption ?? "");
    if (hasLink || hasInlineLink) {
      await warnAndDelete(ctx, msgId, chatId, userId, "الروابط ممنوعة في هذه المجموعة 🔗");
      return;
    }
  }

  // ── Block Photos ──────────────────────────────────────────────
  if (settings.blockPhotos && msg.photo) {
    await warnAndDelete(ctx, msgId, chatId, userId, "الصور ممنوعة في هذه المجموعة 📷");
    return;
  }

  // ── Block Animations (GIFs) ───────────────────────────────────
  if (settings.blockAnimations && msg.animation) {
    await warnAndDelete(ctx, msgId, chatId, userId, "الصور المتحركة ممنوعة في هذه المجموعة 🎞️");
    return;
  }

  // ── Block Premium Stickers ────────────────────────────────────
  if (settings.blockPremiumStickers && msg.sticker?.premium_animation) {
    await warnAndDelete(ctx, msgId, chatId, userId, "الملصقات المميزة ممنوعة في هذه المجموعة ⭐");
    return;
  }

  await next();
};
