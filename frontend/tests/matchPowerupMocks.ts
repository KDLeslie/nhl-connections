/* Purpose: Share deterministic UC-13 frontend mock payloads across service, store, and component tests. */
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
    currentTurnOwnerParticipantId: registeredMatchSession.participantId,
    matchId: 'match-uc13',
    matchStateAllowsPowerups: true,
    participantId: registeredMatchSession.participantId,
    powerups: [
      {
        availabilityState: 'usable',
        displayName: 'Momentum Boost',
        powerupId: 'powerup-momentum',
        remainingUses: 1,
        requiresGraphValidation: false,
        requiresTarget: false,
        timingWindowType: 'default_active_turn'
      },
      {
        availabilityState: 'usable',
        displayName: 'Target Lock',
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

export function createAcceptedActivationResponse(): MatchPowerupActivationResponse {
  return {
    activationRequestId: 'activation-accepted-1',
    message: 'Powerup activated successfully.',
    outcome: 'accepted'
  };
}

export function createRejectedTargetResponse(): MatchPowerupActivationResponse {
  return {
    activationRequestId: 'activation-rejected-1',
    message: 'That target is not valid for this powerup right now.',
    outcome: 'rejected_target',
    powerupId: 'powerup-target-lock',
    targetRequired: true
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
        powerupId: 'powerup-momentum'
      }
    },
    stateVersion: 3
  };
}
