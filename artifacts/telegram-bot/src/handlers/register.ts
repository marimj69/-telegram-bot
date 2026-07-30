/**
 * /register <password> — Registers the user as a bot admin.
 * Works only in private chat. Password set in data/config.json.
 */

import { CommandContext } from "grammy";
import { BotContext } from "../types/context.js";
import { loadConfig, saveConfig } from "../services/dataLoader.js";
import { isAdmin } from "../middlewares/adminAuth.js";

export async function handleRegister(ctx: CommandContext<BotContext>): Promise<void> {
  if (ctx.chat.type !== "private") {
    await ctx.reply("🔒 هذا الأمر يُستخدم في الخاص فقط.");
    return;
  }

  const userId = ctx.from?.id;
  if (!userId) return;

  if (isAdmin(userId)) {
    await ctx.reply("✅ أنت مشرف بالفعل. استخدم /admin للوحة التحكم.");
    return;
  }

  const args = ctx.match?.trim();
  if (!args) {
    await ctx.reply(
      "🔑 أرسل الأمر مع كلمة المرور:\n<code>/register كلمة_المرور</code>",
      { parse_mode: "HTML" }
    );
    return;
  }

  const config = loadConfig();
  if (args !== config.adminPassword) {
    await ctx.reply("❌ كلمة المرور غير صحيحة.");
    return;
  }

  config.adminIds.push(userId);
  saveConfig(config);

  await ctx.reply(
    "✅ <b>تم تسجيلك كمشرف بنجاح!</b>\n\nاستخدم /admin لفتح لوحة التحكم.",
    { parse_mode: "HTML" }
  );
  console.log(`[Admin] New admin registered: userId=${userId}`);
}
