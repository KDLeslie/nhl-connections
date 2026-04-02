/* Purpose: Automate the AT-45 acceptance suite for duplicate submission prevention. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postMatchSubmission,
  postMatchSubmissionCancel
} from '../helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../../../tests/helpers/uc45-test-harness.js';

const LEON = 'Leon Draisaitl';

test('AT-45-01 rejects duplicate submissions with clear messaging', async () => {
  const harness = await createUc45Harness({
    chainPlayerIds: ['8478402', '8477934']
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'at45-01-duplicate',
        submittedPlayerText: LEON
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.match(response.body.errors[0].message, /duplicate/i);
    assert.match(response.body.errors[0].message, /different player/i);
  } finally {
    await harness.close();
  }
});

test('AT-45-02 accepts non-duplicate submissions and advances state', async () => {
  const harness = await createUc45Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'at45-02-accept',
        submittedPlayerText: LEON
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 202);
    assert.equal(response.body.validationStatus, 'accepted');
    assert.equal(after.currentPlayerId, '8477934');
  } finally {
    await harness.close();
  }
});

test('AT-45-03 duplicate rejection leaves chain and current player unchanged', async () => {
  const harness = await createUc45Harness({
    chainPlayerIds: ['8478402', '8477934']
  });

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'at45-03-duplicate',
        submittedPlayerText: LEON
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 409);
    assert.equal(after.currentPlayerId, before.currentPlayerId);
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
  } finally {
    await harness.close();
  }
});

test('AT-45-04 duplicate rejection message is clear and actionable', async () => {
  const harness = await createUc45Harness({
    chainPlayerIds: ['8478402', '8477934']
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'at45-04-message',
        submittedPlayerText: LEON
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.match(response.body.errors[0].message, /duplicate/i);
    assert.match(response.body.errors[0].message, /different player/i);
  } finally {
    await harness.close();
  }
});

test('AT-45-05 unavailable duplicate record fails closed with guidance', async () => {
  const harness = await createUc45Harness({
    usedPlayerRecordUnavailableRemaining: 1
  });

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'at45-05-unavailable',
        submittedPlayerText: LEON
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.match(response.body.retryContext.guidanceMessage, /temporarily unavailable/i);
  } finally {
    await harness.close();
  }
});

test('AT-45-06 cancels pending submissions without duplicate validation', async () => {
  const harness = await createUc45Harness();

  try {
    harness.context.validation.services.matchRuntimeService.registerSubmission({
      matchId: harness.matchId,
      participantId: harness.submitterParticipantId,
      receivedAt: harness.clock.now().toISOString(),
      submissionId: 'at45-06-cancel',
      submittedPlayerText: LEON,
      turnId: 'turn-1'
    });

    const response = await postMatchSubmissionCancel(
      harness.app,
      harness.matchId,
      'at45-06-cancel',
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 200);
    assert.equal(response.body.validationStatus, 'canceled');
    assert.equal(after.currentPlayerId, '8478402');
  } finally {
    await harness.close();
  }
});

test('AT-45-07 duplicate checking persists across multiple moves', async () => {
  const harness = await createUc45Harness({
    chainPlayerIds: ['8478402', '8477934', '8475786']
  });

  try {
    const duplicate = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'at45-07-a-duplicate',
        submittedPlayerText: LEON,
        turnId: 'turn-3'
      }),
      harness.submitterHeaders
    );

    assert.equal(duplicate.status, 409);
    assert.match(duplicate.body.errors[0].message, /duplicate/i);
  } finally {
    await harness.close();
  }
});
