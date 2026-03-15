/* Purpose: Generate collision-resistant private-lobby identifiers and retry locally on conflicts. */
import { randomBytes } from 'node:crypto';

function defaultGenerateValue() {
  return randomBytes(5).toString('base64url').replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase();
}

/**
 * Create the lobby ID generator.
 * @param {{
 *   generateValue?: () => string,
 *   maxAttempts?: number
 * }} options
 */
export function createLobbyIdService({
  generateValue = defaultGenerateValue,
  maxAttempts = 5
} = {}) {
  return {
    /**
     * Generate a unique lobby identifier or throw after exhausting retries.
     * @param {{ exists: (lobbyId: string) => boolean }} options
     */
    generateUniqueLobbyId({ exists }) {
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const lobbyId = generateValue();
        if (!exists(lobbyId)) {
          return lobbyId;
        }
      }

      const error = new Error('LOBBY_ID_COLLISION');
      error.code = 'LOBBY_ID_COLLISION';
      throw error;
    }
  };
}
