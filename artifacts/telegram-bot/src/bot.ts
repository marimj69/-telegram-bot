/**
 * Bot Initialization
 * Assembles the bot: registers middlewares and command handlers.
 */

import { Bot } from "grammy";
import { config } from "./config.js";
import { BotContext } from "./types/context.js";
import { loggerMiddleware } from "./middlewares/logger.js";
import { autoReplyMiddleware } from "./services/autoReply.js";
import { handleStart } from "./handlers/start.js";
import { handleHelp } from "./handlers/help.js";
import { handlePing } from "./handlers/ping.js";

export function createBot(): Bot<BotContext> {
  const bot = new Bot<BotContext>(config.bot.token);

  // ─── Middlewares ───────────────────────────────────────────────
  bot.use(loggerMiddleware);
  bot.use(autoReplyMiddleware);

  // ─── Commands ─────────────────────────────────────────────────
  bot.command("start", handleStart);
  bot.command("help", handleHelp);
  bot.command("ping", handlePing);

  // ─── Fallback for unknown commands ────────────────────────────
  bot.on("message:text", async (ctx) => {
    if (ctx.message.text.startsWith("/")) {
      await ctx.reply(
        "❓ أمر غير معروف. استخدم /help لعرض الأوامر المتاحة."
      );
    }
  });

  return bot;
}
