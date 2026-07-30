/**
 * User State Machine
 * Tracks multi-step conversation state per user (e.g. adding a rule).
 * Pure in-memory — resets on bot restart.
 */

export type AdminAction =
  | "add_rule:awaiting_id"
  | "add_rule:awaiting_keywords"
  | "add_rule:awaiting_text"
  | "edit_periodic:awaiting_interval"
  | "edit_periodic:awaiting_message"
  | "delete_rule:confirm";

export interface UserState {
  action: AdminAction;
  data: Record<string, string>;
}

const states = new Map<number, UserState>();

export function getState(userId: number): UserState | undefined {
  return states.get(userId);
}

export function setState(userId: number, state: UserState): void {
  states.set(userId, state);
}

export function clearState(userId: number): void {
  states.delete(userId);
}

export function hasState(userId: number): boolean {
  return states.has(userId);
}
