/**
 * Auto Reply Service
 * Matches incoming text messages against keyword rules and sends replies.
 *
 * Features:
 * - Hot-reload: reads replies.json on every message (no restart needed after edits)
 * - Per-chat cooldown: prevents repeated replies for the same rule in the same group
 * - Multi-keyword matching: any keyword in a rule triggers the reply
 * - Arabic-aware: normalizes alef variants (أ إ آ ا) before matching
 */

import { MiddlewareFn } from "grammy";
import { BotContext } from "../types/context.js";
import { loadReplies, registerGroup } from "./dataLoader.js";
import { isAllowed } from "./cooldown.js";

/**
 * Normalize Arabic text for more robust matching.
 * Unifies alef variants and removes tashkeel (diacritics).
 */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[أإآٱ]/g, "ا") // normalize alef
    .replace(/[\u064B-\u065F]/g, "") // remove tashkeel
    .trim();
}

/**
 * Check if any keyword from the rule exists in the message text.
 */
function matchesRule(keywords: string[], messageText: string): boolean {
  const normalizedMsg = normalize(messageText);
  return keywords.some((kw) => normalizedMsg.includes(normalize(kw)));
}

export const autoReplyMiddleware: MiddlewareFn<BotContext> = async (ctx, next) => {
  await next();

  // Only handle text messages in groups/supergroups
  const text = ctx.message?.text;
  const chatType = ctx.chat?.type;
  const chatId = ctx.chat?.id;

  if (!text || !chatId) return;
  if (chatType !== "group" && chatType !== "supergroup") return;

  // Register this group for periodic messages (idempotent)
  registerGroup(chatId);

  // Load fresh config on each message (hot-reload support)
  let config;
  try {
    config = loadReplies();
  } catch (err) {
    console.error("[AutoReply] Failed to load replies.json:", err);
    return;
  }

  const { rules, cooldownSeconds } = config;
  const enabledRules = rules.filter((r) => r.enabled);

  for (const rule of enabledRules) {
    if (!matchesRule(rule.keywords, text)) continue;

    // Check cooldown — prevents spam if multiple users trigger same rule quickly
    if (!isAllowed(chatId, rule.id, cooldownSeconds)) {
      console.log(
        `[AutoReply] Rule "${rule.id}" on cooldown in chat ${chatId} — skipping`
      );
      continue;
    }

    try {
      await ctx.reply(rule.reply, {
        reply_parameters: { message_id: ctx.message!.message_id },
      });
      console.log(
        `[AutoReply] Sent rule "${rule.id}" in chat ${chatId} (triggered by: "${text.slice(0, 40)}")`
      );
    } catch (err) {
      console.error(`[AutoReply] Failed to send reply for rule "${rule.id}":`, err);
    }

    // Stop after first matching rule per message (prevents multiple replies)
    break;
  }
};
