/* Purpose: Lock actor username propagation for private-lobby powerup usage across feedback and opponent-usage records. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchPowerupFeedbackHistory,
  getOpponentPowerupUsageReviewRecords,
  postMatchPowerupActivation
} from '../helpers/http.js';
import { createUc13Harness } from '../helpers/uc13-match-powerups-harness.js';

test('private-lobby powerups publish actor usernames for skip, list teams, block, add time, and speed up', async () => {
  const registeredParticipantId = 'account:account-uc13-registered';
  const expectedActor = 'uc13_registered';
  const scenarios = [
    {
      powerupId: 'skip'
    },
    {
      powerupId: 'list_teams'
    },
    {
      payload: {
        powerupId: 'block',
        target: {
          criterionType: 'team',
          criterionValue: 'Edmonton Oilers'
        }
      },
      powerupId: 'block',
      prepare(harness) {
        harness.context.validation.services.matchRuntimeService.advanceTurnWithoutSubmission({
          matchId: harness.ids.matchId,
          participantId: registeredParticipantId
        });
      }
    },
    {
      powerupId: 'add_time'
    },
    {
      powerupId: 'speed_up',
      prepare(harness) {
        harness.context.validation.services.matchRuntimeService.advanceTurnWithoutSubmission({
          matchId: harness.ids.matchId,
          participantId: registeredParticipantId
        });
      }
    }
  ];

  for (const scenario of scenarios) {
    const harness = await createUc13Harness({
      registeredMatchParticipantId: registeredParticipantId,
      runtimeMatchMode: 'private_lobby',
      runtimeSelectedPowerupIdsByParticipant: {
        [registeredParticipantId]: [scenario.powerupId]
      },
      seedPowerupRuntime: false
    });

    try {
      scenario.prepare?.(harness);

      const response = await postMatchPowerupActivation(
        harness.app,
        harness.ids.matchId,
        scenario.payload ?? { powerupId: scenario.powerupId },
        harness.headers.registeredParticipant
      );

      assert.equal(response.status, 200, `expected ${scenario.powerupId} activation to succeed`);
      assert.equal(response.body.powerupId, scenario.powerupId);
      assert.equal(response.body.outcome, 'consumed');

      const feedbackHistory = await getMatchPowerupFeedbackHistory(
        harness.app,
        harness.ids.matchId,
        harness.headers.registeredParticipant
      );
      assert.equal(feedbackHistory.status, 200);
      const matchingFeedback = [...feedbackHistory.body.entries]
        .reverse()
        .find((entry) => entry.powerupId === scenario.powerupId);
      assert.equal(Boolean(matchingFeedback), true);
      assert.equal(matchingFeedback.initiatingParticipantDisplayName, expectedActor);

      const opponentReview = await getOpponentPowerupUsageReviewRecords(
        harness.app,
        harness.ids.matchId,
        harness.headers.guestParticipant
      );
      assert.equal(opponentReview.status, 200);
      const matchingReview = [...opponentReview.body.entries]
        .reverse()
        .find((entry) => entry.powerupId === scenario.powerupId);
      assert.equal(Boolean(matchingReview), true);
      assert.equal(matchingReview.initiatingParticipantDisplayName, expectedActor);
      assert.match(matchingReview.reviewSummary, /^uc13_registered used /i);
    } finally {
      await harness.close();
    }
  }
});