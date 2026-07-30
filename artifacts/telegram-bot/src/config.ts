/**
 * Bot Configuration
 * Centralizes all environment variables and constants.
 */

if (!process.env.BOT_TOKEN) {
  throw new Error("BOT_TOKEN environment variable is required");
}

export const config = {
  bot: {
    token: process.env.BOT_TOKEN,
  },

  app: {
    env: process.env.NODE_ENV ?? "development",
    isDev: process.env.NODE_ENV !== "production",
  },
} as const;
