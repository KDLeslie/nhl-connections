/* Purpose: Coordinate UC-46 reconnect attempts, identity checks, and resync snapshot publication. */
import { ApiError } from '../../api/error-handler.js';

function isMatchActive(match) {
  const phase = match.state?.phase ?? match.status ?? 'active';
  return !['completed', 'cancelled', 'timeout_resolved'].includes(phase);
}

/**
 * Create the reconnect orchestration service.
 * @param {{
 *   clock?: { now: () => Date },
 *   connectionStatePolicy: ReturnType<import('./connectionStatePolicy.js').createConnectionStatePolicy>,
 *   connectionStatusGateway: ReturnType<import('../../realtime/connectionStatusGateway.js').createConnectionStatusGateway>,
 *   disconnectDiagnosticsRecorder: ReturnType<import('../telemetry/disconnectDiagnosticsRecorder.js').createDisconnectDiagnosticsRecorder>,
 *   realtimeMatchService: ReturnType<import('../realtime/realtimeMatchService.js').createRealtimeMatchService>,
 *   reconnectIdentityGuard: ReturnType<import('../auth/reconnectIdentityGuard.js').createReconnectIdentityGuard>,
 *   resyncSnapshotGateway: ReturnType<import('../../realtime/resyncSnapshotGateway.js').createResyncSnapshotGateway>
 * }} options
 */
export function createReconnectService({
  clock = {
    now: () => new Date()
  },
  connectionStatePolicy,
  connectionStatusGateway,
  disconnectDiagnosticsRecorder,
  realtimeMatchService,
  reconnectIdentityGuard,
  resyncSnapshotGateway
}) {
  return {
    reconnect({ actor, matchId, participantId }) {
      const match = realtimeMatchService.getMatch(matchId);
      const participant = match.participants.find(
        (candidate) => candidate.participantId === participantId
      );

      disconnectDiagnosticsRecorder.recordReconnectAttempt(matchId);

      if (!participant) {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'Match participant not found for reconnect.',
          status: 403
        });
      }

      if (!isMatchActive(match)) {
        return {
          status: 409,
          body: {
            matchId,
            message: 'Match is no longer active.',
            participantId,
            reconnectStatus: 'rejected_match_not_active'
          }
        };
      }

      if (Number(match.state?.timerRemainingMs ?? 0) <= 0) {
        return {
          status: 409,
          body: {
            matchId,
            message: 'Match timer has expired.',
            participantId,
            reconnectStatus: 'rejected_timer_expired'
          }
        };
      }

      const identityResult = reconnectIdentityGuard.validate({
        actor,
        participant
      });

      if (!identityResult.allowed) {
        disconnectDiagnosticsRecorder.recordIdentityMismatchReject(matchId);
        return {
          status: 403,
          body: {
            actionEligibility: 'not_allowed',
            matchId,
            message: 'Reconnect identity mismatch.',
            participantId,
            reconnectStatus: identityResult.reason ?? 'rejected_identity_mismatch'
          }
        };
      }

      connectionStatePolicy.markRejoining({
        matchId,
        participantId
      });

      resyncSnapshotGateway.publishSnapshot({
        match,
        participantId
      });

      connectionStatePolicy.markConnected({
        matchId,
        participantId
      });

      connectionStatusGateway.publishOpponentReconnected({
        matchId,
        subjectParticipantId: participantId
      });

      disconnectDiagnosticsRecorder.recordReconnectSuccess(matchId, 0);

      return {
        status: 200,
        body: {
          actionEligibility: 'blocked_until_resync',
          matchId,
          participantId,
          reconnectStatus: 'restored',
          resyncRequired: true,
        },
        restoredAt: clock.now().toISOString()
      };
    }
  };
}
