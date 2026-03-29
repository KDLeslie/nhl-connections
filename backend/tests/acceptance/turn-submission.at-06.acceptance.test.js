/* Purpose: Execute AT-06 acceptance scenarios for UC-06 turn submission behavior end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchSubmission,
  postMatchSubmissionResolveAmbiguity
} from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload,
  seedAmbiguousTurnCandidates
} from '../helpers/turn-submission-harness.js';

test('AT-06-01 submit valid teammate successfully', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-01-valid'
      }),
      harness.submitterHeaders
    );

    const replay = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-01-valid'
      }),
      harness.submitterHeaders
    );

    const match = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(accepted.status, 202);
    assert.deepEqual(replay, accepted);
    assert.equal(match.chainPlayerIds.includes(accepted.body.canonicalPlayerId), true);
    assert.equal(match.activeTurnParticipantId, harness.opponentParticipantId);
  } finally {
    await harness.close();
  }
});

test('AT-06-02 reject ambiguous name until disambiguation is selected', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const seeded = seedAmbiguousTurnCandidates(harness.context);

    const ambiguous = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-02-ambiguous',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    assert.equal(ambiguous.status, 200);
    assert.equal(ambiguous.body.validationStatus, 'ambiguous');

    const resolved = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'at06-02-ambiguous',
      {
        candidateId: seeded.firstPlayerId
      },
      harness.submitterHeaders
    );

    assert.equal(resolved.status, 202);
    assert.equal(resolved.body.canonicalPlayerId, seeded.firstPlayerId);
  } finally {
    await harness.close();
  }
});

test('AT-06-03 reject invalid input format and keep player on turn', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-03-invalid',
        submittedPlayerText: 'Connor McDavid!'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 409);
    assert.equal(response.body.errors[0].reasonCode, 'invalid_submitted_player_text');
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
    assert.equal(after.activeTurnParticipantId, before.activeTurnParticipantId);
  } finally {
    await harness.close();
  }
});

test('AT-06-04 reject non-teammate submission', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-04-no-link',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.reasonCode, 'no_qualifying_teammate_overlap');
    assert.equal(response.body.turnAdvanced, false);
  } finally {
    await harness.close();
  }
});

test('AT-06-05 reject duplicate player with prior chain reference', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-05-first-valid'
      }),
      harness.submitterHeaders
    );

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      {
        submissionId: 'at06-05-duplicate',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-2'
      },
      harness.opponentHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.errors[0].reasonCode, 'duplicate_player_in_chain');
    assert.equal(typeof response.body.errors[0].priorChainEntryId, 'string');
    assert.equal(typeof response.body.errors[0].priorOrderIndex, 'number');
  } finally {
    await harness.close();
  }
});

test('AT-06-06 block submissions when validation service is unavailable', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'nhl_data_store'
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-06-unavailable'
      }),
      harness.submitterHeaders
    );

    const events = harness.context.validation.observability.turnSubmissionLogger.listEvents();

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.equal(events.some((event) => event.eventType === 'turn_validation_unavailable'), true);
  } finally {
    await harness.close();
  }
});

test('AT-06-07 skip disconnected next players on turn advance', async () => {
  const harness = await createTurnSubmissionHarness({
    includeDisconnectedParticipant: true
  });

  try {
    harness.context.validation.services.matchRuntimeService.setParticipantConnection({
      isConnected: false,
      matchId: harness.matchId,
      participantId: harness.opponentParticipantId
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at06-07-disconnect'
      }),
      harness.submitterHeaders
    );

    const turnAdvanceEvent = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .find((event) => event.eventType === 'match.turn.advance');

    assert.equal(response.status, 202);
    assert.equal(Array.isArray(turnAdvanceEvent.payload.skippedParticipantIds), true);
    assert.equal(turnAdvanceEvent.payload.skippedParticipantIds.length >= 1, true);
    assert.equal(typeof turnAdvanceEvent.payload.paused, 'boolean');
  } finally {
    await harness.close();
  }
});
