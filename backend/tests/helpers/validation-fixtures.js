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
 *   blockedPlayerPolicies?: Array<{
 *     blockedCanonicalPlayerId: string,
 *     blockedPlayerName?: string,
 *     blockingOpponentDisplayName?: string,
 *     participantId?: string
 *   }>,
 *   chainPlayerIds?: string[],
 *   currentPlayerId?: string,
 *   guestParticipationAllowed?: boolean,
 *   matchId?: string,
 *   matchMode?: 'ranked' | 'non_ranked',
 *   phase?: 'in_match' | 'pre_match',
 *   participants: Array<{
 *     accountId?: string,
 *     displayName?: string,
 *     guestSessionId?: string,
 *     participantId: string,
 *     playerLabel?: string,
 *     role: string
 *   }>,
 *   privacyRestricted?: boolean,
 *   status?: string,
 *   turnId?: string,
 *   turnSequence?: number
 * }} options
 */
export function seedValidationMatch(context, options) {
  return context.validation.services.matchRuntimeService.createMatch({
    activeTurnParticipantId:
      options.activeTurnParticipantId ?? options.participants[0]?.participantId ?? null,
    blockedPlayerPolicies: options.blockedPlayerPolicies,
    chainPlayerIds: options.chainPlayerIds,
    currentPlayerId: options.currentPlayerId ?? '8478402',
    guestParticipationAllowed: options.guestParticipationAllowed,
    matchId: options.matchId ?? 'match-uc35',
    matchMode: options.matchMode,
    phase: options.phase,
    participants: options.participants,
    privacyRestricted: options.privacyRestricted,
    status: options.status,
    turnId: options.turnId ?? 'turn-1',
    turnSequence: options.turnSequence ?? 1
  });
}
