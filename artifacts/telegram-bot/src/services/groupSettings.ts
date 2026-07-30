/**
 * Group Settings Service
 * Manages per-group configuration: authorization + content restrictions.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const GROUPS_FILE = resolve(__dirname, "../../data/groups.json");

export interface GroupSettings {
  authorized: boolean;
  blockLinks: boolean;
  blockPhotos: boolean;
  blockAnimations: boolean;
  blockPremiumStickers: boolean;
  name?: string; // display name for admin panel
}

export interface GroupsConfig {
  groups: Record<string, GroupSettings>;
}

const DEFAULT_SETTINGS: GroupSettings = {
  authorized: false,
  blockLinks: false,
  blockPhotos: false,
  blockAnimations: false,
  blockPremiumStickers: false,
};

// ─── File I/O ──────────────────────────────────────────────────

function load(): GroupsConfig {
  if (!existsSync(GROUPS_FILE)) return { groups: {} };
  return JSON.parse(readFileSync(GROUPS_FILE, "utf-8")) as GroupsConfig;
}

function save(config: GroupsConfig): void {
  writeFileSync(GROUPS_FILE, JSON.stringify(config, null, 2), "utf-8");
}

// ─── Getters ───────────────────────────────────────────────────

export function getGroup(chatId: number): GroupSettings {
  const config = load();
  return config.groups[String(chatId)] ?? { ...DEFAULT_SETTINGS };
}

export function isGroupAuthorized(chatId: number): boolean {
  return getGroup(chatId).authorized;
}

export function getAllGroups(): Record<string, GroupSettings> {
  return load().groups;
}

// ─── Mutations ─────────────────────────────────────────────────

export function setGroupAuthorized(chatId: number, name: string, authorized: boolean): void {
  const config = load();
  const key = String(chatId);
  config.groups[key] = {
    ...(config.groups[key] ?? { ...DEFAULT_SETTINGS }),
    authorized,
    name,
  };
  save(config);
}

export function updateGroupSetting<K extends keyof GroupSettings>(
  chatId: number,
  key: K,
  value: GroupSettings[K]
): void {
  const config = load();
  const strKey = String(chatId);
  config.groups[strKey] = {
    ...(config.groups[strKey] ?? { ...DEFAULT_SETTINGS }),
    [key]: value,
  };
  save(config);
}

export function removeGroup(chatId: number): void {
  const config = load();
  delete config.groups[String(chatId)];
  save(config);
}
