/* Purpose: Execute AT-10 acceptance scenarios for UC-10 turn-timeout loss behavior and authoritative recovery guarantees. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchTimeoutResync,
  postMatchSubmission,
  postMatchTimeout
} from '../helpers/http.js';
import { createTurnSubmissionPayload } from '../helpers/turn-submission-harness.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('AT-10-01 applies timeout loss at expiry, records result, broadcasts outcome, and blocks further submissions', async () => {
  const harness = await createTurnTimeoutHarness({
    includeDisconnectedParticipant: true,
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1200);

    const timeoutResponse = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );
    const blockedSubmission = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at10-01-post-timeout-block',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );

    const timeoutEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'timeout.resolved');
    const match = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(timeoutResponse.status, 200);
    assert.equal(timeoutResponse.body.reason, 'timeout');
    assert.equal(timeoutResponse.body.outcome, 'eliminated');
    assert.equal(typeof timeoutResponse.body.resolvedAt, 'string');
    assert.equal(timeoutEvent?.payload?.reason, 'timeout');
    assert.equal(match.eliminatedParticipantIds.includes(harness.submitterParticipantId), true);
    assert.equal(blockedSubmission.status, 409);
    assert.equal(blockedSubmission.body.validationStatus, 'timeout');
  } finally {
    await harness.close();
  }
});

test('AT-10-02 accepts valid submissions received before authoritative expiry', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(900);

    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at10-02-before-expiry',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );

    const timeoutEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'timeout.resolved');

    assert.equal(accepted.status, 202);
    assert.equal(timeoutEvent, undefined);
  } finally {
    await harness.close();
  }
});

test('AT-10-03 rejects valid submissions after expiry and enforces exactly one timeout state transition', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1100);

    const first = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at10-03-after-expiry-first',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );
    const second = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at10-03-after-expiry-second',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );

    const timeoutEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'timeout.resolved');

    assert.equal(first.status, 409);
    assert.equal(first.body.validationStatus, 'timeout');
    assert.equal(second.status, 409);
    assert.equal(timeoutEvents.length, 1);
  } finally {
    await harness.close();
  }
});

test('AT-10-04 enforces server-authoritative timeout when client timer is desynchronized and supports resync', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1000);

    const lateSubmission = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at10-04-client-drift',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );
    const resyncSnapshot = await getMatchTimeoutResync(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    assert.equal(lateSubmission.status, 409);
    assert.equal(lateSubmission.body.validationStatus, 'timeout');
    assert.equal(resyncSnapshot.status, 200);
    assert.equal(resyncSnapshot.body.timeoutResult.reason, 'timeout');
  } finally {
    await harness.close();
  }
});

test('AT-10-05 applies timeout while active player is disconnected and blocks retroactive submissions after reconnect', async () => {
  const harness = await createTurnTimeoutHarness({
    includeDisconnectedParticipant: true,
    turnDurationMilliseconds: 1000
  });

  try {
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId
    });
    harness.clock.advanceByMilliseconds(1200);

    const timeoutResponse = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: true,
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId
    });

    const retroactiveSubmission = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at10-05-retroactive',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );

    assert.equal(timeoutResponse.status, 200);
    assert.equal(timeoutResponse.body.reason, 'timeout');
    assert.equal(retroactiveSubmission.status, 409);
    assert.equal(retroactiveSubmission.body.validationStatus, 'timeout');
  } finally {
    await harness.close();
  }
});

test('AT-10-06 ends the match and declares a winner when timeout leaves one active participant', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1200);

    const timeoutResponse = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const match = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(timeoutResponse.status, 200);
    assert.equal(timeoutResponse.body.outcome, 'match_ended');
    assert.equal(timeoutResponse.body.winnerParticipantId, harness.opponentParticipantId);
    assert.equal(match.status, 'completed');
    assert.equal(match.winnerParticipantId, harness.opponentParticipantId);
  } finally {
    await harness.close();
  }
});

test('AT-10-07 ignores duplicate timeout events and keeps a single terminal timeout resolution', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1200);

    const first = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );
    const duplicate = await postMatchTimeout(
      harness.app,
      harness.matchId,
      {
        turnId: harness.turnId
      },
      harness.submitterHeaders
    );

    const timeoutEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'timeout.resolved');

    assert.equal(first.status, 200);
    assert.equal(first.body.wasDuplicate, false);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.wasDuplicate, true);
    assert.equal(timeoutEvents.length, 1);
  } finally {
    await harness.close();
  }
});
