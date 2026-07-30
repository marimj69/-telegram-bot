/**
 * Cooldown Service
 * Prevents the bot from spamming the same reply in a short time window.
 *
 * Key format: `chatId:ruleId`
 * A reply is blocked if it was sent less than `cooldownSeconds` ago for the same key.
 */

type CooldownKey = string; // `${chatId}:${ruleId}`

const lastTriggered = new Map<CooldownKey, number>();

/**
 * Check whether a rule can fire for a given chat.
 * Returns true if allowed, false if still on cooldown.
 */
export function isAllowed(chatId: number, ruleId: string, cooldownSeconds: number): boolean {
  const key: CooldownKey = `${chatId}:${ruleId}`;
  const now = Date.now();
  const last = lastTriggered.get(key) ?? 0;

  if (now - last < cooldownSeconds * 1000) {
    return false;
  }

  lastTriggered.set(key, now);
  return true;
}

/**
 * Remaining cooldown time in seconds for a rule in a chat (0 if not on cooldown).
 */
export function remainingCooldown(chatId: number, ruleId: string, cooldownSeconds: number): number {
  const key: CooldownKey = `${chatId}:${ruleId}`;
  const now = Date.now();
  const last = lastTriggered.get(key) ?? 0;
  const remaining = cooldownSeconds - Math.floor((now - last) / 1000);
  return Math.max(0, remaining);
}

/**
 * Reset cooldown for a rule in a chat (useful for testing or admin overrides).
 */
export function resetCooldown(chatId: number, ruleId: string): void {
  const key: CooldownKey = `${chatId}:${ruleId}`;
  lastTriggered.delete(key);
}
