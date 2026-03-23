/* Purpose: Validate UC-08 realtime event contract payloads for state, desync, resync-failure, and pause transitions. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('turn-state realtime events include authoritative state and pause payload fields', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'contract-turn-state-events-accepted'
      }),
      harness.submitterHeaders
    );

    assert.equal(accepted.status, 202);
    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents(
      harness.matchId
    );
    const stateEvent = events.find((event) => event.eventType === 'match.turn.state');

    assert.equal(typeof stateEvent?.payload?.matchId, 'string');
    assert.equal(typeof stateEvent?.payload?.turnId, 'string');
    assert.equal(typeof stateEvent?.payload?.activePlayerId, 'string');
    assert.equal(typeof stateEvent?.payload?.activePlayerName, 'string');
    assert.equal(typeof stateEvent?.payload?.remainingMs, 'number');
    assert.equal(typeof stateEvent?.payload?.serverTimestamp, 'string');
  } finally {
    await harness.close();
  }

  const pausedHarness = await createTurnSubmissionHarness();

  try {
    pausedHarness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: pausedHarness.matchId,
      participantId: pausedHarness.submitterParticipantId
    });
    pausedHarness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: pausedHarness.matchId,
      participantId: pausedHarness.opponentParticipantId
    });

    const paused = await postMatchSubmission(
      pausedHarness.app,
      pausedHarness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'contract-turn-state-events-paused'
      }),
      pausedHarness.submitterHeaders
    );

    assert.equal(paused.status, 202);
    const pauseEvent = pausedHarness.context.validation.realtime.turnChannel
      .listPublishedEvents(pausedHarness.matchId)
      .find((event) => event.eventType === 'match.turn.pause');

    assert.equal(typeof pauseEvent?.payload?.matchId, 'string');
    assert.equal(typeof pauseEvent?.payload?.turnId, 'string');
    assert.equal(typeof pauseEvent?.payload?.activePlayerId, 'string');
    assert.equal(typeof pauseEvent?.payload?.statusMessage, 'string');
    assert.equal(typeof pauseEvent?.payload?.serverTimestamp, 'string');
  } finally {
    await pausedHarness.close();
  }
});

test('turn-state realtime events include desync and resync-failed payload fields', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.matchTurnStateService.markResyncing({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId,
      resyncRequestedAt: '2026-03-20T18:00:05.000Z'
    });
    harness.context.validation.services.matchTurnStateService.markResyncFailed({
      errorMessage: 'Snapshot refresh timed out.',
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId,
      serverTimestamp: '2026-03-20T18:00:06.000Z'
    });

    const events = harness.context.validation.realtime.turnChannel.listPublishedEvents(
      harness.matchId
    );
    const desyncEvent = events.find((event) => event.eventType === 'match.turn.desync');
    const resyncFailedEvent = events.find(
      (event) => event.eventType === 'match.turn.resync.failed'
    );

    assert.equal(typeof desyncEvent?.payload?.matchId, 'string');
    assert.equal(typeof desyncEvent?.payload?.participantId, 'string');
    assert.equal(typeof desyncEvent?.payload?.resyncRequestedAt, 'string');

    assert.equal(typeof resyncFailedEvent?.payload?.matchId, 'string');
    assert.equal(typeof resyncFailedEvent?.payload?.participantId, 'string');
    assert.equal(typeof resyncFailedEvent?.payload?.errorMessage, 'string');
    assert.equal(typeof resyncFailedEvent?.payload?.serverTimestamp, 'string');
  } finally {
    await harness.close();
  }
});
