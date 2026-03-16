/* Purpose: Retain moderation decision diagnostics for blocked and unavailable lobby-chat sends. */
import { cloneChatValue } from './chatTypes.js';

/**
 * Create the moderation audit store.
 */
export function createChatModerationAuditStore() {
  const audits = [];

  return {
    clear() {
      audits.length = 0;
    },
    listEntries() {
      return audits.map(cloneChatValue);
    },
    record(entry) {
      audits.push(cloneChatValue(entry));
      return cloneChatValue(entry);
    }
  };
}
