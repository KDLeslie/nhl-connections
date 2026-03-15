/* Purpose: Seed reusable UC-35 match state and request headers for validation tests. */

/**
 * Build registered-player match headers.
 * @param {{ participantId: string, sessionId: string }} options
 */
export function registeredMatchHeaders({ participantId, sessionId }) {
  return {
    'x-match-participant-id': participantId,
    'x-session-id': sessionId
  };
}

/**
 * Build guest-player match headers.
 * @param {{ guestSessionId: string, participantId: string }} options
 */
export function guestMatchHeaders({ guestSessionId, participantId }) {
  return {
    'x-guest-session-id': guestSessionId,
    'x-match-participant-id': participantId,
    'x-player-role': 'guest_user'
  };
}

/**
 * Seed one active UC-35 match into the authoritative runtime.
 * @param {ReturnType<import('./test-app.js').createTestApp>['context']} context
 * @param {{
 *   activeTurnParticipantId?: string,
 *   chainPlayerIds?: string[],
 *   currentPlayerId?: string,
 *   matchId?: string,
 *   participants: Array<{
 *     accountId?: string,
 *     guestSessionId?: string,
 *     participantId: string,
 *     role: string
 *   }>,
 *   turnId?: string,
 *   turnSequence?: number
 * }} options
 */
export function seedValidationMatch(context, options) {
  return context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId:
      options.activeTurnParticipantId ?? options.participants[0]?.participantId ?? null,
    chainPlayerIds: options.chainPlayerIds,
    currentPlayerId: options.currentPlayerId ?? '8478402',
    matchId: options.matchId ?? 'match-uc35',
    participants: options.participants,
    turnId: options.turnId ?? 'turn-1',
    turnSequence: options.turnSequence ?? 1
  });
}
