/**
 * Data Loader Service
 * Reads and writes JSON config files from the data/ directory.
 * Supports hot-reload: each read fetches the latest file content.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, "../../data");

export interface ReplyRule {
  id: string;
  keywords: string[];
  reply: string;
  enabled: boolean;
}

export interface RepliesConfig {
  cooldownSeconds: number;
  rules: ReplyRule[];
}

export interface PeriodicConfig {
  enabled: boolean;
  intervalMinutes: number;
  message: string;
  /** Chat IDs of groups to send periodic messages to */
  groups: number[];
}

function loadFile<T>(filename: string): T {
  const path = resolve(DATA_DIR, filename);
  if (!existsSync(path)) {
    throw new Error(`Config file not found: ${path}`);
  }
  const raw = readFileSync(path, "utf-8");
  return JSON.parse(raw) as T;
}

function saveFile<T>(filename: string, data: T): void {
  const path = resolve(DATA_DIR, filename);
  writeFileSync(path, JSON.stringify(data, null, 2), "utf-8");
}

export function loadReplies(): RepliesConfig {
  return loadFile<RepliesConfig>("replies.json");
}

export function saveReplies(config: RepliesConfig): void {
  saveFile("replies.json", config);
}

export function loadPeriodic(): PeriodicConfig {
  return loadFile<PeriodicConfig>("periodic.json");
}

export function savePeriodic(config: PeriodicConfig): void {
  saveFile("periodic.json", config);
}

/**
 * Add a group to the periodic messages list (idempotent).
 */
export function registerGroup(chatId: number): void {
  const config = loadPeriodic();
  if (!config.groups.includes(chatId)) {
    config.groups.push(chatId);
    savePeriodic(config);
    console.log(`[DataLoader] Registered group ${chatId} for periodic messages`);
  }
}
