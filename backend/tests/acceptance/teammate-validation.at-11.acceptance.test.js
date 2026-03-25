/* Purpose: Execute AT-11 acceptance scenarios for immediate teammate validation end to end. */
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
import { createFakeClock } from '../helpers/test-app.js';

test('AT-11-01 validates and commits a valid teammate exactly once', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const accepted = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-01-valid'
      }),
      harness.submitterHeaders
    );
    const replay = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-01-valid'
      }),
      harness.submitterHeaders
    );

    assert.equal(accepted.status, 202);
    assert.deepEqual(replay, accepted);
  } finally {
    await harness.close();
  }
});

test('AT-11-02 rejects invalid teammate relationships without changing chain state', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-02-invalid',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected_no_evidence');
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
  } finally {
    await harness.close();
  }
});

test('AT-11-03 requires disambiguation before teammate validation proceeds', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const seeded = seedAmbiguousTurnCandidates(harness.context);
    const ambiguous = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-03-ambiguous',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    assert.equal(ambiguous.status, 200);
    assert.equal(ambiguous.body.validationStatus, 'ambiguous');

    const resolved = await postMatchSubmissionResolveAmbiguity(
      harness.app,
      harness.matchId,
      'at11-03-ambiguous',
      {
        candidateId: seeded.firstPlayerId
      },
      harness.submitterHeaders
    );

    assert.equal(resolved.status, 202);
  } finally {
    await harness.close();
  }
});

test('AT-11-04 returns validation unavailable when the dataset query fails', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'nhl_data_store'
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-04-unavailable'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
  } finally {
    await harness.close();
  }
});

test('AT-11-05 rejects teammates that only overlap in an unsupported league', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setEvidenceOverride({
      candidates: [
        {
          supportingGameId: 'unsupported-only-1',
          supportingGameType: 'regular_season',
          supportingLeague: 'ahl',
          supportingSeasonLabel: '2013-2014',
          supportingTeamId: '77'
        }
      ],
      currentPlayerId: '8478402',
      submittedCanonicalPlayerId: '8477934'
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-05-unsupported'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.errors[0].reasonCode, 'unsupported_league');
  } finally {
    await harness.close();
  }
});

test('AT-11-06 rate limits rapid repeated submissions and logs suspicious activity', async () => {
  const clock = createFakeClock('2026-03-25T12:00:00.000Z');
  const harness = await createTurnSubmissionHarness({
    createAppOptions: {
      now: clock.now
    }
  });

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await postMatchSubmission(
        harness.app,
        harness.matchId,
        createTurnSubmissionPayload({
          submissionId: `at11-06-${attempt}`,
          submittedPlayerText: 'Matt Savoie'
        }),
        harness.submitterHeaders
      );
      clock.advanceByMilliseconds(1000);
    }

    const blocked = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-06-blocked',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );

    assert.equal(blocked.status, 429);
    assert.equal(
      harness.context.validation.observability.turnSubmissionLogger
        .listEvents()
        .some((event) => event.eventType === 'turn_submission_rate_limited'),
      true
    );
  } finally {
    await harness.close();
  }
});

test('AT-11-07 validation stays deterministic across identical isolated runs', async () => {
  const firstHarness = await createTurnSubmissionHarness();
  const secondHarness = await createTurnSubmissionHarness();

  try {
    const first = await postMatchSubmission(
      firstHarness.app,
      firstHarness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-07-first'
      }),
      firstHarness.submitterHeaders
    );
    const second = await postMatchSubmission(
      secondHarness.app,
      secondHarness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-07-second'
      }),
      secondHarness.submitterHeaders
    );

    assert.equal(first.status, second.status);
    assert.equal(first.body.canonicalPlayerId, second.body.canonicalPlayerId);
    assert.deepEqual(first.body.evidenceSummary, second.body.evidenceSummary);
  } finally {
    await firstHarness.close();
    await secondHarness.close();
  }
});

test('AT-11-08 failures do not publish chain-update broadcasts or mutate match chain state', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'at11-08-failure',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const chainUpdatedEvents = harness.context.validation.realtime.turnChannel
      .listPublishedEvents(harness.matchId)
      .filter((event) => event.eventType === 'chain.updated');

    assert.equal(response.status, 409);
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
    assert.equal(chainUpdatedEvents.length, 0);
  } finally {
    await harness.close();
  }
});
