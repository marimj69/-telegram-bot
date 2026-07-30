/**
 * Entry Point
 * Starts the bot using long polling.
 */

import { createBot } from "./bot.js";

const bot = createBot();

// Graceful shutdown
process.once("SIGINT", () => {
  console.log("🛑 Stopping bot (SIGINT)...");
  bot.stop();
});
process.once("SIGTERM", () => {
  console.log("🛑 Stopping bot (SIGTERM)...");
  bot.stop();
});

// Start
console.log("🚀 Starting Telegram bot...");
bot.start({
  onStart: (botInfo) => {
    console.log(`✅ Bot @${botInfo.username} is running!`);
    console.log(`   Name: ${botInfo.first_name}`);
    console.log(`   ID:   ${botInfo.id}`);
  },
}).catch((err) => {
  console.error("❌ Fatal error:", err);
  process.exit(1);
});
