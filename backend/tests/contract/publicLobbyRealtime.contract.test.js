/* Purpose: Verify the UC-18 realtime publisher emits the documented public-lobby event payloads. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postPublicLobbyJoin } from '../helpers/http.js';
import { createPublicLobbyHarness } from '../helpers/public-lobby-harness.js';
import { createPublicLobbyStreamId } from '../../src/services/realtime/publicLobbyEvents.js';

test('public-lobby join publishes assigned and state-sync events with the documented payload shape', async () => {
  const harness = await createPublicLobbyHarness();

  try {
    harness.seedPublicLobby({
      lobbyId: 'PUBLIC-EVENTS',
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

    const response = await postPublicLobbyJoin(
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
    const events = harness.context.lobby.realtime.publicLobbyEventsPublisher.listPublishedEvents(
      createPublicLobbyStreamId({
        accountId: harness.registeredAccount.accountId,
        role: 'registered_user'
      })
    );

    assert.equal(response.status, 200);
    assert.equal(events.length, 2);
    assert.equal(events[0].eventType, 'public_lobby.assigned');
    assert.equal(events[0].payload.lobbyId, 'PUBLIC-EVENTS');
    assert.equal(typeof events[0].payload.assignmentId, 'string');
    assert.equal(typeof events[0].payload.participantId, 'string');
    assert.equal(Array.isArray(events[0].payload.stateSnapshot.participants), true);
    assert.equal(events[1].eventType, 'public_lobby.state_sync');
    assert.equal(events[1].payload.lobbyId, 'PUBLIC-EVENTS');
    assert.equal(Array.isArray(events[1].payload.participants), true);
    assert.equal(typeof events[1].payload.readyStatus, 'object');
    assert.equal(typeof events[1].payload.stateVersion, 'number');
  } finally {
    await harness.close();
  }
});

test('public-lobby join publishes documented no-lobby and connection-failed events for retry flows', async () => {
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
      noLobbyHarness.guestHeaders
    );
    const noLobbyEvents =
      noLobbyHarness.context.lobby.realtime.publicLobbyEventsPublisher.listPublishedEvents(
        createPublicLobbyStreamId({
          guestSessionId: noLobbyHarness.guestSession.guestSessionId,
          role: 'guest_user'
        })
      );

    assert.equal(noLobbyResponse.status, 200);
    assert.equal(noLobbyEvents.length, 1);
    assert.equal(noLobbyEvents[0].eventType, 'public_lobby.no_lobby');
    assert.deepEqual(noLobbyEvents[0].payload.options, [
      'continue_search',
      'create_new_lobby',
      'return_main_menu'
    ]);
    assert.equal(typeof noLobbyEvents[0].payload.message, 'string');
  } finally {
    await noLobbyHarness.close();
  }

  const failureHarness = await createPublicLobbyHarness({
    testControls: {
      publicLobbyRealtimeFailuresRemaining: 1
    }
  });

  try {
    failureHarness.seedPublicLobby({
      lobbyId: 'PUBLIC-CONNECTION-FAILURE',
      settings: {
        maxPlayers: 4,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    });

    const failedResponse = await postPublicLobbyJoin(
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
    const failureEvents =
      failureHarness.context.lobby.realtime.publicLobbyEventsPublisher.listPublishedEvents(
        createPublicLobbyStreamId({
          accountId: failureHarness.registeredAccount.accountId,
          role: 'registered_user'
        })
      );

    assert.equal(failedResponse.status, 503);
    assert.equal(failureEvents.length, 1);
    assert.equal(failureEvents[0].eventType, 'public_lobby.connection_failed');
    assert.equal(failureEvents[0].payload.lobbyId, 'PUBLIC-CONNECTION-FAILURE');
    assert.equal(typeof failureEvents[0].payload.assignmentId, 'string');
    assert.equal(failureEvents[0].payload.reason, 'realtime_connect_failed');
    assert.equal(failureEvents[0].payload.retryable, true);
  } finally {
    await failureHarness.close();
  }
});
