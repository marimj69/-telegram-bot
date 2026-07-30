/**
 * Bot Initialization
 * Assembles the bot: registers middlewares, commands, and callback handlers.
 */

import { Bot } from "grammy";
import { config } from "./config.js";
import { BotContext } from "./types/context.js";

// Middlewares
import { loggerMiddleware } from "./middlewares/logger.js";
import { autoReplyMiddleware } from "./services/autoReply.js";
import { requireAdmin } from "./middlewares/adminAuth.js";

// Basic commands
import { handleStart } from "./handlers/start.js";
import { handleHelp } from "./handlers/help.js";
import { handlePing } from "./handlers/ping.js";
import { handleMyId } from "./handlers/myid.js";
import { handleRegister } from "./handlers/register.js";

// Admin commands & panel
import { handleAdmin } from "./handlers/admin/menu.js";
import { handleStateInput } from "./handlers/admin/stateHandler.js";
import {
  showRulesList,
  showRuleDetail,
  startAddRule,
  toggleRule,
  confirmDeleteRule,
  executeDeleteRule,
} from "./handlers/admin/rules.js";
import {
  showPeriodicSettings,
  togglePeriodic,
  startEditInterval,
  startEditMessage,
} from "./handlers/admin/periodic.js";
import { clearState } from "./services/userState.js";

export function createBot(): Bot<BotContext> {
  const bot = new Bot<BotContext>(config.bot.token);

  // ─── Global Middlewares ────────────────────────────────────────
  bot.use(loggerMiddleware);

  // ─── Public Commands ───────────────────────────────────────────
  bot.command("start", handleStart);
  bot.command("help", handleHelp);
  bot.command("ping", handlePing);
  bot.command("myid", handleMyId);
  bot.command("register", handleRegister);

  // ─── Admin Commands (private + admin only) ─────────────────────
  bot.command("admin", requireAdmin(), handleAdmin);

  // ─── Callback Query Router ─────────────────────────────────────
  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;

    // Back to main menu
    if (data === "admin:back") {
      await ctx.answerCallbackQuery();
      await ctx.editMessageText("🛠️ <b>لوحة التحكم</b>\n\nاختر ما تريد:", {
        parse_mode: "HTML",
        reply_markup: (await import("./handlers/admin/menu.js")).buildMainMenu(),
      });
      return;
    }

    // Cancel current operation
    if (data === "admin:cancel") {
      clearState(ctx.from.id);
      await ctx.answerCallbackQuery({ text: "❌ تم الإلغاء" });
      await ctx.editMessageText("🛠️ <b>لوحة التحكم</b>\n\nاختر ما تريد:", {
        parse_mode: "HTML",
        reply_markup: (await import("./handlers/admin/menu.js")).buildMainMenu(),
      });
      return;
    }

    // Stats
    if (data === "admin:stats") {
      const { loadReplies, loadPeriodic } = await import("./services/dataLoader.js");
      const { InlineKeyboard } = await import("grammy");
      const replies = loadReplies();
      const periodic = loadPeriodic();
      await ctx.answerCallbackQuery();
      await ctx.editMessageText(
        `📊 <b>الإحصائيات</b>\n\n` +
          `📋 عدد الردود: <b>${replies.rules.length}</b>\n` +
          `✅ مفعّل: <b>${replies.rules.filter((r) => r.enabled).length}</b>\n` +
          `❌ معطّل: <b>${replies.rules.filter((r) => !r.enabled).length}</b>\n\n` +
          `⏰ الرسائل الدورية: <b>${periodic.enabled ? "🟢 مفعّلة" : "🔴 متوقفة"}</b>\n` +
          `📍 عدد المجموعات: <b>${periodic.groups.length}</b>\n` +
          `🕒 كل: <b>${periodic.intervalMinutes} دقيقة</b>`,
        {
          parse_mode: "HTML",
          reply_markup: InlineKeyboard.from([[{ text: "🔙 رجوع", callback_data: "admin:back" }]]),
        }
      );
      return;
    }

    // Rules: list
    if (data === "admin:rules:list") {
      await showRulesList(ctx);
      return;
    }

    // Rules: add
    if (data === "admin:rules:add") {
      await startAddRule(ctx);
      return;
    }

    // Rules: view detail
    if (data.startsWith("admin:rules:view:")) {
      const ruleId = data.slice("admin:rules:view:".length);
      await showRuleDetail(ctx, ruleId);
      return;
    }

    // Rules: toggle
    if (data.startsWith("admin:rules:toggle:")) {
      const ruleId = data.slice("admin:rules:toggle:".length);
      await toggleRule(ctx, ruleId);
      return;
    }

    // Rules: delete (confirm screen)
    if (data.startsWith("admin:rules:delete:") && !data.includes("_confirmed")) {
      const ruleId = data.slice("admin:rules:delete:".length);
      await confirmDeleteRule(ctx, ruleId);
      return;
    }

    // Rules: delete confirmed
    if (data.startsWith("admin:rules:delete_confirmed:")) {
      const ruleId = data.slice("admin:rules:delete_confirmed:".length);
      await executeDeleteRule(ctx, ruleId);
      return;
    }

    // Periodic: view
    if (data === "admin:periodic:view") {
      await showPeriodicSettings(ctx);
      return;
    }

    // Periodic: toggle
    if (data === "admin:periodic:toggle") {
      await togglePeriodic(ctx);
      return;
    }

    // Periodic: edit interval
    if (data === "admin:periodic:edit_interval") {
      await startEditInterval(ctx);
      return;
    }

    // Periodic: edit message
    if (data === "admin:periodic:edit_message") {
      await startEditMessage(ctx);
      return;
    }

    await ctx.answerCallbackQuery({ text: "⚠️ أمر غير معروف" });
  });

  // ─── Text Messages ─────────────────────────────────────────────
  // Priority 1: admin state machine (multi-step flows)
  // Priority 2: auto reply (groups only)
  // Priority 3: unknown command fallback
  bot.on("message:text", async (ctx, next) => {
    const isAdminUser = (await import("./middlewares/adminAuth.js")).isAdmin(
      ctx.from?.id ?? 0
    );

    // In private chat + admin + has pending state → consume in state machine
    if (ctx.chat.type === "private" && isAdminUser) {
      const consumed = await handleStateInput(ctx);
      if (consumed) return;
    }

    await next();
  });

  // Auto reply (groups only — runs after state handler)
  bot.use(autoReplyMiddleware);

  // Unknown commands
  bot.on("message:text", async (ctx) => {
    if (ctx.message.text.startsWith("/")) {
      await ctx.reply("❓ أمر غير معروف. استخدم /help لعرض الأوامر المتاحة.");
    }
  });

  return bot;
}
