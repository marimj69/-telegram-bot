import { CommandContext } from "grammy";
import { BotContext } from "../../types/context.js";
import { loadConfig, saveConfig } from "../../services/dataLoader.js";
import { isAdmin } from "../../middlewares/adminAuth.js";

function isPrivate(ctx: CommandContext<BotContext>): boolean {
  return ctx.chat.type === "private";
}

export async function handleAddAdmin(ctx: CommandContext<BotContext>): Promise<void> {
  if (!isPrivate(ctx)) {
    await ctx.reply("🔒 استخدم هذا الأمر في الخاص مع البوت.");
    return;
  }
  const ownerId = ctx.from?.id;
  if (!ownerId || !isAdmin(ownerId)) {
    await ctx.reply("🚫 هذا الأمر للمالك والمشرفين فقط.");
    return;
  }

  const target = ctx.message?.reply_to_message?.from;
  const argument = ctx.match?.trim();
  const targetId = target?.id ?? (argument && /^\d+$/.test(argument) ? Number(argument) : undefined);
  if (!targetId) {
    await ctx.reply("استخدم الأمر بالرد على رسالة الشخص:\n<code>/addadmin</code>\n\nأو أرسل ID الشخص بعد الأمر.", { parse_mode: "HTML" });
    return;
  }

  const config = loadConfig();
  if (!config.adminIds.includes(targetId)) {
    config.adminIds.push(targetId);
    saveConfig(config);
  }
  await ctx.reply(`✅ تمت إضافة المشرف.\nID: <code>${targetId}</code>\nيمكنه الآن إدارة إعدادات المجموعات.`, { parse_mode: "HTML" });
}

export async function handleRemoveAdmin(ctx: CommandContext<BotContext>): Promise<void> {
  if (!isPrivate(ctx)) {
    await ctx.reply("🔒 استخدم هذا الأمر في الخاص مع البوت.");
    return;
  }
  const ownerId = ctx.from?.id;
  if (!ownerId || !isAdmin(ownerId)) {
    await ctx.reply("🚫 هذا الأمر للمالك والمشرفين فقط.");
    return;
  }

  const target = ctx.message?.reply_to_message?.from;
  const argument = ctx.match?.trim();
  const targetId = target?.id ?? (argument && /^\d+$/.test(argument) ? Number(argument) : undefined);
  if (!targetId) {
    await ctx.reply("استخدم الأمر بالرد على رسالة المشرف:\n<code>/removeadmin</code>", { parse_mode: "HTML" });
    return;
  }

  const config = loadConfig();
  config.adminIds = config.adminIds.filter((id) => id !== targetId);
  saveConfig(config);
  await ctx.reply(`✅ تمت إزالة صلاحية المشرف عن ID: <code>${targetId}</code>`, { parse_mode: "HTML" });
}

export async function handleListAdmins(ctx: CommandContext<BotContext>): Promise<void> {
  if (!isPrivate(ctx) || !ctx.from?.id || !isAdmin(ctx.from.id)) {
    await ctx.reply("🚫 هذا الأمر للمشرفين فقط.");
    return;
  }
  const { adminIds } = loadConfig();
  await ctx.reply(`👥 <b>المشرفون:</b>\n\n${adminIds.map((id, i) => `${i + 1}. <code>${id}</code>`).join("\n")}`, { parse_mode: "HTML" });
}