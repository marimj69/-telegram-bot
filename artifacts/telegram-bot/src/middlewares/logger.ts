/**
 * Logger Middleware
 * Logs every incoming update for debugging and monitoring.
 */

import { MiddlewareFn } from "grammy";
import { BotContext } from "../types/context.js";

export const loggerMiddleware: MiddlewareFn<BotContext> = async (ctx, next) => {
  const start = Date.now();

  const updateType = Object.keys(ctx.update).find((k) => k !== "update_id") ?? "unknown";
  const userId = ctx.from?.id;
  const username = ctx.from?.username ?? "unknown";
  const chatId = ctx.chat?.id;
  const chatType = ctx.chat?.type ?? "unknown";

  console.log(
    `[${new Date().toISOString()}] UPDATE | type=${updateType} | user=${userId}(@${username}) | chat=${chatId}(${chatType})`
  );

  await next();

  const ms = Date.now() - start;
  console.log(`[${new Date().toISOString()}] DONE   | ${ms}ms`);
};
