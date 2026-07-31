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

// ─── Start with automatic reconnect ─────────────────────────────
// A transient Telegram/network error must not permanently terminate the bot.
async function runForever(): Promise<void> {
  let schedulerStarted = false;

  while (true) {
    try {
      console.log("🚀 Starting Telegram bot...");
      await bot.start({
        onStart: (botInfo) => {
          console.log(`✅ Bot @${botInfo.username} is running!`);
          console.log(`   Name: ${botInfo.first_name}`);
          console.log(`   ID:   ${botInfo.id}`);

          if (!schedulerStarted) {
            startPeriodicMessages(bot.api);
            schedulerStarted = true;
          }
        },
      });

      // bot.start normally blocks until stop(); reaching here means polling ended.
      console.warn("⚠️ Telegram polling stopped. Reconnecting in 5 seconds...");
    } catch (err) {
      console.error("❌ Telegram connection error:", err);
      console.log("🔁 Retrying connection in 5 seconds...");
    }

    await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}

void runForever();
