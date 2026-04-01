/* Purpose: Automate the AT-44 acceptance suite for clear invalid-player feedback and recovery behavior. */

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchTurnState,
  postMatchSubmission,
  postMatchSubmissionCancel
} from '../helpers/http.js';
import { seedAmbiguousTurnCandidates } from '../helpers/turn-submission-harness.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../../tests/helpers/uc44-test-harness.js';

const LEON_PLAYER_ID = '8477934';

function createBlockedPolicy() {
  return [
    {
      blockedCriterionType: 'team',
      blockedCriterionValue: 'Edmonton Oilers',
      blockedCanonicalPlayerId: LEON_PLAYER_ID,
      blockedPlayerName: 'Leon Draisaitl',
      blockingOpponentDisplayName: 'Away Opponent',
      participantId: 'participant-submitter'
    }
  ];
}

test('AT-44-01 returns a clear error for an unrecognized player and prompts correction', async () => {
  const harness = await createUc44Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-01-unrecognized',
        submittedPlayerText: 'No Such Player'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected_no_evidence');
    assert.equal(response.body.errors[0].reasonCategory, 'player_not_found');
    assert.match(response.body.errors[0].message, /player not found/i);
    assert.match(response.body.errors[0].nextStep, /check the spelling|different player/i);
  } finally {
    await harness.close();
  }
});

test('AT-44-02 displays invalid-submission feedback promptly', async () => {
  const harness = await createUc44Harness();

  try {
    const startedAt = Date.now();
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-02-latency',
        submittedPlayerText: 'Unknown Player'
      }),
      harness.submitterHeaders
    );
    const elapsedMs = Date.now() - startedAt;

    assert.equal(response.status, 409);
    assert.equal(response.body.messageGroupId !== undefined, true);
    assert.equal(elapsedMs < 2_000, true);
  } finally {
    await harness.close();
  }
});

test('AT-44-03 rejects invalid submissions without advancing or corrupting match state', async () => {
  const harness = await createUc44Harness();

  try {
    const beforeState = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const beforeMatch = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    const rejected = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-03-state',
        submittedPlayerText: 'Unknown Player'
      }),
      harness.submitterHeaders
    );

    const afterState = await getMatchTurnState(harness.app, harness.matchId, {}, harness.submitterHeaders);
    const afterMatch = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(rejected.status, 409);
    assert.equal(rejected.body.stateChanged, false);
    assert.equal(afterState.body.currentPlayer.displayName, beforeState.body.currentPlayer.displayName);
    assert.equal(afterState.body.recentPlayers.length, beforeState.body.recentPlayers.length);
    assert.equal(afterMatch.chainPlayerIds.length, beforeMatch.chainPlayerIds.length);
    assert.equal(afterMatch.currentPlayerId, beforeMatch.currentPlayerId);
  } finally {
    await harness.close();
  }
});

test('AT-44-04 allows the player to correct an invalid submission and continue gameplay', async () => {
  const harness = await createUc44Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-04-invalid-first',
        submittedPlayerText: 'Unknown Player'
      }),
      harness.submitterHeaders
    );

    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-04-corrected',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );
    const turnState = await getMatchTurnState(harness.app, harness.matchId, {}, harness.opponentHeaders);

    assert.equal(accepted.status, 202);
    assert.equal(accepted.body.validationStatus, 'accepted');
    assert.equal(accepted.body.canonicalPlayerId, LEON_PLAYER_ID);
    assert.equal(turnState.body.currentPlayer.displayName, 'Leon Draisaitl');
    assert.equal(turnState.body.recentPlayers[0].displayName, 'Leon Draisaitl');
  } finally {
    await harness.close();
  }
});

test('AT-44-05 reports temporary validation unavailability with a clear retry step', async () => {
  const harness = await createUc44Harness({
    validationUnavailable: true
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-05-unavailable',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.equal(response.body.reasonCode, 'validation_unavailable');
    assert.match(response.body.message, /temporarily unavailable/i);
    assert.match(response.body.retryContext.guidanceMessage, /wait for recovery|retry/i);
  } finally {
    await harness.close();
  }
});

test('AT-44-06 cancels an active submission flow without mutating match state', async () => {
  const harness = await createUc44Harness();

  try {
    seedAmbiguousTurnCandidates(harness.context, 'John Smith');

    const ambiguous = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-06-cancel',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );
    const canceled = await postMatchSubmissionCancel(
      harness.app,
      harness.matchId,
      'at44-06-cancel',
      harness.submitterHeaders
    );
    const match = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(ambiguous.status, 200);
    assert.equal(ambiguous.body.validationStatus, 'ambiguous');
    assert.equal(canceled.status, 200);
    assert.equal(canceled.body.validationStatus, 'canceled');
    assert.equal(canceled.body.validationPerformed, false);
    assert.equal('errors' in canceled.body, false);
    assert.deepEqual(match.chainPlayerIds, ['8478402']);
  } finally {
    await harness.close();
  }
});

test('AT-44-07 keeps invalid-player wording understandable and action oriented', async () => {
  const harness = await createUc44Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-07-wording',
        submittedPlayerText: 'Bad Input'
      }),
      harness.submitterHeaders
    );
    const error = response.body.errors[0];

    assert.equal(response.status, 409);
    assert.match(error.message, /player not found/i);
    assert.doesNotMatch(error.message, /stack|exception|trace/i);
    assert.match(error.nextStep, /check the spelling|different player/i);
    assert.equal(error.nextStepClass, 'correct_input');
  } finally {
    await harness.close();
  }
});

test('AT-44-08 shows a specific invalid-teammate message that names both players', async () => {
  const harness = await createUc44Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-08-invalid-connection',
        submittedPlayerText: 'Zach Hyman'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.errors[0].reasonCategory, 'invalid_connection');
    assert.match(response.body.errors[0].message, /zach hyman/i);
    assert.match(response.body.errors[0].message, /connor mcdavid/i);
    assert.match(response.body.errors[0].message, /not a teammate/i);
  } finally {
    await harness.close();
  }
});

test('AT-44-09 shows a specific duplicate-player message that names the duplicate player', async () => {
  const harness = await createUc44Harness({
    chainPlayerIds: ['8478402', LEON_PLAYER_ID]
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-09-duplicate',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.errors[0].reasonCategory, 'duplicate_submission');
    assert.match(response.body.errors[0].message, /duplicate submission/i);
    assert.match(response.body.errors[0].message, /leon draisaitl/i);
  } finally {
    await harness.close();
  }
});

test('AT-44-10 shows a specific powerup-blocked message with player and opponent details', async () => {
  const harness = await createUc44Harness({
    blockedPlayerPolicies: createBlockedPolicy()
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'at44-10-powerup-blocked',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.errors[0].reasonCategory, 'powerup_blocked');
    assert.match(response.body.errors[0].message, /player blocked/i);
    assert.match(response.body.errors[0].message, /leon draisaitl/i);
    assert.match(response.body.errors[0].message, /away opponent/i);
    assert.match(response.body.errors[0].message, /blocking powerup/i);
    assert.match(response.body.errors[0].message, /edmonton oilers/i);
    assert.equal(response.body.errors[0].blockedCriterionType, 'team');
    assert.equal(response.body.errors[0].blockedCriterionValue, 'Edmonton Oilers');
  } finally {
    await harness.close();
  }
});
