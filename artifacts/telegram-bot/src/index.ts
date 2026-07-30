/**
 * Entry Point
 * Starts the bot using long polling and initializes background services.
 */

import { createBot } from "./bot.js";
import { startPeriodicMessages, stopPeriodicMessages } from "./services/periodicMessages.js";

const bot = createBot();

// ─── Graceful shutdown ─────────────────────────────────────────
process.once("SIGINT", () => {
  console.log("🛑 Stopping bot (SIGINT)...");
  stopPeriodicMessages();
  bot.stop();
});
process.once("SIGTERM", () => {
  console.log("🛑 Stopping bot (SIGTERM)...");
  stopPeriodicMessages();
  bot.stop();
});

// ─── Start ─────────────────────────────────────────────────────
console.log("🚀 Starting Telegram bot...");
bot.start({
  onStart: (botInfo) => {
    console.log(`✅ Bot @${botInfo.username} is running!`);
    console.log(`   Name: ${botInfo.first_name}`);
    console.log(`   ID:   ${botInfo.id}`);

    // Start periodic messages scheduler after bot is confirmed online
    startPeriodicMessages(bot.api);
  },
}).catch((err) => {
  console.error("❌ Fatal error:", err);
  process.exit(1);
});
