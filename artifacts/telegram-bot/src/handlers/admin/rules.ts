/**
 * Admin — Rules Management
 * Handles listing, adding, toggling, and deleting reply rules.
 */

import { Filter, InlineKeyboard } from "grammy";
import { BotContext } from "../../types/context.js";

type CbCtx = Filter<BotContext, "callback_query:data">;
import { loadReplies, saveReplies, ReplyRule } from "../../services/dataLoader.js";
import { setState, clearState } from "../../services/userState.js";
import { buildMainMenu } from "./menu.js";

// ─── List Rules ────────────────────────────────────────────────

export async function showRulesList(ctx: CbCtx): Promise<void> {
  await ctx.answerCallbackQuery();
  const { rules } = loadReplies();

  if (rules.length === 0) {
    await ctx.editMessageText("📭 لا توجد ردود مضافة بعد.", {
      reply_markup: new InlineKeyboard().text("➕ أضف رداً", "admin:rules:add").row().text("🔙 رجوع", "admin:back"),
    });
    return;
  }

  const keyboard = new InlineKeyboard();
  for (const rule of rules) {
    const status = rule.enabled ? "✅" : "❌";
    keyboard.text(`${status} ${rule.id}`, `admin:rules:view:${rule.id}`).row();
  }
  keyboard.text("➕ إضافة رد جديد", "admin:rules:add").row().text("🔙 رجوع", "admin:back");

  const summary = rules
    .map((r) => `${r.enabled ? "✅" : "❌"} <b>${r.id}</b> — ${r.keywords.join("، ")}`)
    .join("\n");

  await ctx.editMessageText(`📋 <b>الردود الحالية:</b>\n\n${summary}\n\nاختر رداً للتفاصيل:`, {
    parse_mode: "HTML",
    reply_markup: keyboard,
  });
}

// ─── View Single Rule ──────────────────────────────────────────

export async function showRuleDetail(ctx: CbCtx, ruleId: string): Promise<void> {
  await ctx.answerCallbackQuery();
  const { rules } = loadReplies();
  const rule = rules.find((r) => r.id === ruleId);

  if (!rule) {
    await ctx.answerCallbackQuery({ text: "⚠️ الرد غير موجود", show_alert: true });
    return;
  }

  const status = rule.enabled ? "✅ مفعّل" : "❌ معطّل";
  const toggleLabel = rule.enabled ? "❌ تعطيل" : "✅ تفعيل";

  await ctx.editMessageText(
    `📄 <b>تفاصيل الرد: ${rule.id}</b>\n\n` +
    `🔑 الكلمات المفتاحية:\n<code>${rule.keywords.join("، ")}</code>\n\n` +
    `💬 نص الرد:\n${rule.reply}\n\n` +
    `الحالة: ${status}`,
    {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard()
        .text(toggleLabel, `admin:rules:toggle:${ruleId}`)
        .text("🗑️ حذف", `admin:rules:delete:${ruleId}`)
        .row()
        .text("🔙 رجوع للقائمة", "admin:rules:list"),
    }
  );
}

// ─── Add Rule ─────────────────────────────────────────────────

export async function startAddRule(ctx: CbCtx): Promise<void> {
  await ctx.answerCallbackQuery();
  const userId = ctx.from.id;
  setState(userId, { action: "add_rule:awaiting_id", data: {} });

  await ctx.editMessageText(
    "➕ <b>إضافة رد جديد — الخطوة 1/3</b>\n\n" +
    "أرسل <b>معرّف الرد</b> (بالإنجليزية، بدون مسافات).\n" +
    "مثال: <code>download_link</code>",
    {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard().text("❌ إلغاء", "admin:cancel"),
    }
  );
}

// ─── Toggle Rule ──────────────────────────────────────────────

export async function toggleRule(ctx: CbCtx, ruleId: string): Promise<void> {
  const config = loadReplies();
  const rule = config.rules.find((r) => r.id === ruleId);

  if (!rule) {
    await ctx.answerCallbackQuery({ text: "⚠️ الرد غير موجود", show_alert: true });
    return;
  }

  rule.enabled = !rule.enabled;
  saveReplies(config);

  await ctx.answerCallbackQuery({
    text: rule.enabled ? "✅ تم التفعيل" : "❌ تم التعطيل",
  });

  await showRuleDetail(ctx, ruleId);
}

// ─── Delete Rule ──────────────────────────────────────────────

export async function confirmDeleteRule(ctx: CbCtx, ruleId: string): Promise<void> {
  await ctx.answerCallbackQuery();
  setState(ctx.from.id, { action: "delete_rule:confirm", data: { ruleId } });

  await ctx.editMessageText(
    `🗑️ هل تريد حذف الرد <b>"${ruleId}"</b> نهائياً؟`,
    {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard()
        .text("✅ نعم، احذفه", `admin:rules:delete_confirmed:${ruleId}`)
        .text("❌ إلغاء", `admin:rules:view:${ruleId}`),
    }
  );
}

export async function executeDeleteRule(ctx: CbCtx, ruleId: string): Promise<void> {
  const config = loadReplies();
  const index = config.rules.findIndex((r) => r.id === ruleId);

  if (index === -1) {
    await ctx.answerCallbackQuery({ text: "⚠️ الرد غير موجود", show_alert: true });
    return;
  }

  config.rules.splice(index, 1);
  saveReplies(config);
  clearState(ctx.from.id);

  await ctx.answerCallbackQuery({ text: "✅ تم الحذف", show_alert: true });
  await ctx.editMessageText("🛠️ <b>لوحة التحكم</b>\n\nاختر ما تريد:", {
    parse_mode: "HTML",
    reply_markup: buildMainMenu(),
  });
}

// ─── Save New Rule (called from state handler) ─────────────────

export async function saveNewRule(rule: ReplyRule): Promise<void> {
  const config = loadReplies();
  // Replace if ID exists, otherwise add
  const index = config.rules.findIndex((r) => r.id === rule.id);
  if (index !== -1) {
    config.rules[index] = rule;
  } else {
    config.rules.push(rule);
  }
  saveReplies(config);
}
