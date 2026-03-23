/* Purpose: Execute the AT-08 acceptance scenarios for UC-08 turn-indicator behavior end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { getMatchTurnState, postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('AT-08-01 displays the active player indicator and countdown timer for all participants', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const submitterView = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const opponentView = await getMatchTurnState(harness.app, harness.matchId, {}, harness.opponentHeaders);

    assert.equal(submitterView.status, 200);
    assert.equal(opponentView.status, 200);
    assert.equal(submitterView.body.activePlayerId, opponentView.body.activePlayerId);
    assert.equal(submitterView.body.currentParticipantId, opponentView.body.currentParticipantId);
    assert.equal(typeof submitterView.body.remainingMs, 'number');
    assert.equal(typeof opponentView.body.remainingMs, 'number');
    assert.equal(
      submitterView.body.participants.filter((participant) => participant.isCurrentTurn).length,
      1
    );
  } finally {
    await harness.close();
  }
});

test('AT-08-02 advances turn state in realtime and updates all clients consistently', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at08-02-turn-advance'
      }),
      harness.submitterHeaders
    );
    const submitterView = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const opponentView = await getMatchTurnState(harness.app, harness.matchId, {}, harness.opponentHeaders);
    const stateEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'match.turn.state');

    assert.equal(accepted.status, 202);
    assert.equal(submitterView.body.currentParticipantId, harness.opponentParticipantId);
    assert.equal(opponentView.body.currentParticipantId, harness.opponentParticipantId);
    assert.equal(submitterView.body.turnId, 'turn-2');
    assert.equal(opponentView.body.turnId, 'turn-2');
    assert.equal(typeof stateEvent?.payload?.remainingMs, 'number');
    assert.equal(
      opponentView.body.participants.filter((participant) => participant.isCurrentTurn).length,
      1
    );
  } finally {
    await harness.close();
  }
});

test('AT-08-03 synchronizes reconnecting participants to the authoritative turn snapshot', async () => {
  const harness = await createTurnSubmissionHarness({
    includeDisconnectedParticipant: true
  });

  try {
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.disconnectedParticipantId
    });

    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at08-03-turn-advance'
      }),
      harness.submitterHeaders
    );

    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: true,
      matchId: harness.matchId,
      participantId: harness.disconnectedParticipantId
    });

    const reconnectedView = await getMatchTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.disconnectedHeaders
    );

    assert.equal(reconnectedView.status, 200);
    assert.equal(reconnectedView.body.turnId, 'turn-2');
    assert.equal(reconnectedView.body.currentParticipantId, harness.opponentParticipantId);
    assert.equal(typeof reconnectedView.body.remainingMs, 'number');
  } finally {
    await harness.close();
  }
});

test('AT-08-04 replaces stale local state through resynchronization after missed updates', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at08-04-turn-advance'
      }),
      harness.submitterHeaders
    );

    harness.context.validation.services.matchTurnStateService.markResyncing({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId,
      resyncRequestedAt: '2026-03-20T18:00:10.000Z'
    });

    const resyncingView = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);

    harness.context.validation.services.matchTurnStateService.clearResyncStatus({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId
    });

    const recoveredView = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);

    assert.equal(resyncingView.status, 200);
    assert.equal(resyncingView.body.resyncState, 'resyncing');
    assert.equal(recoveredView.status, 200);
    assert.equal(recoveredView.body.resyncState, 'idle');
    assert.equal(recoveredView.body.currentParticipantId, harness.opponentParticipantId);
  } finally {
    await harness.close();
  }
});

test('AT-08-05 reflects paused turn policy messaging when disconnects block advancement', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId
    });
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.opponentParticipantId
    });

    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at08-05-paused'
      }),
      harness.submitterHeaders
    );
    const pausedView = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const pauseEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'match.turn.pause');

    assert.equal(accepted.status, 202);
    assert.equal(pausedView.status, 200);
    assert.equal(pausedView.body.isPaused, true);
    assert.match(pausedView.body.statusMessage, /waiting for the active player to reconnect/i);
    assert.equal(typeof pauseEvent?.payload?.statusMessage, 'string');
  } finally {
    await harness.close();
  }
});

test('AT-08-06 allows spectator visibility of turn state while blocking gameplay interaction', async () => {
  const harness = await createTurnSubmissionHarness({
    includeSpectatorParticipant: true
  });

  try {
    const spectatorView = await getMatchTurnState(
      harness.app,
      harness.matchId,
      {},
      harness.spectatorHeaders
    );
    const blocked = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at08-06-spectator-blocked'
      }),
      harness.spectatorHeaders
    );

    assert.equal(spectatorView.status, 200);
    assert.equal(spectatorView.body.isSpectator, true);
    assert.equal(typeof spectatorView.body.activePlayerId, 'string');
    assert.equal(typeof spectatorView.body.remainingMs, 'number');

    assert.equal(blocked.status, 403);
    assert.equal(blocked.body.errorCode, 'match_submission_forbidden');
  } finally {
    await harness.close();
  }
});
