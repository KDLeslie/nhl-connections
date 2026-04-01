/* Purpose: Verify public-lobby runtime creation carries confirmed prematch powerup selections into the match participants. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPublicLobbyParticipant, createPublicLobbyRecord } from '../../src/models/publicLobby.js';
import { ROLES } from '../../src/security/roles.js';
import { createJoinAttemptService } from '../../src/services/joinAttemptService.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createMatchmakingService } from '../../src/services/matchmakingService.js';
import { createPublicLobbyEventsPublisher } from '../../src/services/realtime/publicLobbyEvents.js';
import { createFakeClock } from '../helpers/test-app.js';

test('public-lobby runtime creation copies confirmed prematch loadouts into selectedPowerupIds', () => {
  const clock = createFakeClock('2026-03-15T18:00:00.000Z');
  const lobbyRepository = createLobbyRepository();

  lobbyRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-RUNTIME-POWERUPS',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Registered Existing',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-account',
          playerId: 'account:account-existing',
          ready: true
        }),
        createPublicLobbyParticipant({
          displayName: 'Legacy Existing',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-legacy',
          playerId: 'legacy-player-id',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 3,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  const matchmakingService = createMatchmakingService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository
  });

  let createdMatchPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(input) {
        createdMatchPayload = input;
        return {
          ...input,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService,
    prematchPowerupLoadoutService: {
      ensureSetupSession() {},
      getDebugSnapshot({ participantId }) {
        if (participantId === 'account:account-existing') {
          return {
            currentConfirmedLoadout: {
              selectedPowerupIds: ['skip', 'block']
            }
          };
        }

        if (participantId === 'guest:guest-runtime') {
          return {
            currentConfirmedLoadout: {
              selectedPowerupIds: ['add_time']
            }
          };
        }

        return {
          currentConfirmedLoadout: null
        };
      },
      recordMatchStartLoadoutAssignment() {},
      setSetupWindowState() {}
    },
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher()
  });

  const response = joinAttemptService.joinPublicLobby({
    player: {
      displayName: 'Guest Joiner',
      guestSessionId: 'guest-runtime',
      role: ROLES.GUEST_USER
    },
    preferences: {
      region: 'ca-central',
      settings: {
        maxPlayers: 3,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    }
  });

  assert.equal(response.result, 'assigned');
  assert.equal(createdMatchPayload?.matchId, 'PUBLIC-RUNTIME-POWERUPS');
  assert.deepEqual(createdMatchPayload?.participants[0]?.selectedPowerupIds, ['skip', 'block']);
  assert.deepEqual(createdMatchPayload?.participants[1]?.selectedPowerupIds, []);
  assert.deepEqual(createdMatchPayload?.participants[2]?.selectedPowerupIds, ['add_time']);
});
