/* Purpose: Verify UC-18 join-public-lobby success, no-lobby, auth, retry, and cleanup flows end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deletePublicLobbyParticipant,
  getPublicLobbyState,
  postPublicLobbyCreate,
  postPublicLobbyJoin
} from '../helpers/http.js';
import {
  seedRegisteredAccount,
  seedSession
} from '../helpers/auth-fixtures.js';
import { createPublicLobbyHarness } from '../helpers/public-lobby-harness.js';

test('registered and guest players can join a compatible public lobby and receive synchronized state', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    harness.seedPublicLobby({
      lobbyId: 'PUBLIC-INTEGRATION',
      participants: [
        harness.seedParticipant({
          displayName: 'Existing Skater',
          participantId: 'participant-existing'
        })
      ],
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const registeredJoin = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(registeredJoin.status, 200);
    assert.equal(registeredJoin.body.result, 'assigned');
    assert.equal(registeredJoin.body.assignment.stateSnapshot.participants.length, 2);
    assert.equal(
      harness.context.lobby.services.lobbyRepository.getLobby('PUBLIC-INTEGRATION').currentPlayers,
      2
    );

    const guestJoin = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.guestHeaders
    );

    assert.equal(guestJoin.status, 200);
    assert.equal(guestJoin.body.result, 'assigned');
    assert.equal(guestJoin.body.assignment.stateSnapshot.participants.length, 3);
  } finally {
    await harness.close();
  }
});

test('guest players can create a public lobby that another session can join', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const createdLobby = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.guestHeaders
    );

    assert.equal(createdLobby.status, 201);
    assert.equal(createdLobby.body.result, 'assigned');
    assert.equal(createdLobby.body.assignment.stateSnapshot.participants.length, 1);

    const joinedLobby = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(joinedLobby.status, 200);
    assert.equal(joinedLobby.body.result, 'assigned');
    assert.equal(
      joinedLobby.body.assignment.lobbyId,
      createdLobby.body.assignment.lobbyId
    );
    assert.equal(joinedLobby.body.assignment.stateSnapshot.participants.length, 2);
  } finally {
    await harness.close();
  }
});

test('players already in a public lobby can fetch a refreshed snapshot after another player joins', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const createdLobby = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.guestHeaders
    );

    const joinedLobby = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(joinedLobby.status, 200);

    const refreshedState = await getPublicLobbyState(
      harness.server.baseUrl,
      createdLobby.body.assignment.lobbyId,
      {
        participantId: createdLobby.body.assignment.participantId
      },
      harness.guestHeaders
    );

    assert.equal(refreshedState.status, 200);
    assert.equal(refreshedState.body.stateSnapshot.participants.length, 2);
    assert.deepEqual(
      refreshedState.body.stateSnapshot.participants.map((participant) => participant.displayName),
      [
        createdLobby.body.assignment.stateSnapshot.participants[0].displayName,
        joinedLobby.body.assignment.stateSnapshot.participants[1].displayName
      ]
    );
  } finally {
    await harness.close();
  }
});

test('players already in a public lobby see the count decrement when another participant leaves and the leaver can rejoin cleanly', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const createdLobby = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.guestHeaders
    );

    const joinedLobby = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    const leaveResponse = await deletePublicLobbyParticipant(
      harness.server.baseUrl,
      joinedLobby.body.assignment.lobbyId,
      joinedLobby.body.assignment.participantId,
      harness.registeredHeaders
    );

    assert.equal(leaveResponse.status, 204);

    const refreshedState = await getPublicLobbyState(
      harness.server.baseUrl,
      createdLobby.body.assignment.lobbyId,
      {
        participantId: createdLobby.body.assignment.participantId
      },
      harness.guestHeaders
    );

    assert.equal(refreshedState.status, 200);
    assert.equal(refreshedState.body.stateSnapshot.participants.length, 1);
    assert.equal(
      refreshedState.body.stateSnapshot.participants[0].participantId,
      createdLobby.body.assignment.participantId
    );

    const rejoinedLobby = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(rejoinedLobby.status, 200);
    assert.equal(rejoinedLobby.body.result, 'assigned');
    assert.notEqual(
      rejoinedLobby.body.assignment.assignmentId,
      joinedLobby.body.assignment.assignmentId
    );
    assert.equal(rejoinedLobby.body.assignment.stateSnapshot.participants.length, 2);
  } finally {
    await harness.close();
  }
});

test('public-lobby join surfaces no-lobby, full-race retrying, and late-join-denied outcomes', async () => {
  const noLobbyHarness = await createPublicLobbyHarness();

  try {
    const noLobbyResponse = await postPublicLobbyJoin(
      noLobbyHarness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      noLobbyHarness.registeredHeaders
    );

    assert.equal(noLobbyResponse.status, 200);
    assert.equal(noLobbyResponse.body.result, 'no_lobby');
    assert.deepEqual(noLobbyResponse.body.options, [
      'continue_search',
      'create_new_lobby',
      'return_main_menu'
    ]);
  } finally {
    await noLobbyHarness.close();
  }

  const retryHarness = await createPublicLobbyHarness({
    testControls: {
      publicLobbyRaceToFullFailuresRemaining: 1
    }
  });

  try {
    retryHarness.seedPublicLobby({
      lobbyId: 'PUBLIC-RETRYING',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const retryingResponse = await postPublicLobbyJoin(
      retryHarness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      retryHarness.registeredHeaders
    );

    assert.equal(retryingResponse.status, 200);
    assert.equal(retryingResponse.body.result, 'retrying');
    assert.equal(retryingResponse.body.retryAfterSeconds, 5);
  } finally {
    await retryHarness.close();
  }

  const lateJoinHarness = await createPublicLobbyHarness({
    testControls: {
      publicLobbyLateJoinDenialsRemaining: 1
    }
  });

  try {
    lateJoinHarness.seedPublicLobby({
      lobbyId: 'PUBLIC-LATE-JOIN',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const deniedResponse = await postPublicLobbyJoin(
      lateJoinHarness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      lateJoinHarness.registeredHeaders
    );

    assert.equal(deniedResponse.status, 200);
    assert.equal(deniedResponse.body.result, 'late_join_denied');
  } finally {
    await lateJoinHarness.close();
  }
});

test('public-lobby join denies invalid auth and removes ghost participants after realtime connection failures', async () => {
  const authHarness = await createPublicLobbyHarness();

  try {
    authHarness.seedPublicLobby({
      lobbyId: 'PUBLIC-AUTH',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const unauthorizedResponse = await postPublicLobbyJoin(
      authHarness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      {
        'x-session-id': 'missing-session'
      }
    );

    assert.equal(unauthorizedResponse.status, 401);
    assert.equal(unauthorizedResponse.body.errorCode, 'UNAUTHORIZED');
  } finally {
    await authHarness.close();
  }

  const failureHarness = await createPublicLobbyHarness({
    testControls: {
      publicLobbyRealtimeFailuresRemaining: 1
    }
  });

  try {
    failureHarness.seedPublicLobby({
      lobbyId: 'PUBLIC-CLEANUP',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const failedJoin = await postPublicLobbyJoin(
      failureHarness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 4,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      failureHarness.registeredHeaders
    );

    assert.equal(failedJoin.status, 503);
    assert.equal(failedJoin.body.errorCode, 'REALTIME_CONNECT_FAILED');
    assert.equal(failedJoin.body.retryable, true);

    const cleanedLobby =
      failureHarness.context.lobby.services.lobbyRepository.getLobby('PUBLIC-CLEANUP');
    assert.equal(cleanedLobby.currentPlayers, 0);
    assert.equal(cleanedLobby.participants.length, 0);
  } finally {
    await failureHarness.close();
  }
});

test('public lobbies start a resettable countdown at two players and auto-start after the countdown expires', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    const createdLobby = await postPublicLobbyCreate(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 10,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.guestHeaders
    );

    const secondJoin = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 10,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      harness.registeredHeaders
    );

    assert.equal(secondJoin.status, 200);
    assert.equal(secondJoin.body.assignment.stateSnapshot.lobbyStatus, 'filling');
    assert.equal(secondJoin.body.assignment.stateSnapshot.autoStartCountdownSecondsRemaining, 20);

    harness.clock.advanceByMilliseconds(5_000);
    const hostStateAfterFiveSeconds = await getPublicLobbyState(
      harness.server.baseUrl,
      createdLobby.body.assignment.lobbyId,
      {
        participantId: createdLobby.body.assignment.participantId
      },
      harness.guestHeaders
    );
    assert.equal(hostStateAfterFiveSeconds.status, 200);
    assert.equal(hostStateAfterFiveSeconds.body.stateSnapshot.lobbyStatus, 'filling');
    assert.equal(hostStateAfterFiveSeconds.body.stateSnapshot.autoStartCountdownSecondsRemaining, 15);

    const thirdPlayerAccount = await seedRegisteredAccount(harness.context, {
      suffix: 'public-lobby-third-player'
    });
    const thirdPlayerSession = seedSession(harness.context, {
      accountId: thirdPlayerAccount.accountId,
      sessionId: 'session-public-lobby-third-player'
    });
    const thirdJoin = await postPublicLobbyJoin(
      harness.server.baseUrl,
      {
        preferences: {
          region: 'ca-central',
          settings: {
            maxPlayers: 10,
            ruleVariants: ['captains_pick'],
            timerRules: 'standard'
          }
        }
      },
      {
        'x-session-id': thirdPlayerSession.sessionId
      }
    );

    assert.equal(thirdJoin.status, 200);
    assert.equal(thirdJoin.body.assignment.stateSnapshot.lobbyStatus, 'filling');
    assert.equal(thirdJoin.body.assignment.stateSnapshot.autoStartCountdownSecondsRemaining, 20);

    harness.clock.advanceByMilliseconds(21_000);
    const hostStateAfterCountdownExpiry = await getPublicLobbyState(
      harness.server.baseUrl,
      createdLobby.body.assignment.lobbyId,
      {
        participantId: createdLobby.body.assignment.participantId
      },
      harness.guestHeaders
    );
    assert.equal(hostStateAfterCountdownExpiry.status, 200);
    assert.equal(hostStateAfterCountdownExpiry.body.stateSnapshot.lobbyStatus, 'in_progress');
    assert.equal(hostStateAfterCountdownExpiry.body.stateSnapshot.autoStartCountdownSecondsRemaining, null);
  } finally {
    await harness.close();
  }
});
