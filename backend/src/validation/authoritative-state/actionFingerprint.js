/* Purpose: Build deterministic UC-43 action fingerprints from canonical submission payloads. */
import { createHash } from 'node:crypto';

function stableSerialize(value) {
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableSerialize(entry)).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`).join(',')}}`;
  }

  return JSON.stringify(value);
}

/**
 * Create a replay-safe fingerprint for one action submission.
 * @param {{
 *   actionType?: string,
 *   matchId: string,
 *   participantId: string,
 *   payload?: Record<string, unknown>,
 *   sessionId: string
 * }} input
 */
export function createActionFingerprint({
  actionType = 'state_change',
  matchId,
  participantId,
  payload = {},
  sessionId
}) {
  const canonicalPayload = stableSerialize(payload);
  return createHash('sha256')
    .update([matchId, participantId, sessionId, actionType, canonicalPayload].join('::'))
    .digest('hex');
}

