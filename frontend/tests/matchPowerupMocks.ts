/* Purpose: Share deterministic UC-14 frontend mock payloads across service, store, and component tests. */
import type {
  MatchPowerupActivationResponse,
  MatchPowerupListResponse,
  MatchPowerupResyncResponse
} from '../src/services/matchPowerupTypes';

export const registeredMatchSession = {
  participantId: 'account:registered-1',
  playerType: 'registered_user' as const,
  sessionId: 'session-registered-1'
};

export const guestMatchSession = {
  guestSessionId: 'guest-session-1',
  participantId: 'guest:guest-session-1',
  playerType: 'guest_user' as const
};

export function createMatchPowerupListResponse(): MatchPowerupListResponse {
  return {
    blockTargetCatalog: {
      teamOptions: ['Edmonton Oilers', 'Prince Albert Raiders'],
      yearOptions: ['2026', '2025', '2014']
    },
    currentTurnOwnerParticipantId: registeredMatchSession.participantId,
    matchId: 'match-uc13',
    matchStateAllowsPowerups: true,
    participantId: registeredMatchSession.participantId,
    powerups: [
      {
        availabilityState: 'usable',
        displayName: 'Momentum Boost',
        lastOutcome: 'none',
        lastUpdatedAt: '2026-03-28T18:00:00.000Z',
        powerupId: 'powerup-momentum',
        remainingUses: 1,
        requiresGraphValidation: false,
        requiresTarget: false,
        timingWindowType: 'default_active_turn'
      },
      {
        availabilityState: 'usable',
        displayName: 'Target Lock',
        lastOutcome: 'none',
        lastUpdatedAt: '2026-03-28T18:00:00.000Z',
        powerupId: 'powerup-target-lock',
        remainingUses: 1,
        requiresGraphValidation: true,
        requiresTarget: true,
        timingWindowType: 'default_active_turn'
      }
    ],
    turnTimerRemainingMs: 40000
  };
}

export function createConsumedActivationResponse(): MatchPowerupActivationResponse {
  return {
    activationRequestId: 'activation-consumed-1',
    matchId: 'match-uc13',
    matchLogEntryId: 'powerup-log-1',
    message: 'Powerup use finalized and consumed. Remaining uses: 0.',
    outcome: 'consumed',
    participantId: registeredMatchSession.participantId,
    powerupId: 'powerup-momentum',
    remainingUsesAfter: 0,
    stateVersion: 1
  };
}

export function createRejectedApplyValidationResponse(): MatchPowerupActivationResponse {
  return {
    activationRequestId: 'activation-rejected-1',
    message: 'Powerup validation failed at apply-time. No use was consumed. Remaining uses: 1.',
    outcome: 'rejected_apply_validation',
    powerupId: 'powerup-momentum',
    remainingUsesCurrent: 1
  };
}

export function createResyncResponse(): MatchPowerupResyncResponse {
  return {
    includesMissedEventReplay: false,
    matchId: 'match-uc13',
    participantId: registeredMatchSession.participantId,
    resyncSource: 'latest_authoritative_snapshot',
    state: {
      lastPowerupActivation: {
        powerupId: 'powerup-momentum',
        status: 'consumed'
      }
    },
    stateVersion: 3
  };
}
