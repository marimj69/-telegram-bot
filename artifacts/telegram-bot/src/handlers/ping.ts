/**
 * /ping Command Handler
 * Simple health check — confirms the bot is alive and responsive.
 */

import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";

export async function handlePing(ctx: CommandContext<BotContext>): Promise<void> {
  const sent = await ctx.reply("⏳ جارٍ القياس...");

  const latency = Date.now() - (ctx.message?.date ?? 0) * 1000;

  await ctx.api.editMessageText(
    ctx.chat.id,
    sent.message_id,
    `🏓 <b>Pong!</b>\n\n⚡ الاستجابة: <code>${latency}ms</code>`,
    { parse_mode: "HTML" }
  );
}
