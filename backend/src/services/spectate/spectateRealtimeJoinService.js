/* Purpose: Gate UC-20 spectator joins on realtime readiness before activating spectator access. */
import {
  createSpectateInviteError,
  SPECTATE_INVITE_ERROR_CODES
} from '../../api/errors/spectateInviteErrors.js';
import {
  createSpectatorSessionRecord,
  SPECTATOR_SESSION_STATUS
} from '../../models/SpectatorSession.js';
import { SPECTATE_INVITE_LIMITS } from './spectateInviteRetryPolicy.js';

/**
 * Create the realtime spectator join service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRuntimeService: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   spectateInviteMetrics: ReturnType<import('./spectateInviteMetrics.js').createSpectateInviteMetrics>,
 *   spectateInviteRepository: ReturnType<import('./spectateInviteRepository.js').createSpectateInviteRepository>,
 *   spectateStateFilter: ReturnType<import('./spectateStateFilter.js').createSpectateStateFilter>,
 *   testControls?: { spectateInviteRealtimeFailuresRemaining?: number }
 * }} options
 */
export function createSpectateRealtimeJoinService({
  clock,
  matchRuntimeService,
  spectateInviteMetrics,
  spectateInviteRepository,
  spectateStateFilter,
  testControls = {}
}) {
  function shouldFailRealtimeJoin() {
    if (Number(testControls.spectateInviteRealtimeFailuresRemaining ?? 0) <= 0) {
      return false;
    }

    testControls.spectateInviteRealtimeFailuresRemaining -= 1;
    return true;
  }

  return {
    joinSpectator({ matchId, spectatorUserId }) {
      const existingSession = spectateInviteRepository.findActiveSpectatorSession({
        matchId,
        spectatorUserId
      });
      if (existingSession) {
        return {
          connected: true,
          spectatorSession: existingSession,
          synchronizedState: existingSession.synchronizedState
        };
      }

      const match = matchRuntimeService.getMatch(matchId);
      if (!match) {
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.MATCH_NOT_FOUND);
      }

      if (match.status !== 'active') {
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.MATCH_ENDED);
      }

      const attemptedAt = clock.now().toISOString();
      const spectatorSession = spectateInviteRepository.createSpectatorSession(
        createSpectatorSessionRecord({
          matchId,
          spectatorUserId
        })
      );

      if (shouldFailRealtimeJoin()) {
        spectateInviteRepository.updateSpectatorSession(
          spectatorSession.sessionId,
          (currentSession) => ({
            ...currentSession,
            disconnectedAt: attemptedAt,
            status: SPECTATOR_SESSION_STATUS.FAILED
          })
        );
        spectateInviteMetrics.recordJoinFailure({
          errorCode: SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED,
          matchId,
          recordedAt: attemptedAt,
          spectatorUserId
        });
        throw createSpectateInviteError(SPECTATE_INVITE_ERROR_CODES.REALTIME_CONNECT_FAILED, {
          retryAfterSeconds: SPECTATE_INVITE_LIMITS.retryAfterSeconds,
          retryable: true
        });
      }

      const synchronizedState = spectateStateFilter.filterMatchState(match);
      const connectedSession = spectateInviteRepository.updateSpectatorSession(
        spectatorSession.sessionId,
        (currentSession) => ({
          ...currentSession,
          connectedAt: attemptedAt,
          status: SPECTATOR_SESSION_STATUS.ACTIVE,
          synchronizedAt: attemptedAt,
          synchronizedState
        })
      );

      return {
        connected: true,
        spectatorSession: connectedSession,
        synchronizedState
      };
    }
  };
}
