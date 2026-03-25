/* Purpose: Verify the UC-11 submission contract for accepted, unsupported-league, and rate-limited outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';
import { createFakeClock } from '../helpers/test-app.js';

test('validate-teammate contract returns accepted payload with evidence metadata', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-contract-accepted'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.validationStatus, 'accepted');
    assert.deepEqual(Object.keys(response.body.evidenceSummary).sort(), [
      'evidenceSource',
      'gameType',
      'seasonLabel',
      'teamDisplayName',
      'teamId'
    ]);
  } finally {
    await harness.close();
  }
});

test('validate-teammate contract returns unsupported league rejection without mutating state', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setEvidenceOverride({
      candidates: [
        {
          supportingGameId: 'game-unsupported-1',
          supportingGameType: 'regular_season',
          supportingLeague: 'ahl',
          supportingSeasonLabel: '2014-2015',
          supportingTeamId: '99'
        }
      ],
      currentPlayerId: '8478402',
      submittedCanonicalPlayerId: '8477934'
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-contract-unsupported'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected');
    assert.equal(response.body.errors[0].reasonCode, 'unsupported_league');
  } finally {
    await harness.close();
  }
});

test('validate-teammate contract returns 429 with retry guidance after repeated submissions', async () => {
  const clock = createFakeClock('2026-03-25T12:00:00.000Z');
  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: clock.now
    }
  });

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await postMatchSubmission(
        harness.app,
        harness.matchId,
        createTurnSubmissionPayload({
          submissionId: `uc11-contract-rate-limit-${attempt}`,
          submittedPlayerText: 'Matt Savoie'
        }),
        harness.submitterHeaders
      );
      assert.equal(response.status, 409);
      clock.advanceByMilliseconds(1000);
    }

    const blocked = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-contract-rate-limit-blocked',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );

    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.validationStatus, 'rate_limited');
    assert.equal(blocked.body.rateLimit.limit, 5);
    assert.equal(blocked.body.rateLimit.windowSeconds, 10);
    assert.equal(blocked.body.rateLimit.cooldownSeconds, 15);
    assert.equal(typeof blocked.body.retryAfterSeconds, 'number');
  } finally {
    await harness.close();
  }
});
