/**
 * Admin Auth Middleware
 * Blocks non-admins from accessing admin commands.
 */

import { MiddlewareFn } from "grammy";
import { BotContext } from "../types/context.js";
import { loadConfig } from "../services/dataLoader.js";

export function requireAdmin(): MiddlewareFn<BotContext> {
  return async (ctx, next) => {
    const userId = ctx.from?.id;
    if (!userId) return;

    const config = loadConfig();
    if (!config.adminIds.includes(userId)) {
      await ctx.reply("🚫 هذا الأمر للمشرف فقط.");
      return;
    }
    await next();
  };
}

export function isAdmin(userId: number): boolean {
  const config = loadConfig();
  return config.adminIds.includes(userId);
}
