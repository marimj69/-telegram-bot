/**
 * Periodic Messages Service
 * Sends a scheduled message to all registered groups at a configurable interval.
 *
 * Features:
 * - Hot-reload: re-reads periodic.json before each send cycle
 * - Per-group tracking: sends independently to each registered group
 * - Graceful restart: clears old interval when settings change
 * - Enable/disable without restarting the bot
 */

import { Api } from "grammy";
import { loadPeriodic, savePeriodic } from "./dataLoader.js";

let intervalHandle: ReturnType<typeof setInterval> | null = null;

/**
 * Send the periodic message to all registered groups.
 */
async function sendToAllGroups(api: Api): Promise<void> {
  let config;
  try {
    config = loadPeriodic();
  } catch (err) {
    console.error("[Periodic] Failed to load periodic.json:", err);
    return;
  }

  if (!config.enabled) {
    console.log("[Periodic] Disabled — skipping this cycle");
    return;
  }

  if (config.groups.length === 0) {
    console.log("[Periodic] No groups registered yet — skipping");
    return;
  }

  console.log(`[Periodic] Sending to ${config.groups.length} group(s)...`);

  for (const chatId of config.groups) {
    try {
      await api.sendMessage(chatId, config.message);
      console.log(`[Periodic] ✅ Sent to chat ${chatId}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      // If bot was removed from the group, log but don't crash
      console.error(`[Periodic] ❌ Failed to send to chat ${chatId}: ${message}`);

      // Telegram returns 403 when the bot was removed or can no longer post.
      // Remove that chat from the schedule so every future cycle stays clean.
      if (/403|not a member|forbidden/i.test(message)) {
        const freshConfig = loadPeriodic();
        freshConfig.groups = freshConfig.groups.filter((id) => id !== chatId);
        savePeriodic(freshConfig);
        console.log(`[Periodic] Removed inaccessible chat ${chatId} from schedule`);
      }
    }
  }
}

/**
 * Start the periodic message scheduler.
 * Reads intervalMinutes from config on each tick (hot-reload aware).
 * Call this once when the bot starts.
 */
export function startPeriodicMessages(api: Api): void {
  // Stop any existing interval first
  stopPeriodicMessages();

  let config;
  try {
    config = loadPeriodic();
  } catch (err) {
    console.error("[Periodic] Failed to load config on startup:", err);
    return;
  }

  const intervalMs = config.intervalMinutes * 60 * 1000;

  console.log(
    `[Periodic] Scheduler started — interval: ${config.intervalMinutes} min | enabled: ${config.enabled}`
  );

  intervalHandle = setInterval(async () => {
    // Re-read config on each tick so interval/message/enabled changes apply
    let freshConfig;
    try {
      freshConfig = loadPeriodic();
    } catch {
      return;
    }

    // If interval changed, restart the scheduler with new interval
    const freshMs = freshConfig.intervalMinutes * 60 * 1000;
    if (freshMs !== intervalMs) {
      console.log(
        `[Periodic] Interval changed to ${freshConfig.intervalMinutes} min — restarting scheduler`
      );
      startPeriodicMessages(api);
      return;
    }

    // Keep one failed cycle from creating an unhandled promise rejection
    // or stopping future scheduled cycles.
    void sendToAllGroups(api).catch((err) => {
      console.error("[Periodic] Cycle failed; next cycle will continue:", err);
    });
  }, intervalMs);
}

/**
 * Stop the periodic message scheduler.
 */
export function stopPeriodicMessages(): void {
  if (intervalHandle !== null) {
    clearInterval(intervalHandle);
    intervalHandle = null;
    console.log("[Periodic] Scheduler stopped");
  }
}
