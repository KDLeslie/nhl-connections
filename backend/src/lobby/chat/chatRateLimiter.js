/* Purpose: Track per-participant lobby-chat rate-limit windows and cooldown state for UC-23. */
import { cloneChatValue } from './chatTypes.js';

function createKey(lobbyId, playerId) {
  return `${lobbyId}::${playerId}`;
}

/**
 * Create the chat rate limiter.
 * @param {{
 *   clock?: { now: () => Date },
 *   cooldownSeconds?: number,
 *   maxMessages?: number,
 *   windowSeconds?: number
 * }} options
 */
export function createChatRateLimiter({
  clock = { now: () => new Date() },
  cooldownSeconds = 15,
  maxMessages = 5,
  windowSeconds = 10
} = {}) {
  const statesByKey = new Map();

  return {
    clearLobby(lobbyId) {
      for (const key of statesByKey.keys()) {
        if (key.startsWith(`${lobbyId}::`)) {
          statesByKey.delete(key);
        }
      }
    },
    consume({ lobbyId, playerId }) {
      const now = clock.now();
      const key = createKey(lobbyId, playerId);
      const currentState = statesByKey.get(key) ?? null;

      if (
        currentState?.cooldownEndsAt &&
        new Date(currentState.cooldownEndsAt).getTime() > now.getTime()
      ) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(
            Math.ceil((new Date(currentState.cooldownEndsAt).getTime() - now.getTime()) / 1000),
            0
          ),
          state: cloneChatValue(currentState)
        };
      }

      if (
        !currentState ||
        now.getTime() - new Date(currentState.windowStartedAt).getTime() >= windowSeconds * 1000
      ) {
        const nextState = {
          cooldownEndsAt: null,
          lobbyId,
          messageCount: 1,
          playerId,
          windowStartedAt: now.toISOString()
        };
        statesByKey.set(key, nextState);
        return {
          allowed: true,
          state: cloneChatValue(nextState)
        };
      }

      const nextMessageCount = currentState.messageCount + 1;
      const cooldownEndsAt =
        nextMessageCount > maxMessages
          ? new Date(now.getTime() + cooldownSeconds * 1000).toISOString()
          : currentState.cooldownEndsAt;
      const nextState = {
        ...currentState,
        cooldownEndsAt,
        messageCount: nextMessageCount
      };
      statesByKey.set(key, nextState);

      if (nextMessageCount > maxMessages) {
        return {
          allowed: false,
          retryAfterSeconds: cooldownSeconds,
          state: cloneChatValue(nextState)
        };
      }

      return {
        allowed: true,
        state: cloneChatValue(nextState)
      };
    },
    getState({ lobbyId, playerId }) {
      return cloneChatValue(statesByKey.get(createKey(lobbyId, playerId)) ?? null);
    },
    listStates() {
      return [...statesByKey.values()].map(cloneChatValue);
    }
  };
}
