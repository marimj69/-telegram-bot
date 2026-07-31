/**
 * Bot Initialization
 * Assembles the bot: registers middlewares, commands, and callback handlers.
 */

import { Bot, InlineKeyboard } from "grammy";
import { config } from "./config.js";
import { BotContext } from "./types/context.js";

// Middlewares
import { loggerMiddleware } from "./middlewares/logger.js";
import { groupAuthGuard } from "./middlewares/groupAuthGuard.js";
import { contentGuard } from "./middlewares/contentGuard.js";
import { autoReplyMiddleware } from "./services/autoReply.js";
import { requireAdmin, isAdmin } from "./middlewares/adminAuth.js";

// Basic commands
import { handleStart } from "./handlers/start.js";
import { handleHelp } from "./handlers/help.js";
import { handlePing } from "./handlers/ping.js";
import { handleMyId } from "./handlers/myid.js";
import { handleRegister } from "./handlers/register.js";
import { handleActivate, handleDeactivate } from "./handlers/activate.js";
import { handleMute, handleUnmute, applyMute } from "./handlers/mute.js";
import { handleBan } from "./handlers/ban.js";
import { handleAnalyze } from "./handlers/analyze.js";
import { handleAddAdmin, handleRemoveAdmin, handleListAdmins } from "./handlers/admin/admins.js";

// Admin panel
import { handleAdmin, buildMainMenu } from "./handlers/admin/menu.js";
import { handleStateInput } from "./handlers/admin/stateHandler.js";
import { clearState } from "./services/userState.js";
import {
  showRulesList, showRuleDetail, startAddRule,
  toggleRule, confirmDeleteRule, executeDeleteRule,
} from "./handlers/admin/rules.js";
import {
  showPeriodicSettings, togglePeriodic,
  startEditInterval, startEditMessage,
} from "./handlers/admin/periodic.js";
import {
  showGroupsList, showGroupDetail,
  toggleGroupAuth, toggleGroupSetting,
} from "./handlers/admin/groupManager.js";
import { loadReplies, loadPeriodic } from "./services/dataLoader.js";

export function createBot(): Bot<BotContext> {
  const bot = new Bot<BotContext>(config.bot.token);

  // Telegram may redeliver stale updates after the bot has left a group.
  // Never allow one failed API call to terminate long polling.
  bot.catch((err) => {
    const error = err.error;
    const description =
      error instanceof Error ? error.message : String(error);
    console.error(`[BotError] Update ${err.ctx.update.update_id}: ${description}`);
  });

  // ─── Global Middlewares ────────────────────────────────────────
  bot.use(loggerMiddleware);
  bot.use(groupAuthGuard);     // bot join/leave guard
  bot.use(contentGuard);       // per-group content restrictions

  // ─── Public Commands ───────────────────────────────────────────
  bot.command("start", handleStart);
  bot.command("help", handleHelp);
  bot.command("ping", handlePing);
  bot.command("myid", handleMyId);
  bot.command("register", handleRegister);

  // ─── Group Management Commands ─────────────────────────────────
  bot.command("activate", handleActivate);
  bot.command("deactivate", handleDeactivate);
  bot.command("mute", handleMute);
  bot.command("unmute", handleUnmute);
  bot.command("ban", handleBan);
  bot.command("analyze", handleAnalyze);
  bot.command("addadmin", handleAddAdmin);
  bot.command("removeadmin", handleRemoveAdmin);
  bot.command("admins", handleListAdmins);

  // ─── Admin Commands (private + admin only) ─────────────────────
  bot.command("admin", requireAdmin(), handleAdmin);

  // ─── Callback Query Router ─────────────────────────────────────
  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;

    // All admin-panel actions and mute actions are permission-protected.
    if ((data.startsWith("admin:") || data.startsWith("mute:")) && !isAdmin(ctx.from.id)) {
      await ctx.answerCallbackQuery({ text: "🚫 هذا الزر للمشرفين فقط.", show_alert: true });
      return;
    }

    // ── Mute: apply duration ─────────────────────────────────────
    // format: mute:<userId>:<chatId>:<minutes>
    if (data.startsWith("mute:")) {
      const parts = data.split(":");
      const userId = Number(parts[1]);
      const chatId = Number(parts[2]);
      const minutes = Number(parts[3]);

      try {
        await applyMute(chatId, userId, minutes, ctx.api);
        const label = minutes < 60
          ? `${minutes} دقيقة`
          : "ساعة كاملة";

        await ctx.editMessageText(
          `🔇 تم تقييد المستخدم لمدة <b>${label}</b>.`,
          { parse_mode: "HTML" }
        );
      } catch {
        await ctx.answerCallbackQuery({ text: "❌ فشل التقييد. تحقق من صلاحيات البوت.", show_alert: true });
      }
      return;
    }

    // ── Mute: cancel ─────────────────────────────────────────────
    if (data.startsWith("mute_cancel:")) {
      await ctx.answerCallbackQuery({ text: "❌ تم الإلغاء" });
      await ctx.deleteMessage().catch(() => {});
      return;
    }

    // ── Admin: back to main menu ──────────────────────────────────
    if (data === "admin:back") {
      await ctx.answerCallbackQuery();
      await ctx.editMessageText("🛠️ <b>لوحة التحكم</b>\n\nاختر ما تريد:", {
        parse_mode: "HTML",
        reply_markup: buildMainMenu(),
      });
      return;
    }

    // ── Admin: cancel current operation ───────────────────────────
    if (data === "admin:cancel") {
      clearState(ctx.from.id);
      await ctx.answerCallbackQuery({ text: "❌ تم الإلغاء" });
      await ctx.editMessageText("🛠️ <b>لوحة التحكم</b>\n\nاختر ما تريد:", {
        parse_mode: "HTML",
        reply_markup: buildMainMenu(),
      });
      return;
    }

    // ── Admin: stats ──────────────────────────────────────────────
    if (data === "admin:stats") {
      const replies = loadReplies();
      const periodic = loadPeriodic();
      const { getAllGroups } = await import("./services/groupSettings.js");
      const groups = getAllGroups();
      const authorized = Object.values(groups).filter((g) => g.authorized).length;

      await ctx.answerCallbackQuery();
      await ctx.editMessageText(
        `📊 <b>الإحصائيات</b>\n\n` +
        `📋 الردود الكلية: <b>${replies.rules.length}</b>\n` +
        `✅ مفعّل: <b>${replies.rules.filter((r) => r.enabled).length}</b>\n` +
        `❌ معطّل: <b>${replies.rules.filter((r) => !r.enabled).length}</b>\n\n` +
        `👥 المجموعات المفعّلة: <b>${authorized}</b> / ${Object.keys(groups).length}\n\n` +
        `⏰ الرسائل الدورية: <b>${periodic.enabled ? "🟢 مفعّلة" : "🔴 متوقفة"}</b>\n` +
        `🕒 كل: <b>${periodic.intervalMinutes} دقيقة</b>`,
        {
          parse_mode: "HTML",
          reply_markup: InlineKeyboard.from([[{ text: "🔙 رجوع", callback_data: "admin:back" }]]),
        }
      );
      return;
    }

    // ── Admin: rules list ─────────────────────────────────────────
    if (data === "admin:rules:list") { await showRulesList(ctx); return; }
    if (data === "admin:rules:add")  { await startAddRule(ctx);  return; }

    if (data.startsWith("admin:rules:view:")) {
      await showRuleDetail(ctx, data.slice("admin:rules:view:".length)); return;
    }
    if (data.startsWith("admin:rules:toggle:")) {
      await toggleRule(ctx, data.slice("admin:rules:toggle:".length)); return;
    }
    if (data.startsWith("admin:rules:delete:") && !data.includes("_confirmed")) {
      await confirmDeleteRule(ctx, data.slice("admin:rules:delete:".length)); return;
    }
    if (data.startsWith("admin:rules:delete_confirmed:")) {
      await executeDeleteRule(ctx, data.slice("admin:rules:delete_confirmed:".length)); return;
    }

    // ── Admin: groups ─────────────────────────────────────────────
    if (data === "admin:groups") { await showGroupsList(ctx); return; }

    if (data.startsWith("admin:group:auth:")) {
      await toggleGroupAuth(ctx, data.slice("admin:group:auth:".length)); return;
    }
    if (data.startsWith("admin:group:links:")) {
      await toggleGroupSetting(ctx, data.slice("admin:group:links:".length), "blockLinks"); return;
    }
    if (data.startsWith("admin:group:photos:")) {
      await toggleGroupSetting(ctx, data.slice("admin:group:photos:".length), "blockPhotos"); return;
    }
    if (data.startsWith("admin:group:anims:")) {
      await toggleGroupSetting(ctx, data.slice("admin:group:anims:".length), "blockAnimations"); return;
    }
    if (data.startsWith("admin:group:stickers:")) {
      await toggleGroupSetting(ctx, data.slice("admin:group:stickers:".length), "blockPremiumStickers"); return;
    }
    if (data.startsWith("admin:group:")) {
      await showGroupDetail(ctx, data.slice("admin:group:".length)); return;
    }

    // ── Admin: periodic ───────────────────────────────────────────
    if (data === "admin:periodic:view")          { await showPeriodicSettings(ctx); return; }
    if (data === "admin:periodic:toggle")         { await togglePeriodic(ctx);       return; }
    if (data === "admin:periodic:edit_interval")  { await startEditInterval(ctx);    return; }
    if (data === "admin:periodic:edit_message")   { await startEditMessage(ctx);     return; }

    await ctx.answerCallbackQuery({ text: "⚠️ أمر غير معروف" });
  });

  // ─── Text Messages ─────────────────────────────────────────────
  bot.on("message:text", async (ctx, next) => {
    // Admin multi-step flow (private only)
    if (ctx.chat.type === "private" && isAdmin(ctx.from?.id ?? 0)) {
      const consumed = await handleStateInput(ctx);
      if (consumed) return;
    }
    await next();
  });

  // Auto reply (groups only)
  bot.use(autoReplyMiddleware);

  // Unknown command fallback
  bot.on("message:text", async (ctx) => {
    if (ctx.message.text.startsWith("/")) {
      await ctx.reply("❓ أمر غير معروف. استخدم /help لعرض الأوامر المتاحة.");
    }
  });

  return bot;
}
