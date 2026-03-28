/* Purpose: Assert the documented single-player practice contract payload shapes in UC-30 tests. */
import assert from 'node:assert/strict';

export function assertPracticePlayer(player) {
  assert.equal(typeof player?.displayName, 'string');
  assert.equal(player.displayName.length > 0, true);
  assert.equal(typeof player?.playerId, 'string');
  assert.equal(player.playerId.length > 0, true);
}

export function assertPracticePlayerSearchCandidate(candidate) {
  assert.equal(typeof candidate?.canonicalPlayerId, 'string');
  assert.equal(candidate.canonicalPlayerId.length > 0, true);
  assert.equal(typeof candidate?.displayName, 'string');
  assert.equal(candidate.displayName.length > 0, true);
}

export function assertPracticeStartPayload(payload) {
  assert.equal(typeof payload.practiceAttemptId, 'string');
  assert.equal(payload.status, 'active');
  assert.equal(payload.stepCount, 0);
  assert.equal(payload.shortestPathLengthRevealed, false);
  assert.equal(Array.isArray(payload.chain), true);
  assert.equal(payload.chain.length, 1);
  assertPracticePlayer(payload.startPlayer);
  assertPracticePlayer(payload.endPlayer);
  assertPracticePlayer(payload.currentPlayer);
  assert.deepEqual(payload.currentPlayer, payload.startPlayer);
}

export function assertPracticeStatePayload(payload, { expectedStatus = 'active' } = {}) {
  assert.equal(typeof payload.practiceAttemptId, 'string');
  assert.equal(payload.status, expectedStatus);
  assert.equal(typeof payload.stepCount, 'number');
  assert.equal(Array.isArray(payload.chain), true);
  assertPracticePlayer(payload.startPlayer);
  assertPracticePlayer(payload.endPlayer);
  assertPracticePlayer(payload.currentPlayer);

  for (const player of payload.chain) {
    assertPracticePlayer(player);
  }

  if (payload.completionResult !== null) {
    assert.equal(typeof payload.completionResult.completedAt, 'string');
    assert.equal(typeof payload.completionResult.shortestPathLength, 'number');
    assert.equal(typeof payload.completionResult.stepCount, 'number');
  }
}

export function assertAcceptedSubmissionPayload(payload, { expectedStatus = 'active' } = {}) {
  assert.equal(payload.submissionOutcome, 'accepted');
  assert.equal(payload.attemptStatus, expectedStatus);
  assert.equal(typeof payload.stepCount, 'number');
  assert.equal(Array.isArray(payload.chain), true);
  assertPracticePlayer(payload.currentPlayer);

  for (const player of payload.chain) {
    assertPracticePlayer(player);
  }

  if (expectedStatus === 'completed') {
    assert.equal(typeof payload.completionResult?.completedAt, 'string');
    assert.equal(typeof payload.completionResult?.shortestPathLength, 'number');
    assert.equal(typeof payload.completionResult?.stepCount, 'number');
  } else {
    assert.equal('completionResult' in payload, false);
  }
}

export function assertStructuredRejectionPayload(payload, {
  expectedNextStep,
  expectedReasonCategory,
  expectedSubmissionOutcome
}) {
  assert.equal(payload.submissionOutcome, expectedSubmissionOutcome);
  assert.equal(payload.reasonCategory, expectedReasonCategory);
  assert.equal(payload.nextStep, expectedNextStep);
  assert.equal(payload.progressUnchanged, true);
  assert.equal(payload.stateChanged, false);
  assert.equal(typeof payload.message, 'string');
  assert.equal(payload.message.length > 0, true);
}

export function assertPracticeExitPayload(payload, {
  expectedCompletionShown,
  expectedStatus
}) {
  assert.equal(typeof payload.practiceAttemptId, 'string');
  assert.equal(payload.status, expectedStatus);
  assert.equal(payload.completionShown, expectedCompletionShown);
}

export function assertPracticePlayerSearchPayload(payload) {
  assert.equal(Array.isArray(payload?.candidates), true);
  payload.candidates.forEach(assertPracticePlayerSearchCandidate);
}
